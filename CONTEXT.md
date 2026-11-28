# CONTEXT: how this repo is built (read before editing)

Live site: https://dmic7995.github.io/Cursus/ (GitHub Pages serves `index.html` from `main`, root).

The tracker used to be one 4.4 MB file. It is now split so every file stays under 500 KB and can be read and written through the GitHub API (1 MB limit). At run time, `assets/loader.js` rebuilds each page into the exact text the single file carried, then starts the dashboard. No tracker code was changed.

## Folder structure

```
index.html                         Dashboard shell: Volumes, Library referencing, Dashboard tabs, theme, account bridge, frame mounting
assets/loader.js                   Fetches pages/ + data/, resolves placeholders, fills window.__CURSUS_TPL, calls __CURSUS_BOOT
assets/manifest.json               Page id -> page file (ids: logic, natural, cosmos, ships)
pages/logic.html                   Logica tracker: markup, CSS, all interactive JS
pages/logic/triplex.html           Logica "Triplex" view markup (<div id="tri-root">)
pages/logic/field-life.html        Logica "Field life" view markup (<div id="life-root">)
pages/natural.html                 Philosophia Naturalis tracker: markup, CSS, JS
pages/cosmos.html                  Cosmos Model (three.js scene)
pages/ships.html                   Ship Preview (fleet & station 3D)
data/logica/content/_index.json    Logica content object: small tables (SRC, G, CATS, N, PQ, PQA, PARTS, TRI, LIFE, TE, QG, VG) + placeholders for U, HT, BANK
data/logica/content/U/part-NN.json Units (articles): id, part, title, en, pages, entries[] (t, s, h, p, la, lav, lacj, q, vg), ...
data/logica/content/HT/_index.json Hugon's text: front, fd, index, id, src + placeholder for segs
data/logica/content/HT/segs/part-NN.json  Hugon's Latin text segments {u, s, e, d}
data/logica/content/BANK.json      Study-guide question bank (Minor/Major Logic guides)
data/logica/lib.json               Logica library references {e, done} (daily petroleum-library task writes here)
data/natural/sections.json         Natural Philosophy sections (SECTIONS)
data/natural/entries/part-NN.json  Natural Philosophy entries (ENTRIES): id, sec, ref, la, en, pe, ...
data/natural/authorities.json      Authorities tab (AUTH)
data/natural/study-guide.json      Study guide tab (SG)
data/natural/lake.json             Lake tab (LAKE)
data/natural/recovery.json         Recovery tab (REC)
data/natural/lib.json              Natural Philosophy library references {e, done}
data/cosmos/all-study-guides.json  Cosmos study guides: minor, major, cosmology, psychology
data/cosmos/study-guide-q.json     Cosmos question index (STUDY_GUIDE_Q)
tools/verify_cursus.py             Checker: sizes, links, JSON validity (run after every edit)
tools/split_cursus.py              One-time migration script. Do NOT rerun: it overwrites edits
Hugon_s_Cursus_Tracker.html        Original single file, kept as backup until the live site is verified
.nojekyll                          Serve files as-is on GitHub Pages
```

## Placeholders

Large blocks are replaced by a JSON string, so every file stays valid JSON/JS:

- `"@@CURSUS:raw:<path>@@"` becomes the trimmed contents of `<path>`.
- `"@@CURSUS:arr:<sep base64>:<p1>|<p2>|...@@"` becomes one array: the files' elements joined in order. Each part file is itself a valid JSON array.

Paths are relative to the repo root. Placeholders inside data files are resolved too (for example, `_index.json` points to its parts).

## Editing rules (Claude and Gemini)

1. **Edit the smallest file that holds the change.** Data goes in `data/`, behavior and markup in `pages/`, dashboard in `index.html`. Never paste a whole page into chat.
2. **Keep every file under 500 KB, and aim for 400 KB.** When an array part grows past that, split it into a new `part-NN.json` and add its path, in order, to the `arr` placeholder that lists the parts.
3. **Keep data files valid JSON.** Do not wrap them in `const X=` and do not add comments. The page supplies the `const X=` around the placeholder.
4. **Never change or remove a placeholder string** unless you are moving data, and update the path when you do.
5. **Do not change localStorage keys or record schemas.**
   - Progress keys: `hugon-logica-merged-v1` (plus its `-offcopy` and `-sync` copies), `hugon-natphil-v1`, `hugon-logica-ui-v1`, and the legacy `hugon-tracker-v1`.
   - Other keys: `cursus-theme`, `cursus-dash-v1`, `logica-hdr-collapsed`, `natphil-hdr-collapsed`, `arbor-*`.
   - Account record names: `tracker`, `edits`, `tracker-v1` (Logica) and `natphil` (Natural Philosophy); `metaphys` is reserved.
   - Account sync needs the page to run on claude.ai (`window.claude`). On GitHub Pages the trackers save to the browser only.
6. **Use relative paths only** (no leading `/`), because the site lives under `/Cursus/`.
7. **To add a page:** add `pages/<id>.html` and a line in `assets/manifest.json`, then the entry in `VOLS`/`STANDALONE` in `index.html` (see the comment at the top of that script).
8. **The library-referencing task** writes passages into `data/logica/lib.json` and `data/natural/lib.json` (`e` = entries by unit id, `done` = completed).
9. **After editing, run** `python3 tools/verify_cursus.py`. It must print `ALL CHECKS PASSED`. Then commit to `main`; Pages redeploys in about a minute.
10. **Open pages through `index.html`** (for example `index.html#logic`), not directly: page files hold placeholders until the loader fills them. Local testing needs an http server (`python3 -m http.server`), not `file://`.
