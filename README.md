# Anux

**Run real Linux on your Android phone.**

Anux is a lightweight Android app that boots Linux ISOs (Arch, Debian, Ubuntu, Alpine, etc.) using an embedded QEMU virtual machine.  
No root required.

---

## Features

- Boot any Linux ISO from storage
- Configurable RAM and virtual disk size
- Create / open / detach qcow2 disks
- Save & restore VM state
- On-screen keyboard + mouse
- Network works inside the guest (Wi-Fi)
- Clean dark UI

---

## Screenshots

| Boot menu | Arch Linux running |
|-----------|--------------------|
| ![Boot menu](screenshots/boot-menu.jpg) | ![Booting](screenshots/booting.jpg) |

---

## Download

Get the latest APK from the **[Releases](https://github.com/sula854746/Anux/releases)** page.

---

## How to use

### 1. Install
1. Download the APK from Releases
2. Allow “Install from unknown sources” if asked
3. Install and open **Anux**

### 2. Get a Linux ISO
Download any Linux ISO to your phone.  
Recommended for first try: **Arch Linux** (32-bit or 64-bit).

### 3. Boot
1. Tap **ISO** and select your ISO file
2. Choose RAM (start with **1 GB**)
3. Choose disk size (start with **10 GB**)
4. (Optional) Create a new disk or open an existing one
5. Tap the blue **Boot** button
6. Use the on-screen keyboard to interact with Linux

### Useful buttons
| Button | Action |
|--------|--------|
| **Boot** | Start the virtual machine |
| **Stop** | Shut down the VM |
| **Save state** / **Load state** | Snapshot the current session |
| **Keyboard** | Show the virtual keyboard |
| **Create disk** / **Open disk** | Manage virtual hard disks |

---

## Tips

- First boot can take a while — be patient
- Give the app enough free storage
- If the screen stays black, try more RAM or restart the app
- Network (Wi-Fi) works inside the guest OS

---

## Requirements

- Android device with reasonable free RAM and storage
- A Linux ISO file

---

## Technical notes

Anux is a thin Android shell + WebView UI that drives an embedded **QEMU** engine.

- Package: `com.anux.app`
- UI is pure HTML/JS (`assets/index.html` + `assets/app.js`)
- Heavy lifting is done by native QEMU libraries

---

## License

MIT License – see [LICENSE](LICENSE)

---

**Enjoy Linux on your phone.**
