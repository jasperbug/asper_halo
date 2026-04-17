import {
  buildRuleMockResult,
  createFallbackResult,
  fixtureResultsByLocale,
  schemaVersion,
  normalizeInferenceResult,
  validateInferenceResult
} from "../shared/inference-contract.mjs";

const failures = [];

function check(name, condition, detail = "") {
  if (!condition) failures.push(`${name}${detail ? `: ${detail}` : ""}`);
}

check("schema version bumped", schemaVersion === "asper-halo.inference.v2");

for (const [locale, fixtures] of Object.entries(fixtureResultsByLocale)) {
  for (const [name, result] of Object.entries(fixtures)) {
    const validation = validateInferenceResult(result);
    check(`fixture ${locale}/${name} validates`, validation.ok, validation.errors.join(", "));
    check(`fixture ${locale}/${name} output_locale`, result.output_locale === locale);
  }
}

const fallback = createFallbackResult("test fallback", 12.4, "en");
check("fallback validates", validateInferenceResult(fallback).ok);
check("fallback is uncertain", fallback.risk_level === "UNCERTAIN");
check("fallback latency rounds", fallback.latency_ms === 12);
check("fallback locale", fallback.output_locale === "en");

const zhFallback = createFallbackResult("測試 fallback", 1, "zh-Hant");
check("zh fallback validates", validateInferenceResult(zhFallback).ok);
check("zh fallback locale", zhFallback.output_locale === "zh-Hant");

const malformed = normalizeInferenceResult({ risk_level: "SAFE" }, 99, "en");
check("malformed normalizes to uncertain", malformed.risk_level === "UNCERTAIN");
check("malformed keeps latency", malformed.latency_ms === 99);
check("malformed fallback validates", validateInferenceResult(malformed).ok);
check("malformed fallback locale", malformed.output_locale === "en");

const legacy = normalizeInferenceResult({
  risk_level: "UNCERTAIN",
  suspected_pattern: "unknown",
  confidence: 0.4,
  visible_evidence: ["context"],
  explanation_zh: "舊欄位",
  recommended_action_zh: "舊建議",
  limitations_zh: "舊限制",
  model_id: "legacy",
  latency_ms: 1
}, 1, "zh-Hant");
check("legacy migrates to v2", validateInferenceResult(legacy).ok);
check("legacy gets locale", legacy.output_locale === "zh-Hant");
check("legacy removes zh field", !("explanation_zh" in legacy));

const ruleHighRisk = buildRuleMockResult({ shape: "polymer_disc_like", quality: "good", locale: "en" });
check("rule mock high risk", ruleHighRisk.risk_level === "HIGH_RISK");

const rulePoor = buildRuleMockResult({ shape: "polymer_disc_like", quality: "poor", locale: "zh-Hant" });
check("poor quality is uncertain", rulePoor.risk_level === "UNCERTAIN");
check("rule mock locale", rulePoor.output_locale === "zh-Hant");

if (failures.length) {
  console.error("Schema contract tests failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log("Schema contract tests passed.");
