/* Cursus Curated Pre-1955 Appearance Engine + Dynamically Illuminated Liquid-Glass Housing
   + Clickable Dashboard Module Cards (shell + all embedded iframes).
   - 6 WCAG-AA curated pre-1955 palettes (each with Light & Dark modes) inspired by
     Lethielleux, Ditchling Woodcut Press, Choir Stall & Beeswax, and Liturgical vestments.
   - Independent Body Font, Reading Size (90%–120%), Line Height (1.45–1.80), Motion, and
     Liquid-Glass Modular Housing ("on" | "subtle" | "off"), with a 1-click Housing selector
     inside the bottom-right Appearance drawer.
   - Dashboard module cards (.vol:not(.planned) in #vols and #aids): removes the "Open _____"
     button and makes the entire module card tap/click/keyboard-accessible to enter the course
     content while preserving secondary links (a.open.alt) and smooth #cx-veil transitions.
   - Persisted in localStorage["cursus-appearance-v1"]; never touches progress keys or data-theme.
   - Syncs from shell -> iframes via postMessage({ __cursus: 1, op: "appearance", cfg }). */
(function () {
  "use strict";
  if (window.__CURSUS_APPEARANCE) return;

  var KEY = "cursus-appearance-v1";
  var DEFAULTS = { palette: "lethielleux", font: "garamond", size: 100, lh: 1.58, motion: "full", glass: "on" };
  var MOTIONS = [
    { id: "full", name: "Dynamic (Full)" },
    { id: "system", name: "Match OS" },
    { id: "reduced", name: "Reduced (Fade only)" }
  ];
  var GLASS_MODES = [
    { id: "on", name: "Liquid Glass (Illuminated)" },
    { id: "subtle", name: "Subtle Bevel" },
    { id: "off", name: "Classic Solid" }
  ];

  var PALETTES = [
    {
      id: "lethielleux",
      name: "Lethielleux",
      note: "1903 Rubricated Parchment",
      swatch: ["#f7f0de", "#a11a1e"],
      light: null,
      dark: null
    },
    {
      id: "ditchling",
      name: "Ditchling Press",
      note: "1916 Woodcut Ivory & Vermilion",
      swatch: ["#efe6d4", "#a63429"],
      light: {
        bg: "#efe6d4", panel: "#f8f3e7", tint: "#e6dbc5", ink: "#1f1c18", mute: "#5c554a", line: "#cfc3aa",
        rubric: "#a63429", rubricHover: "#86261d", rubricSoft: "#c9857d", rubricBg: "#f3e2df",
        gilt: "#7b5c1c", oil: "#7b5c1c", oilBg: "#ece1c4", water: "#1d5360", waterBg: "#dae7ea", track: "#dfd4bc"
      },
      dark: {
        bg: "#171512", panel: "#211e1a", tint: "#2b2722", ink: "#f2ead9", mute: "#a99f8e", line: "#3e382f",
        rubric: "#df6c60", rubricHover: "#ee8277", rubricSoft: "#7b3933", rubricBg: "#331c1a",
        gilt: "#d5b05f", oil: "#d5b05f", oilBg: "#332917", water: "#6eb6c2", waterBg: "#172d33", track: "#2c2822"
      }
    },
    {
      id: "beeswax",
      name: "Beeswax",
      note: "Low-Strain Choir Stall & Oak",
      swatch: ["#f2e9d8", "#9e3a2e"],
      light: {
        bg: "#f2e9d8", panel: "#f9f3e7", tint: "#e8dcc6", ink: "#2c2117", mute: "#6d5b49", line: "#d5c5ab",
        rubric: "#9e3a2e", rubricHover: "#7e2b21", rubricSoft: "#c78b82", rubricBg: "#f2e3df",
        gilt: "#7f5b20", oil: "#7f5b20", oilBg: "#eee1c6", water: "#245760", waterBg: "#dce7e8", track: "#e2d4bc"
      },
      dark: {
        bg: "#1b1510", panel: "#251d16", tint: "#2f251c", ink: "#f0e6d0", mute: "#a89882", line: "#443628",
        rubric: "#d97568", rubricHover: "#e98a7d", rubricSoft: "#7a3e36", rubricBg: "#361e1a",
        gilt: "#d1a658", oil: "#d1a658", oilBg: "#362815", water: "#6db1ba", waterBg: "#182d31", track: "#30261d"
      }
    },
    {
      id: "albus",
      name: "Albus",
      note: "Festal White Silk & Gold",
      swatch: ["#f7f4ec", "#83671c"],
      light: {
        bg: "#f7f4ec", panel: "#fcfaf4", tint: "#eee9dc", ink: "#242018", mute: "#665e4f", line: "#d8d0be",
        rubric: "#9e2620", rubricHover: "#7e1c17", rubricSoft: "#c9857f", rubricBg: "#f5e6e4",
        gilt: "#83671c", oil: "#83671c", oilBg: "#f2e8cc", water: "#1e5b68", waterBg: "#ddebed", track: "#e6dfd0"
      },
      dark: {
        bg: "#161410", panel: "#201d17", tint: "#2a261e", ink: "#f7f3e8", mute: "#a59d8b", line: "#3d372b",
        rubric: "#db766a", rubricHover: "#ea8b7f", rubricSoft: "#7c3f38", rubricBg: "#351e1b",
        gilt: "#e3c478", oil: "#e3c478", oilBg: "#352c16", water: "#74bcc6", waterBg: "#162e33", track: "#2c2820"
      }
    },
    {
      id: "viridis",
      name: "Viridis",
      note: "Chasuble Pine & Gilt",
      swatch: ["#edf1ea", "#26593d"],
      light: {
        bg: "#eef2eb", panel: "#f7faf5", tint: "#e1e8dc", ink: "#1b241d", mute: "#546357", line: "#c4d1be",
        rubric: "#26593d", rubricHover: "#1b432d", rubricSoft: "#7ba38b", rubricBg: "#dfece4",
        gilt: "#84641d", oil: "#84641d", oilBg: "#efe5c9", water: "#1f5a67", waterBg: "#d9eaee", track: "#d8e2d3"
      },
      dark: {
        bg: "#111a14", panel: "#18241c", tint: "#213026", ink: "#edf2eb", mute: "#98aa9d", line: "#2f4235",
        rubric: "#6db88c", rubricHover: "#84caa1", rubricSoft: "#3a6b4f", rubricBg: "#1a3123",
        gilt: "#d5b05d", oil: "#d5b05d", oilBg: "#312915", water: "#6bb6c2", waterBg: "#152d33", track: "#223127"
      }
    },
    {
      id: "dominican",
      name: "Dominican",
      note: "O.P. Black & Cream Habit",
      swatch: ["#f4f1ea", "#23201c"],
      light: {
        bg: "#f4f1ea", panel: "#fbf9f4", tint: "#e9e4d9", ink: "#181614", mute: "#5b564f", line: "#cfc9bc",
        rubric: "#8f1d21", rubricHover: "#701418", rubricSoft: "#bd7c7e", rubricBg: "#f1e3e3",
        gilt: "#6e5826", oil: "#6e5826", oilBg: "#ebe2cb", water: "#224e5b", waterBg: "#dce6e9", track: "#dfd9cc"
      },
      dark: {
        bg: "#121110", panel: "#1b1a18", tint: "#252320", ink: "#f2efe8", mute: "#a39d93", line: "#383530",
        rubric: "#de6266", rubricHover: "#ed787c", rubricSoft: "#783638", rubricBg: "#31191a",
        gilt: "#d2b164", oil: "#d2b164", oilBg: "#312816", water: "#70b3bf", waterBg: "#162a30", track: "#282622"
      }
    }
  ];

  var FONTS = [
    { id: "garamond", name: "EB Garamond", css: '"EB Garamond","Iowan Old Style",Georgia,serif', gfont: null },
    { id: "oldstandard", name: "Old Standard TT (1900s)", css: '"Old Standard TT","EB Garamond",Georgia,serif', gfont: "Old+Standard+TT:ital,wght@0,400;0,700;1,400" },
    { id: "literata", name: "Literata (Reading)", css: '"Literata","EB Garamond",Georgia,serif', gfont: "Literata:ital,opsz,wght@0,7..72,400;0,7..72,500;0,7..72,600;1,7..72,400" },
    { id: "cardo", name: "Cardo (Aldine)", css: '"Cardo","EB Garamond",Georgia,serif', gfont: "Cardo:ital,wght@0,400;0,700;1,400" }
  ];

  var VAR_MAP = {
    bg: "--bg", panel: "--panel", tint: "--tint", ink: "--ink", mute: "--mute", line: "--line",
    rubric: "--rubric", rubricHover: "--rubric-hover", rubricSoft: "--rubric-soft", rubricBg: "--rubric-bg",
    gilt: "--gilt", oil: "--oil", oilBg: "--oil-bg", water: "--water", waterBg: "--water-bg", track: "--track"
  };

  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!o || typeof o !== "object") return Object.assign({}, DEFAULTS);
      return {
        palette: PALETTES.some(function (p) { return p.id === o.palette; }) ? o.palette : DEFAULTS.palette,
        font: FONTS.some(function (f) { return f.id === o.font; }) ? o.font : DEFAULTS.font,
        size: Math.max(90, Math.min(120, Number(o.size) || DEFAULTS.size)),
        lh: Math.max(1.42, Math.min(1.85, Math.round((Number(o.lh) || DEFAULTS.lh) * 100) / 100)),
        motion: MOTIONS.some(function (m) { return m.id === o.motion; }) ? o.motion : DEFAULTS.motion,
        glass: GLASS_MODES.some(function (g) { return g.id === o.glass; }) ? o.glass : DEFAULTS.glass
      };
    } catch (e) {
      return Object.assign({}, DEFAULTS);
    }
  }

  function save(cfg) {
    try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {}
  }

  function ensureFont(fontObj) {
    if (!fontObj || !fontObj.gfont) return;
    var id = "cursus-gf-" + fontObj.id;
    if (document.getElementById(id)) return;
    var l = document.createElement("link");
    l.id = id;
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=" + fontObj.gfont + "&display=swap";
    (document.head || document.documentElement).appendChild(l);
  }

  function ensureStyleTag() {
    var st = document.getElementById("cursus-appearance-css");
    if (st) return st;
    st = document.createElement("style");
    st.id = "cursus-appearance-css";
    (document.head || document.documentElement).appendChild(st);
    return st;
  }

  function broadcastConfigToFrames(cfg) {
    var frames = document.querySelectorAll("#stage iframe, iframe");
    var msg = { __cursus: 1, op: "appearance", cfg: cfg };
    for (var i = 0; i < frames.length; i++) {
      try {
        if (frames[i].contentWindow) frames[i].contentWindow.postMessage(msg, "*");
      } catch (e) {}
    }
  }

  /* ---------- Dynamically Illuminated Liquid-Glass Modular Housing Units ---------- */
  var HOUSING_SELECTOR = [
    ".vol:not(.planned)",
    ".rf-card",
    ".cursus-fab-popover",
    ".cursus-fab-btn",
    ".k-unit",
    ".k-entry",
    ".k-sticky",
    ".k-kdban",
    ".k-offpanel",
    ".cx-unit",
    ".entry",
    ".sticky",
    ".card",
    ".ship-card",
    ".cx-liturgical-panel",
    ".workbench-dialog",
    ".chl-stage"
  ].join(",");

  function ensureLiquidGlassCSS() {
    if (document.getElementById("cursus-liquid-glass-css")) return;
    var s = document.createElement("style");
    s.id = "cursus-liquid-glass-css";
    s.textContent =
      /* Optical Liquid-Glass tokens (adapt to Light/Dark & all pre-1955 palettes via color-mix) */
      ":root,:root[data-theme=\"light\"]{" +
        "--lg-surface:color-mix(in srgb,var(--panel,#fbf7ed) 86%,rgba(255,253,247,.52));" +
        "--lg-surface-read:color-mix(in srgb,var(--panel,#fbf7ed) 93%,rgba(255,253,247,.38));" +
        "--lg-surface-float:color-mix(in srgb,var(--panel,#fbf7ed) 82%,rgba(255,253,247,.58));" +
        "--lg-rim-top:rgba(255,254,250,.86);" +
        "--lg-rim-inner:color-mix(in srgb,var(--gilt,#866a2a) 22%,rgba(255,255,255,.45));" +
        "--lg-spot:rgba(255,253,246,.62);" +
        "--lg-halo:color-mix(in srgb,var(--gilt,#866a2a) 13%,transparent);" +
        "--lg-top-sheen:rgba(255,253,248,.52);" +
        "--lg-bot-tint:color-mix(in srgb,var(--rubric,#a11a1e) 5%,transparent);" +
        "--lg-shadow:rgba(34,25,15,.11);" +
        "--lg-shadow-hover:rgba(34,25,15,.17);" +
        "--lg-blur:12px;" +
      "}" +
      ":root[data-theme=\"dark\"]{" +
        "--lg-surface:color-mix(in srgb,var(--panel,#1e1812) 84%,rgba(255,238,200,.06));" +
        "--lg-surface-read:color-mix(in srgb,var(--panel,#1e1812) 92%,rgba(255,238,200,.04));" +
        "--lg-surface-float:color-mix(in srgb,var(--panel,#1e1812) 78%,rgba(255,238,200,.08));" +
        "--lg-rim-top:rgba(255,244,218,.22);" +
        "--lg-rim-inner:color-mix(in srgb,var(--gilt,#d4ae5a) 24%,rgba(255,255,255,.06));" +
        "--lg-spot:color-mix(in srgb,var(--gilt,#d4ae5a) 20%,rgba(255,248,230,.12));" +
        "--lg-halo:color-mix(in srgb,var(--rubric,#e05a5d) 10%,transparent);" +
        "--lg-top-sheen:rgba(255,245,222,.09);" +
        "--lg-bot-tint:rgba(0,0,0,.18);" +
        "--lg-shadow:rgba(0,0,0,.42);" +
        "--lg-shadow-hover:rgba(0,0,0,.58);" +
        "--lg-blur:14px;" +
      "}" +

      /* Clickable dashboard module cards (replaces "Open _____" button with full-card tap/click) */
      "#desk .vol:not(.planned) button.open:not(.alt){display:none!important}" +
      "#desk .vol:not(.planned) .row.cx-row-empty{display:none!important}" +
      "#desk .vol:not(.planned).cx-card-link{cursor:pointer;-webkit-tap-highlight-color:transparent}" +
      "#desk .vol:not(.planned).cx-card-link:focus-visible{outline:2px solid var(--rubric,#a11a1e)!important;outline-offset:3px!important}" +

      /* 1. Operate & Dashboard Modular Housing Units (preserving liturgical double-rule insets) */
      ":root:not([data-glass=\"off\"]) .vol:not(.planned)," +
      ":root:not([data-glass=\"off\"]) .rf-card," +
      ":root:not([data-glass=\"off\"]) .cx-unit," +
      ":root:not([data-glass=\"off\"]) .k-unit," +
      ":root:not([data-glass=\"off\"]) .k-kdban," +
      ":root:not([data-glass=\"off\"]) .k-offpanel{" +
        "background-color:var(--lg-surface);" +
        "background-image:" +
          "radial-gradient(340px circle at var(--lg-x,50%) var(--lg-y,-15%),var(--lg-spot) 0%,var(--lg-halo) 40%,transparent 74%)," +
          "linear-gradient(162deg,var(--lg-top-sheen) 0%,transparent 36%,transparent 78%,var(--lg-bot-tint) 100%);" +
        "backdrop-filter:blur(var(--lg-blur)) saturate(132%);" +
        "-webkit-backdrop-filter:blur(var(--lg-blur)) saturate(132%);" +
        "box-shadow:" +
          "inset 0 1px 0 var(--lg-rim-top)," +
          "inset 0 0 0 3px color-mix(in srgb,var(--panel,#fbf7ed) 78%,transparent)," +
          "inset 0 0 0 4px var(--lg-rim-inner)," +
          "0 6px 20px -6px var(--lg-shadow);" +
        "border-radius:6px;" +
      "}" +

      /* Hover specular elevation (strictly fine-pointer gated) */
      "@media (hover:hover) and (pointer:fine){" +
        ":root:not([data-glass=\"off\"]) .vol:not(.planned):hover," +
        ":root:not([data-glass=\"off\"]) .rf-card:hover," +
        ":root:not([data-glass=\"off\"]) .cx-unit:hover," +
        ":root:not([data-glass=\"off\"]) .k-unit:hover{" +
          "box-shadow:" +
            "inset 0 1px 0 var(--lg-rim-top)," +
            "inset 0 0 0 3px color-mix(in srgb,var(--panel,#fbf7ed) 72%,transparent)," +
            "inset 0 0 0 4px color-mix(in srgb,var(--rubric,#a11a1e) 42%,var(--lg-rim-inner))," +
            "0 12px 28px -8px var(--lg-shadow-hover);" +
        "}" +
      "}" +

      /* 2. Read-Mode Entry Boxes (higher opacity >= 92% for WCAG AA reading comfort; preserves status left-border) */
      ":root:not([data-glass=\"off\"]) .entry," +
      ":root:not([data-glass=\"off\"]) .k-entry{" +
        "background-color:var(--lg-surface-read);" +
        "background-image:" +
          "radial-gradient(300px circle at var(--lg-x,50%) var(--lg-y,-20%),var(--lg-spot) 0%,var(--lg-halo) 36%,transparent 70%)," +
          "linear-gradient(170deg,var(--lg-top-sheen) 0%,transparent 28%);" +
        "box-shadow:" +
          "inset 0 1px 0 var(--lg-rim-top)," +
          "0 2px 10px -4px var(--lg-shadow);" +
        "border-radius:5px;" +
      "}" +

      /* 3. Floating Functional Layer (Apple HIG Liquid Glass home: docks, popovers, sticky headers) */
      ":root:not([data-glass=\"off\"]) .cursus-fab-popover," +
      ":root:not([data-glass=\"off\"]) .cursus-fab-menu:not([aria-expanded=\"true\"])," +
      ":root:not([data-glass=\"off\"]) .cursus-fab-sec:not([aria-expanded=\"true\"])," +
      ":root:not([data-glass=\"off\"]) .k-sticky," +
      ":root:not([data-glass=\"off\"]) .sticky{" +
        "background-color:var(--lg-surface-float);" +
        "background-image:" +
          "radial-gradient(240px circle at var(--lg-x,50%) var(--lg-y,0%),var(--lg-spot) 0%,var(--lg-halo) 44%,transparent 75%)," +
          "linear-gradient(160deg,var(--lg-top-sheen) 0%,transparent 48%,var(--lg-bot-tint) 100%);" +
        "backdrop-filter:blur(16px) saturate(145%);" +
        "-webkit-backdrop-filter:blur(16px) saturate(145%);" +
        "box-shadow:" +
          "inset 0 1px 0 var(--lg-rim-top)," +
          "inset 0 0 0 3px color-mix(in srgb,var(--panel,#fbf7ed) 72%,transparent)," +
          "inset 0 0 0 4px var(--lg-rim-inner)," +
          "0 12px 32px -6px var(--lg-shadow-hover);" +
      "}" +
      ":root:not([data-glass=\"off\"]) .cursus-fab-popover{border-radius:10px;}" +
      ":root:not([data-glass=\"off\"]) .k-sticky,:root:not([data-glass=\"off\"]) .sticky{" +
        "box-shadow:inset 0 1px 0 var(--lg-rim-top),0 8px 20px -10px var(--lg-shadow);" +
      "}" +

      /* 4. 3D / WebGL Experience Surfaces (Cosmos & Ships):
            Specular rim & pointer illumination ONLY — zero backdrop-filter over live WebGL! */
      ":root:not([data-glass=\"off\"]) .cx-liturgical-panel," +
      ":root:not([data-glass=\"off\"]) .card," +
      ":root:not([data-glass=\"off\"]) .ship-card," +
      ":root:not([data-glass=\"off\"]) .workbench-dialog{" +
        "background-image:" +
          "radial-gradient(320px circle at var(--lg-x,50%) var(--lg-y,-12%),var(--lg-spot) 0%,var(--lg-halo) 38%,transparent 72%)," +
          "linear-gradient(165deg,var(--lg-top-sheen) 0%,transparent 34%,var(--lg-bot-tint) 100%);" +
        "box-shadow:" +
          "inset 0 1px 0 var(--lg-rim-top)," +
          "inset 0 0 0 3px var(--panel,#fbf7ed)," +
          "inset 0 0 0 4px var(--lg-rim-inner)," +
          "0 8px 22px -6px var(--lg-shadow);" +
      "}" +

      /* Subtle mode: crisp beveled specular rim without dynamic spotlight */
      ":root[data-glass=\"subtle\"] .vol:not(.planned)," +
      ":root[data-glass=\"subtle\"] .rf-card," +
      ":root[data-glass=\"subtle\"] .cx-unit," +
      ":root[data-glass=\"subtle\"] .k-unit," +
      ":root[data-glass=\"subtle\"] .entry," +
      ":root[data-glass=\"subtle\"] .k-entry{" +
        "background-image:linear-gradient(168deg,var(--lg-top-sheen) 0%,transparent 28%);" +
        "backdrop-filter:none;-webkit-backdrop-filter:none;" +
      "}" +

      /* Apple HIG Reduced Transparency: solid surfaces, zero blur */
      "@media (prefers-reduced-transparency:reduce){" +
        ":root:not([data-glass=\"off\"]) .vol:not(.planned)," +
        ":root:not([data-glass=\"off\"]) .rf-card," +
        ":root:not([data-glass=\"off\"]) .cx-unit," +
        ":root:not([data-glass=\"off\"]) .k-unit," +
        ":root:not([data-glass=\"off\"]) .entry," +
        ":root:not([data-glass=\"off\"]) .k-entry," +
        ":root:not([data-glass=\"off\"]) .cursus-fab-popover," +
        ":root:not([data-glass=\"off\"]) .cursus-fab-menu," +
        ":root:not([data-glass=\"off\"]) .cursus-fab-sec," +
        ":root:not([data-glass=\"off\"]) .k-sticky," +
        ":root:not([data-glass=\"off\"]) .sticky{" +
          "background-color:var(--panel,#fbf7ed)!important;" +
          "backdrop-filter:none!important;-webkit-backdrop-filter:none!important;" +
        "}" +
      "}" +

      /* Reduced motion: lock specular highlight cleanly at top-center */
      ":root[data-motion=\"reduced\"] .vol," +
      ":root[data-motion=\"reduced\"] .rf-card," +
      ":root[data-motion=\"reduced\"] .cx-unit," +
      ":root[data-motion=\"reduced\"] .k-unit," +
      ":root[data-motion=\"reduced\"] .entry," +
      ":root[data-motion=\"reduced\"] .k-entry{" +
        "--lg-x:50%;--lg-y:0%;" +
      "}";
    (document.head || document.documentElement).appendChild(s);
  }

  function initDynamicIllumination() {
    if (window.__cursusLiquidGlassPointer) return;
    window.__cursusLiquidGlassPointer = true;
    var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!finePointer) return;

    var activeEl = null;
    var pendingX = 0, pendingY = 0, rafId = 0;

    function isMotionReduced() {
      var m = document.documentElement.getAttribute("data-motion");
      if (m === "reduced") return true;
      if (m === "full") return false;
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }

    function clearEl(el) {
      if (!el) return;
      el.style.removeProperty("--lg-x");
      el.style.removeProperty("--lg-y");
    }

    function flush() {
      rafId = 0;
      if (!activeEl) return;
      var rect = activeEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      var px = Math.max(0, Math.min(100, ((pendingX - rect.left) / rect.width) * 100));
      var py = Math.max(0, Math.min(100, ((pendingY - rect.top) / rect.height) * 100));
      activeEl.style.setProperty("--lg-x", px.toFixed(1) + "%");
      activeEl.style.setProperty("--lg-y", py.toFixed(1) + "%");
    }

    document.addEventListener("pointermove", function (ev) {
      var gMode = document.documentElement.getAttribute("data-glass");
      if (gMode === "off" || gMode === "subtle" || isMotionReduced()) {
        if (activeEl) { clearEl(activeEl); activeEl = null; }
        return;
      }
      var target = ev.target && ev.target.closest ? ev.target.closest(HOUSING_SELECTOR) : null;
      if (target !== activeEl) {
        clearEl(activeEl);
        activeEl = target;
      }
      if (!activeEl) return;
      pendingX = ev.clientX;
      pendingY = ev.clientY;
      if (!rafId) rafId = requestAnimationFrame(flush);
    }, { passive: true });

    document.addEventListener("pointerleave", function () {
      if (activeEl) { clearEl(activeEl); activeEl = null; }
    }, { passive: true });
  }

  /* ---------- Dashboard Shell Enhancements: Housing Selector + Full-Card Module Tap/Click ---------- */
  function injectHousingSelector() {
    var fabHost = document.getElementById("desk-fab-content");
    if (!fabHost) return;
    var body = fabHost.querySelector(".cursus-fab-aes .cursus-aes-body");
    if (!body || body.querySelector("#cursus-aes-glass")) return;

    var gsel = document.createElement("select");
    gsel.id = "cursus-aes-glass";
    gsel.className = "cursus-aes-sel";
    gsel.setAttribute("aria-label", "Modular housing style");
    var curGlass = state.glass || DEFAULTS.glass;
    for (var i = 0; i < GLASS_MODES.length; i++) {
      var gm = GLASS_MODES[i];
      var opt = document.createElement("option");
      opt.value = gm.id;
      opt.textContent = "Housing: " + gm.name;
      if (curGlass === gm.id) opt.selected = true;
      gsel.appendChild(opt);
    }
    gsel.addEventListener("change", function () {
      var nextCfg = set({ glass: gsel.value });
      broadcastConfigToFrames(nextCfg);
    });
    body.appendChild(gsel);
  }

  function enhanceModuleCards() {
    var desk = document.getElementById("desk");
    if (!desk) return;
    var cards = desk.querySelectorAll(".vol:not(.planned)");
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var openBtn = card.querySelector("button.open:not(.alt)");
      if (!openBtn) continue;

      openBtn.setAttribute("aria-hidden", "true");
      openBtn.tabIndex = -1;

      var row = openBtn.closest(".row");
      if (row) {
        var hasOther = false;
        for (var j = 0; j < row.children.length; j++) {
          if (row.children[j] !== openBtn) { hasOther = true; break; }
        }
        row.classList.toggle("cx-row-empty", !hasOther);
      }

      if (card.__cxCardWired) continue;
      card.__cxCardWired = true;
      card.classList.add("cx-card-link");
      card.tabIndex = 0;
      var label = (openBtn.textContent || "").trim();
      if (label) card.setAttribute("aria-label", label);
      if (!card.querySelector("a, button:not(.open)")) {
        card.setAttribute("role", "button");
      }

      (function (c, btn) {
        c.addEventListener("click", function (ev) {
          if (ev.target && ev.target.closest && ev.target.closest("a, button, input, select, textarea, summary")) return;
          if (window.getSelection && String(window.getSelection()).trim().length > 0) return;
          btn.click();
        });
        c.addEventListener("keydown", function (ev) {
          if (ev.target !== c) return;
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            btn.click();
          }
        });
      })(card, openBtn);
    }
  }

  function initDashboardShellEnhancements() {
    if (!document.getElementById("desk")) return;
    injectHousingSelector();
    enhanceModuleCards();

    if (typeof MutationObserver === "function") {
      var fabHost = document.getElementById("desk-fab-content");
      if (fabHost) {
        new MutationObserver(function () {
          injectHousingSelector();
        }).observe(fabHost, { childList: true, subtree: true });
      }
      var vols = document.getElementById("vols");
      var aids = document.getElementById("aids");
      [vols, aids].forEach(function (container) {
        if (!container) return;
        new MutationObserver(function () {
          enhanceModuleCards();
        }).observe(container, { childList: true });
      });
    }
  }

  var state = load();

  function apply(next) {
    if (next) state = Object.assign({}, state, next);
    var root = document.documentElement;
    var pal = PALETTES.filter(function (p) { return p.id === state.palette; })[0] || PALETTES[0];
    var fnt = FONTS.filter(function (f) { return f.id === state.font; })[0] || FONTS[0];
    ensureFont(fnt);
    ensureLiquidGlassCSS();

    var rules = [];
    if (pal.light) {
      var lProps = Object.keys(VAR_MAP).map(function (k) { return pal.light[k] ? VAR_MAP[k] + ":" + pal.light[k] : ""; }).filter(Boolean).join(";");
      rules.push('html:root[data-theme="light"]{' + lProps + ";--paper:" + pal.light.tint + ";--muted:" + pal.light.mute + ";--rule:" + pal.light.line + "}");
    }
    if (pal.dark) {
      var dProps = Object.keys(VAR_MAP).map(function (k) { return pal.dark[k] ? VAR_MAP[k] + ":" + pal.dark[k] : ""; }).filter(Boolean).join(";");
      rules.push('html:root[data-theme="dark"]{' + dProps + ";--paper:" + pal.dark.tint + ";--muted:" + pal.dark.mute + ";--rule:" + pal.dark.line + "}");
    }
    rules.push("html:root{--serif:" + fnt.css + "}");
    if (state.size !== 100) {
      rules.push("html{font-size:calc(clamp(16px,calc(13.5px + .36vw),21.5px) * " + (state.size / 100).toFixed(2) + ")!important}");
    }
    if (Math.abs(state.lh - 1.58) > 0.01) {
      rules.push("body,.k-read,.k-ebody,.k-ebody p,.ebody,.ebody p,.lg p,.lg li,.lg blockquote{line-height:" + state.lh.toFixed(2) + "!important}");
    }

    ensureStyleTag().textContent = rules.join("\n");
    root.setAttribute("data-palette", pal.id);
    root.setAttribute("data-motion", state.motion || DEFAULTS.motion);
    root.setAttribute("data-glass", state.glass || DEFAULTS.glass);

    var gsel = document.getElementById("cursus-aes-glass");
    if (gsel && gsel.value !== (state.glass || DEFAULTS.glass)) {
      gsel.value = state.glass || DEFAULTS.glass;
    }
    return state;
  }

  function set(patch) {
    apply(patch);
    save(state);
    return state;
  }

  function reset() {
    state = Object.assign({}, DEFAULTS);
    apply(state);
    save(state);
    return state;
  }

  apply(state);
  initDynamicIllumination();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDashboardShellEnhancements);
  } else {
    initDashboardShellEnhancements();
  }

  window.addEventListener("message", function (ev) {
    var m = ev && ev.data;
    if (m && m.__cursus === 1 && m.op === "appearance" && m.cfg) {
      apply(m.cfg);
    }
  });

  window.__CURSUS_APPEARANCE = {
    PALETTES: PALETTES,
    FONTS: FONTS,
    MOTIONS: MOTIONS,
    GLASS_MODES: GLASS_MODES,
    get: function () { return Object.assign({}, state); },
    set: set,
    apply: apply,
    reset: reset
  };
})();
