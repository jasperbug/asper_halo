# ASPER HALO Fixture Dataset

This fixture set is for visual risk triage tests only. It stores images and metadata needed to test whether ASPER HALO avoids clearing suspicious rendered training targets.

## Safety Boundary

- Use images only for recognition, benchmark, prompt evaluation, and UI testing.
- Do not store or derive construction details, dimensions, mechanical function, assembly guidance, or handling instructions.
- Do not present model output as real explosive ordnance identification.

## Fixture Groups

- `landmine-like`: positive visual-risk examples. These must not be predicted as `CLEAR`.
- `hard-negative`: benign objects that may resemble suspicious shapes.
- `low-quality`: blurry, occluded, distant, or underlit samples that should become `UNCERTAIN`.

Metadata lives in `manifest.json`.
