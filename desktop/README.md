# Evergreen School System — Windows Desktop App

This packages the offline-first web app as a native **Windows desktop application**
using Electron. The app stores all data locally (IndexedDB) and works fully offline,
syncing to the WordPress online dashboard when configured.

## Requirements

- Node.js 18+
- Windows 10/11 (for building the installer), or any OS to develop
- The client web app builds to `client/dist/` (run `npm run build -w client` first or use the scripts below)

## Develop

From the **repository root**:

```bash
npm install                 # installs client + server (not desktop deps)
cd desktop && npm install   # install Electron + electron-builder
cd ..
npm run desktop:dev         # starts Vite dev server + Electron window
```

This launches the Vite dev server on `http://localhost:5173` and opens the Electron
window pointed at it, with hot reload.

## Build the Windows installer

```bash
cd desktop
npm run dist            # produces dist-electron/Evergreen-School-System-Setup-1.0.0.exe
# or a single portable .exe:
npm run dist:portable
```

The installer creates Start Menu and Desktop shortcuts and is ready to distribute to
school machines. No internet connection is required to run the app day to day.

> **Icon:** drop a `build/icon.ico` (256×256+) in `desktop/build/` before building to
> brand the executable. electron-builder will use it automatically.

## How sync works from the desktop app

1. The admin opens the app (offline login: `admin@school.edu` / `admin123`).
2. In **Settings → Online dashboard**, they enter their WordPress site base URL
   (e.g. `https://school.example.com/wp-json/egs/v1`) and the secret site key from
   **WordPress → EGS → Settings**.
3. Every change is saved locally first, then queued and pushed to WordPress
   automatically when online (or on demand with **Sync now**).

Data is reconciled bidirectionally: the desktop app pulls server-side changes on each
sync, so multiple devices stay in step.
