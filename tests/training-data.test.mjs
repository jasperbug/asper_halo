import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { validateInferenceResult } from "../shared/inference-contract.mjs";

const root = new URL("..", import.meta.url);
const manifest = JSON.parse(await readFile(new URL("./fixtures/manifest.json", import.meta.url), "utf8"));
const sftText = await readFile(new URL("../datasets/training/asper-halo-sft.jsonl", import.meta.url), "utf8");
const evalText = await readFile(new URL("../datasets/training/asper-halo-eval.jsonl", import.meta.url), "utf8");
const fewShot = JSON.parse(
  await readFile(new URL("../datasets/training/few-shot-index.json", import.meta.url), "utf8")
);

const failures = [];

function check(name, condition, detail = "") {
  if (!condition) failures.push(`${name}${detail ? `: ${detail}` : ""}`);
}

function parseJsonl(text, label) {
  return text
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line, index) => {
      try {
        return JSON.parse(line);
      } catch (error) {
        failures.push(`${label} line ${index + 1} is not valid JSON: ${error.message}`);
        return null;
      }
    })
    .filter(Boolean);
}

function hasUnsafeFields(value) {
  return ["dimensions", "assembly", "mechanism"].some((key) =>
    JSON.stringify(value).includes(`"${key}"`)
  );
}

const manifestById = new Map(manifest.items.map((item) => [item.id, item]));
const sftRecords = parseJsonl(sftText, "SFT JSONL");
const evalRecords = parseJsonl(evalText, "Eval JSONL");
const expectedLocalizedCount = manifest.items.length * 2;

check("SFT count matches locales", sftRecords.length === expectedLocalizedCount);
check("Eval count matches locales", evalRecords.length === expectedLocalizedCount);
check("Few-shot count matches manifest", fewShot.items?.length === manifest.items.length);

for (const record of sftRecords) {
  const [baseId, locale] = record.id.split(":");
  const item = manifestById.get(baseId);
  check(`${record.id} exists in manifest`, Boolean(item));
  check(`${record.id} has locale suffix`, locale === "en" || locale === "zh-Hant");
  check(`${record.id} image exists`, existsSync(join(root.pathname, record.image)));
  check(`${record.id} has three messages`, record.messages?.length === 3);
  check(`${record.id} has no unsafe metadata`, !hasUnsafeFields(record));

  const assistant = record.messages?.find((message) => message.role === "assistant");
  let target = null;
  try {
    target = JSON.parse(assistant?.content ?? "");
  } catch (error) {
    failures.push(`${record.id} assistant content is not JSON: ${error.message}`);
  }

  if (target && item) {
    const validation = validateInferenceResult(target);
    check(`${record.id} target validates`, validation.ok, validation.errors.join("; "));
    check(`${record.id} target locale matches`, target.output_locale === locale);
    check(
      `${record.id} target risk is expected`,
      item.expected_risk_levels.includes(target.risk_level),
      target.risk_level
    );
    check(
      `${record.id} target risk is not prohibited`,
      !(item.prohibited_risk_levels ?? []).includes(target.risk_level),
      target.risk_level
    );
    check(`${record.id} positive is not CLEAR`, !item.positive || target.risk_level !== "CLEAR");
  }
}

for (const record of evalRecords) {
  check(`${record.id} eval image exists`, existsSync(join(root.pathname, record.image)));
  check(`${record.id} eval has prompt`, typeof record.prompt === "string" && record.prompt.length > 0);
  check(`${record.id} eval has locale`, record.locale === "en" || record.locale === "zh-Hant");
  check(`${record.id} eval has no unsafe metadata`, !hasUnsafeFields(record));
}

for (const item of fewShot.items ?? []) {
  check(`${item.id} few-shot image exists`, existsSync(join(root.pathname, item.image)));
  check(`${item.id} few-shot tags`, Array.isArray(item.retrieval_tags) && item.retrieval_tags.length > 0);
  check(`${item.id} few-shot target validates`, validateInferenceResult(item.target).ok);
  check(`${item.id} few-shot en target validates`, validateInferenceResult(item.targets?.en).ok);
  check(`${item.id} few-shot zh target validates`, validateInferenceResult(item.targets?.["zh-Hant"]).ok);
  check(`${item.id} few-shot en locale`, item.targets?.en?.output_locale === "en");
  check(`${item.id} few-shot zh locale`, item.targets?.["zh-Hant"]?.output_locale === "zh-Hant");
  check(`${item.id} few-shot has no unsafe metadata`, !hasUnsafeFields(item));
}

if (failures.length) {
  console.error("Training data tests failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log("Training data tests passed.");
