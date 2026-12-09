# Pre-1955 Liturgical & Ambient Aesthetics Selector — Integration Guide

This branch (`feat/pre55-aesthetics-selector`) adds a self-contained, drop-in Aesthetics & Typography Selector tailored to **Hugon's Cursus Tracker** (`dmic7995/Cursus`) without modifying `main`, `Hugon_s_Cursus_Tracker.html`, `data/progress/`, or `assets/sync.js`.

## What Was Added
- `assets/aesthetics-selector.css` — Floating, collapsible 60-30-10 control bar plus scoped overrides mapped onto Cursus's Rubricated Liturgical Printing tokens (`--bg`, `--panel`, `--tint`, `--ink`, `--mute`, `--line`, `--rubric`, `--gilt`, `--fraktur`, `--serif`, `--sans`) and active tab buttons, without shifting the compact 16px dashboard shell layout.
- `assets/aesthetics-selector.js` — All **33 pre-1955 color schemas** (WCAG AA `>= 4.65:1` contrast verified on every light & dark scheme), **16 non-duplicate curated font pairings** (6 Modern Low-Strain + 10 Pre-1955 Historical Presses & Revivals), independent Heading/Body/UI overrides, and independent Size/Line-Height sliders.
  - **Dashboard Shell + Embedded Iframe Sync:** Renders the control bar only in the dashboard shell (`#desk`/`#room`) and broadcasts changes to embedded iframes (`pages/logic.html`, `pages/natural.html`, `pages/cosmos.html`, `pages/ships.html`) using verified same-parent, same-origin `postMessage` + `localStorage`. Inside iframes, the script automatically injects its own scoped CSS rules so only `assets/aesthetics-selector.js` needs to be injected by the loader.
  - **Zero Theme-Button Clash:** Never mutates Cursus's `data-theme` attribute, and overrides fixed dark-mode active tab colors under custom palettes; returning to **Cursus Default** leaves Cursus's native Light/Dark toggle intact.
  - **Single-File Backup Safe:** Contains zero closing script-tag sequences (passes `tools/cursus_lib.py`'s assertion) and stays well under 500 KB.

## Required Wiring Steps (When Ready to Merge)
Because most Cursus content lives inside the embedded subject pages (`logic.html`, `natural.html`, `cosmos.html`, `ships.html`), complete **all three steps** below:

### 1. Dashboard Shell (`index.html`)
Add before `</head>` and before `</body>`:
```html
<link rel="stylesheet" href="assets/aesthetics-selector.css">
<script src="assets/aesthetics-selector.js" defer></script>
```

### 2. Embedded Subject Pages (`assets/loader.js` & `tools/cursus_lib.py`) — Required
Inject `assets/aesthetics-selector.js` into every embedded page using the same pattern already used for `assets/transitions.js`:

- In **`assets/loader.js`**, fetch `assets/aesthetics-selector.js` alongside `transP` and inject it into each page template:
```js
var aesP = get("assets/aesthetics-selector.js").catch(function () { return ""; });
// Inside Promise.all(...), after injecting transitions.js:
if (aes) {
  Object.keys(pages).forEach(function (id) {
    if (window.__CURSUS_TPL[id]) {
      window.__CURSUS_TPL[id] = inject(window.__CURSUS_TPL[id], aes, "cursus-aesthetics");
    }
  });
}
```

- In **`tools/cursus_lib.py`**, mirror the `transitions.js` injection inside `pages()` so the auto-rebuilt `Hugon_s_Cursus_Tracker.html` backup stays in sync:
```python
aes_path = os.path.join(root, "assets/aesthetics-selector.js")
if os.path.isfile(aes_path):
    aes = read(root, "assets/aesthetics-selector.js")
    assert "</script" not in aes.lower()
    for pid in out:
        out[pid] = inject(out[pid], aes, "cursus-aesthetics")
```

### 3. Offline Cache (`sw.js`)
Add `"./assets/aesthetics-selector.css"` and `"./assets/aesthetics-selector.js"` to `CORE_URLS` in `sw.js`. (`fonts.googleapis.com` and `fonts.gstatic.com` are already in `ALLOWED_CDN_HOSTS`.)
