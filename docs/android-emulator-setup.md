# Android Emulator Setup

This Mac can run the Android simulator path, but the required Android toolchain is not installed yet.

## Required Tools

- JDK 17 or newer
- Android Studio or Android command-line tools
- Android SDK Platform 35 or newer
- Android SDK Build Tools
- Android Emulator
- ARM64 system image

## Suggested Manual Setup

1. Install Android Studio.
2. Open Android Studio once and install the recommended SDK packages.
3. Create an ARM64 virtual device, such as Pixel 8 or newer.
4. Confirm the tools are visible:

```sh
java -version
adb version
emulator -version
```

## Build Later

After the toolchain is installed:

```sh
cd android
gradle :app:assembleDebug
```

If you open the folder in Android Studio, it can also create a Gradle wrapper for the project. The current Android scaffold uses mock inference first. It is intended to validate camera permissions, image selection, UI layout, offline flow, and the shared JSON result contract before the LiteRT-LM engine is wired in.
