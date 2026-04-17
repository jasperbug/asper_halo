# ASPER HALO Local Simulator

**English** · [繁體中文](./README.zh-Hant.md)

ASPER HALO is a local-first training demo for evaluating suspicious-object risk from a single phone image. This repo starts with a runnable Web/PWA simulator and an Android scaffold that share the same Gemma-style JSON contract.

## Run the Web/PWA Simulator

Start the local Gemma 4 server in one terminal:

```sh
npm run gemma
```

Start the simulator bridge/UI in another terminal:

```sh
npm run dev
```

Open `http://127.0.0.1:5173`.

The Web simulator supports:

- camera capture or image upload
- abstract training scene fixtures
- `fixture`, `rule_mock`, and `dev_server` inference modes
- `dev_server` calls local Gemma 4 E4B through `http://127.0.0.1:5173/analyze`
- schema validation with safe fallback to `UNCERTAIN`
- demo report generation

### UI layout

The simulator is mobile-first (Pixel 8 sized phone frame on desktop, max 412×915):

- **Capture view** — dark full-screen viewfinder with center shutter, upload/samples side buttons, and an inference-mode chip + gear icon at the top.
- **Result view** — light layout with a risk-coded color band (green/amber/orange/red for `CLEAR`/`UNCERTAIN`/`SUSPECT`/`HIGH_RISK`), a confidence ring, evidence chips, recommended-action card, and AI explanation. No overlays or bounding boxes — the model returns text only.
- **Drawers (bottom sheets)** — developer options (inference mode / dev endpoint / rule_mock inputs / invalid-JSON injector / fixture benchmark), training samples, and the demo report JSON are all kept out of the main flow and opened on demand.

Tap the shutter to analyze. The view auto-transitions to the result page on success or schema fallback.

## Validate the Contract

```sh
npm test
```

## Run Fixture Benchmark

With `npm run gemma` and `npm run dev` running:

```sh
npm run benchmark:fixtures
```

The benchmark uses `tests/fixtures/manifest.json`. Positive landmine-like render fixtures must not be predicted as `CLEAR`.

See [`docs/model-benchmark-summary.md`](./docs/model-benchmark-summary.md) for the current lightweight benchmark summary.

## Android Scaffold

The `android/` folder contains a Kotlin + Compose + CameraX scaffold with the same engine layers:

- `MockGemmaEngine`
- `DevServerGemmaEngine`
- `LiteRtGemmaEngine`

This machine currently still needs a JDK and Android SDK before the Android project can build. See `docs/android-emulator-setup.md`.

## Safety Boundary

This is a training and hackathon demo environment. It does not identify real explosive hazards, replace professional clearance workflows, or provide construction, disposal, or handling instructions. All safety copy is intentionally high level.

## Current Model

The real local model path is Gemma 4 E4B GGUF through `llama-server`:

- model: `ggml-org/gemma-4-E4B-it-GGUF:Q4_K_M`
- local endpoint: `http://127.0.0.1:8080/v1/chat/completions`
- simulator bridge: `http://127.0.0.1:5173/analyze`
- reasoning: disabled, so the bridge receives JSON in `message.content`
- media path: `/tmp/asper-halo-media`, so uploaded images are passed to Gemma as local `file://` media instead of fragile data URLs

If Gemma is unavailable, returns malformed JSON, or receives an image too small for the vision preprocessor, the bridge falls back to the conservative prototype model and labels the result accordingly.
