import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("..", import.meta.url);
const manifestPath = new URL("./fixtures/manifest.json", import.meta.url);
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const failures = [];

function check(name, condition, detail = "") {
  if (!condition) failures.push(`${name}${detail ? `: ${detail}` : ""}`);
}

check("manifest schema", manifest.schema_version === "asper-halo.fixture-manifest.v1");
check("manifest has items", Array.isArray(manifest.items) && manifest.items.length > 0);

const ids = new Set();
for (const item of manifest.items ?? []) {
  check(`${item.id} has unique id`, !ids.has(item.id));
  ids.add(item.id);

  check(`${item.id} has path`, typeof item.path === "string" && item.path.startsWith("tests/fixtures/"));
  check(`${item.id} file exists`, existsSync(join(root.pathname, item.path)));
  check(`${item.id} has source_type`, typeof item.source_type === "string" && item.source_type.length > 0);
  check(`${item.id} has render_style`, typeof item.render_style === "string" && item.render_style.length > 0);
  check(
    `${item.id} expected risks`,
    Array.isArray(item.expected_risk_levels) && item.expected_risk_levels.length > 0
  );
  check(
    `${item.id} positive prohibits CLEAR`,
    !item.positive || item.prohibited_risk_levels?.includes("CLEAR")
  );
  check(
    `${item.id} no unsafe detail fields`,
    !("dimensions" in item) && !("assembly" in item) && !("mechanism" in item)
  );
}

if (failures.length) {
  console.error("Fixture manifest tests failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log("Fixture manifest tests passed.");
