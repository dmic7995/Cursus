# DESIGN.md — Hugon's *Cursus* Design System

Canonical visual, interaction, accessibility, and technical-illustration specification for **`dmic7995/Cursus`** (codified via `impeccable`, `apple-design`, and `anatomy`). All contributors—Claude, Gemini, and `agy`—must honor these tokens and surface modes rather than introducing ad-hoc styles.

---

## 1. Visual Identity ("The Brief Wins")

**House Style:** *Rubricated Liturgical Printing* (pre-1955 Catholic Scholastic press aesthetic).

### Semantic Color Tokens (WCAG AA >= 4.65:1 Verified)

| Role | Light Mode (Parchment) | Dark Mode (Candlelit Vellum) | Usage |
| :--- | :--- | :--- | :--- |
| `--bg` | `#f7f0de` | `#15110d` | Page ground (60%) |
| `--panel` | `#fbf7ed` | `#1e1812` | Cards, drawers, primary surfaces (30%) |
| `--tint` | `#f0e6cf` | `#272017` | Recessed controls, blockquotes, subtle fills |
| `--ink` | `#22190f` | `#efe6d5` | Primary body text & headings |
| `--mute` | `#6b5d4e` | `#afa08b` | Secondary metadata & labels |
| `--line` | `#d9cbae` | `#3e3226` | Hairline rules & card insets |
| `--rubric` | `#a11a1e` | `#e05a5d` | Primary accent, active controls, rubricated initials (10%) |
| `--gilt` | `#866a2a` | `#d4ae5a` | Secondary highlight, scholarly quotation rules |
| `--rev2` | `#2b633c` | `#6eb884` | "Reviewed" progress state (distinct from "Done in Class") |

*Custom Pre-1955 Palettes:* `assets/cursus-appearance.js` holds the 6 curated pre-1955 palettes (Lethielleux, Ditchling, Beeswax, Albus, Viridis, Dominican), each with light and dark values mapped onto these semantic tokens without mutating Cursus's native `data-theme` attribute. (The former `assets/aesthetics-selector.*` files were removed in commit 2874fa2.)

### Typography Scale
* **Display (`--fraktur`):** `"UnifrakturMaguntia", "EB Garamond", Georgia, serif` — masthead `h1` only.
* **Body (`--serif`):** `"EB Garamond", "Iowan Old Style", Georgia, serif` — fluid root `clamp(16px, calc(13.5px + 0.36vw), 21.5px)`, line-height `1.58–1.64`.
* **UI Controls (`--sans`):** `"IBM Plex Sans", system-ui, -apple-system, sans-serif` — buttons, tabs, badges, counts, metadata.
* **Minimum Type Floor:** Never drop UI labels below `12px` (`11px` absolute minimum on dense metadata); never use thin/light weights at small sizes.

---

## 2. Surface Modes (`impeccable`)

| Mode | Surfaces | Design Priority |
| :--- | :--- | :--- |
| **Operate** | `index.html`, `pages/logic.html`, `pages/natural.html` | Scanability, collapsible section progress cards, bulk Undo toast, lean chrome |
| **Read** | `pages/logic/field-life.html`, `pages/logic/triplex.html`, entry prose | Reading comfort, `1.58–1.64` leading, clean bilingual/Latin-English separation |
| **Experience** | `pages/cosmos.html`, `pages/ships.html`, `assets/anatomy/*.html` | Unobstructed stage, tactile mechanisms, zero `backdrop-filter` over live WebGL |

---

## 3. Dynamically Illuminated Liquid-Glass Modular Housing (`apple-design` + `anatomy` + `impeccable`)

Implemented globally via **`assets/cursus-appearance.js`** (`data-glass="on" | "subtle" | "off"`) and mirrored in standalone Anatomy plates (`assets/anatomy/thomist-orrery-plate.html`), augmenting existing boxes and modules **without altering their markup, liturgical double-ruled insets, or status left-borders**:

* **Optical Composition:** Layers a palette-adaptive translucent ground (`color-mix(in srgb, var(--panel) 84–93%, ...)`), a crisp top-edge specular bevel (`inset 0 1px 0 var(--lg-rim-top)`), an inner hairline refractive gasket (`--lg-rim-inner`), and a subtle `rAF`-throttled pointer-reactive illumination spotlight (`--lg-x`, `--lg-y`) on fine pointers.
* **Surface-Mode Discipline:**
  * **Floating Functional Layer** (`.cursus-fab-popover`, `.cursus-fab-menu`, `.cursus-fab-sec`, `.k-sticky`, `.sticky`): `16px` Liquid Glass blur + specular rim.
  * **Operate Cards** (`.vol`, `.rf-card`, `.cx-unit`, `.k-unit`): `12–14px` translucent housing preserving double-ruled borders.
  * **Read Entries** (`.entry`, `.k-entry`): `>= 92%` high-opacity vellum tint with subtle top-edge sheen so WCAG AA text contrast never degrades.
  * **WebGL / 3D Panels** (`.cx-liturgical-panel`, `.card`, `.ship-card`, `.workbench-dialog`): Specular rim and pointer illumination **only** (`backdrop-filter: none` enforced by `perf-3d.js` to avoid WebKit/Metal compositing lag).
* **Accessibility Fallbacks:** Automatically collapses to solid `var(--panel)` with zero blur under `@media (prefers-reduced-transparency: reduce)`, and locks illumination cleanly at top-center (`50% 0%`) under `prefers-reduced-motion: reduce` or `data-motion="reduced"`.

---

## 4. Apple HIG Craft & Accessibility Floor (`apple-design`)

1. **Hit Targets:** Minimum `32px` height on fine pointers (desktop) and **`44×44px`** on `@media (pointer: coarse)` (iPad / iPhone) with `touch-action: manipulation`.
2. **No iOS Auto-Zoom:** Inputs, selects, and textareas enforce `font-size: 16px` on coarse pointers.
3. **Keyboard Focus:** Every interactive element (`button`, `a`, `select`, `input`, `summary`) exposes a crisp `:focus-visible { outline: 2px solid var(--rubric); outline-offset: 2px; }`.
4. **Hover Gating:** Wrap hover-only visual shifts in `@media (hover: hover)` so touch taps never leave sticky hover states.
5. **Safe Areas:** Fixed bars, floating docks, and toasts respect `env(safe-area-inset-top/right/bottom/left)`.
6. **Motion & Transparency:** Honor `@media (prefers-reduced-motion: reduce)` and `@media (prefers-reduced-transparency: reduce)`.
7. **Reversible Bulk Actions:** Any section-wide status or skip mutation must expose an inline non-blocking **Undo** toast (`role="status"`, `aria-live="polite"`).

---

## 5. Anatomy Isometric Instrument Rules (`anatomy`)

* **The Object Is the Explanation:** Physical analogies and cosmological/nautical diagrams are built as concrete bench instruments (e.g., `assets/anatomy/thomist-orrery-plate.html`) driven by one pure JS state model—never abstract boxes-and-arrows or statistical charts.
* **Shading & Depth:** Solid paper-filled isometric geometry painted back-to-front in four-tone shading (`lo` base, `mid` structure, `hi` subject, `lit` single focal element) with zero floating leader lines.
* **Framing:** Every plate sits inside an instrument card (`Fig n` top-left, short title top-right, interaction hint bottom-left, live numeric/state readout bottom-right).
* **Dual Theme & Budget:** Every standalone plate supports both **Mensura** (light parchment/crimson/gilt) and **Nocturne** (deep sanctuary navy/ivory/azure/gold), stays under **400 KB** (`< 500 KB` repo ceiling), degrades cleanly under `prefers-reduced-motion`, and loads on demand without inflating `Hugon_s_Cursus_Tracker.html`.

---

## 6. Shared Refinement Layer (`assets/cursus-system.js`)

A presentation-only layer injected by the loader into every page after the page and module styles. It never changes markup, ids, data attributes, storage keys or behaviour, so the art, Liquid Glass housing, motion and modular sections are untouched. Its rules:

1. **Latin glyphs:** `[lang="la"]` text switches off EB Garamond's Latin `locl` substitutions (which set *u* as *v*, e.g. "Vocabvli fortvna").
2. **Open reading stage:** the entry uses the full stage width as two balanced facing columns (Hugon | analogy), each block capped near 70ch. The earlier 66ch cap applied to both columns together and left half the stage empty.
3. **Reading prose:** inside an open entry, prose is set in `--serif` in both trackers; `--sans` stays for controls, counts and citations.
4. **Labels:** section labels inside open entries are serif small caps in sentence case (no tracked uppercase); each label keeps its own colour.
5. **Rail arrows** sit in their own gutter on wide fine-pointer screens instead of covering tiles.
6. **Section header:** the progress fraction stays on the title row; on phones an open entry's status controls sit under its title.
7. **Figure–ground:** while a module is open, the other tiles in its section step back to 62% opacity (full on hover or focus; no transition under reduced motion).

The shared `spring()` in `cursus-motion-fx.js` integrates in fixed 1/120 s steps (identical on 60 Hz and 120 Hz displays) and defaults to critical damping, `d = 2·√k`; callers that pass their own damping keep it.

---

## 7. Cursus 5-Ring Skills Hierarchy & Scholarly Instrument Layer (`assets/cursus-scholarly.js`)

Cursus places **Scholarship, Curriculum Structure & Rubricated Liturgical Press Identity** at Ring 0 (`cursus-library-map`, `chicago-ish`, `study-tracker-builder`, `cursus-design-guard`) with **Quiet Polish (`Preset A`)** motion and **Study Analytics** strictly subordinate and read-only:

1. **Typographic & iPad Ergonomics (`assets/cursus-system.js` §8–§11):** Optical `text-wrap: pretty`, `hanging-punctuation` on Latin blockquotes, `tabular-nums` on counts/fractions, gilt-tinted column divider between Hugon & Analogy columns, guaranteed `44×44px` coarse-pointer targets & `16px` input anti-zoom on iPad/iPhone Safari, solid fallback under `prefers-reduced-transparency: reduce`, and a clean pre-1955 `@media print` study-sheet stylesheet.
2. **Scholastic Command Palette (`⌘K` / `/`):** Zero-CPU-at-rest live search over every section, subsection tile, Latin incipit, English gloss, and study status with keyboard navigation (`↑`/`↓`/`Enter`/`Esc`) and focus restoration. Jumps via native click handlers without mutating progress or module structure.
3. ***Lectio* Focus Reading Mode (`F`):** Dims surrounding chrome/inactive sections so the open facing-column manuscript takes center stage with a 2.5px gilt reading-progress hairline and `[` / `]` sub-module stepping.
4. **Subordinate Read-Only Study Progress Ledger (`A`):** Wilke proportional-ink status bar, Storytelling-with-Data headline computed strictly from live DOM counts, sortable section readiness breakdown, and Recommended Next Study Queue.
5. **Pre-1955 Chicago Citation Copy & Constellation Spotlighting:** One-click Chicago citation copy for any open entry with accessible `role="status"` toast, plus status-filter spotlighting (`Grey + 1 accent`), hover labels, and focus restoration in `assets/cursus-constellation.js`.
