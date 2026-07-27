# 🎓 Evergreen School System (EGS)

A full-stack, **offline-first** school management platform. A polished desktop app
runs on school Windows machines and works with **no internet** — every record is
saved locally first. Whenever a connection is available, updated information is
synced up to an **online dashboard hosted on the school's WordPress site**, where
the admin can browse everything live.

```
 ┌──────────────────────────┐         sync (X-EGS-Key)        ┌──────────────────────────┐
 │  Desktop app (Windows)   │  ───────────────────────────►   │  WordPress online        │
 │  • Offline-first (IDB)   │  ◄───────────────────────────   │  dashboard (PHP plugin)  │
 │  • Full CRUD + charts    │           pull / reconcile       │  • Charts + tables       │
 └──────────────────────────┘                                  └──────────────────────────┘
```

## ✨ Features

- **Authentication** — local-first login so the app unlocks with zero network.
- **Clean dashboard** with sidebar navigation, stat cards and charts (attendance trend, fee collection, enrollment).
- **Full CRUD** for Students, Teachers, Classes, Attendance, Grades and Fees.
- **Offline-first persistence** via IndexedDB (Dexie). Create/edit/delete instantly, no waiting.
- **Sync engine** — a change queue that pushes to the online dashboard automatically when online, and pulls server-side updates so multiple devices stay in step.
- **Polished UI** — responsive, dark mode, empty states, loading skeletons, optimistic updates (inherent via live queries) and toast notifications.
- **Realistic demo data** seeded on first launch (~130 students, classes, teachers, 30 days of attendance, grades and fees).

## 🧱 Tech stack

| Layer | Technology |
|------|-----------|
| Desktop UI | React 18 + Vite, Tailwind CSS, React Router, Recharts, Lucide icons |
| Local DB | IndexedDB via Dexie + `dexie-react-hooks` (live, reactive queries) |
| Desktop shell | Electron (packages a Windows `.exe`) |
| Online dashboard | WordPress plugin (PHP) + MySQL + Chart.js |
| Dev mock backend | Express (JSON-file store) that mirrors the exact WordPress REST contract |

## 📁 Project structure

```
egs/
├── client/                 # React + Vite web app (the app UI + offline logic)
│   └── src/
│       ├── lib/            # db (Dexie), seed, sync engine, api client, formatters
│       ├── context/        # Auth, Sync, Theme, Toast
│       ├── components/      # Layout, Sidebar, Topbar, UI kit
│       └── pages/          # Dashboard, Students, Teachers, Classes, Attendance, Grades, Fees, Settings
├── desktop/                # Electron wrapper → Windows app
│   ├── main.cjs
│   ├── preload.cjs
│   └── package.json        # electron-builder config (NSIS installer)
├── server/                 # Express dev mock backend (mirrors the WP REST contract)
└── wordpress/egs-sync/     # The online dashboard WordPress plugin
    ├── egs-sync.php
    ├── includes/           # repository, REST controller, admin dashboard
    └── assets/             # admin CSS + Chart.js dashboard script
```

## 🚀 Quick start (development)

Requirements: Node.js 18+.

```bash
npm install                 # installs client + server workspaces
npm run dev                 # runs the Express mock (:4000) and Vite app (:5173) together
```

Open <http://localhost:5173>. The app seeds demo data automatically on first load and
syncs to the local mock out of the box (dev key is preconfigured).

**Default login:** `admin@school.edu` / `admin123`

> The Express server is a **dev convenience** that mirrors the WordPress REST contract
> so you can exercise the full sync round-trip without a WordPress install. Production
> sync targets the WordPress plugin.

## 🖥️ Windows desktop app (Electron)

```bash
cd desktop && npm install      # install Electron + electron-builder
cd ..
npm run desktop:dev            # Vite + Electron window with hot reload

# Build a Windows installer (.exe)
cd desktop && npm run dist     # → dist-electron/Evergreen-School-System-Setup-1.0.0.exe
```

The packaged app loads the built UI from `client/dist`, stores data in IndexedDB, and
works fully offline. See [`desktop/README.md`](desktop/README.md).

## 🌐 Online dashboard (WordPress plugin)

1. Zip the `wordpress/egs-sync` folder and upload it via **Plugins → Add New → Upload**.
2. Activate it and open **EGS → Settings**. Copy the **Site base URL** and **Secret site key**.
3. In the desktop app, open **Settings → Online dashboard**, paste both, click **Save** then **Test**.
4. Sync — the desktop app pushes its data to WordPress automatically.

The plugin adds an **EGS** admin menu with a dashboard (stat cards + charts) and
browsable tables for every synced resource. See
[`wordpress/egs-sync/readme.txt`](wordpress/egs-sync/readme.txt).

## 🔁 Sync contract

All routes live under `egs/v1` and require the `X-EGS-Key` header:

| Method & path | Body | Purpose |
|---|---|---|
| `POST /sync` | `{ changes: [{ resource, op, recordId, payload }] }` | Push offline changes |
| `GET /sync/pull?since=<ms>` | — | Pull documents changed since a timestamp |
| `GET /sync/status` | — | Counts per resource |

Resources: `students`, `teachers`, `classes`, `attendance`, `grades`, `fees`.

## 🔐 Security model

- **App access** — verified locally (changeable in Settings) so the app is usable offline.
- **Online dashboard** — standard WordPress user login (admins view it in wp-admin).
- **Sync channel** — a secret site key sent in the `X-EGS-Key` header authorizes pushes/pulls.

## 📜 License

MIT.
