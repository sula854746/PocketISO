# Anux APK – Extracted Contents

This is **not** the original Java/Kotlin source code.  
APKs only contain **compiled** bytecode + assets.

## What is included

### UI (readable source)
- `assets/index.html` – WebView UI layout & styles
- `assets/app.js` – All frontend logic (keyboard, mouse, boot buttons, log viewer, settings)

The app is a **WebView shell** that talks to native code through a JavaScript bridge named `Anux`.

### Native / QEMU
- The heavy lifting is done by **QEMU** (x86 and ARM builds) packaged as `.so` libraries.
- BIOS / firmware files live under `assets/qemu/` inside the original APK.

### Java side (compiled only)
- Package: `com.anux.app`
- Main class: `com.anux.app.MainActivity`
- `classes.dex` is only ~26 KB – most logic is in native code + the JS UI.
- Strings extracted from the DEX are in `java-info/dex-strings.txt`

## How the app works (high level)

1. Android `MainActivity` loads `assets/index.html` in a WebView.
2. User picks ISO / disk / RAM settings in the JS UI.
3. JS calls native methods via `Anux.*` (pick ISO, create disk, boot, etc.).
4. Native code launches QEMU with the chosen parameters.
5. Display is shown via a canvas / framebuffer bridge; keyboard & mouse events are sent as QEMU input events.

## Limitations

- Full Java source cannot be recovered perfectly from a release APK.
- To get closer to Java source you would need a decompiler (jadx / apktool) on a desktop machine.
- Native `.so` files are closed-source binaries (QEMU + supporting libraries).

