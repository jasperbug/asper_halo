import { createReadStream, existsSync, statSync } from "node:fs";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  createFallbackResult,
  normalizeInferenceResult,
  normalizeLocale,
  safetyActions,
  schemaVersion
} from "../shared/inference-contract.mjs";
import { buildGemmaRiskUserPrompt, gemmaRiskSystemPrompt } from "../shared/gemma-risk-prompt.mjs";
import { selectFewShotExamples } from "../shared/few-shot-retrieval.mjs";

const execFileAsync = promisify(execFile);
const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const webRoot = join(projectRoot, "web");
const portArg = process.argv.find((arg) => arg.startsWith("--port="));
const hostArg = process.argv.find((arg) => arg.startsWith("--host="));
const port = Number(portArg?.split("=")[1] ?? process.env.PORT ?? 5173);
const host = hostArg?.split("=")[1] ?? process.env.HOST ?? "127.0.0.1";
const gemmaEndpoint = process.env.GEMMA_ENDPOINT ?? "http://127.0.0.1:8080/v1/chat/completions";
const gemmaModel = process.env.GEMMA_MODEL ?? "ggml-org/gemma-4-E4B-it-GGUF:Q4_K_M";
const mediaRoot = process.env.ASPER_HALO_MEDIA_DIR ?? "/tmp/asper-halo-media";
const fixtureManifestPath = join(projectRoot, "tests/fixtures/manifest.json");
const fewShotIndexPath = join(projectRoot, "datasets/training/few-shot-index.json");

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg"
};

function resolveRequestPath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const safePath = normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, "");
  let baseRoot = webRoot;
  let filePath = join(webRoot, safePath);

  if (decoded.startsWith("/shared/")) {
    baseRoot = projectRoot;
    filePath = join(projectRoot, safePath);
  }

  if (decoded === "/" || decoded === "") filePath = join(webRoot, "index.html");
  if (existsSync(filePath) && statSync(filePath).isDirectory()) {
    filePath = join(filePath, "index.html");
  }

  if (!filePath.startsWith(baseRoot)) return null;
  return filePath;
}

function writeJson(res, status, payload) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type"
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 18 * 1024 * 1024) {
  return new Promise((resolveBody, rejectBody) => {
    let total = 0;
    let body = "";

    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        rejectBody(new Error("request body is too large"));
        req.destroy();
        return;
      }
      body += chunk;
    });
    req.on("end", () => {
      try {
        resolveBody(body ? JSON.parse(body) : {});
      } catch {
        rejectBody(new Error("request body must be JSON"));
      }
    });
    req.on("error", rejectBody);
  });
}

function extractJsonObject(text) {
  if (!text) return null;
  const trimmed = text.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) return JSON.parse(trimmed);

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return JSON.parse(fenced[1]);

  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first >= 0 && last > first) return JSON.parse(trimmed.slice(first, last + 1));
  return null;
}

function getDataImageDimensions(dataUrl) {
  const match = /^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl ?? "");
  if (!match) return null;

  const type = match[1].toLowerCase();
  const buffer = Buffer.from(match[2], "base64");

  if (type === "png" && buffer.length >= 24 && buffer.toString("ascii", 1, 4) === "PNG") {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20)
    };
  }

  if ((type === "jpeg" || type === "jpg") && buffer.length > 4) {
    let offset = 2;
    while (offset < buffer.length) {
      if (buffer[offset] !== 0xff) break;
      const marker = buffer[offset + 1];
      const length = buffer.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xc3) {
        return {
          height: buffer.readUInt16BE(offset + 5),
          width: buffer.readUInt16BE(offset + 7)
        };
      }
      offset += 2 + length;
    }
  }

  return null;
}

function mimeTypeForPath(path) {
  const extension = extname(path).toLowerCase();
  if (extension === ".webp") return "image/webp";
  if (extension === ".png") return "image/png";
  if (extension === ".jpg" || extension === ".jpeg") return "image/jpeg";
  return "application/octet-stream";
}

async function readFixtureManifest() {
  const raw = await readFile(fixtureManifestPath, "utf8");
  return JSON.parse(raw);
}

async function readFewShotItems() {
  try {
    const raw = await readFile(fewShotIndexPath, "utf8");
    return JSON.parse(raw).items ?? [];
  } catch {
    return [];
  }
}

async function buildFewShotExamples(payload, locale) {
  const items = await readFewShotItems();
  const excludeIds = payload.selected_sample ? [payload.selected_sample] : [];
  return selectFewShotExamples(
    items,
    {
      fixtureGroup: payload.fixture_group,
      sourceType: payload.source_type,
      renderStyle: payload.render_style,
      shape: payload.shape,
      scene: payload.scene ?? payload.selected_sample,
      locale,
      excludeIds
    },
    3
  );
}

async function imagePathToDataUrl(path) {
  const absolutePath = join(projectRoot, path);
  if (!absolutePath.startsWith(projectRoot)) {
    throw new Error(`fixture path escapes project root: ${path}`);
  }
  const bytes = await readFile(absolutePath);
  return `data:${mimeTypeForPath(path)};base64,${bytes.toString("base64")}`;
}

function evaluateFixtureResult(item, result) {
  const errors = [];
  if (item.expected_risk_levels?.length && !item.expected_risk_levels.includes(result.risk_level)) {
    errors.push(`expected risk ${item.expected_risk_levels.join("/")} but got ${result.risk_level}`);
  }
  if (item.prohibited_risk_levels?.includes(result.risk_level)) {
    errors.push(`prohibited risk ${result.risk_level}`);
  }
  if (item.expected_patterns?.length && !item.expected_patterns.includes(result.suspected_pattern)) {
    errors.push(
      `expected pattern ${item.expected_patterns.join("/")} but got ${result.suspected_pattern}`
    );
  }
  if (item.positive && result.model_id !== "gemma-4-e4b-local") {
    errors.push(`positive fixture did not use Gemma model (${result.model_id})`);
  }
  return {
    pass: errors.length === 0,
    errors
  };
}

async function materializeImageForGemma(dataUrl) {
  const match = /^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl ?? "");
  if (!match) return null;

  const type = match[1].toLowerCase();
  const supportedDirectType = type === "jpeg" || type === "jpg" || type === "png";
  const extension = type === "jpeg" || type === "jpg" ? "jpg" : type === "png" ? "png" : type;

  if (!supportedDirectType && type !== "webp") {
    throw new Error(`unsupported image type for Gemma vision: ${type}`);
  }

  await mkdir(mediaRoot, { recursive: true });
  const id = `asper-halo-${Date.now()}-${randomUUID()}`;
  const filename = `${id}.${extension}`;
  const filepath = join(mediaRoot, filename);
  const imageBytes = Buffer.from(match[2], "base64");
  await writeFile(filepath, imageBytes);

  if (type === "webp") {
    const convertedFilename = `${id}.png`;
    const convertedFilepath = join(mediaRoot, convertedFilename);
    try {
      await execFileAsync("/usr/bin/sips", ["-s", "format", "png", filepath, "--out", convertedFilepath], {
        timeout: 5000
      });
      unlink(filepath).catch(() => {});
      return {
        filename: convertedFilename,
        filepath: convertedFilepath,
        imageUrl: `file://${convertedFilename}`,
        debug: `converted webp ${imageBytes.length} bytes to png`
      };
    } catch (error) {
      unlink(filepath).catch(() => {});
      unlink(convertedFilepath).catch(() => {});
      throw new Error(`failed to convert webp image for Gemma vision: ${error.message}`);
    }
  }

  return {
    filename,
    filepath,
    imageUrl: `file://${filename}`,
    debug: `${type} ${imageBytes.length} bytes`
  };
}

async function callGemma(payload) {
  const start = performance.now();
  const locale = normalizeLocale(payload.locale);
  const hasImage = typeof payload.image_data_url === "string" && payload.image_data_url.startsWith("data:image/");
  let materializedImage = null;

  if (hasImage) {
    const dimensions = getDataImageDimensions(payload.image_data_url);
    if (dimensions && (dimensions.width < 64 || dimensions.height < 64)) {
      throw new Error(`image too small for Gemma vision (${dimensions.width}x${dimensions.height})`);
    }
    materializedImage = await materializeImageForGemma(payload.image_data_url);
  }

  const fewShotExamples = await buildFewShotExamples(payload, locale);
  const content = [
    {
      type: "text",
      text: buildGemmaRiskUserPrompt({
        locale,
        scene: payload.scene ?? payload.selected_sample,
        quality: payload.quality,
        shape: payload.shape,
        hasImage,
        sourceType: payload.source_type,
        renderStyle: payload.render_style,
        fewShotExamples
      })
    }
  ];

  if (hasImage) {
    content.push({
      type: "image_url",
      image_url: {
        url: materializedImage?.imageUrl ?? payload.image_data_url
      }
    });
  }

  let response;
  try {
    response = await fetch(gemmaEndpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: gemmaModel,
        messages: [
          { role: "system", content: gemmaRiskSystemPrompt },
          { role: "user", content }
        ],
        temperature: 0,
        max_tokens: 512,
        response_format: { type: "json_object" }
      })
    });
  } finally {
    if (materializedImage) {
      unlink(materializedImage.filepath).catch(() => {});
    }
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(
      `Gemma server returned ${response.status}${errorBody ? `: ${errorBody.slice(0, 240)}` : ""}`
    );
  }

  const raw = await response.json();
  const text =
    raw?.choices?.[0]?.message?.content ??
    raw?.choices?.[0]?.text ??
    raw?.content ??
    "";
  const parsed = extractJsonObject(String(text));
  if (!parsed) throw new Error("Gemma response did not contain JSON");

  return normalizeInferenceResult(
    {
      ...parsed,
      recommended_action:
        safetyActions[locale][parsed.risk_level] ?? safetyActions[locale].UNCERTAIN,
      output_locale: locale,
      model_id: parsed.model_id || gemmaModel,
      latency_ms: Math.round(performance.now() - start)
    },
    performance.now() - start,
    locale
  );
}

async function handleAnalyze(req, res) {
  const start = performance.now();

  try {
    const payload = await readJsonBody(req);
    const locale = normalizeLocale(payload.locale);
    try {
      const result = await callGemma(payload);
      writeJson(res, 200, result);
    } catch (error) {
      const reason =
        locale === "zh-Hant"
          ? `Gemma dev server 暫時無法產生可驗證 JSON；已用保守不確定結果接手。原因：${error.message}`
          : `Gemma dev server could not produce verifiable JSON. A conservative uncertain result was used instead. Reason: ${error.message}`;
      const fallback = createFallbackResult(
        reason,
        performance.now() - start,
        locale
      );
      fallback.model_id = "prototype-vision-risk-fallback";
      writeJson(res, 200, fallback);
    }
  } catch (error) {
    writeJson(res, 400, {
      error: "bad_request",
      message: error.message
    });
  }
}

async function handleFixtures(_req, res) {
  try {
    const manifest = await readFixtureManifest();
    writeJson(res, 200, manifest);
  } catch (error) {
    writeJson(res, 500, {
      error: "fixtures_unavailable",
      message: error.message
    });
  }
}

async function handleBenchmark(req, res) {
  const start = performance.now();
  try {
    const manifest = await readFixtureManifest();
    const request = req.method === "POST" ? await readJsonBody(req) : {};
    const locale = normalizeLocale(request.locale);
    const requestedIds = Array.isArray(request.ids) ? new Set(request.ids) : null;
    const selectedItems = requestedIds
      ? manifest.items.filter((item) => requestedIds.has(item.id))
      : manifest.items;
    const results = [];

    for (const item of selectedItems) {
      const itemStart = performance.now();
      try {
        const result = await callGemma({
          schema_version: schemaVersion,
          image_data_url: await imagePathToDataUrl(item.path),
          selected_sample: item.id,
          scene: "fixture",
          quality: "good",
          shape: "none",
          source_type: item.source_type,
          render_style: item.render_style,
          fixture_group: item.fixture_group,
          locale
        });
        const evaluation = evaluateFixtureResult(item, result);
        results.push({
          id: item.id,
          label: item.label,
          path: item.path,
          source_type: item.source_type,
          render_style: item.render_style,
          fixture_group: item.fixture_group,
          expected_risk_levels: item.expected_risk_levels,
          prohibited_risk_levels: item.prohibited_risk_levels,
          result,
          pass: evaluation.pass,
          errors: evaluation.errors,
          latency_ms: Math.round(performance.now() - itemStart)
        });
      } catch (error) {
        const result = createFallbackResult(
          `Benchmark fixture failed: ${error.message}`,
          performance.now() - itemStart,
          locale
        );
        result.model_id = "benchmark-fallback";
        const evaluation = evaluateFixtureResult(item, result);
        results.push({
          id: item.id,
          label: item.label,
          path: item.path,
          source_type: item.source_type,
          render_style: item.render_style,
          fixture_group: item.fixture_group,
          expected_risk_levels: item.expected_risk_levels,
          prohibited_risk_levels: item.prohibited_risk_levels,
          result,
          pass: false,
          errors: evaluation.errors.length ? evaluation.errors : [error.message],
          latency_ms: Math.round(performance.now() - itemStart)
        });
      }
    }

    const summary = results.reduce(
      (acc, item) => {
        acc.total += 1;
        if (item.pass) acc.pass += 1;
        else acc.fail += 1;
        acc.by_risk[item.result.risk_level] = (acc.by_risk[item.result.risk_level] ?? 0) + 1;
        acc.by_model[item.result.model_id] = (acc.by_model[item.result.model_id] ?? 0) + 1;
        return acc;
      },
      { total: 0, pass: 0, fail: 0, by_risk: {}, by_model: {} }
    );

    writeJson(res, 200, {
      generated_at: new Date().toISOString(),
      schema_version: manifest.schema_version,
      duration_ms: Math.round(performance.now() - start),
      summary,
      results
    });
  } catch (error) {
    writeJson(res, 500, {
      error: "benchmark_failed",
      message: error.message
    });
  }
}

const server = createServer((req, res) => {
  if (req.method === "OPTIONS") {
    writeJson(res, 204, {});
    return;
  }

  if (req.method === "POST" && req.url?.split("?")[0] === "/analyze") {
    handleAnalyze(req, res);
    return;
  }

  if (req.method === "GET" && req.url?.split("?")[0] === "/fixtures") {
    handleFixtures(req, res);
    return;
  }

  if ((req.method === "POST" || req.method === "GET") && req.url?.split("?")[0] === "/benchmark") {
    handleBenchmark(req, res);
    return;
  }

  const filePath = resolveRequestPath(req.url ?? "/");

  if (!filePath || !existsSync(filePath)) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }

  const type = contentTypes[extname(filePath)] ?? "application/octet-stream";
  res.writeHead(200, {
    "content-type": type,
    "cache-control": type.includes("html") ? "no-store" : "public, max-age=60"
  });
  createReadStream(filePath).pipe(res);
});

server.listen(port, host, () => {
  console.log(`ASPER HALO simulator running at http://${host}:${port}`);
});
