# Pre-1955 Liturgical & Ambient Aesthetics Selector — Integration Guide

This branch (`feat/pre55-aesthetics-selector`) adds a self-contained, drop-in Aesthetics & Typography Selector tailored to **Hugon's Cursus Tracker** (`dmic7995/Cursus`) without modifying `main`, `Hugon_s_Cursus_Tracker.html`, `data/progress/`, or `assets/sync.js`.

## What Was Added
- `assets/aesthetics-selector.css` — Floating, collapsible 60-30-10 control bar plus scoped overrides mapped directly onto Cursus's Rubricated Liturgical Printing tokens (`--bg`, `--panel`, `--tint`, `--ink`, `--mute`, `--line`, `--rubric`, `--gilt`, `--fraktur`, `--serif`, `--sans`).
- `assets/aesthetics-selector.js` — All **33 pre-1955 color schemas** (each in **Candlelit Night** and **Cloister Parchment**), **16 non-duplicate curated font pairings** (6 Calm & Low-Strain Reading Flow + 10 Pre-1955 Historical Presses), individual Heading/Body/UI selectors, and Size/Line-Height sliders.
  - **Dashboard Shell + Iframe Sync:** Renders the collapsible control bar only in the dashboard shell (`#desk`/`#room`) and automatically broadcasts changes via `postMessage` + `localStorage` to all embedded iframes (`pages/logic.html`, `pages/natural.html`, `pages/cosmos.html`, `pages/ships.html`).
  - **Single-File Backup Safe:** Contains zero closing script-tag sequences (passes `tools/cursus_lib.py`'s script-injection assertion) and stays well under the 500 KB per-file limit.

## Deduplication & Compatibility Notes
- **Native Default Preserved & Deduplicated:** The studio's *Pustet Regensburg Missal* (`UnifrakturMaguntia` + `EB Garamond`) overlaps Cursus's existing stack, so it is replaced by **Cursus Default (Rubricated Liturgical Printing)** (`UnifrakturMaguntia` + `EB Garamond` + `IBM Plex Sans`) as Option 1. `IBM Plex Sans` is also included in the UI font dropdown.
- **Offline Service Worker Ready:** `sw.js` already includes `fonts.googleapis.com` and `fonts.gstatic.com` in `ALLOWED_CDN_HOSTS`, so any selected Google Font is cached automatically for offline Safari/Brave tabs.

## How to Wire Into Cursus (When Ready to Merge)
1. **`index.html`** — Add before `</head>` and before `</body>`:
```html
<link rel="stylesheet" href="assets/aesthetics-selector.css">
<script src="assets/aesthetics-selector.js" defer></script>
```
2. **`assets/loader.js` & `tools/cursus_lib.py`** (optional, to apply inside embedded iframes & auto-rebuilt single-file backup): inject `assets/aesthetics-selector.css` and `assets/aesthetics-selector.js` into each embedded page using the same pattern already used for `assets/transitions.js`.
3. **`sw.js`** — Add `"./assets/aesthetics-selector.css"` and `"./assets/aesthetics-selector.js"` to `CORE_URLS` so they pre-cache for offline use.
