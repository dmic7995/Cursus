/* Cursus Motion, Performance & Dual-Mode Aesthetic Engine v4.5 (assets/cursus-motion-fx.js)
   Hardware-calibrated for Intel MacBook Pro (Retina), iPad Pro (120Hz ProMotion), and iPhone Safari:
   - Zero full-screen mix-blend-mode/SVG grain, zero scroll-linked parallax on full-bleed paintings
   - Strips stacked backdrop-filter from scrolling cards (blur reserved for floating popovers/FABs only)
   - CSS containment (contain: layout style) on .cx-nat-sec + pure GPU transform/opacity stage open/close
   - Zettelkasten slip-card styling, recessed edge-faded rail tray, orderly tapestry weft-band unveiling,
     animated gilt loom-rule, and serene over-damped spring scroll glides
   - 8 dual-mode Light/Dark WCAG-AA palettes + 4 low-strain font pairings from pre-1955 library (syncs shell <-> iframes)
   - Bottom-left Constellation pill + bulletproof Latest "In Progress" & "Back to Top" cross-frame spring bridge
   - Zero MutationObserver churn (0% CPU at rest). Preserves all verify_cursus.py guards untouched. */
(function () {
  "use strict";
  if (window.CursusMotionFX && window.CursusMotionFX.__v === "4.5") return;

  var STYLE_ID = "cursus-motion-fx-css";
  var PAL_STYLE_ID = "cursus-studio-pal-css";
  var RUBRIC_ID = "cx-scroll-rubric";
  var PEEK_ID = "cx-swipe-peek";
  var CON_BTN_ID = "cx-constellation-trigger";
  var STORAGE_KEY = "cursus-studio-aes-v1";

  var IS_SHELL = !!(document.getElementById("desk") && document.getElementById("room"));
  var IS_TRACKER = !!(document.getElementById("list") || document.getElementById("v-track"));
  var IS_TOUCH = false;
  try { IS_TOUCH = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches); } catch (e) {}

  function reducedMotion() {
    try {
      var attr = document.documentElement && document.documentElement.getAttribute("data-motion");
      if (attr === "reduced") return true;
      if (attr === "full") return false;
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) { return false; }
  }

  /* =========================================================================
     1. DUAL-MODE (LIGHT + DARK CONGRUENT) PRE-1955 PALETTES & FONT PAIRINGS
     ========================================================================= */
  var DUAL_PALETTES = {
    "default": { name: "Cursus Native (Default)" },
    "choirstall": {
      name: "Choir Stall & Beeswax",
      light: { bg: "#f2e9d8", panel: "#f8f1e4", tint: "#ebe0cb", ink: "#2c2117", mute: "#766351", line: "#d5c5a9", rubric: "#a43a2e", gilt: "#7f5b20" },
      dark:  { bg: "#1b1510", panel: "#251d16", tint: "#2e241c", ink: "#f0e6d0", mute: "#a0917d", line: "#433528", rubric: "#d6786c", gilt: "#d1a658" }
    },
    "carthusian": {
      name: "Carthusian Austeritas",
      light: { bg: "#f0eee8", panel: "#f7f5f0", tint: "#e7e4dc", ink: "#22211e", mute: "#67655f", line: "#d3cfc5", rubric: "#5c5244", gilt: "#6e624c" },
      dark:  { bg: "#161716", panel: "#1f2120", tint: "#282b29", ink: "#f1eee8", mute: "#999892", line: "#3a3d3b", rubric: "#c4b8a6", gilt: "#d4ccb8" }
    },
    "marian": {
      name: "Marian Blue (Caeruleus)",
      light: { bg: "#f0f4fa", panel: "#f7f9fd", tint: "#e5ecf7", ink: "#16243b", mute: "#5e6e86", line: "#cbd6e8", rubric: "#224e8e", gilt: "#87691e" },
      dark:  { bg: "#0f1624", panel: "#162033", tint: "#1e2b42", ink: "#f4f6fa", mute: "#8b9ab2", line: "#2b3b57", rubric: "#82b4f0", gilt: "#e2c478" }
    },
    "solesmes": {
      name: "Solesmes Nocturns",
      light: { bg: "#f2edf4", panel: "#f8f5fa", tint: "#e8e0ec", ink: "#211929", mute: "#6e6177", line: "#d4c8db", rubric: "#643a7d", gilt: "#80641b" },
      dark:  { bg: "#141118", panel: "#1d1822", tint: "#26202e", ink: "#f0eae0", mute: "#92889c", line: "#3a3145", rubric: "#b98ed1", gilt: "#d4af4e" }
    },
    "dominican": {
      name: "Dominican Rite (O.P.)",
      light: { bg: "#f4f1ec", panel: "#faf8f4", tint: "#eae5dd", ink: "#141212", mute: "#6e6868", line: "#d6cfc5", rubric: "#9e201c", gilt: "#6b5a3e" },
      dark:  { bg: "#100f0f", panel: "#191717", tint: "#221f1f", ink: "#f6f3ed", mute: "#8f8985", line: "#363131", rubric: "#dd6661", gilt: "#cfb78a" }
    },
    "benedictine": {
      name: "Benedictine (O.S.B.)",
      light: { bg: "#f2efe6", panel: "#f8f6ef", tint: "#e8e3d6", ink: "#181b21", mute: "#626a76", line: "#d3cdbf", rubric: "#2d4a6e", gilt: "#836614" },
      dark:  { bg: "#101215", panel: "#171a1f", tint: "#20242b", ink: "#efebe2", mute: "#8a919c", line: "#303640", rubric: "#789bc7", gilt: "#d4af37" }
    },
    "vincentian": {
      name: "Vincentian Slate (C.M.)",
      light: { bg: "#f0f4f7", panel: "#f7fafc", tint: "#e4ecf2", ink: "#1a242e", mute: "#606e7b", line: "#cad6e0", rubric: "#2e5c85", gilt: "#4a6c8c" },
      dark:  { bg: "#11161c", panel: "#19212a", tint: "#222c37", ink: "#f0f3f7", mute: "#8998a7", line: "#2f3d4c", rubric: "#7faed6", gilt: "#c9c1b2" }
    },
    "ditchling": {
      name: "Ditchling Woodcut Press",
      light: { bg: "#efe6d4", panel: "#f6efe0", tint: "#e6dbc6", ink: "#1f1c18", mute: "#655f54", line: "#cfc3ac", rubric: "#a63429", gilt: "#6f5934" },
      dark:  { bg: "#191714", panel: "#23201c", tint: "#2c2823", ink: "#f2ead9", mute: "#9e9586", line: "#403a32", rubric: "#df786a", gilt: "#cbb68d" }
    }
  };

  var FONT_PAIRINGS = {
    "default": { name: "Cursus Native Fonts", serif: "", sans: "", gf: "" },
    "scriptorium": {
      name: "Quiet Scriptorium (Gentium Book)",
      serif: "'Gentium Book Plus', 'EB Garamond', Georgia, serif",
      sans: "'Cabin', system-ui, -apple-system, sans-serif",
      gf: "Gentium+Book+Plus:ital,wght@0,400;0,700;1,400&family=Cabin:wght@500;600;700"
    },
    "candlelit": {
      name: "Candlelit Flow (Newsreader)",
      serif: "'Newsreader', 'EB Garamond', Georgia, serif",
      sans: "'Alegreya Sans', system-ui, -apple-system, sans-serif",
      gf: "Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&family=Alegreya+Sans:wght@500;600;700"
    },
    "fireside": {
      name: "Fireside Reading (Literata)",
      serif: "'Literata', 'EB Garamond', Georgia, serif",
      sans: "'Alegreya Sans', system-ui, -apple-system, sans-serif",
      gf: "Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&family=Alegreya+Sans:wght@500;600;700"
    },
    "lethielleux": {
      name: "Lethielleux Manual (Old Standard)",
      serif: "'Old Standard TT', 'EB Garamond', Georgia, serif",
      sans: "'IBM Plex Sans', system-ui, -apple-system, sans-serif",
      gf: "Old+Standard+TT:ital,wght@0,400;0,700;1,400"
    }
  };

  function loadStudioState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return {
        pal: (parsed && DUAL_PALETTES[parsed.pal]) ? parsed.pal : "default",
        font: (parsed && FONT_PAIRINGS[parsed.font]) ? parsed.font : "default"
      };
    } catch (e) { return { pal: "default", font: "default" }; }
  }

  function saveStudioState(st) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch (e) {}
  }

  var loadedGF = {};
  function ensureGoogleFont(gf) {
    if (!gf || loadedGF[gf]) return;
    loadedGF[gf] = true;
    try {
      var link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=" + gf + "&display=swap";
      (document.head || document.documentElement).appendChild(link);
    } catch (e) {}
  }

  function applyStudioAesthetic(st) {
    var cur = st || loadStudioState();
    var p = DUAL_PALETTES[cur.pal] || DUAL_PALETTES["default"];
    var f = FONT_PAIRINGS[cur.font] || FONT_PAIRINGS["default"];
    if (f.gf) ensureGoogleFont(f.gf);

    var tag = document.getElementById(PAL_STYLE_ID);
    if (!tag) {
      tag = document.createElement("style");
      tag.id = PAL_STYLE_ID;
      (document.head || document.documentElement).appendChild(tag);
    }

    var css = "";
    if (p.light && p.dark) {
      var L = p.light, D = p.dark;
      css +=
        ":root,:root[data-theme=\"light\"]{" +
          "--bg:" + L.bg + "!important;--panel:" + L.panel + "!important;--tint:" + L.tint + "!important;" +
          "--ink:" + L.ink + "!important;--mute:" + L.mute + "!important;--line:" + L.line + "!important;" +
          "--rubric:" + L.rubric + "!important;--gilt:" + L.gilt + "!important;" +
          "--rubric-soft:color-mix(in srgb," + L.rubric + " 38%," + L.line + ")!important;" +
        "}" +
        ":root[data-theme=\"dark\"]{" +
          "--bg:" + D.bg + "!important;--panel:" + D.panel + "!important;--tint:" + D.tint + "!important;" +
          "--ink:" + D.ink + "!important;--mute:" + D.mute + "!important;--line:" + D.line + "!important;" +
          "--rubric:" + D.rubric + "!important;--gilt:" + D.gilt + "!important;" +
          "--rubric-soft:color-mix(in srgb," + D.rubric + " 44%," + D.line + ")!important;" +
        "}";
    }
    if (f.serif || f.sans) {
      css += ":root{" +
        (f.serif ? "--serif:" + f.serif + "!important;" : "") +
        (f.sans ? "--sans:" + f.sans + "!important;" : "") +
      "}";
    }
    tag.textContent = css;

    if (IS_SHELL) {
      var frames = document.querySelectorAll("#stage iframe");
      for (var i = 0; i < frames.length; i++) {
        try {
          if (frames[i].contentWindow) {
            frames[i].contentWindow.postMessage({ __cursus: 1, op: "studio-aes", state: cur }, "*");
          }
        } catch (e) {}
      }
    }
  }

  function injectStudioControlsIntoFAB() {
    if (!IS_SHELL) return;
    var host = document.querySelector("#desk-fab-content .cursus-fab-aes .cursus-aes-body");
    if (!host || host.querySelector("#cursus-studio-pal")) return;

    var cur = loadStudioState();

    var palSel = document.createElement("select");
    palSel.id = "cursus-studio-pal";
    palSel.className = "cursus-aes-sel";
    palSel.setAttribute("aria-label", "Dual-mode pre-1955 palette");
    Object.keys(DUAL_PALETTES).forEach(function (k) {
      var opt = document.createElement("option");
      opt.value = k;
      opt.textContent = "Theme: " + DUAL_PALETTES[k].name;
      if (cur.pal === k) opt.selected = true;
      palSel.appendChild(opt);
    });
    palSel.addEventListener("change", function () {
      var next = loadStudioState();
      next.pal = palSel.value;
      saveStudioState(next);
      applyStudioAesthetic(next);
    });

    var fontSel = document.createElement("select");
    fontSel.id = "cursus-studio-font";
    fontSel.className = "cursus-aes-sel";
    fontSel.setAttribute("aria-label", "Low-strain reading typography");
    Object.keys(FONT_PAIRINGS).forEach(function (k) {
      var opt = document.createElement("option");
      opt.value = k;
      opt.textContent = "Type: " + FONT_PAIRINGS[k].name;
      if (cur.font === k) opt.selected = true;
      fontSel.appendChild(opt);
    });
    fontSel.addEventListener("change", function () {
      var next = loadStudioState();
      next.font = fontSel.value;
      saveStudioState(next);
      applyStudioAesthetic(next);
    });

    host.appendChild(palSel);
    host.appendChild(fontSel);
  }

  /* =========================================================================
     2. HARDWARE-CALIBRATED CSS: ZERO-LAG GPU + ZETTELKASTEN TAPESTRY MOTION
     ========================================================================= */
  function injectCSS() {
    var existing = document.getElementById(STYLE_ID);
    if (existing) existing.remove();
    var s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent =
      ":root{--cx-spring-ease:cubic-bezier(.16,1,.3,1);--cx-serene-ease:cubic-bezier(.22,.61,.36,1)}" +

      /* 1. Lightweight 2px reading-progress ribbon (single GPU scaleX layer) */
      "#" + RUBRIC_ID + "{" +
        "position:fixed;left:0;right:0;top:env(safe-area-inset-top,0px);height:2px;z-index:9940;" +
        "pointer-events:none;transform-origin:0 50%;transform:scaleX(var(--cx-scroll-p,0)) translateZ(0);" +
        "background:linear-gradient(90deg,var(--rubric,#a11a1e) 0%,var(--gilt,#866a2a) 70%,color-mix(in srgb,var(--gilt,#866a2a) 85%,#fff) 100%);" +
        "opacity:0.88;will-change:transform" +
      "}" +
      "@supports (animation-timeline:scroll()){" +
        "@keyframes cxRubricGrow{from{transform:scaleX(0) translateZ(0)}to{transform:scaleX(1) translateZ(0)}}" +
        "#" + RUBRIC_ID + "{animation:cxRubricGrow linear both;animation-timeline:scroll(root block)}" +
      "}" +

      /* 2. INTEL MAC + iPAD GPU RELIEF */
      ".cx-nat-sec,.cx-tile,.cx-stage,.vol,.rf-card,.entry,.k-entry,.cx-unit,.k-unit{" +
        "backdrop-filter:none!important;-webkit-backdrop-filter:none!important;" +
      "}" +
      ".cx-nat-sec{contain:layout style;transition:opacity 280ms var(--cx-serene-ease),border-color 240ms ease}" +
      ".vol,.rf-card{transition:transform 240ms var(--cx-serene-ease),border-color 220ms ease}" +

      /* 3. ZETTELKASTEN BOOK-SPINE + RECESSED RAIL TRAY + ORDERLY TAPESTRY UNVEILING */
      ".cx-nat-sec{" +
        "border:1px solid var(--line)!important;" +
        "border-left:3.5px solid color-mix(in srgb,var(--rubric) 65%,var(--line))!important;" +
        "box-shadow:0 6px 20px -14px rgba(0,0,0,.22)!important" +
      "}" +
      ".cx-nat-sec.has-open{border-left-color:var(--rubric)!important}" +
      ".cx-rail-wrap{" +
        "background:color-mix(in srgb,var(--tint) 72%,transparent);border-radius:10px;padding:6px 4px 2px;" +
        "-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 14px,#000 calc(100% - 14px),transparent 100%);" +
        "mask-image:linear-gradient(90deg,transparent 0,#000 14px,#000 calc(100% - 14px),transparent 100%)" +
      "}" +
      ".cx-tile{" +
        "background:var(--panel)!important;border:1px solid var(--line)!important;" +
        "border-top:2px solid transparent!important;border-left:3px solid var(--line)!important;" +
        "box-shadow:none!important;" +
        "transition:transform 260ms var(--cx-serene-ease),border-color 240ms ease,opacity 240ms ease" +
      "}" +
      ".cx-tile.st-prog{border-left-color:var(--rubric)!important}" +
      ".cx-tile.st-done{border-left-color:var(--gilt)!important}" +
      ".cx-tile.st-rev2{border-left-color:var(--rev2,#2b633c)!important}" +
      "@media (hover:hover){.cx-tile:hover{transform:translate3d(0,-2px,0);border-color:var(--gilt)!important}}" +
      ".cx-tile.is-open{" +
        "border-color:var(--rubric)!important;border-top:2.5px solid var(--rubric)!important;" +
        "transform:translate3d(0,-2px,0);box-shadow:0 6px 16px -10px rgba(0,0,0,.24)!important" +
      "}" +
      ".cx-stage{" +
        "background:var(--panel)!important;" +
        "border:1px solid var(--line)!important;" +
        "border-left:3.5px solid var(--rubric)!important;" +
        "box-shadow:0 10px 28px -14px rgba(0,0,0,.24)!important;" +
        "border-radius:10px;" +
        "will-change:transform,opacity" +
      "}" +
      ".cx-stage-bar{" +
        "position:sticky;top:0;z-index:6;" +
        "background:var(--panel);padding:9px 4px 10px;margin:-4px 0 12px;" +
        "border-bottom:1px solid color-mix(in srgb,var(--line) 72%,transparent)" +
      "}" +
      "@keyframes cxLoomSweep{from{transform:scaleX(0) translateZ(0);opacity:.3}to{transform:scaleX(1) translateZ(0);opacity:1}}" +
      ".cx-stage-bar::after{" +
        "content:\"\";position:absolute;left:0;right:0;bottom:-1px;height:1.5px;pointer-events:none;" +
        "background:linear-gradient(90deg,var(--rubric) 0%,var(--gilt) 55%,transparent 100%);" +
        "transform-origin:0 50%;animation:cxLoomSweep 460ms var(--cx-spring-ease) both" +
      "}" +
      "@keyframes cxWeftReveal{from{opacity:0;transform:translate3d(0,8px,0)}to{opacity:1;transform:translate3d(0,0,0)}}" +
      ".cx-stage > .entry,.cx-stage > .k-entry{animation:cxWeftReveal 380ms var(--cx-serene-ease) both;animation-delay:55ms}" +
      ".cx-stage blockquote,.cx-stage .cx-lib-quote{animation:cxWeftReveal 400ms var(--cx-serene-ease) both;animation-delay:110ms}" +
      "@keyframes cxStatusBreath{" +
        "0%{border-color:var(--gilt)}" +
        "50%{border-color:var(--rubric)}" +
        "100%{border-color:var(--line)}" +
      "}" +
      ".cx-status-breath{animation:cxStatusBreath 650ms var(--cx-serene-ease) 1}" +
      ".cx-stage .entry,.cx-stage .k-entry{" +
        "max-width:66ch;margin-left:auto;margin-right:auto;" +
        "line-height:1.68;letter-spacing:.005em" +
      "}" +
      ".cx-stage blockquote,.cx-stage .cx-lib-quote{" +
        "border-left:2px solid var(--gilt);padding-left:14px;margin-left:0;" +
        "background:color-mix(in srgb,var(--tint) 70%,transparent);border-radius:0 6px 6px 0" +
      "}" +
      "@supports selector(:has(*)){" +
        "#list:has(.cx-stage:not([hidden])) .cx-nat-sec:not(:has(.cx-stage:not([hidden]))){opacity:0.64}" +
        "#list:has(.cx-stage:not([hidden])) .cx-nat-sec:not(:has(.cx-stage:not([hidden]))):hover{opacity:0.96}" +
      "}" +

      /* 4. Calm staggered folio fan-in for .cx-tile */
      "@keyframes cxFolioIn{" +
        "from{opacity:0;transform:translate3d(12px,0,0)}" +
        "to{opacity:1;transform:translate3d(0,0,0)}" +
      "}" +
      ".cx-fx-folio{animation:cxFolioIn 340ms var(--cx-serene-ease) both;animation-delay:calc(var(--cx-i,0) * 28ms)}" +

      /* 5. Jump arrival halo */
      "@keyframes cxJumpHalo{" +
        "0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--rubric,#a11a1e) 58%,transparent)}" +
        "55%{box-shadow:0 0 0 7px color-mix(in srgb,var(--gilt,#866a2a) 28%,transparent)}" +
        "100%{box-shadow:0 0 0 0 transparent}" +
      "}" +
      ".cx-jump-halo{animation:cxJumpHalo 1000ms cubic-bezier(.22,1,.36,1) 1}" +

      /* 6. Desktop mouse-drag cursor on .cx-rail */
      ".cx-rail.cx-rail-grabbing{cursor:grabbing;user-select:none;scroll-snap-type:none}" +

      /* 7. Live swipe / pull-to-close peek pill indicator */
      "#" + PEEK_ID + "{" +
        "position:fixed;left:50%;bottom:calc(22px + env(safe-area-inset-bottom,0px));z-index:9970;" +
        "transform:translate3d(-50%,14px,0) scale(.94);opacity:0;pointer-events:none;" +
        "padding:7px 16px;border-radius:999px;" +
        "font-family:var(--sans,system-ui,sans-serif);font-size:12.5px;font-weight:600;letter-spacing:.03em;" +
        "color:var(--ink,#efe6d5);background:var(--panel,#1e1812);" +
        "border:1px solid var(--rubric,#e05a5d);" +
        "box-shadow:0 10px 26px -8px rgba(0,0,0,.42);" +
        "transition:opacity 180ms ease,transform 200ms var(--cx-serene-ease)" +
      "}" +
      "#" + PEEK_ID + ".show{opacity:1;transform:translate3d(-50%,0,0) scale(1)}" +
      "#" + PEEK_ID + ".armed{background:var(--rubric,#a11a1e);color:#fff}" +
      ".cx-fx-dragging{transition:none!important;will-change:transform,opacity}" +

      /* 8. Constellation button on BOTTOM-LEFT */
      "#" + CON_BTN_ID + "{" +
        "position:fixed;left:calc(14px + env(safe-area-inset-left,0px));bottom:calc(58px + env(safe-area-inset-bottom,0px));right:auto;z-index:94;" +
        "appearance:none;min-height:34px;padding:6px 13px;border-radius:999px;cursor:pointer;" +
        "font-family:var(--sans,system-ui,sans-serif);font-size:12px;font-weight:600;letter-spacing:.04em;" +
        "color:var(--gilt,#866a2a);background:var(--panel,#fbf7ed);" +
        "border:1px solid color-mix(in srgb,var(--gilt,#866a2a) 45%,var(--line,#d9cbae));" +
        "box-shadow:0 4px 14px -6px rgba(0,0,0,.22);" +
        "transition:transform 180ms var(--cx-serene-ease),border-color 180ms ease,color 180ms ease" +
      "}" +
      "#" + CON_BTN_ID + ":hover{border-color:var(--rubric,#a11a1e);color:var(--rubric,#a11a1e);transform:translateY(-1px)}" +
      "#" + CON_BTN_ID + ":active{transform:scale(.96)}" +
      "@media (pointer:coarse){#" + CON_BTN_ID + "{min-height:44px;padding:8px 15px;font-size:13px;bottom:calc(62px + env(safe-area-inset-bottom,0px))}}" +

      /* Accessibility */
      "@media (prefers-reduced-motion:reduce){" +
        ".cx-fx-folio,.cx-jump-halo,.cx-status-breath,.cx-stage-bar::after,.cx-stage > .entry,.cx-stage > .k-entry,.cx-stage blockquote,#" + RUBRIC_ID + "{animation:none!important;transform:none!important}" +
        ".cx-nat-sec,.cx-tile,.vol,.rf-card{transition:none!important}" +
      "}" +
      ":root[data-motion=\"reduced\"] .cx-fx-folio," +
      ":root[data-motion=\"reduced\"] .cx-jump-halo," +
      ":root[data-motion=\"reduced\"] .cx-status-breath," +
      ":root[data-motion=\"reduced\"] .cx-stage-bar::after," +
      ":root[data-motion=\"reduced\"] #" + RUBRIC_ID + "{animation:none!important;transform:none!important}";
    (document.head || document.documentElement).appendChild(s);
  }

  function ensureOverlays() {
    if (!document.body) return;
    var oldGrain = document.getElementById("cx-vellum-grain");
    if (oldGrain) oldGrain.remove();

    if (!document.getElementById(RUBRIC_ID)) {
      var bar = document.createElement("div");
      bar.id = RUBRIC_ID;
      bar.setAttribute("aria-hidden", "true");
      document.body.appendChild(bar);
    }
    if (!document.getElementById(PEEK_ID)) {
      var pk = document.createElement("div");
      pk.id = PEEK_ID;
      pk.setAttribute("aria-hidden", "true");
      document.body.appendChild(pk);
    }
    if ((IS_SHELL || IS_TRACKER) && !document.getElementById(CON_BTN_ID)) {
      var btn = document.createElement("button");
      btn.id = CON_BTN_ID;
      btn.type = "button";
      btn.textContent = "✦ Constellation";
      btn.title = "Open 3D Treatise Constellation & Citation Point-Cloud";
      btn.addEventListener("click", openConstellation);
      document.body.appendChild(btn);
    }
  }

  function openConstellation() {
    if (window.CursusConstellation && typeof window.CursusConstellation.open === "function") {
      window.CursusConstellation.open();
      return;
    }
    var scriptUrl = "assets/cursus-constellation.js";
    try {
      if (window.location && window.location.protocol === "blob:" && window.parent && window.parent.location) {
        scriptUrl = new URL("assets/cursus-constellation.js", window.parent.location.href).href;
      }
    } catch (e) {}
    var sc = document.createElement("script");
    sc.src = scriptUrl;
    sc.onload = function () {
      if (window.CursusConstellation) window.CursusConstellation.open();
    };
    (document.head || document.documentElement).appendChild(sc);
  }

  /* =========================================================================
     3. PURE GPU SOOTHING TAPESTRY STAGE OPEN/CLOSE (ZERO HEIGHT / ZERO CLIP-PATH)
     ========================================================================= */
  function upgradeStageFoldToGPU() {
    if (IS_SHELL || typeof Element === "undefined" || !Element.prototype.animate) return;
    if (Element.prototype.animate.__cxGpuFoldV45) return;
    var origAnimate = Element.prototype.animate;
    var wrapped = function (keyframes, options) {
      try {
        if (!reducedMotion() && this && this.classList && this.classList.contains("cx-stage") && Array.isArray(keyframes) && keyframes.length === 2) {
          var f0 = keyframes[0], f1 = keyframes[1];
          if (f0 && f1 && ("height" in f0 || "height" in f1 || "clipPath" in f0 || "clipPath" in f1)) {
            var opening = String(f0.height || "") === "0px" || Number(f0.opacity) === 0;
            var gpuFrames = opening
              ? [
                  { opacity: 0, transform: "translate3d(0,-12px,0) scale3d(0.992,0.985,1)" },
                  { opacity: 1, transform: "translate3d(0,0,0) scale3d(1,1,1)" }
                ]
              : [
                  { opacity: 1, transform: "translate3d(0,0,0) scale3d(1,1,1)" },
                  { opacity: 0, transform: "translate3d(0,-8px,0) scale3d(0.994,0.99,1)" }
                ];
            var opts = (options && typeof options === "object")
              ? Object.assign({}, options, {
                  duration: opening ? 380 : 260,
                  easing: opening ? "cubic-bezier(0.16, 1, 0.3, 1)" : "cubic-bezier(0.22, 0.61, 0.36, 1)"
                })
              : { duration: opening ? 380 : 260, easing: "cubic-bezier(0.16, 1, 0.3, 1)" };
            return origAnimate.call(this, gpuFrames, opts);
          }
        }
      } catch (e) {}
      return origAnimate.call(this, keyframes, options);
    };
    wrapped.__cxGpuFoldV45 = true;
    Element.prototype.animate = wrapped;
  }

  /* =========================================================================
     4. OVER-DAMPED SERENE SPRING + BULLETPROOF QUICK JUMP / BACK TO TOP BRIDGE
     ========================================================================= */
  function spring(opts) {
    var from = opts.from || 0, to = opts.to || 0, v = opts.velocity || 0;
    /* Default is critically damped (d = 2*sqrt(k)); callers that pass their own
       damping keep it. Integrated in fixed 1/120 s steps so the motion is the
       same on 60 Hz and 120 Hz (ProMotion) displays. */
    var k = opts.stiffness || 220, d = opts.damping || 2 * Math.sqrt(k);
    var onUpdate = opts.onUpdate || function () {};
    var onDone = opts.onDone || function () {};
    if (reducedMotion()) { onUpdate(to); onDone(); return { cancel: function () {} }; }

    var STEP = 1 / 120;
    var x = from, raf = 0, last = performance.now(), acc = 0, alive = true;
    function tick(now) {
      if (!alive || document.hidden) { alive = false; onUpdate(to); onDone(); return; }
      acc += Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      while (acc >= STEP) {
        var f = -k * (x - to) - d * v;
        v += f * STEP;
        x += v * STEP;
        acc -= STEP;
      }
      if (Math.abs(x - to) < 0.5 && Math.abs(v) < 2) {
        onUpdate(to); alive = false; onDone(); return;
      }
      onUpdate(x);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return { cancel: function () { alive = false; if (raf) cancelAnimationFrame(raf); } };
  }

  var activeScrollSpring = null;
  function cancelScrollSpring() {
    if (activeScrollSpring) { activeScrollSpring.cancel(); activeScrollSpring = null; }
  }
  ["wheel", "touchstart", "keydown"].forEach(function (evName) {
    window.addEventListener(evName, cancelScrollSpring, { passive: true });
  });

  function springScrollWindowTo(targetY) {
    cancelScrollSpring();
    var dest = Math.max(0, Math.round(targetY));
    var start = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    if (Math.abs(dest - start) < 2 || reducedMotion()) { window.scrollTo(0, dest); return; }
    activeScrollSpring = spring({
      from: start, to: dest, stiffness: 120, damping: 24,
      onUpdate: function (y) { window.scrollTo(0, Math.round(y)); },
      onDone: function () { activeScrollSpring = null; }
    });
  }

  function springScrollElementTo(el, targetY) {
    if (!el) return;
    var dest = Math.max(0, Math.round(targetY));
    var start = el.scrollTop || 0;
    if (Math.abs(dest - start) < 2 || reducedMotion()) { el.scrollTop = dest; return; }
    spring({
      from: start, to: dest, stiffness: 125, damping: 24,
      onUpdate: function (y) { el.scrollTop = Math.round(y); }
    });
  }

  function getActiveFrame() {
    var frames = document.querySelectorAll("#stage iframe");
    for (var i = 0; i < frames.length; i++) {
      if (!frames[i].hidden && frames[i].style.display !== "none") return frames[i];
    }
    return null;
  }

  function forceScrollAllToTop() {
    springScrollWindowTo(0);
    ["room", "stage", "desk", "v-track", "list"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.scrollTop > 0) springScrollElementTo(el, 0);
    });
    if (document.documentElement && document.documentElement.scrollTop > 0) springScrollElementTo(document.documentElement, 0);
    if (document.body && document.body.scrollTop > 0) springScrollElementTo(document.body, 0);
  }

  function initShellBridge() {
    if (!IS_SHELL) return;

    document.addEventListener("click", function (ev) {
      var fabBtn = ev.target && ev.target.closest ? ev.target.closest("#desk-fab-menu") : null;
      if (fabBtn) setTimeout(injectStudioControlsIntoFAB, 40);
    }, true);
    setTimeout(injectStudioControlsIntoFAB, 600);

    document.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("#cx-top-pop .cx-top-act") : null;
      if (!btn) return;
      var lbl = btn.querySelector(".cx-top-lbl");
      var text = lbl ? lbl.textContent.trim().toLowerCase() : btn.textContent.trim().toLowerCase();
      var topPop = document.getElementById("cx-top-pop");
      var topBtn = document.getElementById("desk-fab-top");

      function closeMenu() {
        if (topPop) topPop.classList.remove("open");
        if (topBtn) topBtn.setAttribute("aria-expanded", "false");
      }

      if (text.indexOf("back to top") !== -1) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        closeMenu();
        forceScrollAllToTop();
        var f = getActiveFrame();
        if (f && f.contentWindow) {
          try { f.contentWindow.postMessage({ __cursus: 1, op: "scroll-top-force" }, "*"); } catch (e) {}
          try { f.contentWindow.postMessage({ __cursus: 1, op: "scroll-top" }, "*"); } catch (e) {}
        }
        return;
      }

      if (text.indexOf("in progress") !== -1) {
        if (btn.disabled) return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
        closeMenu();
        var frame = getActiveFrame();
        if (frame && frame.contentWindow) {
          try { frame.contentWindow.postMessage({ __cursus: 1, op: "jump-in-progress-v3" }, "*"); } catch (e) {}
        }
      }
    }, true);

    window.addEventListener("message", function (ev) {
      var m = ev && ev.data;
      if (!m || m.__cursus !== 1) return;
      if (m.op === "scroll-to-y-v3" && typeof m.y === "number" && !isNaN(m.y)) {
        var f = getActiveFrame();
        var fTop = f ? (f.getBoundingClientRect().top + (window.scrollY || 0)) : 0;
        var target = Math.max(0, Math.round(fTop + m.y - 28));
        var roomEl = document.getElementById("room");
        if (roomEl && roomEl.scrollHeight > roomEl.clientHeight + 40) {
          springScrollElementTo(roomEl, Math.max(0, Math.round(m.y - 28)));
        }
        springScrollWindowTo(target);
      }
    });
  }

  function initTrackerBridge() {
    if (IS_SHELL) return;

    function detectIsNat() {
      return !!(document.getElementById("v-track") && !document.querySelector(".k-entry"));
    }

    function findLatestInProgressEntry() {
      var isNat = detectIsNat();
      var key = isNat ? "hugon-natphil-v1" : "hugon-logica-merged-v1";
      var chosenId = "";
      try {
        var raw = localStorage.getItem(key);
        if (raw) {
          var saved = JSON.parse(raw);
          var root = (!isNat && saved && saved.s) ? saved.s : (saved || {});
          var st = root.st || {};
          var progIds = Object.keys(st).filter(function (k) { return st[k] === "prog"; });
          if (progIds.length) {
            var progSet = {};
            progIds.forEach(function (id) { progSet[id] = true; });
            var hx = Array.isArray(root.hx) ? root.hx : (Array.isArray(saved && saved.hx) ? saved.hx : []);
            var bestTs = -1;
            for (var i = 0; i < hx.length; i++) {
              var h = hx[i];
              if (!h) continue;
              var hid = h.id || h.e || (Array.isArray(h) ? h[1] : "");
              if (!hid || !progSet[hid]) continue;
              var ts = Number(h.at || h.t || (Array.isArray(h) ? h[0] : 0)) || i;
              if (ts >= bestTs) { bestTs = ts; chosenId = hid; }
            }
            if (!chosenId) {
              var dt = root.dt || {};
              var bestDate = "";
              progIds.forEach(function (id) {
                var d = dt[id];
                var dStr = (d && (d.s || d.k || (typeof d === "string" ? d : ""))) || "";
                if (dStr && dStr >= bestDate) { bestDate = dStr; chosenId = id; }
              });
            }
            if (!chosenId) chosenId = progIds[progIds.length - 1];
          }
        }
      } catch (e) {}

      var tile = chosenId ? document.querySelector('.cx-tile[data-eid="' + chosenId + '"]') : null;
      if (!tile) {
        var progTiles = document.querySelectorAll(".cx-tile.st-prog, .cx-tile[data-st=\"prog\"]");
        if (progTiles.length) tile = progTiles[progTiles.length - 1];
      }
      if (!tile) {
        var tilesAll = document.querySelectorAll(".cx-tile");
        for (var j = tilesAll.length - 1; j >= 0; j--) {
          var lbl = tilesAll[j].querySelector(".cx-tile-st-lbl");
          if (lbl && /progress/i.test(lbl.textContent || "")) { tile = tilesAll[j]; break; }
        }
      }
      var art = chosenId ? (document.getElementById("e-" + chosenId) || document.querySelector('[data-entry="' + chosenId + '"]')) : null;
      if (!art && !tile) {
        var sels = document.querySelectorAll('select[data-st], .entry select, .k-entry select');
        for (var k = sels.length - 1; k >= 0; k--) {
          if (sels[k].value === "prog") { art = sels[k].closest("article, .entry, .k-entry"); break; }
        }
      }
      var sec = (tile && tile.closest(".cx-nat-sec")) || (art && art.closest(".cx-nat-sec")) || null;
      if (!sec) {
        var progSegs = document.querySelectorAll(".cx-nat-sec .cx-seg-prog");
        for (var m = progSegs.length - 1; m >= 0; m--) {
          if (parseFloat(progSegs[m].style.width || "0") > 0) { sec = progSegs[m].closest(".cx-nat-sec"); break; }
        }
      }
      return { id: chosenId, tile: tile, art: art, sec: sec };
    }

    function executeJumpInProgress() {
      var tabSel = document.getElementById("tab-select") || document.getElementById("k-tab-select");
      if (tabSel && tabSel.value !== "track") {
        tabSel.value = "track";
        tabSel.dispatchEvent(new Event("change", { bubbles: true }));
      } else {
        var trackTabBtn = document.querySelector('[data-tab="track"], [data-view="track"]');
        if (trackTabBtn && trackTabBtn.getAttribute("aria-selected") !== "true") { try { trackTabBtn.click(); } catch (e) {} }
      }

      var found = findLatestInProgressEntry();
      if (!found.tile && !found.art && !found.sec) {
        var fclear = document.getElementById("fclear");
        if (fclear && !fclear.hidden) { try { fclear.click(); } catch (e) {} }
        ["q", "ft", "fs", "fk", "fx", "fp"].forEach(function (fid) {
          var el = document.getElementById(fid);
          if (!el) return;
          if (el.tagName === "INPUT" && el.value) { el.value = ""; el.dispatchEvent(new Event("input", { bubbles: true })); }
          else if (el.tagName === "SELECT" && el.value !== "*") { el.value = "*"; el.dispatchEvent(new Event("change", { bubbles: true })); }
        });
      }

      setTimeout(function () {
        var res = findLatestInProgressEntry();
        var sec = res.sec, tile = res.tile;
        if (sec && sec.tagName === "DETAILS" && !sec.open) {
          sec.open = true;
          sec.dispatchEvent(new Event("toggle"));
        }

        requestAnimationFrame(function () {
          if (!tile && res.id) tile = document.querySelector('.cx-tile[data-eid="' + res.id + '"]');
          if (!tile && sec) tile = sec.querySelector(".cx-tile.st-prog") || sec.querySelector(".cx-tile");
          if (tile) {
            try { tile.scrollIntoView({ behavior: "auto", inline: "center", block: "nearest" }); } catch (e) {}
            if (!tile.classList.contains("is-open")) { try { tile.click(); } catch (e) {} }
          }

          setTimeout(function () {
            var finalSec = sec || (tile && tile.closest(".cx-nat-sec"));
            var finalStage = finalSec ? finalSec.querySelector(".cx-stage:not([hidden])") : null;
            var targetEl = finalSec || finalStage || tile || res.art;
            if (!targetEl) return;

            targetEl.classList.remove("cx-jump-halo");
            void targetEl.offsetWidth;
            targetEl.classList.add("cx-jump-halo");

            var rect = targetEl.getBoundingClientRect();
            var docY = Math.max(0, Math.round(rect.top + (window.scrollY || window.pageYOffset || 0)));
            var embedded = false;
            try { embedded = !!(window.parent && window.parent !== window); } catch (e) {}
            if (embedded) {
              try { window.parent.postMessage({ __cursus: 1, op: "scroll-to-y-v3", y: docY }, "*"); } catch (e) {}
            }
            if (document.documentElement.scrollHeight > window.innerHeight + 20) {
              springScrollWindowTo(Math.max(0, docY - 24));
            }
          }, 220);
        });
      }, 60);
    }

    window.addEventListener("message", function (ev) {
      var m = ev && ev.data;
      if (!m || m.__cursus !== 1) return;
      if (m.op === "scroll-top-force") forceScrollAllToTop();
      else if (m.op === "jump-in-progress-v3") executeJumpInProgress();
      else if (m.op === "studio-aes" && m.state) applyStudioAesthetic(m.state);
    });
  }

  /* =========================================================================
     5. LIGHTWEIGHT INTERACTION CHOREOGRAPHY (FOLIO FAN, RAIL DRAG, TOUCH SWIPE)
     ========================================================================= */
  function initScrollFallback() {
    if (window.CSS && CSS.supports && CSS.supports("animation-timeline", "scroll()")) return;
    var ticking = false;
    function update() {
      ticking = false;
      var h = Math.max(1, (document.documentElement.scrollHeight || 0) - window.innerHeight);
      var p = Math.min(1, Math.max(0, (window.scrollY || 0) / h));
      document.documentElement.style.setProperty("--cx-scroll-p", p.toFixed(4));
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  function fanRail(rail) {
    if (!rail || reducedMotion()) return;
    var tiles = rail.querySelectorAll(".cx-tile");
    var max = Math.min(tiles.length, 8);
    for (var i = 0; i < max; i++) {
      var t = tiles[i];
      t.style.setProperty("--cx-i", String(i));
      t.classList.remove("cx-fx-folio");
      void t.offsetWidth;
      t.classList.add("cx-fx-folio");
    }
  }

  function initFolioChoreography() {
    document.addEventListener("toggle", function (e) {
      var sec = e.target;
      if (!sec || !sec.classList || !sec.classList.contains("cx-nat-sec") || !sec.open) return;
      var rail = sec.querySelector(".cx-rail");
      if (rail) requestAnimationFrame(function () { fanRail(rail); });
    }, true);
  }

  function initRailMomentum() {
    if (IS_TOUCH) return;
    var activeRail = null, downX = 0, startScroll = 0, lastX = 0, lastT = 0, vel = 0, moved = false, inertiaAnim = null;

    document.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      var rail = e.target && e.target.closest ? e.target.closest(".cx-rail") : null;
      if (!rail) return;
      if (inertiaAnim) { inertiaAnim.cancel(); inertiaAnim = null; }
      activeRail = rail; downX = lastX = e.clientX; startScroll = rail.scrollLeft; lastT = performance.now(); vel = 0; moved = false;
    });

    window.addEventListener("mousemove", function (e) {
      if (!activeRail) return;
      var dx = e.clientX - downX;
      if (!moved && Math.abs(dx) > 6) { moved = true; activeRail.classList.add("cx-rail-grabbing"); }
      if (!moved) return;
      var now = performance.now(), dt = Math.max(8, now - lastT);
      vel = (lastX - e.clientX) / dt; lastX = e.clientX; lastT = now;
      activeRail.scrollLeft = startScroll - dx;
    }, { passive: true });

    window.addEventListener("mouseup", function () {
      if (!activeRail) return;
      var r = activeRail; activeRail = null; r.classList.remove("cx-rail-grabbing");
      if (!moved || Math.abs(vel) < 0.15) return;
      var target = Math.max(0, Math.min(r.scrollWidth - r.clientWidth, r.scrollLeft + vel * 200));
      inertiaAnim = spring({
        from: r.scrollLeft, to: target, velocity: vel * 440, stiffness: 120, damping: 24,
        onUpdate: function (x) { r.scrollLeft = x; },
        onDone: function () { inertiaAnim = null; }
      });
    });

    document.addEventListener("click", function (e) {
      if (moved && e.target && e.target.closest && e.target.closest(".cx-rail")) {
        e.stopPropagation(); e.preventDefault(); moved = false;
      }
    }, true);
  }

  function initStageTouchGestures() {
    if (!IS_TOUCH || IS_SHELL) return;
    var activeSpring = null, startX = 0, startY = 0, startT = 0, lastX = 0, lastY = 0, axis = null, targetStage = null;

    function showPeek(text, armed) {
      var pk = document.getElementById(PEEK_ID);
      if (!pk) return;
      pk.textContent = text; pk.classList.add("show"); pk.classList.toggle("armed", !!armed);
    }
    function hidePeek() {
      var pk = document.getElementById(PEEK_ID);
      if (pk) pk.classList.remove("show", "armed");
    }
    function findPrevBtn(stage) { return stage.querySelector('button.cx-stage-step[aria-label*="Previous" i]'); }
    function findNextBtn(stage) { return stage.querySelector('button.cx-stage-step[aria-label*="Next" i]'); }
    function findCloseBtn(stage) { return stage.querySelector("button.cx-stage-close"); }

    document.addEventListener("touchstart", function (e) {
      if (reducedMotion() || !e.touches || e.touches.length !== 1) return;
      if (e.target && e.target.closest && e.target.closest(".cx-rail")) return;
      var stage = e.target && e.target.closest ? e.target.closest(".cx-stage") : null;
      if (!stage) return;
      if (activeSpring) { activeSpring.cancel(); activeSpring = null; }
      var t = e.touches[0];
      startX = lastX = t.clientX; startY = lastY = t.clientY; startT = performance.now(); axis = null; targetStage = stage;
    }, { passive: true });

    document.addEventListener("touchmove", function (e) {
      if (!targetStage || !e.touches || e.touches.length !== 1) return;
      var t = e.touches[0];
      var dx = t.clientX - startX, dy = t.clientY - startY;
      lastX = t.clientX; lastY = t.clientY;

      if (!axis) {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.4) axis = "x";
        else if (dy > 0 && (e.target.closest(".cx-stage-bar") || ((window.scrollY || 0) <= 4 && targetStage.getBoundingClientRect().top >= -14))) axis = "y";
        else { targetStage = null; return; }
        targetStage.classList.add("cx-fx-dragging");
      }

      if (axis === "x") {
        var goPrev = dx > 0, btn = goPrev ? findPrevBtn(targetStage) : findNextBtn(targetStage);
        var enabled = !!(btn && !btn.disabled), resist = enabled ? 0.42 : 0.14;
        targetStage.style.transform = "translate3d(" + (dx * resist).toFixed(1) + "px,0,0)";
        targetStage.style.opacity = Math.max(0.75, 1 - Math.abs(dx) / (window.innerWidth * 1.8)).toFixed(3);
        showPeek(enabled ? (goPrev ? "← Previous Module" : "Next Module →") : (goPrev ? "First Module" : "Last Module"), enabled && Math.abs(dx) > window.innerWidth * 0.22);
      } else if (axis === "y" && dy > 0) {
        var sc = Math.max(0.94, 1 - dy / 2200);
        targetStage.style.transform = "translate3d(0," + (dy * 0.46).toFixed(1) + "px,0) scale3d(" + sc.toFixed(3) + "," + sc.toFixed(3) + ",1)";
        showPeek(dy > 105 ? "Release to Close" : "Pull to Close", dy > 105);
      }
    }, { passive: true });

    function finishGesture() {
      if (!targetStage) return;
      var el = targetStage, dx = lastX - startX, dy = lastY - startY;
      var dt = Math.max(16, performance.now() - startT), vx = dx / dt, vy = dy / dt, curAxis = axis;
      targetStage = null; axis = null; el.classList.remove("cx-fx-dragging"); hidePeek();

      if (curAxis === "x" && (Math.abs(dx) > window.innerWidth * 0.22 || Math.abs(vx) > 0.42)) {
        var navBtn = dx > 0 ? findPrevBtn(el) : findNextBtn(el);
        if (navBtn && navBtn.isConnected && !navBtn.disabled) { el.style.transform = ""; el.style.opacity = ""; navBtn.click(); return; }
      }
      if (curAxis === "y" && (dy > 105 || vy > 0.52)) {
        var closeBtn = findCloseBtn(el);
        if (closeBtn && closeBtn.isConnected && !closeBtn.disabled) { el.style.transform = ""; el.style.opacity = ""; closeBtn.click(); return; }
      }
      var startVal = curAxis === "x" ? dx * 0.35 : (curAxis === "y" ? dy * 0.46 : 0);
      if (Math.abs(startVal) < 2) { el.style.transform = ""; el.style.opacity = ""; return; }
      activeSpring = spring({
        from: startVal, to: 0, stiffness: 260, damping: 28,
        onUpdate: function (v) { el.style.transform = curAxis === "x" ? "translate3d(" + v.toFixed(1) + "px,0,0)" : "translate3d(0," + v.toFixed(1) + "px,0)"; },
        onDone: function () { el.style.transform = ""; el.style.opacity = ""; activeSpring = null; }
      });
    }

    document.addEventListener("touchend", finishGesture, { passive: true });
    document.addEventListener("touchcancel", finishGesture, { passive: true });
  }

  /* Gentle gilt/rubric border breath when a module status changes */
  function initStatusBreath() {
    document.addEventListener("change", function (e) {
      if (reducedMotion()) return;
      var sel = e.target;
      if (!sel || sel.tagName !== "SELECT") return;
      var card = sel.closest(".cx-stage, .cx-nat-sec, .cx-tile");
      if (!card) return;
      card.classList.remove("cx-status-breath");
      void card.offsetWidth;
      card.classList.add("cx-status-breath");
    }, true);
  }

  function boot() {
    upgradeStageFoldToGPU();
    injectCSS();
    applyStudioAesthetic();
    ensureOverlays();
    initShellBridge();
    initTrackerBridge();
    initScrollFallback();
    initFolioChoreography();
    initRailMomentum();
    initStageTouchGestures();
    initStatusBreath();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  window.CursusMotionFX = {
    __mounted: true,
    __v: "4.5",
    spring: spring,
    fanRail: fanRail,
    openConstellation: openConstellation,
    scrollTop: forceScrollAllToTop,
    applyStudioAesthetic: applyStudioAesthetic
  };
})();
