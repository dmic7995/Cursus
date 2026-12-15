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

*Custom Pre-1955 Palettes:* `assets/aesthetics-selector.css` and `assets/aesthetics-selector.js` map 33 WCAG-AA-verified pre-1955 vestments and religious-order palettes onto these semantic tokens without mutating Cursus's native `data-theme` attribute.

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
| **Experience** | `pages/cosmos.html`, `pages/ships.html`, `assets/anatomy/*.html` | Unobstructed stage, tactile mechanisms, zero backdrop-filter over live WebGL |

---

## 3. Apple HIG Craft & Accessibility Floor (`apple-design`)

1. **Hit Targets:** Minimum `32px` height on fine pointers (desktop) and **`44×44px`** on `@media (pointer: coarse)` (iPad / iPhone) with `touch-action: manipulation`.
2. **No iOS Auto-Zoom:** Inputs, selects, and textareas enforce `font-size: 16px` on coarse pointers.
3. **Keyboard Focus:** Every interactive element (`button`, `a`, `select`, `input`, `summary`) exposes a crisp `:focus-visible { outline: 2px solid var(--rubric); outline-offset: 2px; }`.
4. **Hover Gating:** Wrap hover-only visual shifts in `@media (hover: hover)` so touch taps never leave sticky hover states.
5. **Safe Areas:** Fixed bars, floating docks, and toasts respect `env(safe-area-inset-top/right/bottom/left)`.
6. **Motion & Transparency:** Honor `@media (prefers-reduced-motion: reduce)` (disable animations/transitions) and `@media (prefers-reduced-transparency: reduce)` (opaque `var(--panel)` fallback for blurred surfaces).
7. **Reversible Bulk Actions:** Any section-wide status or skip mutation must expose an inline non-blocking **Undo** toast (`role="status"`, `aria-live="polite"`).

---

## 4. Anatomy Isometric Instrument Rules (`anatomy`)

* **The Object Is the Explanation:** Physical analogies and cosmological/nautical diagrams are built as concrete bench instruments (e.g., `assets/anatomy/thomist-orrery-plate.html`) driven by one pure JS state model—never abstract boxes-and-arrows or statistical charts.
* **Shading & Depth:** Solid paper-filled isometric geometry painted back-to-front in four-tone shading (`lo` base, `mid` structure, `hi` subject, `lit` single focal element) with zero floating leader lines.
* **Framing:** Every plate sits inside an instrument card (`Fig n` top-left, short title top-right, interaction hint bottom-left, live numeric/state readout bottom-right).
* **Dual Theme & Budget:** Every standalone plate supports both **Mensura** (light parchment/crimson/gilt) and **Nocturne** (deep sanctuary navy/ivory/azure/gold), stays under **400 KB** (`< 500 KB` repo ceiling), degrades cleanly under `prefers-reduced-motion`, and loads on demand without inflating `Hugon_s_Cursus_Tracker.html`.
