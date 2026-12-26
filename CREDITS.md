# Open-Source Credits & Attributions

Folia (`pages/folio.html`) is written in plain vanilla HTML, CSS, and JavaScript with no build step and no runtime framework dependencies. Several interaction mechanics, physics formulas, and layout algorithms were studied from permissive open-source repositories and reimplemented in small vanilla modules:

- **StPageFlip** (`Nodlik/StPageFlip`) — Page-flip fold line, corner curl, and shadow geometry.
  MIT License — Copyright (c) 2020 Nodlik.
- **Vaul** (`emilkowalski/vaul`) — Drawer detents, velocity-based snapping, and 1:1 handle drag feel.
  MIT License — Copyright (c) 2023 Emil Kowalski.
- **d3-force** (`d3/d3-force`) — Velocity Verlet integration, alpha decay, and Barnes–Hut quadtree many-body repulsion for the Weave layout.
  ISC License — Copyright 2010-2026 Mike Bostock.
- **use-gesture** (`pmndrs/use-gesture`) — Gesture thresholds, axis locking, pointer-origin pinch-zoom, and wheel-vs-trackpad detection.
  MIT License — Copyright (c) 2018-present Paul Henschel <drcmda@gmail.com>.
- **Motion** (`motiondivision/motion`) — Visual duration + bounce parameterization mapped to spring stiffness and damping.
  MIT License — Copyright (c) 2024 Motion B.V.
- **Uiverse Galaxy** (`uiverse-io/galaxy`) — CSS segmented control and toggle micro-geometry, fully restyled to Cursus design tokens.
  MIT License — Copyright (c) 2023 Uiverse.io.

Animation patterns from `animate-ui/animate-ui` were reviewed conceptually only; all code is written from scratch.

These credits cover Folia as developed on the `folia-scenes` branch (v6, 19 December 2026). The Folio page on `main` carries the drawer detents, spring stiffness and damping, and segmented-control work; credits for mechanics it no longer uses are kept so the record stays complete.
