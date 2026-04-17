# Gemma Locale Routing Plan

**Status:** Implemented · **Owner:** Codex · **Date:** 2026-04-17

## Implementation note

Route A is now implemented:

- Inference schema is `asper-halo.inference.v2`.
- User-facing prose fields are `explanation`, `recommended_action`, and `limitations`.
- `output_locale` is required and supports `en` and `zh-Hant`.
- Web `/analyze` and `/benchmark` payloads route locale into Gemma prompts.
- Fallback, fixture mock, rule mock, training JSONL, few-shot retrieval, and Android dev-engine data classes use the v2 field names.

## Problem

The web UI supports `en` and `zh-Hant` (switchable in Settings drawer). Today the
Gemma prompt is hard-coded to produce `explanation_zh`, `recommended_action_zh`,
`limitations_zh` — so English UI still shows Chinese model output. The UI already
attaches `locale` to `/analyze` requests; the bridge currently ignores it.

Goal: have Gemma's text output match the requested `locale`.

## Current surface

| File | Role |
|---|---|
| [shared/inference-contract.mjs](../shared/inference-contract.mjs) | Schema (required fields: `*_zh`), `safetyActions` (zh-Hant only), `createFallbackResult`, `fixtureResults` (zh strings), `buildRuleMockResult` |
| [shared/gemma-risk-prompt.mjs](../shared/gemma-risk-prompt.mjs) | `gemmaRiskSystemPrompt` + `buildGemmaRiskUserPrompt({ scene, quality, shape, hasImage, sourceType, renderStyle, fewShotExamples })` |
| [tools/dev-server.mjs](../tools/dev-server.mjs) | Reads payload, calls `buildGemmaRiskUserPrompt(...)`, POSTs to llama-server |
| [web/src/app.js](../web/src/app.js) | Already sends `locale: getLocale()` in `runDevServerInference` payload |
| [android/.../engine/](../android/app/src/main/java/com/asperhalo/halosim/engine/) | Mock engines — will need same field names when wired |
| [tests/schema.test.mjs](../tests/schema.test.mjs), [tests/fixture-manifest.test.mjs](../tests/fixture-manifest.test.mjs) | Assert current `_zh` fields |

## Two routes

### Route A — Locale-agnostic schema (RECOMMENDED)

Rename fields. Add `output_locale` so clients know what language they got back.

**Schema changes** (`shared/inference-contract.mjs`):

```diff
 required: [
   "risk_level", "suspected_pattern", "confidence", "visible_evidence",
-  "explanation_zh", "recommended_action_zh", "limitations_zh",
+  "explanation", "recommended_action", "limitations", "output_locale",
   "model_id", "latency_ms"
 ],
 properties: {
   ...
-  explanation_zh: { type: "string", minLength: 1 },
-  recommended_action_zh: { type: "string", minLength: 1 },
-  limitations_zh: { type: "string", minLength: 1 },
+  explanation: { type: "string", minLength: 1 },
+  recommended_action: { type: "string", minLength: 1 },
+  limitations: { type: "string", minLength: 1 },
+  output_locale: { enum: ["en", "zh-Hant"] },
   ...
 }
```

**`safetyActions`** becomes `{ "en": { ... }, "zh-Hant": { ... } }`.

**Prompt builder** takes `locale`:

```js
export function buildGemmaRiskUserPrompt({ locale = "en", /* ... */ }) {
  const languageInstruction = locale === "zh-Hant"
    ? "Respond in Traditional Chinese (zh-Hant)."
    : "Respond in English.";

  return `
Analyze the ${hasImage ? "attached image" : "simulated scene metadata"} ...

${languageInstruction}

Return JSON only with exactly these fields:
{
  "risk_level": "...",
  ...
  "explanation": "Explanation grounded in visible cues only, in the requested language.",
  "recommended_action": "High-level safety action in the requested language.",
  "limitations": "Limitation statement that this is a training demo, in the requested language.",
  "output_locale": "${locale}",
  ...
}
  `;
}
```

Keep system prompt in English (reasoning), only change output-language instruction.

**dev-server** threads it through:

```diff
 text: buildGemmaRiskUserPrompt({
+  locale: payload.locale === "zh-Hant" ? "zh-Hant" : "en",
   scene: payload.scene ?? payload.selected_sample,
   ...
 })
```

**Fixtures** now have two flavors. Simplest: keep one set with English content, leave
`zh-Hant` variants as a TODO (they only matter when Gemma is unavailable). Or build
`fixtureResults = { en: {...}, "zh-Hant": {...} }` and pick by locale in
`buildRuleMockResult({ locale })` / route handler.

**Fallbacks** (`createFallbackResult`, web `fallback.*` i18n keys) must accept
`locale` so the strings match.

**Web client** reads the new fields:

```diff
- els.explanationText.textContent = result.explanation_zh;
+ els.explanationText.textContent = result.explanation;
- els.actionText.textContent = result.recommended_action_zh;
+ els.actionText.textContent = result.recommended_action;
- els.disclaimerText.textContent = result.limitations_zh || t("result.disclaimer.default");
+ els.disclaimerText.textContent = result.limitations || t("result.disclaimer.default");
```

Remove `els.aiOutputNote` (no longer needed).

**Tests & fixtures:**
- `tests/schema.test.mjs` — swap field names; add `output_locale` enum check
- `tests/fixture-manifest.test.mjs` — update expected field names if asserted
- `tests/training-data.test.mjs` / `tests/few-shot-retrieval.test.mjs` — check for `_zh` references
- `tests/fixtures/few-shot-index.json` (if any) — may contain stale field names

**Bump `schemaVersion`** from `asper-halo.inference.v1` to `asper-halo.inference.v2`.

**Android:** `LiteRtGemmaEngine` data classes (when implemented) should mirror the new
field names from day one so the shared schema is portable.

**Effort:** ~1 day incl. tests & Gemma re-benchmark.

---

### Route B — Keep `_zh` field names, fill with locale-appropriate text

Minimal diff. Only change is: prompt now says "respond in the requested language"
and `output_locale` is an added required field. The field names `explanation_zh`
etc. still carry the content but are no longer guaranteed to be Chinese.

**Pros:** 1-hour change, no schema version bump, no client refactor.
**Cons:** Field name lies about content. Confusing for Android / any downstream
consumer. Leaks tech debt.

Do NOT take route B unless the schedule is in real trouble.

---

## Acceptance criteria

1. `POST /analyze` with `{ locale: "en", ... }` returns a JSON object whose
   `explanation` / `recommended_action` / `limitations` are in English prose.
2. Same request with `locale: "zh-Hant"` returns Traditional Chinese.
3. Schema version is bumped; `npm test` passes.
4. `npm run benchmark:fixtures` passes both positive fixtures (must not predict
   `CLEAR`) under both locales.
5. Fallback (Gemma down) returns text in the requested locale.
6. Web UI: switching language toggle triggers next analysis in that language; the
   existing `ai-note` italic hint is removed.

## Non-goals

- Adding locales beyond `en` and `zh-Hant` (future; keep the structure general).
- Translating `risk_level` / `suspected_pattern` / `visible_evidence` enum codes —
  they stay as fixed machine strings; only user-facing prose localizes.
- Model fine-tuning.

## Handoff notes

- Web UI already sends `locale` in the payload. That code path is live; just wire
  it to the prompt builder.
- When testing manually: `llama-server` endpoint is stateless, so `temperature: 0`
  + single-turn request means a locale flip should produce determinstic English vs
  Chinese for the same fixture image.
- Keep prompt safety language unchanged in both locales: "stop, do not touch, keep
  distance, mark location, notify trained personnel."
