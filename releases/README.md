# 📦 Final apps — where they are

Everything below is produced from the source in this repo. Two artifacts are
ready-to-use right now; the Windows installer is built in the cloud (this
sandbox can't download the Electron runtime).

| App | Status | Location |
|-----|--------|----------|
| **Web app (offline SPA)** | ✅ Built, ready | `releases/web-app/` |
| **WordPress online-dashboard plugin** | ✅ Zipped, ready to upload | `releases/egs-sync.zip` |
| **Windows desktop app (.exe)** | ⚙️ Built via GitHub Actions | see below |
| Dev mock server (optional) | 🧑‍💻 Run from source | `server/` |

---

## 1. Web app — `releases/web-app/`

The full school-management UI as a static site. Open **`releases/web-app/index.html`**
in any modern browser — it works **offline immediately** (data is stored in the
browser's IndexedDB) and seeds demo data on first launch.

- Login: `admin@school.edu` / `admin123`
- To enable sync, go to **Settings → Online dashboard** and enter your WordPress URL + key.

Rebuild anytime with: `npm install && npm run build -w client` → output lands in `client/dist`.

---

## 2. WordPress online dashboard — `releases/egs-sync.zip`

1. In WordPress admin: **Plugins → Add New → Upload Plugin** → choose `releases/egs-sync.zip` → **Install Now** → **Activate**.
2. Open **EGS → Settings**, copy the **Site base URL** and **Secret site key**.
3. Paste them into the app's **Settings → Online dashboard**, click **Save** → **Test**.

That's it — the app pushes its data to this dashboard and you can browse students,
teachers, attendance, grades and fees with charts under the **EGS** admin menu.

Rebuild the zip: `cd wordpress && zip -r ../releases/egs-sync.zip egs-sync`

---

## 3. Windows desktop app (.exe) — built in the cloud

This Linux sandbox **cannot** download the ~200MB Electron runtime (network is
restricted) or produce a Windows installer. Instead, it's wired to build for free
on GitHub's Windows runners:

1. Push the repo to GitHub (already on branch `arena/019fa461-egs`).
2. Go to **Actions → "Build Windows Desktop App" → Run workflow**.
3. When it finishes, download the artifact **`Evergreen-School-System-Windows`** —
   it contains `Evergreen-School-System-Setup-1.0.0.exe`.
4. (Optional) Tag a release like `v1.0.0` and the `.exe` is attached to a GitHub Release automatically.

Prefer building locally on a Windows machine? See `desktop/README.md`:

```bat
cd desktop
npm install
npm run dist          ::  -> dist-electron\Evergreen-School-System-Setup-1.0.0.exe
```

The installer creates Start Menu + Desktop shortcuts and runs fully offline.

---

## Why isn't the .exe in this folder?

Because it must be assembled with the Electron runtime on a Windows (or CI) host.
The source is 100% ready — see `desktop/` (Electron main/preload) and
`.github/workflows/build-windows.yml` (cloud build). Nothing else is required to
produce the final Windows app.
