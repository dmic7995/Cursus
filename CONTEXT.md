# CONTEXT: how this repo is built (read before editing)

Live site: https://dmic7995.github.io/Cursus/ (GitHub Pages serves `index.html` from `main`, root).

The tracker used to be one 4.4 MB file. It is now split so every file stays under 500 KB and can be read and written through the GitHub API (1 MB limit). At run time, `assets/loader.js` rebuilds each page into the exact text the single file carried, adds the progress snapshot, then starts the dashboard. Without its additions (progress, sync), the build equals the live claude.ai dashboard byte for byte (checked against its export of 27 Nov 2026). `Hugon_s_Cursus_Tracker.html` is the same site as one file, rebuilt from the modules by `tools/build_single.py`.

## Folder structure

```
index.html                         Dashboard shell: Volumes, Library referencing, Dashboard tabs, theme, account bridge, frame mounting
assets/loader.js                   Builds pages on demand: __CURSUS_LOAD(id) fetches one page + its data, resolves placeholders, adds progress snapshot and shared scripts, fills window.__CURSUS_TPL[id]; first view loads only the page in the address (or both trackers for the dashboard), then calls __CURSUS_BOOT
assets/sync.js                     Progress sync with this repo (idle timer, on leaving the page); off until a token is entered in that browser
assets/manifest.json               "pages": page id -> page file (logic, natural, cosmos, ships, folio, mensura, repetitio); "progress": snapshot files per tracker; "shared": data sets one page may ask the shell for (message op "data")
assets/transitions.js              #cx-veil shell/room fade transitions, iframe active-state pause, first-paint dashboard snapshot, SW registration
assets/cursus-appearance.js        Pre-1955 palettes, typography, Liquid Glass housing, pointer illumination (--lg-x/--lg-y), full-bleed art slideshow
assets/cursus-progress-ui.js       Big-tile section cards (.cx-nat-sec), horizontal sub-tile rails (.cx-rail/.cx-tile), open reading stage (.cx-stage), Undo toast
assets/cursus-motion-fx.js         Motion engine: touch swipe Prev/Next & pull-to-close, scroll rubric/parallax, folio fan-in. A module's opening is moved once, by cursus-progress-ui.js (STAGE_TIME)
assets/cursus-system.js            Presentation-only refinement layer for every page (Latin glyphs, full-width facing reading stage, serif reading prose, label style, rail-arrow gutter); see DESIGN.md §6
assets/cursus-constellation.js     Lazy-loaded 60-120fps 3D Treatise Constellation & Citation Point-Cloud modal reading live DOM progress
assets/fab-nav.js                  Bottom-right floating navigation dock and section switcher
assets/hairline-cursus.js          Ecclesiastical hairline rules and typographic framing for Logica & Natural Philosophy
assets/perf-3d.js                  Cosmos & Ships: pauses hidden pages, 15 fps when idle, full rest after 30 s untouched (window.__perf3dRestOK, __perf3dRested); three.js r128 methods sit on each renderer, so never patch its prototype
assets/mensura-model.js            The one place progress figures are worked out (covered, pace, forecast); used by Mensura and the coring rig
assets/coring-rig.js               Generated: the two-well coring rig (Fig 2). Edit the files in tools/rig, then node tools/rig/build.mjs --kit <anatomy kit folder>; also after data/mensura/index.json changes
assets/fleet/lod.js                Cosmos & Ships: craft by level of detail and merged models. Place craft as before; set userData.beaconOp and userData.dep instead of touching their parts
.agents/ui-motion.yml              The saved motion choice; read it before any motion work
sw.js                              Offline Service Worker (network-first with cache fallback; pre-caches shell, pages, assets, and data/**). Keeps only good answers, and uses the kept copy when the server sends an error or a web page in place of a script or data file
.agents/skills/manifest.yml        Repo-scoped AI skill routing manifest (cursus-library-map, cursus-ui-verify, cursus-design-guard)
pages/logic.html                   Logica tracker: markup, CSS, all interactive JS
pages/logic/triplex.html           Logica "Triplex" view markup (<div id="tri-root">)
pages/logic/field-life.html        Logica "Field life" view markup (<div id="life-root">)
pages/natural.html                 Philosophia Naturalis tracker: markup, CSS, JS
pages/cosmos.html                  Cosmos Model (three.js scene)
pages/ships.html                   Ship Preview (fleet & station 3D)
pages/folio.html                   Folia: bookcase, lectern (Hugon verso | analogy recto) and desk for gathering slips into folios. Graph from data/folio/; analogy and library text read from the trackers' own data via placeholders (never copied)
pages/mensura.html                 Mensura: progress, pace, forecast and skipped entries per volume, drawn as SVG. Reads the trackers' own records (localStorage, or the synced snapshot when newer); never writes
pages/repetitio.html               Repetitio: daily review queue (skipped entries first), search over all entries, notes with export, Chicago citations. Reads the trackers' records, never writes them; keeps its own (see "Review record"). Entry text comes from the trackers' data through op "data", never copied
data/study/cites.json              Generated: printed page and lines of each Latin passage, and Logica's printed divisions; rebuild with tools/build_citations.py after changing any entry's Latin
data/study/sources.json            Bibliographic records for copied citations (Hugon's volumes, the petroleum sources), each checked against its title page
data/mensura/index.json            Generated outline (entry ids and study-guide sizes) Mensura counts against; rebuild with tools/build_mensura_index.py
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
data/folio/graph-01.json           Folia tracts and rooms; entries in data/folio/entries/part-NN.json
data/folio/graph-02.json           Folia links (typed cross-references between Logica and Natural Philosophy)
data/folio/analogia-index.json     Folia analogy index: per entry petroleum concept, source, library docs, Lake chapters, EOR terms
data/cosmos/all-study-guides.json  Cosmos study guides: minor, major, cosmology, psychology
data/cosmos/study-guide-q.json     Cosmos question index (STUDY_GUIDE_Q)
data/progress/_meta.json           When the snapshot was taken, from which account records (versions, dates)
data/progress/logic-tracker.json   Logica progress (account record "tracker"): st, sk, nt, dt, hx, kd, qz, ...
data/progress/logic-edits.json     Logica text edits (account record "edits"): edits, gedits, pe
data/progress/natphil.json         Natural Philosophy progress (account record "natphil")
data/progress/review.json          Repetitio's review record (account record "review"): v, t, set, r
data/progress/tracker-v1.json      Legacy Logica record, kept for reference only (not loaded)
LIBRARY-REFERENCING.txt            How the library referencing system and its Claude skills work (the LIB data, the daily task, verification)
tools/build_mensura_index.py       Rebuilds data/mensura/index.json; run after adding, removing or moving entries
tools/build_citations.py           Finds the printed page and lines of every Latin passage in the archive.org scans; needs rapidfuzz and about 50 MB of downloads (kept outside the repo)
tools/rig/spec.json                The rigs' dimensions in feet, each with its source (title and page) or marked as a judgement. Start here to change a rig
tools/rig/geometry.mjs             Works out every part of both rigs from spec.json, for the drawing and the solid model
tools/rig/cad/{rigs,check}.py      The rigs and the core barrel as solid models, and the check that measures them and looks for collisions (needs the text-to-cad skill)
tools/checks/break_pages.py        Feeds every page the worst realistic data (cut off, wrong kind, empty, two years of notes, no storage, missing files) and reports what breaks
tools/checks/offline_pages.py      Opens Logica again with no network, and with the server answering badly
tools/checks/axe_pages.py          Accessibility (WCAG 2.2 AA) on every page, both themes; --inside opens every tab, sheet and menu too
tools/checks/contrast_pages.py     Contrast of the text over the paintings, measured from the pixels; --paintings goes through the whole slideshow
tools/checks/keyboard_pages.py     Walks every page with the Tab key
.github/workflows/checks.yml       Runs verify_cursus.py and the five checks above on every pull request
docs/IPAD-CHECK.md                 What to try on the iPad itself, because no check here can
tools/build_single.py              Rebuilds Hugon_s_Cursus_Tracker.html from the modules + progress (run after every edit)
tools/verify_cursus.py             Checker: sizes, links, JSON validity, backup in sync (run after every edit)
tools/cursus_lib.py                Shared code for the two tools above (same rules as assets/loader.js)
tools/split_cursus.py              One-time migration script. Do NOT rerun: it overwrites edits
Hugon_s_Cursus_Tracker.html        The whole site as one file (backup). Built, never edited by hand
.github/workflows/rebuild-backup.yml  Rebuilds Hugon_s_Cursus_Tracker.html after any push that changes the modules or progress
.nojekyll                          Serve files as-is on GitHub Pages
```

## Placeholders

Large blocks are replaced by a JSON string, so every file stays valid JSON/JS:

- `"@@CURSUS:raw:<path>@@"` becomes the trimmed contents of `<path>`.
- `"@@CURSUS:arr:<sep base64>:<p1>|<p2>|...@@"` becomes one array: the files' elements joined in order. Each part file is itself a valid JSON array.

Paths are relative to the repo root. Placeholders inside data files are resolved too (for example, `_index.json` points to its parts).

## Progress snapshot

The repo is public: everything in `data/progress/` (statuses, dates, quiz marks, notes) can be read by anyone.

The loader puts a `<script id="cursus-progress-seed">` right after each tracker's `<head>`, so it runs before the tracker reads its storage:

- **Logica (`mode: seed`):** sets `window.__SEED={s, e}`. The tracker's own `loadLocal()` merges it item by item with the browser's `hugon-logica-merged-v1`, and the most recent change per item wins, judged by the change log. The tracker's offline copy uses the same mechanism.
- **Natural Philosophy (`mode: newer`):** writes the snapshot to `hugon-natphil-v1` only when the browser has nothing there, or only an older save (compared by `t`).

### Progress sync (assets/sync.js)

On claude.ai the trackers save to your account. Elsewhere they cannot, so `sync.js` supplies the same account interface, backed by `data/progress/` through the GitHub API. It is off until you turn it on in that browser: click the "Sync" chip at the bottom left and paste a fine-grained token for this repo only, with Contents: Read and write.

- **Open:** the trackers read the latest records from GitHub (not the Pages copy) and merge them with the browser's copy, using their own account-sync rules.
- **Change:** a save is kept in the browser (`cursus-sync-pending-v1`), and each change restarts an idle timer (default 15 min; set in the chip). When the timer runs out, the changes are committed, one commit per record. Nothing runs while nothing changes.
- **Leave:** hiding or closing the tab sends waiting changes at once. Closing with changes still waiting also asks the browser to confirm leaving.
- **Return:** coming back after 10 minutes or more away checks GitHub once and reloads the page if another device synced in the meantime and nothing is waiting here.
- **Review record:** `review` is merged entry by entry with GitHub's copy before every commit, the later answer winning, so two devices can review on the same day. If another device committed first, its copy is fetched, merged and sent once more.
- **Conflict (other records):** if another device committed first, nothing is overwritten. The chip says so; reloading merges, and the changes then sync again.
- **Settings:** the token and settings live in `cursus-sync-v1` in that browser only. Every site on dmic7995.github.io can read that storage, so keep the token limited to this repo and give it an expiry. Never commit a token.

Each sync commit triggers `.github/workflows/rebuild-backup.yml`, which rebuilds the one-file backup and commits it.

To refresh the snapshot from claude.ai, copy the four account records (database path `data/users/<id>`, docs `tracker`, `edits`, `natphil`, `tracker-v1`) into these files. The `json` field of each record is the file's content; `tracker-v1` is stored as is. Then update `_meta.json`, run the build and the checker, and commit. Never edit progress files by hand: they are written by the sync and by that refresh only. Progress made on claude.ai reaches GitHub only through such a refresh, and progress synced from the GitHub site does not reach your claude.ai account.

### Review record (pages/repetitio.html)

Stored in `cursus-repetitio-v1`, account record `review`, file `data/progress/review.json`:

- `r`: one item per entry in the review, keyed `l:<Logica entry id>`, `n:<Natural entry id>`, `l:min:<n>` / `l:maj:<n>` or `n:q<n>` (study-guide questions). Each is `{s, d, u, n, x, f, o, z}`: step, next date, time of the last answer (ms), answers, "not yet" answers, first date, origin (`k` skipped, `r` read, `q` question, `m` added by hand), and `z: 1` when taken out.
- `set`: `{k, r, c, t}`: skipped entries and read entries to start each day, most due reviews a day, and when that was set.
- Steps are 1, 3, 7, 16, 35, 75 and 160 days. The merge rule is written twice, in the page and in `assets/sync.js`; change both together.

### Citations (data/study/)

- A line number is kept only when two separate readings of the scan agree and a second method puts both ends on the same lines. Otherwise the citation gives the page alone, or the article's pages. Line 1 is the first printed line under the running head.
- The *Logica* in this project is the 1927 edition. The first printing (imprimatur 1903) has the same text on the same pages and lines, so one citation fits both.
- No title page carries a year, so dates are in brackets: `[1927]` for the *Logica* (approbations of June 1927), `[1905?]` for volumes 2 and 3 (approbation of 7 March 1905, imprimatur 2 December 1903).
- Never fill a gap in a citation from memory. Library passages carry only a title and page, so their citations say `[VERIFY: author, publisher, year]`.

## Editing rules (Claude and Gemini)

1. **Edit the smallest file that holds the change.** Data goes in `data/`, behavior and markup in `pages/`, dashboard in `index.html`. Never paste a whole page into chat.
2. **Keep every file under 500 KB, and aim for 400 KB.** The backup `Hugon_s_Cursus_Tracker.html` is the only exception. When an array part grows past that, split it into a new `part-NN.json` and add its path, in order, to the `arr` placeholder that lists the parts.
3. **Keep data files valid JSON.** Do not wrap them in `const X=` and do not add comments. The page supplies the `const X=` around the placeholder.
4. **Never change or remove a placeholder string** unless you are moving data, and update the path when you do.
5. **Do not change localStorage keys or record schemas.**
   - Progress keys: `hugon-logica-merged-v1` (plus its `-offcopy` and `-sync` copies), `hugon-natphil-v1`, `hugon-logica-ui-v1`, and the legacy `hugon-tracker-v1`. Review: `cursus-repetitio-v1`. The rig's note of what it last showed: `cursus-rig-v1` (this browser only, not synced).
   - Other keys: `cursus-theme`, `cursus-dash-v1`, `logica-hdr-collapsed`, `natphil-hdr-collapsed`, `arbor-*`.
   - Account record names: `tracker`, `edits`, `tracker-v1` (Logica), `natphil` (Natural Philosophy) and `review` (Repetitio); `metaphys` is reserved.
   - Account sync needs the page to run on claude.ai (`window.claude`). On GitHub Pages the trackers save to the browser, starting from the snapshot.
6. **Use relative paths only** (no leading `/`), because the site lives under `/Cursus/`.
7. **Never paste a literal `</script>` or `</body>` into JavaScript.** Inside a script, write `<\/script>`. A copy of this page once had the floating-dock script pasted in front of a `</body>` inside Logica's offline-copy template. Its `</script>` ended the main program early and stranded 23 KB of code as page text; the live page never had this bug. Run `node --check` on any script you change.
8. **To add a page:** add `pages/<id>.html` and a line in `assets/manifest.json`, then the entry in `VOLS`/`STANDALONE` in `index.html` (see the comment at the top of that script).
9. **The library-referencing task** writes passages into `data/logica/lib.json` and `data/natural/lib.json` (`e` = entries by unit id, `done` = completed).
10. **After editing, run** `python3 -I tools/build_single.py`, then `python3 -I tools/verify_cursus.py`. The checker must print `ALL CHECKS PASSED`. Commit both the edit and the rebuilt backup to `main` (the workflow rebuilds it too if you forget); Pages redeploys in about a minute.
   - The checks in `tools/checks` need Playwright (`pip install playwright pillow numpy`, then `playwright install chromium webkit`). `CHROME=/path/to/chrome` uses an installed Chrome, and `ENGINE=webkit` runs any of them in Safari's engine. They run on every pull request.
   - A save must never be stamped earlier than the copy it changes: use `Math.max(Date.now(), (+old.t||0)+1)`. The newest stamp wins when copies merge, so a device with a fast clock could otherwise make later edits lose.
11. **Open pages through `index.html`** (for example `index.html#logic`), not directly: page files hold placeholders until the loader fills them. Local testing needs an http server (`python3 -m http.server`), not `file://`.
12. **Pull before you edit `assets/cursus-progress-ui.js`, and edit the current file, never an older copy.** On 17 Dec 2026 a motion pass made from a stale copy silently undid the module open/close fixes, so modules stopped closing. `tools/verify_cursus.py` now fails if any of those fixes disappears (it lists which one); the GitHub Action runs it on every push, so a red check after a push to `assets/` means a fix was lost. Two rules in that file keep the page smooth: `runAll()` must empty `listObserver`'s queue when it finishes (its own DOM edits otherwise wake the observer in an endless loop), and refreshes write text through `setText()`, which skips unchanged text.
