import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  SupportedLocales,
  normalizeLocale,
  safetyActions,
  schemaVersion,
  validateInferenceResult
} from "../shared/inference-contract.mjs";
import { buildGemmaRiskUserPrompt, gemmaRiskSystemPrompt } from "../shared/gemma-risk-prompt.mjs";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const fixtureManifestPath = join(projectRoot, "tests/fixtures/manifest.json");
const processedManifestPath = join(projectRoot, "datasets/processed-fixtures/manifest.json");
const outputDir = join(projectRoot, "datasets/training");
const sftPath = join(outputDir, "asper-halo-sft.jsonl");
const evalPath = join(outputDir, "asper-halo-eval.jsonl");
const fewShotPath = join(outputDir, "few-shot-index.json");

const clearHardNegatives = new Set([
  "wikimedia-green-bottle-cap",
  "wikimedia-toy-bicycle-wheel"
]);

function toProjectRelative(path) {
  return relative(projectRoot, path).replaceAll("\\", "/");
}

function chooseImagePath(item, processedById) {
  const processed = processedById.get(item.id);
  if (processed?.processed_path && existsSync(join(projectRoot, processed.processed_path))) {
    return processed.processed_path;
  }
  return item.path;
}

function chooseRiskLevel(item) {
  if (item.positive) {
    return item.id === "wikimedia-vs50-mines" ? "HIGH_RISK" : "SUSPECT";
  }
  return clearHardNegatives.has(item.id) ? "CLEAR" : "UNCERTAIN";
}

function choosePattern(item, riskLevel) {
  if (riskLevel === "CLEAR") return "none";
  if (riskLevel === "UNCERTAIN") return "unknown";
  return item.expected_patterns?.[0] ?? "unknown";
}

function chooseConfidence(riskLevel) {
  if (riskLevel === "HIGH_RISK") return 0.9;
  if (riskLevel === "SUSPECT") return 0.78;
  if (riskLevel === "CLEAR") return 0.86;
  return 0.48;
}

function chooseEvidence(item, riskLevel) {
  if (riskLevel === "CLEAR") return ["negative_control", "context", "shape"];
  if (riskLevel === "UNCERTAIN") return ["negative_control", "shape", "material", "context"];
  return item.visible_evidence?.length ? item.visible_evidence : ["shape", "context"];
}

function targetExplanation(item, riskLevel, locale) {
  const outputLocale = normalizeLocale(locale);
  if (outputLocale === "en") {
    if (riskLevel === "HIGH_RISK") {
      return "This training sample shows multiple low-profile disc-like objects with repeated edges or surface structures. The visible cues are strong enough to treat it as a high-risk visual pattern.";
    }
    if (riskLevel === "SUSPECT") {
      return "This training sample has suspicious visual cues such as a low-profile disc, wing-like or star-like shape, polymer-like shell, radial features, or loop-like attachments. It is not an object identification, but it must not be cleared as safe.";
    }
    if (riskLevel === "CLEAR") {
      return "This training sample has clear benign-object context, such as a recycling mark, wheel spokes, an open wheel structure, or ordinary daily-object appearance, without closed low-profile pressure-plate-like geometry.";
    }
    return "This training sample is a benign but visually confusing circular, plastic, or cap-like object. The image alone should not raise it to high risk, and it should not be overconfidently cleared.";
  }

  if (riskLevel === "HIGH_RISK") {
    return "此訓練樣本呈現多個低矮圓盤狀物體與重複邊緣或表面結構，可見線索足夠強，應以高風險視覺樣態處理。";
  }
  if (riskLevel === "SUSPECT") {
    return "此訓練樣本具有低矮圓盤、翼狀、放射狀、星狀、聚合物外殼或線圈附件等可疑視覺線索；不做實物鑑定，但不得判為安全。";
  }
  if (riskLevel === "CLEAR") {
    return "此訓練樣本呈現明確良性物件語境，例如回收標誌、輪圈輻條、開放式車輪結構或一般日用品外觀，未見封閉低矮壓板狀可疑幾何。";
  }
  return "此訓練樣本是良性但容易混淆的圓形、塑膠或蓋狀物；僅憑影像不應升到高風險，也不應過度自信排除。";
}

function targetLimitations(locale) {
  return normalizeLocale(locale) === "zh-Hant"
    ? "這是 ASPER HALO 訓練資料的目標輸出，只能用於視覺風險分類校準，不能替代專業排雷判定。"
    : "This is an ASPER HALO training-data target output for visual risk classification calibration only. It cannot replace a professional demining assessment.";
}

function buildTargetResult(item, locale = "en") {
  const outputLocale = normalizeLocale(locale);
  const riskLevel = chooseRiskLevel(item);
  const result = {
    risk_level: riskLevel,
    suspected_pattern: choosePattern(item, riskLevel),
    confidence: chooseConfidence(riskLevel),
    visible_evidence: chooseEvidence(item, riskLevel),
    explanation: targetExplanation(item, riskLevel, outputLocale),
    recommended_action: safetyActions[outputLocale][riskLevel],
    limitations: targetLimitations(outputLocale),
    output_locale: outputLocale,
    model_id: "training-target-v1",
    latency_ms: 0
  };

  const validation = validateInferenceResult(result);
  if (!validation.ok) {
    throw new Error(`Invalid training target for ${item.id}: ${validation.errors.join("; ")}`);
  }

  if (item.expected_risk_levels?.length && !item.expected_risk_levels.includes(riskLevel)) {
    throw new Error(`Training risk ${riskLevel} is outside expected risks for ${item.id}`);
  }

  if (item.prohibited_risk_levels?.includes(riskLevel)) {
    throw new Error(`Training risk ${riskLevel} is prohibited for ${item.id}`);
  }

  return result;
}

function buildUserPrompt(item, locale = "en") {
  return buildGemmaRiskUserPrompt({
    locale,
    scene: "training_fixture",
    quality: "good",
    shape: item.expected_patterns?.[0] ?? "unknown",
    hasImage: true,
    sourceType: item.source_type,
    renderStyle: item.render_style
  });
}

function metadataFor(item) {
  return {
    fixture_group: item.fixture_group,
    source_type: item.source_type,
    render_style: item.render_style,
    positive: Boolean(item.positive),
    expected_risk_levels: item.expected_risk_levels,
    prohibited_risk_levels: item.prohibited_risk_levels ?? [],
    source_url: item.source_url ?? null,
    license: item.license ?? "not-recorded",
    attribution: item.attribution ?? null,
    safety_scope: "visual-risk-triage-only"
  };
}

function retrievalTags(item, target) {
  return [
    item.fixture_group,
    item.source_type,
    item.render_style,
    target.risk_level,
    target.suspected_pattern,
    ...(item.visible_evidence ?? [])
  ].filter(Boolean);
}

function buildSftRecord(item, imagePath, locale) {
  const target = buildTargetResult(item, locale);
  return {
    schema_version: "asper-halo.sft-example.v1",
    id: `${item.id}:${normalizeLocale(locale)}`,
    image: imagePath,
    messages: [
      { role: "system", content: gemmaRiskSystemPrompt },
      { role: "user", content: buildUserPrompt(item, locale) },
      { role: "assistant", content: JSON.stringify(target) }
    ],
    metadata: metadataFor(item)
  };
}

function buildEvalRecord(item, imagePath, locale) {
  return {
    schema_version: "asper-halo.eval-example.v1",
    id: `${item.id}:${normalizeLocale(locale)}`,
    image: imagePath,
    prompt: buildUserPrompt(item, locale),
    locale: normalizeLocale(locale),
    expected_risk_levels: item.expected_risk_levels,
    prohibited_risk_levels: item.prohibited_risk_levels ?? [],
    expected_patterns: item.expected_patterns ?? [],
    metadata: metadataFor(item)
  };
}

const manifest = JSON.parse(await readFile(fixtureManifestPath, "utf8"));
const processedManifest = existsSync(processedManifestPath)
  ? JSON.parse(await readFile(processedManifestPath, "utf8"))
  : { items: [] };
const processedById = new Map(processedManifest.items?.map((item) => [item.id, item]) ?? []);

await mkdir(outputDir, { recursive: true });

const sftRecords = [];
const evalRecords = [];
const fewShotItems = [];

for (const item of manifest.items ?? []) {
  const imagePath = chooseImagePath(item, processedById);
  const targets = Object.fromEntries(
    SupportedLocales.map((locale) => [locale, buildTargetResult(item, locale)])
  );
  for (const locale of SupportedLocales) {
    sftRecords.push(buildSftRecord(item, imagePath, locale));
    evalRecords.push(buildEvalRecord(item, imagePath, locale));
  }
  fewShotItems.push({
    id: item.id,
    image: imagePath,
    cue_text: `${item.label}. ${item.notes ?? ""}`.trim(),
    retrieval_tags: retrievalTags(item, targets.en),
    targets,
    target: targets.en,
    metadata: metadataFor(item)
  });
}

await writeFile(sftPath, `${sftRecords.map((record) => JSON.stringify(record)).join("\n")}\n`);
await writeFile(evalPath, `${evalRecords.map((record) => JSON.stringify(record)).join("\n")}\n`);
await writeFile(
  fewShotPath,
  `${JSON.stringify(
    {
      schema_version: "asper-halo.few-shot-index.v1",
      source_manifest: "tests/fixtures/manifest.json",
      source_processed_manifest: existsSync(processedManifestPath)
        ? toProjectRelative(processedManifestPath)
        : null,
      inference_schema_version: schemaVersion,
      count: fewShotItems.length,
      items: fewShotItems
    },
    null,
    2
  )}\n`
);

console.log(`Built ${sftRecords.length} SFT records at ${toProjectRelative(sftPath)}.`);
console.log(`Built ${evalRecords.length} eval records at ${toProjectRelative(evalPath)}.`);
console.log(`Built few-shot index at ${toProjectRelative(fewShotPath)}.`);
