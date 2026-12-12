# Cursus — Hugon's *Cursus Philosophiae Thomisticae* Study Tracker

A modular, offline-capable, dual-model-maintained web application and seminary study tracker for **Fr. Édouard Hugon, O.P.'s *Cursus Philosophiae Thomisticae*** (*Logica* and *Philosophia Naturalis*: *Cosmologia* & *Biologia et Psychologia*).

**Live Site:** `dmic7995.github.io/Cursus/`

---

## What This Repository Is Meant For

`Cursus` serves as a personal, long-term philosophical study environment and structured reference corpus designed around four core goals:

1. **Structured Seminary Study & Class Progress Tracking**
   Track reading, class coverage, and review status across every tract, question, and article of Hugon's *Logica* and *Philosophia Naturalis*—with collapsible section cards, segmented progress bars, study guides, and cross-device progress synchronization backed by GitHub (`data/progress/`).
2. **Verbatim Primary-Source & Scholastic Mapping**
   Preserve verified Latin quotations from Hugon's *Cursus* alongside mapped Thomistic and classical authorities (`data/natural/authorities.json`), adhering strictly to **pre-1955 Catholic and Scholastic sources**.
3. **Interdisciplinary Petroleum Engineering Library Referencing**
   Pair Scholastic philosophical principles (cause, substance, hylomorphism, powers, logical division, and scientific method) with **100%-verified verbatim passages** from a local technical petroleum engineering library (`petro_index.sqlite`) and reservoir analogies—bridging classical Thomistic philosophy of nature with applied engineering physics.
4. **Zero-Build, Offline-First, Dual-Model Maintainability**
   Originally created as a single-file Claude HTML artifact and split into modular HTML pages and `< 500 KB` JSON chunks so that **Claude** (Desktop / Code), **Gemini** (Web MCP & Antigravity CLI `agy`), and **local Mac models** can inspect, verify, and evolve the site safely on GitHub without hitting API file-size limits—while GitHub Actions automatically rebuilds a self-contained single-file archival backup (`Hugon_s_Cursus_Tracker.html`) on every push.

---

## Core Modules & Features

### 1. Dashboard Shell & Pre-1955 Aesthetics (`index.html`, `assets/`)
* **Unified Navigation & Smooth Transitions (`assets/transitions.js`, `assets/loader.js`):** Zero-build static shell that loads modular study pages cleanly with Safari-friendly cross-fade transitions.
* **Pre-1955 Liturgical & Low-Strain Aesthetics Selector (`assets/aesthetics-selector.css`, `assets/aesthetics-selector.js`):** Rubricated Liturgical Printing Light/Dark themes and low-strain palettes with independent UI/body font, font-size, and line-height controls, synchronized across the main shell and embedded iframes via origin-verified `postMessage` (see `docs/AESTHETICS_INTEGRATION.md`).
* **Offline Support (`sw.js`):** Service Worker caching static assets and JSON data so the tracker remains usable offline in standard Safari and Brave tabs.
* **Cross-Device Progress Sync (`assets/sync.js`, `data/progress/`):** Saves study states locally in `localStorage` and optionally syncs progress JSON files back to GitHub using a user-supplied browser PAT (never stored in the repository).

### 2. *Logica* & Reservoir–Logic Bridge Pages (`pages/logic.html`, `pages/logic/`)
* **Complete *Logica* Coverage:** All **74 modules** mapped and indexed (`data/logica/content/BANK.json`, `_index.json`, `HT/`, `U/`), paired with **186 verified petroleum-library references** (`data/logica/lib.json`).
* **Dedicated Analogical Bridge Pages:**
  * `pages/logic/field-life.html` — *The life of a field, read with Hugon's Logic*
  * `pages/logic/triplex.html` — *Triplex objectum Logicae, read through a reservoir*

### 3. *Philosophia Naturalis* (`pages/natural.html`, `data/natural/`)
* **Complete *Cosmologia* & *Biologia et Psychologia* Corpus:** All **79 modules (`S0`–`S78`)** mapped and referenced, with entries sharded into ordered JSON chunks (`data/natural/entries/part-01.json`, `part-02.json`, `part-03.json`) kept under ~400 KB each.
* **Supporting Datasets:** Primary Scholastic authority quotes (`authorities.json`), petroleum library references (`lib.json`, `lake.json`), section metadata (`sections.json`), study guides (`study-guide.json`), and recovery snapshots (`recovery.json`).
* **Unified Class Progress Cards (`assets/cursus-progress-ui.js`):** Groups articles into collapsible section cards matching *Logica*, with summary counts, 4px segmented progress bars, bulk status controls, and four-state tracking—including **"Done in Class"** (`rev`) and forest-green **"Reviewed"** (`rev2`).

### 4. Interactive 3D & Visual Modules (`pages/cosmos.html`, `pages/ships.html`)
* **Cosmos Model (`pages/cosmos.html` + `data/cosmos/`):** Interactive cosmological model paired with study-guide datasets (`all-study-guides.json`, `study-guide-q.json`).
* **Ship Preview (`pages/ships.html`):** Interactive ship visual module styled in the Cursus Rubricated Liturgical Printing Light/Dark palette (`UnifrakturMaguntia`, `EB Garamond`, `IBM Plex Sans`).
* **3D Performance Layer (`assets/perf-3d.js`):** Implements predictive FOV culling and Dynamic Resolution Scaling (DRS) for smooth rendering across desktop and iPad browsers.

---

## Repository Layout

```text
Cursus/
├── index.html                        # Main dashboard shell & navigation entry point
├── sw.js                             # Offline Service Worker (Safari / Brave support)
├── .nojekyll                         # Serves static files directly on GitHub Pages
├── Hugon_s_Cursus_Tracker.html       # Auto-rebuilt single-file offline backup (DO NOT EDIT)
│
├── CONTEXT.md                        # Canonical architecture, conventions & sync rules
├── GEMINI.md                         # Local Gemini / Antigravity CLI (agy) operating guide
├── HANDOFF.md                        # Structured dual-model task queue (Claude <-> Gemini)
├── PARALLEL_HANDOFF.md               # Concurrent Claude-collects / Gemini-organizes protocol
├── LIBRARY-REFERENCING.txt           # Full specification of the library referencing system
│
├── pages/
│   ├── logic.html                    # Logica tracker & library reference viewer
│   ├── logic/
│   │   ├── field-life.html           # Reservoir-Logic essay: "The life of a field..."
│   │   └── triplex.html              # Reservoir-Logic essay: "Triplex objectum Logicae..."
│   ├── natural.html                  # Philosophia Naturalis (Cosmologia & Biologia/Psychologia)
│   ├── cosmos.html                   # Interactive Cosmos Model & study guides
│   └── ships.html                    # Interactive Ship Preview module
│
├── assets/
│   ├── aesthetics-selector.css/.js   # Pre-1955 liturgical & low-strain theme/typography module
│   ├── cursus-progress-ui.js         # Collapsible section progress cards & status controls
│   ├── loader.js                     # Modular data & script loader
│   ├── manifest.json                 # Asset & data chunk manifest
│   ├── perf-3d.js                    # Predictive FOV culling & DRS for 3D views
│   ├── sync.js                       # Client-side GitHub progress synchronization
│   └── transitions.js                # Cross-fade page transitions
│
├── data/
│   ├── logica/                       # Logica content bank (BANK.json, HT/, U/) & lib.json
│   ├── natural/                      # sections.json, authorities.json, lib.json, lake.json,
│   │   └── entries/part-01..03.json  # Sharded Natural Philosophy entries (< 400 KB per chunk)
│   ├── cosmos/                       # all-study-guides.json, study-guide-q.json
│   └── progress/                     # Synced study progress (_meta, logic-tracker, natphil, etc.)
│
├── docs/
│   ├── AESTHETICS_INTEGRATION.md     # Theme selector architecture & iframe integration notes
│   └── local-models.md               # Local model guidance for agy (GLM-OCR, Qwen3-Embedding, FinBERT)
│
├── tools/
│   ├── verify_cursus.py              # End-to-end integrity, JSON, schema & script verifier
│   ├── build_single.py               # Rebuilds single-file Hugon_s_Cursus_Tracker.html backup
│   ├── cursus_lib.py                 # Shared Python utilities for Cursus scripts
│   ├── parallel_handoff.py           # Staging & mutual cross-check helper for dual-model work
│   ├── gemini_library_mapper.py      # Unified CLI wrapper for the library_mapper toolkit
│   ├── claude-handoff.yml            # Staged GitHub Actions workflow for Claude Code handoffs
│   ├── split_cursus.py               # Historical one-time artifact splitter (DO NOT RE-RUN)
│   └── library_mapper/
│       ├── mac_lib.py                # Strictly read-only (?mode=ro) FTS5 connector to petro_index.sqlite
│       ├── repo_map.py               # Status, OUTLINE flattening, quote/schema validation & chunking
│       ├── gemini_map_runner.py      # Batch mapping & referencing orchestrator
│       └── README.md                 # Mac setup & CLI usage guide
│
└── .github/workflows/
    └── rebuild-backup.yml            # Automatically rebuilds Hugon_s_Cursus_Tracker.html on push
```

---

## Library Referencing & Verification Pipeline

The referencing mechanics are formally specified in [`LIBRARY-REFERENCING.txt`](LIBRARY-REFERENCING.txt) and implemented for this modular repository in [`tools/library_mapper/`](tools/library_mapper/):

* **Read-Only Local Library Access (`mac_lib.py`):** Queries a local macOS SQLite FTS5 index (`petro_index.sqlite`, covering ~6,766 documents and ~168,493 indexed pages) strictly in `?mode=ro` read-only mode so source libraries are never modified.
* **Strict Quote Verification:**
  * Every mapped Hugon Latin quotation (`q`) is fuzzy-verified (`>= 90` via `rapidfuzz`) against the primary Latin OCR text.
  * Every petroleum engineering reference passage (`pd`) must score **`100`** on `mac_lib.py check` against the exact indexed document and page.
* **Automatic Chunk Management (`repo_map.py`):** Validates entry schemas, prunes completed items from `OUTLINE`, updates counters, and automatically splits `data/natural/entries/part-NN.json` near 400 KB to stay safely under GitHub's 1 MB API limit.
* **Unified Verification (`tools/verify_cursus.py`):** Validates JSON integrity, cross-references, and script syntax before commits are pushed.

---

## Dual-Model & Multi-Agent Collaboration Workflow

`Cursus` is built to be maintained concurrently by **Claude**, **Gemini** (via GitHub MCP Server and Antigravity CLI `agy`), and **local Mac models** without clobbering work:

* **Orient First:** Every model reads [`CONTEXT.md`](CONTEXT.md) (and [`GEMINI.md`](GEMINI.md) / [`PARALLEL_HANDOFF.md`](PARALLEL_HANDOFF.md) as applicable) before making edits.
* **Read-Before-Write Safety:** Always fetch the latest file contents and blob SHA from `main` immediately before editing.
* **Disjoint Lanes & Mutual Cross-Checks:** When running concurrent workflows (`PARALLEL_HANDOFF.md` + `tools/parallel_handoff.py`), Claude handles primary collection and doctrinal/textual verification while Gemini handles organization, schema normalization, and validation, with cross-model sign-off before closing batches.
* **Ecosystem Connections:** `Cursus` belongs to the broader `dmic7995` scholarship toolkit—providing Scholastic philosophical bridges (e.g., *Biologia et Psychologia* on matter, form, and *potentiae*) to `dmic7995/Tempus-et-Relativitas` (*Mensura, Numerus, Pondus*), feeding study progress into `dmic7995/breve-matutinum`, and logging development telemetry to `dmic7995/Token-Analytics`.

---

## Quick Start (Local Preview & Verification)

### 1. Preview the Website Locally
No build step or Node bundler is required:

```bash
gh repo clone dmic7995/Cursus
cd Cursus
python3 -m http.server 8000
```

Open `localhost:8000` in your browser.

### 2. Run Repository Integrity Checks
```bash
python3 tools/verify_cursus.py
```

### 3. Check Local Mac Library Connection & Mapping Status
Requires Python 3.10+ (e.g., `~/cursus-venv`) with `rapidfuzz` (and `google-genai` if using the API runner), plus `CURSUS_LIBRARY_DIR` (or `CURSUS_PETRO_DB`) pointing to the folder containing `_Claude Reference Index/petro_index.sqlite`:

```bash
export CURSUS_LIBRARY_DIR="/path/to/Petroleum Stuff"
python3 tools/library_mapper/mac_lib.py ping
python3 tools/library_mapper/repo_map.py status
```

See [`tools/library_mapper/README.md`](tools/library_mapper/README.md) and [`GEMINI.md`](GEMINI.md) for full local CLI instructions.

---

## Architecture & Editorial Guardrails

* **File-Size Ceiling:** Keep every module and JSON chunk strictly under **500 KB** (target ~400 KB). Split large arrays into ordered `part-NN.json` files.
* **Protected Files:** Never manually edit `Hugon_s_Cursus_Tracker.html` (it is automatically rebuilt by `.github/workflows/rebuild-backup.yml` via `tools/build_single.py`), and never re-run `tools/split_cursus.py`.
* **Secrets & Privacy:** Never commit GitHub Personal Access Tokens, API keys, or local credentials to the repository. Browser sync tokens live strictly in local browser storage / macOS Keychain.
* **Source Discipline:** All Catholic philosophical and theological material adheres strictly to pre-1955 Scholastic sources.
* **Keep Docs in Sync:** Whenever a new page, data chunk, or structural convention is introduced, update `CONTEXT.md` (and `assets/manifest.json` where applicable) in the same commit.
