# ASPER HALO Model Benchmark Summary

Last updated: 2026-04-17

This document summarizes the current lightweight benchmark status for the
ASPER HALO Gemma-based landmine-risk training simulator.

## Current Model Path

- Primary model path: local Gemma 4 E4B through `llama-server`
- Runtime model id: `gemma-4-e4b-local`
- Local server: `http://127.0.0.1:8080`
- App bridge: `http://127.0.0.1:5173/analyze`
- Inference schema: `asper-halo.inference.v2`
- Supported output locales: `en`, `zh-Hant`

The app bridge is responsible for image preparation, prompt construction,
schema validation, locale routing, and conservative fallback behavior.

## What Was Tested

The current benchmark is an MVP fixture/smoke benchmark, not a final academic
or field-performance benchmark.

It checks that:

- Positive landmine-like fixtures are not predicted as `CLEAR`.
- Hard-negative fixtures can be `CLEAR` or `UNCERTAIN`.
- Low-quality or ambiguous cases remain conservative.
- Gemma output matches the v2 JSON schema.
- English and Traditional Chinese locale routing both work.
- Fallback output follows the requested locale.

## Latest Local Results

| Check | Result |
| --- | --- |
| Unit/schema tests | Passed |
| English fixture benchmark | 12 / 12 passed, 0 failed |
| Traditional Chinese fixture benchmark | 12 / 12 passed, 0 failed |
| Fallback locale smoke test | Passed |
| Schema version | `asper-halo.inference.v2` |

Latest fixture risk distribution:

| Locale | Risk distribution | Model ids observed |
| --- | --- | --- |
| `en` | `SUSPECT`: 11, `CLEAR`: 1 | `gemma-4-e4b-local`: 12 |
| `zh-Hant` | `SUSPECT`: 10, `UNCERTAIN`: 1, `CLEAR`: 1 | `gemma-4-e4b-local`: 11, raw GGUF model id: 1 |

The raw GGUF model id in one `zh-Hant` result still came from the real Gemma
path and did not indicate fallback.

## Reproduction Commands

Start Gemma in one terminal:

```bash
npm run gemma
```

Start the app bridge in another terminal:

```bash
npm run dev
```

Run tests:

```bash
npm test
```

Run the English fixture benchmark:

```bash
ASPER_HALO_BENCHMARK_LOCALE=en npm run benchmark:fixtures
```

Run the Traditional Chinese fixture benchmark:

```bash
ASPER_HALO_BENCHMARK_LOCALE=zh-Hant npm run benchmark:fixtures
```

## Current Limitations

- The benchmark set is still small.
- Results should not be interpreted as real demining performance.
- The current evaluation prioritizes avoiding false `CLEAR` results on
  landmine-like positives.
- The system is a safety-training and model-development demo only.
- Final model quality still requires a larger labeled dataset with positives,
  hard negatives, low-quality images, and synthetic renders.

## Next Benchmark Upgrade

The next useful benchmark target is a 50-200 image evaluation set with:

- Positive landmine-like images and renders.
- Hard negatives such as caps, lids, toy parts, camera lens caps, and outdoor
  plastic debris.
- Low-quality examples with blur, occlusion, poor lighting, and distance.
- Per-locale checks for `en` and `zh-Hant`.

Recommended metrics:

- False CLEAR rate.
- Positive non-CLEAR rate.
- Schema validity rate.
- Locale compliance rate.
- Fallback rate.
