# ASPER HALO Training Records

This folder contains generated training and evaluation records derived from the fixture manifest.

## Files

- `asper-halo-sft.jsonl`: multimodal instruction records. Each line includes one image path, system/user messages, and the target JSON assistant response.
- `asper-halo-eval.jsonl`: evaluation records with expected and prohibited risk labels.
- `few-shot-index.json`: retrieval-friendly examples for prompt-time few-shot injection.

## Regenerate

```sh
npm run prepare:fixtures
npm run build:training
npm test
```

## Safety Boundary

These records are for visual risk triage training only. They must not include construction details, dimensions, mechanism descriptions, assembly guidance, handling instructions, or disposal guidance.
