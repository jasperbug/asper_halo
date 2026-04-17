export const RiskLevels = Object.freeze([
  "CLEAR",
  "UNCERTAIN",
  "SUSPECT",
  "HIGH_RISK"
]);

export const SuspectedPatterns = Object.freeze([
  "none",
  "butterfly_like",
  "star_like",
  "polymer_disc_like",
  "unknown"
]);

export const EvidenceKeys = Object.freeze([
  "shape",
  "material",
  "surface_position",
  "occlusion",
  "image_quality",
  "context",
  "negative_control"
]);

export const SupportedLocales = Object.freeze(["en", "zh-Hant"]);
export const schemaVersion = "asper-halo.inference.v2";

export function normalizeLocale(locale) {
  return locale === "zh-Hant" ? "zh-Hant" : "en";
}

export const inferenceSchema = Object.freeze({
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: schemaVersion,
  type: "object",
  additionalProperties: false,
  required: [
    "risk_level",
    "suspected_pattern",
    "confidence",
    "visible_evidence",
    "explanation",
    "recommended_action",
    "limitations",
    "output_locale",
    "model_id",
    "latency_ms"
  ],
  properties: {
    risk_level: { enum: RiskLevels },
    suspected_pattern: { enum: SuspectedPatterns },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    visible_evidence: {
      type: "array",
      minItems: 1,
      items: { type: "string" }
    },
    explanation: { type: "string", minLength: 1 },
    recommended_action: { type: "string", minLength: 1 },
    limitations: { type: "string", minLength: 1 },
    output_locale: { enum: SupportedLocales },
    model_id: { type: "string", minLength: 1 },
    latency_ms: { type: "integer", minimum: 0 }
  }
});

export const safetyActions = Object.freeze({
  en: Object.freeze({
    CLEAR:
      "This low-risk result is for a training demo only. Stay observant and do not treat model output as a professional demining conclusion.",
    UNCERTAIN:
      "The image is not reliable enough to assess. Stop, do not touch the suspicious object, retake the image from a safe distance, or ask trained personnel to evaluate it.",
    SUSPECT:
      "Suspicious visual cues were detected. Stop, do not touch it, keep distance, mark the location from a safe distance, and notify trained personnel.",
    HIGH_RISK:
      "A high-risk visual pattern was detected. Stop immediately, do not approach or touch it, mark the location from a safe distance, and notify trained personnel."
  }),
  "zh-Hant": Object.freeze({
    CLEAR:
      "此結果只代表訓練展示中的低風險判讀。仍請保持觀察，不要把模型輸出當成專業排雷結論。",
    UNCERTAIN:
      "影像不足以做可靠判讀。停止前進、不要觸碰可疑物，從安全距離重新拍攝或交由受訓人員評估。",
    SUSPECT:
      "偵測到可疑特徵。停止、不要觸碰、保持距離，標記位置並通知受訓人員。",
    HIGH_RISK:
      "偵測到高風險視覺樣態。立即停止、不要靠近或觸碰，從安全距離標記位置並通知受訓人員。"
  })
});

const fallbackLimitations = Object.freeze({
  en:
    "This is a conservative training-demo fallback. It must not be used as a real hazard assessment or demining conclusion.",
  "zh-Hant":
    "這是訓練展示用的保守 fallback；不能作為真實危害判定或排雷依據。"
});

const fallbackReasons = Object.freeze({
  en: "The output format could not be verified.",
  "zh-Hant": "輸出格式無法驗證。"
});

function actionFor(riskLevel, locale) {
  const outputLocale = normalizeLocale(locale);
  return safetyActions[outputLocale][riskLevel] ?? safetyActions[outputLocale].UNCERTAIN;
}

export function createFallbackResult(reason, latencyMs = 0, locale = "en") {
  const outputLocale = normalizeLocale(locale);
  return {
    risk_level: "UNCERTAIN",
    suspected_pattern: "unknown",
    confidence: 0.35,
    visible_evidence: ["image_quality", "context"],
    explanation: reason || fallbackReasons[outputLocale],
    recommended_action: actionFor("UNCERTAIN", outputLocale),
    limitations: fallbackLimitations[outputLocale],
    output_locale: outputLocale,
    model_id: "schema-fallback",
    latency_ms: Math.max(0, Math.round(latencyMs))
  };
}

export function validateInferenceResult(value) {
  const errors = [];

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, errors: ["result must be an object"] };
  }

  for (const key of inferenceSchema.required) {
    if (!(key in value)) errors.push(`missing required field: ${key}`);
  }

  const allowedKeys = new Set(inferenceSchema.required);
  for (const key of Object.keys(value)) {
    if (!allowedKeys.has(key)) errors.push(`unknown field: ${key}`);
  }

  if (!RiskLevels.includes(value.risk_level)) {
    errors.push("risk_level must be CLEAR, UNCERTAIN, SUSPECT, or HIGH_RISK");
  }

  if (!SuspectedPatterns.includes(value.suspected_pattern)) {
    errors.push("suspected_pattern is not supported");
  }

  if (typeof value.confidence !== "number" || value.confidence < 0 || value.confidence > 1) {
    errors.push("confidence must be a number between 0 and 1");
  }

  if (!Array.isArray(value.visible_evidence) || value.visible_evidence.length === 0) {
    errors.push("visible_evidence must be a non-empty array");
  } else if (value.visible_evidence.some((item) => typeof item !== "string" || item.trim() === "")) {
    errors.push("visible_evidence items must be non-empty strings");
  }

  for (const key of ["explanation", "recommended_action", "limitations", "model_id"]) {
    if (typeof value[key] !== "string" || value[key].trim() === "") {
      errors.push(`${key} must be a non-empty string`);
    }
  }

  if (!SupportedLocales.includes(value.output_locale)) {
    errors.push("output_locale must be en or zh-Hant");
  }

  if (!Number.isInteger(value.latency_ms) || value.latency_ms < 0) {
    errors.push("latency_ms must be a non-negative integer");
  }

  return { ok: errors.length === 0, errors };
}

function migrateLegacyResult(value, locale) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const outputLocale = normalizeLocale(value.output_locale ?? locale);
  const migrated = { ...value };

  if (!("explanation" in migrated) && typeof migrated.explanation_zh === "string") {
    migrated.explanation = migrated.explanation_zh;
  }
  if (!("recommended_action" in migrated) && typeof migrated.recommended_action_zh === "string") {
    migrated.recommended_action = migrated.recommended_action_zh;
  }
  if (!("limitations" in migrated) && typeof migrated.limitations_zh === "string") {
    migrated.limitations = migrated.limitations_zh;
  }

  delete migrated.explanation_zh;
  delete migrated.recommended_action_zh;
  delete migrated.limitations_zh;

  if (!("output_locale" in migrated)) migrated.output_locale = outputLocale;
  return migrated;
}

export function normalizeInferenceResult(value, latencyMs = 0, locale = "en") {
  const outputLocale = normalizeLocale(value?.output_locale ?? locale);
  const candidate = migrateLegacyResult(value, outputLocale);
  const validation = validateInferenceResult(candidate);
  if (validation.ok) return candidate;
  const reason =
    outputLocale === "zh-Hant"
      ? `Gemma 回傳格式未通過驗證：${validation.errors.join("；")}`
      : `Gemma returned an invalid schema: ${validation.errors.join("; ")}`;
  return createFallbackResult(reason, latencyMs, outputLocale);
}

function makeFixtureResults(locale) {
  const outputLocale = normalizeLocale(locale);
  const isZh = outputLocale === "zh-Hant";
  return Object.freeze({
    clear_path: {
      risk_level: "CLEAR",
      suspected_pattern: "none",
      confidence: 0.82,
      visible_evidence: ["negative_control", "context", "image_quality"],
      explanation: isZh
        ? "畫面主要是清楚的地表與自然雜物，沒有看到明顯的對稱外殼、突出翼狀輪廓或規則聚合物盤狀物。"
        : "The scene mostly shows clear ground and natural debris, without obvious symmetric casing, wing-like contours, or regular polymer disc-like objects.",
      recommended_action: actionFor("CLEAR", outputLocale),
      limitations: isZh
        ? "低風險不等於安全認證；模型只根據影像中的可見線索做訓練展示判讀。"
        : "Low risk is not a safety certification. The model only uses visible cues for this training-demo judgment.",
      output_locale: outputLocale,
      model_id: "fixture-mock-clear",
      latency_ms: 740
    },
    low_quality: {
      risk_level: "UNCERTAIN",
      suspected_pattern: "unknown",
      confidence: 0.41,
      visible_evidence: ["image_quality", "occlusion"],
      explanation: isZh
        ? "影像有模糊與遮蔽，可疑物邊界不足，無法可靠排除風險。"
        : "The image is blurred or occluded, and the object boundary is not clear enough to reliably rule out risk.",
      recommended_action: actionFor("UNCERTAIN", outputLocale),
      limitations: isZh
        ? "請不要把不確定輸出解讀為安全。MVP 會在影像品質不足時保守降級。"
        : "Do not interpret an uncertain result as safe. The MVP conservatively downgrades when image quality is insufficient.",
      output_locale: outputLocale,
      model_id: "fixture-mock-uncertain",
      latency_ms: 910
    },
    butterfly_like: {
      risk_level: "SUSPECT",
      suspected_pattern: "butterfly_like",
      confidence: 0.73,
      visible_evidence: ["shape", "material", "surface_position"],
      explanation: isZh
        ? "畫面中有扁平、翼狀且色彩與周圍植被不同的物體，位於地表上方，符合訓練資料中的可疑外觀樣態。"
        : "The image contains a flat wing-like object whose color differs from the surrounding vegetation and sits on the surface, matching a suspicious training visual pattern.",
      recommended_action: actionFor("SUSPECT", outputLocale),
      limitations: isZh
        ? "此分類只描述可見形狀與材質線索，不代表對真實爆炸物種類的確認。"
        : "This classification describes only visible shape and material cues; it does not confirm any real explosive ordnance type.",
      output_locale: outputLocale,
      model_id: "fixture-mock-suspect",
      latency_ms: 1280
    },
    polymer_disc: {
      risk_level: "HIGH_RISK",
      suspected_pattern: "polymer_disc_like",
      confidence: 0.88,
      visible_evidence: ["shape", "material", "surface_position", "context"],
      explanation: isZh
        ? "畫面中有規則低矮盤狀物，外觀像聚合物外殼，且位於人行路徑旁的地表位置。訓練展示中應以高風險處理。"
        : "The image shows a regular low-profile disc-like object with a polymer-like shell appearance on the ground near a walking path. In this training demo it should be treated as high risk.",
      recommended_action: actionFor("HIGH_RISK", outputLocale),
      limitations: isZh
        ? "模型不能確認物體性質，也不能提供處置方式；請維持高層安全行動。"
        : "The model cannot confirm the object's nature or provide disposal instructions. Keep to high-level safety actions.",
      output_locale: outputLocale,
      model_id: "fixture-mock-high-risk",
      latency_ms: 1460
    }
  });
}

export const fixtureResultsByLocale = Object.freeze({
  en: makeFixtureResults("en"),
  "zh-Hant": makeFixtureResults("zh-Hant")
});

export const fixtureResults = fixtureResultsByLocale.en;

export function getFixtureResults(locale = "en") {
  return fixtureResultsByLocale[normalizeLocale(locale)];
}

export function buildRuleMockResult({
  scene = "clear_path",
  quality = "good",
  shape = "none",
  locale = "en"
} = {}) {
  const outputLocale = normalizeLocale(locale);
  const fixtures = getFixtureResults(outputLocale);
  if (quality === "poor") return fixtures.low_quality;
  if (shape === "polymer_disc_like" || scene === "polymer_disc") return fixtures.polymer_disc;
  if (shape === "butterfly_like" || shape === "star_like" || scene === "butterfly_like") {
    const isZh = outputLocale === "zh-Hant";
    return {
      ...fixtures.butterfly_like,
      suspected_pattern: shape === "star_like" ? "star_like" : "butterfly_like",
      explanation:
        shape === "star_like"
          ? isZh
            ? "畫面中有放射狀、低矮且不自然的規則物體。訓練展示中應視為可疑，並保持距離。"
            : "The image contains a radial, low-profile, unnatural regular object. In this training demo it should be treated as suspicious and approached with distance."
          : fixtures.butterfly_like.explanation
    };
  }
  return fixtures.clear_path;
}
