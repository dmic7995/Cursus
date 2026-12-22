# Cursus roadmap: taking the site to its limit

_Written 21 December 2026 from the commit history, the seven pull requests, measurements of `main` (commit 7f0d549) in Chromium, and the hardware it must run on. Each stage below is one pull request. Every stage names its skill chain from [`HIERARCHY.md`](https://github.com/dmic7995/ai-skills-library/blob/main/HIERARCHY.md) in `ai-skills-library` (PR #6), and keeps to the five-skill session cap by running the chain in parts._

## 1. What the history says

194 commits on `main` since November:

| Kind | Commits |
| :--- | ---: |
| Features and other work | 86 |
| Automatic one-file backup rebuilds | 57 |
| Fixes | 34 |
| Automatic progress syncs | 11 |
| Pull request merges | 6 |

The fixes cluster in four places:

- **Logica modules not opening or closing: 11 fixes, 15–18 December.** Each one patched the symptom in a different place (`runAll`, `.k-utl`, `[data-open]`, rail order, header anchoring).
- **iPad Safari reloading or crashing the tab: 14 December.** The fixes lightened `backdrop-filter`, reduced GPU memory on `#natural` and added explicit touch bindings.
- **Flashes on first paint and tab switch: four fixes, 17 December.** The fix was a veil held until the target frame is ready.
- **3D lag in Cosmos and Ships: 27 November and 14 December.** The fixes covered DPR, shadows, blur, adaptive rAF, a `Box3` stall and an MSAA flap.

Two files changed far more often than anything else: `assets/cursus-progress-ui.js` (26 commits) and `assets/transitions.js` (15). Next come `cursus-appearance.js` (14) and `sw.js` (12).

**The trend.** Every new visual layer (Liquid Glass housing, the art slideshow, 3D fleets, motion engines) has been followed within days by fixes for lag or memory on the iPad. The site has had no performance budget, so each feature spends what the last one saved. Pushing further therefore has to start with a budget and with loading less, and only then add features.

## 2. What `main` measures today

Measured at 1440×900 in headless Chromium, with service workers blocked and 9 seconds after load:

| Page | Requests | Files, uncompressed | DOM nodes (browser total) | JS heap | Main-thread work |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Dashboard | 63 | 7.3 MB | 516 | 120 MB | 0.6 s |
| Logica | 62 | 7.3 MB | 102,136 | 32 MB | 1.9 s |
| Natural Philosophy | 62 | 7.3 MB | 71,577 | 89 MB | 1.2 s |
| Folia | 62 | 7.3 MB | 2,188 | 90 MB | 0.7 s |
| Cosmos | 60 | 7.3 MB | 6,306 | 255 MB | 8.7 s |
| Ships | 62 | 7.3 MB | 8,970 | 148 MB | 8.8 s |

_Corrected during Stage 1:_ the 7.3 MB is uncompressed; gzipped, as GitHub Pages sends it, it is about 2.1 MB. The node counts are Chromium's total for the whole tab, including text and discarded nodes; the pages themselves hold about 38,900 elements (Logica) and 23,500 (Natural Philosophy).

Logica with the CPU slowed 4× (a rough stand-in for a busy iPad): 113,800 nodes and 6.0 s of main-thread work.

- **Every page downloads everything.** `assets/loader.js` fetches every page and every data file up front, about 7.3 MB (2.1 MB gzipped), whichever page you open.
- **Logica and Natural Philosophy build their whole tree.** At about 38,900 and 23,500 elements they are heavy, and may contribute to the iPad reloads; that needs a check on the device.
- **Cosmos and Ships keep the main thread busy** for most of the 9 seconds measured. The headless browser draws WebGL in software, so the real figure on the Mac is lower, but the loop never sleeps.
- **The one-file backup is 11.1 MB.**

## 3. The hardware budget

- **The Mac:** a 2020 13-inch MacBook Pro.
  - CPU: Intel Core i7-1068NG7, 8 threads, AVX2/AVX-512.
  - Memory: 16 GB (4.7 GB free when measured).
  - Graphics: integrated Intel Iris Plus only.
- **The iPad:** Safari. WebKit reloads a tab that uses too much memory, and translucent layers cost GPU memory.

Budgets every stage must keep, checked by the verifier where possible:

| Budget | Limit |
| :--- | :--- |
| First view of any page | ≤ 1.5 MB gzipped, ≤ 40 files |
| DOM per page at rest | ≤ 15,000 elements |
| JS heap per page | ≤ 150 MB |
| When nothing animates | 0 frames requested (no idle rAF loops; WebGL pauses when hidden or offscreen) |
| Frames during interaction on the Mac at 1440 | ≤ 16.7 ms, measured with the shell open |
| Translucent layers on screen at once | `backdrop-filter` on at most 3 surfaces; solid fallbacks under `prefers-reduced-transparency` |
| File sizes | every file < 500 KB except the backup (existing rule) |

## 4. Bugs on `main` now

- **Folia's undo keys fire while typing** (from PR #6). While an undo bar shows, `Ctrl/Cmd+Z` and `Escape` are caught everywhere, including the rename box and open sheets.
- **Folia desk cards can be dragged** (from PR #6). Dropping one on the shelf strip files the whole active folio into Proposed, and Proposed is capped at 4, so the oldest is dropped.
- **The tray-slip tilt never runs.** Slips use native drag, which cancels the pointer events the tilt listens to.
- **The Folia divider spring re-measures the layout on every frame.**
- **iPad upright (1024×1366):** the art pill and the Folia dock overlap by about 60×15 px.
- **Phone:** the "continued ↓ / Triplex →" line at the foot of the Folia page is cut by the page edge.

## 5. The stages

### Stage 0: Fix `main`
- **Fixes:** the six bugs above.
  - Scope the undo keys.
  - Remove the invented card drag; leave the existing drop handler and cap alone.
  - Drop the dead tray tilt.
  - Measure the divider layout only on settle.
  - Clear the two overlaps.
- **Chain** (`cursus-feature`, in part): `napkin` → `ponytail` → `egm-lite` → `fix-layout-shift` → `axe-accessibility`.
- **Done when:** the regression table from PR #5 matches; the two keys work inside text fields; desk cards don't move; 0 overlaps at all 8 sizes.

### Stage 1: Speed and offline (the foundation)
- **Load on demand.** `loader.js` loads only the opened page and its data, then prefetches the others while the browser is idle. The placeholders and the one-file backup build stay as they are.
- **Render on demand** _(not done: `content-visibility` was tried and made scrolling slower; building tiles on demand would mean rewriting the code behind the 11 Logica fixes, so it waits for an iPad measurement)._ Logica and Natural Philosophy build tiles only when they come near the screen (an `IntersectionObserver` window plus `content-visibility: auto`) and free them far offscreen. Opening a module still works exactly as now, which also gives the 11 Logica fixes one tested path.
- **Sleep when idle.** Cosmos and Ships stop their render loop when hidden, offscreen or still, and lower the pixel ratio on integrated graphics.
- **Offline:**
  - versioned precache of the shell;
  - each page cached when first opened;
  - a "Keep everything offline" control that caches the rest;
  - a quiet offline indicator.
- **Budgets in the verifier:** `tools/verify_cursus.py` checks file sizes and that no page's first view pulls in other pages' data. A Playwright budget script checks the table in §3.
- **Chain:** `animation-performance` → `fix-layout-shift` → `mobile-native` → `break-ui` → `axe-accessibility` (lead: local `cursus-ui-verify`).
- **Done when:** every page's first view is ≤ 1.5 MB gzipped; hidden 3D pages draw nothing and Cosmos slows down when idle; every page works offline after one visit.

### Stage 2: Study analytics (built: the "Mensura" page)
- **Where the data comes from:** the trackers' own records: the date of each status or skip (`dt`), the change log (`hx`, which keeps only the last 800 changes) and the study-guide statuses (`qz`). Nothing new is stored.
- **What it shows,** for each volume:
  - entries covered (reviewed, mastered, or skipped in class) and a forecast of when the rest will be;
  - weekly pace, and the last four weeks against the four before;
  - days studied;
  - progress by part;
  - entries skipped in class and still not read, by article;
  - study-guide questions by confidence.
- **Changes from the plan:**
  - _No `history.json` and no Action step._ The page works from the records in the browser, so it is current before a sync, works offline and adds no commits.
  - _No d3._ Three small charts in plain SVG keep the first view at 140 KB gzipped.
  - _No percentage range on the forecast._ An 80% range was tested on past weeks and held in only 2 of 6 checks (Logica) and 3 of 8 (Natural Philosophy). The page shows the average, slowest and fastest stretches so far instead, and lists how earlier forecasts did.
  - _No pace-change alarm;_ the four-week comparison does that job.
- **Correction:** `rev` in the records is shown as **Done in Class**, and `rev2` as **Reviewed**; both sit below Mastered and both count as covered. Earlier drafts of this roadmap read it as "marked for review". The real backlog is what was skipped in class and not read: 63 entries in Logica and 55 in Natural Philosophy on 21 December.

### Stage 3: Reading and study features (built: the "Repetitio" page)
- **Search** across Hugon's Latin and English, the analogies, your library passages and your notes, with or without accents (`æ` = `ae`, `j` = `i`, `v` = `u`), phrases in quotation marks, and `p. 75` for a printed page. It reads the trackers' own data when the page opens, instead of the separate index first planned, so there is no second copy to go out of date. Results open in place or in the tracker.
- **Review queue:** skipped entries first (8 a day), then reviews that are due (20 a day at most), then study-guide questions marked Studying and entries read but not mastered (6 a day). Intervals grow: 1, 3, 7, 16, 35, 75 and 160 days. The cap keeps the load near 20 to 28 entries a day; without it a simulation climbs to 67. Stored under a new key; the trackers' records are only read.
- **Notes:** every note from both trackers in one list and beside its passage, saved or copied as Markdown with footnotes.
- **Copy citation** in Chicago style down to the printed line: 994 of 1,066 passages to the line, 50 to the page, 22 to a page range.
- **Checked:** a query takes 2 to 18 ms (up to 58 ms with the CPU slowed four times); the queue survives a two-device sync round-trip with a conflict; all 457 library references match `lib.json`; every line citation confirmed by a second method, and 22 random ones compared with the printed page by eye.
- **Not checked:** Safari and the iPad itself.
- **Found on the way:** the article page ranges in Logica (`pages`) are approximate, and 11 of them started on the wrong page. Those 11, three opening sections and eight neighbouring ends were corrected from the printed headings (for example Tract. III, Q. I, Art. IV of the *Logica Major*: pp. 397–406, not 400–407). Exact ranges for every article are in `data/study/cites.json` under `u`.

### Stage 4: Craft, motion and figures (built)
- **Cosmos lag, the real cause.** Each frame drew about 44,600 separate parts and took 509 ms on the Mac (2 frames a second). The 14 December fix that should have capped the resolution and switched the shadow passes off never took effect: it patched `WebGLRenderer.prototype`, but three.js r128 puts those methods on each renderer. `assets/fleet/lod.js` now draws the 1,083 stations, ships and satellites by size on screen: the full model close up, a light instanced copy when small.

| Measured on the Mac (Iris Plus, 1440 × 900) | Before | After |
|---|---|---|
| Cosmos, draw calls a frame | 44,632 | about 700 |
| Cosmos, processor and graphics time a frame, one after the other | 509 ms | 18 to 22 ms at full Retina, 14 to 15 ms at 1.5 |
| Ships, 8 cards, the same | 24 ms, 1,805 calls | 16 ms, 230 calls |
| Cosmos and Ships left alone for 30 s | never stop | nothing drawn |

  - In use the two overlap, so a frame should fit in 16.7 ms; the pane used for measuring was hidden, so the rate on screen was **not** measured. If frames stay slow while the scene is moved, Cosmos steps from 2 to 1.5 to 1.25 pixels per CSS pixel and stays there.
  - The 4K, 8K and 16K buttons still work, but Native HD is the default: the screen cannot show more.
- **Cosmos in the light theme:** titles, study-guide questions and answers were nearly invisible (contrast 1.0 to 1.6). Everything is now at least 4.5.
- **Motion** (`.agents/ui-motion.yml`: Preset A, without M1, M3 and D5). An entry opens with one movement instead of three, starts on the tap (a fixed 140 ms wait is gone), and turns round from where it is when tapped again. 48 interruption cases pass; before, a second tap within half a second was often lost. Folia's page turn is reversible too.
- **The site's Motion setting decides everywhere.** Several places read only the system's Reduce Motion, so with that on, Folia's pages did not turn even though Cursus was set to Dynamic (Full), its default.
- **The painting drifts on the dashboard only** and holds still while a page is open. The slideshow and its pause button are as before; pausing now also stops the drift.
- **The two-well coring rig (Fig 2)** on the dashboard and in Mensura: `tools/rig` → `assets/coring-rig.js` (340 KB, fetched only when it comes near the screen; not in the backup). SVG, not WebGL. It counts with `assets/mensura-model.js`, the same code as Mensura. It moves once, by what is new since it was last seen (`cursus-rig-v1`, this browser only).
- **The rigs rebuilt from sources (after Stage 4):** both rigs are now true to scale. Logica follows Rig #3 (12 ft substructure, kelly) and Philosophia Naturalis follows Norton Rig #2 (13 ft substructure, top drive), on the nearest API derrick sizes, 18A and 19. The core stands in its barrel, cut open, with a hollow core head. 72 of 109 dimensions have a title and page; the rest are marked as judgements. The preventers (Cameron, SLB), top drive (Canrig T250, Nabors), pumps (Weatherford MP10), shakers (M-I SWACO, SLB) and core barrel (Halliburton) follow the makers' own sheets for equipment of the same rating or duty; ExxonMobil, BP, Equinor and ConocoPhillips appear as comparisons with real rigs and cores. Skills chain: `skill-router → cad → anatomy`, with the solid model checked for size and collisions before the drawing was made.
- **"Reviewed" (`rev2`) was left out** of the totals in both trackers, the dashboard, Mensura and Repetitio, so raising an entry from Done in Class to Reviewed would have lowered them. No entry had that status yet.
- **At rest:** main thread 0% on every page.
- **Not checked:** Safari and the iPad.

### Stage 5: Limits and hardening (built)
Chain: `skill-router` → `break-ui` → `axe-accessibility` → `21st-ui-review` → `learn-taste`. Each fault below was found by a check that now stays in `tools/checks`.

- **Data (`break-ui`, 15 cases on every page).**
  - Edits could be lost without a word: if another device's clock ran ahead, a new save was stamped older than the copy it changed, and the older copy won the next merge. A save is now always stamped later than what it changes.
  - Mensura forecast from impossible dates ("since 1 Jan 1970"). Dates before 2020 and in the future now count as unknown.
  - A data file cut short left Folia and Repetitio loading for ever. It is asked for again once; after that the page says so and offers **Try again**.
  - `sw.js` kept anything marked "200 OK" and passed server errors straight on. It now keeps only good answers and falls back to the kept copy.
- **Reading (`axe-accessibility`, plus contrast from the pixels).**
  - The glass had stopped blurring the paintings: a finished animation was still holding on to the page. It blurs again, and the Blur slider works.
  - Every tab of the two trackers except Tracker had its text on the bare painting, in places near 1:1. It now sits on a reading sheet. Text on glass is stronger. All 12 paintings pass on the dashboard, and the 8 of each tracker, in both themes.
  - axe: from 50 violations to 0, over 96 views.
- **Keyboard.** The progress strips took 427 and 700 Tab presses to pass; now one. Folia's closed sheets were still in the Tab order. An open sheet takes the focus and gives it back.
- **The Constellation button** lay under the painting's caption and could not be clicked while the paintings were on. It now sits above it.
- **The slideshow** asked Wikimedia for a new painting every 1.5 s for ever when it was refused. It now waits, longer each time. The page behind is paper, not white, until a painting arrives.
- **`21st-ui-review`** (`21st check`): 233 notes, no defect. 198 are fonts set through the site's own tokens, 34 are capitals in labels, and one is a link the tool misread.
- **Safari's engine (WebKit 26.6)** is now tested as well: all 15 cases, axe, the keyboard, the offline copy, and tapping through every page as an iPad Pro 11, upright and on its side, and an iPhone 14.
- **On every pull request:** `.github/workflows/checks.yml`.
- **Recording decisions:** `learn-taste` only proposes; its rules go into DESIGN.md once Daniel approves them.
- **Not checked:** speed and heat on the real iPad and Mac. `docs/IPAD-CHECK.md` is the list. Contrast was measured in Chrome's engine only.

## 6. Order and why

0 → 1 → 2 → 3 → 4 → 5.

- **Stage 1 comes before the feature stages** because the history shows features without a budget turn into iPad crashes.
- **Stage 2 is next** because it is self-contained and the data already exists.
- **Stage 3 builds on Stage 1's on-demand loading** for its search index.
- **Stage 4 comes last among the features** so motion and figures are measured against a site that already meets its budget.

## Rules every stage keeps

- Work on a branch and merge through a PR, never committing to `main` directly.
- Never change localStorage keys or record schemas.
- Never edit `cursus-progress-ui.js` fix markers.
- Never show the library `path` field.
- No invented quotations or claims about Hugon.
- `DESIGN.md` decides palette, fonts and tone.
- Run `build_single.py` and `verify_cursus.py` (ALL CHECKS PASSED) before each PR.
