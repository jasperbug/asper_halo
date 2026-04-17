import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const manifestPath = join(projectRoot, "tests/fixtures/manifest.json");
const outputRoot = join(projectRoot, "datasets/processed-fixtures");
const imageOutputDir = join(outputRoot, "images");
const outputManifestPath = join(outputRoot, "manifest.json");
const maxDimensionPx = Number(process.env.ASPER_HALO_IMAGE_MAX_DIMENSION ?? 1024);

function projectPath(path) {
  const absolute = resolve(projectRoot, path);
  if (!absolute.startsWith(projectRoot)) {
    throw new Error(`Path escapes project root: ${path}`);
  }
  return absolute;
}

function toProjectRelative(path) {
  return relative(projectRoot, path).replaceAll("\\", "/");
}

async function convertImage(item) {
  const sourcePath = projectPath(item.path);
  if (!existsSync(sourcePath)) {
    throw new Error(`Missing fixture image for ${item.id}: ${item.path}`);
  }

  const outputPath = join(imageOutputDir, `${item.id}.jpg`);
  await mkdir(dirname(outputPath), { recursive: true });

  await execFileAsync("/usr/bin/sips", [
    "-Z",
    String(maxDimensionPx),
    "-s",
    "format",
    "jpeg",
    sourcePath,
    "--out",
    outputPath
  ]);

  await execFileAsync("/usr/bin/sips", [
    "-d",
    "make",
    "-d",
    "model",
    "-d",
    "artist",
    "-d",
    "copyright",
    "-d",
    "description",
    outputPath
  ]);

  return {
    id: item.id,
    source_path: item.path,
    processed_path: toProjectRelative(outputPath),
    fixture_group: item.fixture_group,
    source_type: item.source_type,
    render_style: item.render_style,
    positive: Boolean(item.positive),
    license: item.license ?? "not-recorded",
    source_url: item.source_url ?? null,
    attribution: item.attribution ?? null
  };
}

const manifest = JSON.parse(await readFile(manifestPath, "utf8"));

if (!Number.isFinite(maxDimensionPx) || maxDimensionPx < 128) {
  throw new Error("ASPER_HALO_IMAGE_MAX_DIMENSION must be at least 128");
}

await mkdir(imageOutputDir, { recursive: true });

const items = [];
for (const item of manifest.items ?? []) {
  items.push(await convertImage(item));
}

const output = {
  schema_version: "asper-halo.processed-fixture-manifest.v1",
  source_manifest: "tests/fixtures/manifest.json",
  max_dimension_px: maxDimensionPx,
  image_format: "jpeg",
  safety_scope: manifest.safety_scope,
  count: items.length,
  items
};

await writeFile(outputManifestPath, `${JSON.stringify(output, null, 2)}\n`);

console.log(
  `Prepared ${items.length} fixture images at ${toProjectRelative(imageOutputDir)} ` +
    `(max ${maxDimensionPx}px).`
);
