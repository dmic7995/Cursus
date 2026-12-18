---
name: cursus-design-guard
description: "Apply Cursus gilt/Nocturne styling, tile motion, and #cx-veil transitions respecting DESIGN.md. Do not use for WCAG CLI audits, Tempus diagrams, or backend scripts."
---
# Cursus Design & Motion Guard

Use when styling, polishing motion, or adjusting visual transitions in `dmic7995/Cursus`.

## Source of Truth
- Read `DESIGN.md` before changing colors, typography, spacing, borders, or easing timings.
- Respect `STAGE_TIME`, `TAP_BEAT_MS`, and `prefers-reduced-motion` crossfade fallbacks.

## Workflow
1. Keep big-tile motion calm and GPU-friendly (`transform`/`opacity` on touch; height fold on desktop).
2. Preserve `#cx-veil` ecclesiastical rubric/gilt-ruled border transitions and `localStorage` first-paint snapshot hydration to prevent reload flashes.
3. Hand off to `python3 tools/verify_cursus.py` after any CSS/JS change touching interactive elements.

## Guardrails
- Do NOT run automated Playwright/axe CLI audits under this skill (use `axe-accessibility`).
- Do NOT alter functional open/close listener guards while tuning animations.
- Manual-only for Claude; default design/polish skill for Gemini.
