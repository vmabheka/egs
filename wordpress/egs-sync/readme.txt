=== EGS School Sync — Online Dashboard ===
Contributors: evergreen
Tags: school, education, dashboard, sync, offline
Requires at least: 6.0
Tested up to: 6.7
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Receives synced data from the Evergreen offline-first school desktop app and renders an online admin dashboard.

== Description ==

EGS School Sync turns your WordPress site into the **online dashboard** for the Evergreen School System desktop app. The Windows desktop app works offline and stores everything locally; this plugin receives the synced exports (students, teachers, classes, attendance, grades and fees) and gives school administrators a live, browsable dashboard right inside wp-admin.

Features:

* Secure sync endpoint protected by a secret site key (`X-EGS-Key`).
* Polished dashboard with stat cards and charts (attendance trend, fee collection, enrollment).
* Browsable tables for every synced resource.
* Pull endpoint so multiple devices can reconcile.
* Zero dependencies — uses Chart.js via CDN for the dashboard charts only.

== Installation ==

1. Upload the `egs-sync` folder to `/wp-content/plugins/` (or install the ZIP via Plugins → Add New → Upload).
2. Activate the plugin through the **Plugins** menu in WordPress.
3. Go to **EGS → Settings** and copy your **Secret site key** (and the displayed **Site base URL**).
4. In the Evergreen desktop app, open **Settings → Online dashboard**, paste the URL and key, and click **Save** then **Test**.
5. Sync — the desktop app pushes its data here automatically.

== REST contract ==

All routes live under `wp-json/egs/v1` and require the `X-EGS-Key` header:

* `POST /sync` — `{ "changes": [{ "resource": "students", "op": "put", "recordId": "...", "payload": {...} }] }`
* `GET /sync/pull?since=<ms>` — returns documents changed since the timestamp.
* `GET /sync/status` — returns counts per resource.

== Frequently Asked Questions ==

= Where is the data stored? =
In a custom table `{wp_prefix}egs_records`. Removing the plugin via WordPress deletes it (see `uninstall.php`).

= Can I regenerate the key? =
Yes — clear the field on the Settings page and save to generate a new one. Update the desktop app afterwards.

== Changelog ==

= 1.0.0 =
* Initial release: REST sync endpoints, admin dashboard with charts, resource tables, settings.
