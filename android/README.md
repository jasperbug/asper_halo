# ASPER HALO Android Scaffold

This folder is the native Android track for the simulator plan.

It is intentionally wired to `MockGemmaEngine` first so camera permissions, capture flow, Compose layout, and the shared inference contract can be validated before Gemma 4 LiteRT-LM integration.

## Engine Layers

- `MockGemmaEngine`: deterministic local demo output.
- `DevServerGemmaEngine`: posts image metadata to a local development endpoint.
- `LiteRtGemmaEngine`: placeholder for Gemma 4 E4B LiteRT-LM.

## Build Status

This Mac currently has no Java runtime, Android SDK, `adb`, `emulator`, or Gradle installed. Install the Android toolchain before building. See `../docs/android-emulator-setup.md`.
