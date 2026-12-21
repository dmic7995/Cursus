# Cursus — Napkin Runbook

Recurring invariants for `dmic7995/Cursus`. Read before touching UI, scripts, or build tooling.

## 1. Non-Negotiable Invariants
- **Never touch progress storage or schemas:** `data/progress/**`, `localStorage["hugon-natphil-v1"]`, and `localStorage["hugon-logica-merged-v1"]` are strictly off-limits to UI polish layers.
- **Never alter module/subsection/paragraph DOM structure:** Keep `.cx-nat-sec`, `.cx-tile`, `.entry`, `.k-entry`, `.ecols`, `.k-ecols`, and `data/` intact.
- **No `</script` inside any asset in `assets/*.js`:** `tools/cursus_lib.py` asserts `"</script" not in code.lower()` when rebuilding `Hugon_s_Cursus_Tracker.html`.
- **No file >= 500 KB** except `Hugon_s_Cursus_Tracker.html` (enforced by `tools/verify_cursus.py`).
- **Keep `assets/loader.js`, `tools/cursus_lib.py`, and `sw.js` in lockstep** whenever adding or updating a shared asset.

## 2. Surface Mode & Device Guards
- **Zero `backdrop-filter` over WebGL** (`pages/cosmos.html`, `pages/ships.html`). Skip injecting floating glass overlays on WebGL pages.
- **iPad Safari first-class:** `44×44px` minimum hit targets on `(pointer: coarse)`, `font-size: 16px` on inputs/selects to prevent auto-zoom, `@media (hover: hover)` gating to prevent sticky hover, and `env(safe-area-inset-*)` clearance.
- **Preset A — Quiet Polish:** Honor `prefers-reduced-motion: reduce`, `prefers-reduced-transparency: reduce`, and `data-motion="reduced"`. Zero MutationObserver loops (0% CPU at rest).

## 3. Mandatory Verification Gate
Always run after any edit:
```bash
python3 -I tools/build_single.py && python3 -I tools/verify_cursus.py
```
Must print `ALL CHECKS PASSED`.
