/* Cursus Motion & Dynamic Flow Engine v3.0 (assets/cursus-motion-fx.js)
   Deeply wired to real Cursus DOM: .cx-nat-sec, .cx-rail, .cx-tile, .cx-stage,
   .cx-stage-step, .cx-stage-close, #cx-art-stage, #cx-top-pop, #desk-fab-top, .vol, .rf-card.
   Hardware-calibrated for Intel MacBook Pro, iPad Pro (120Hz ProMotion), and iPhone Safari:
   - Pure compositor transforms, opacity, and clip-path (zero layout thrash)
   - Suspends card backdrop-filter during active fast scroll (body.cx-scrolling)
   - Bulletproof cross-frame "Latest In Progress" jump + "Back to Top" spring glide
   - Bottom-left Constellation pill (zero interference with bottom-right FAB dock)
   - Zero MutationObserver churn (0% CPU at rest)
   - Full prefers-reduced-motion & prefers-reduced-transparency compliance */
(function () {
  "use strict";
  if (window.CursusMotionFX && window.CursusMotionFX.__v === "3.0") return;

  var STYLE_ID = "cursus-motion-fx-css";
  var RUBRIC_ID = "cx-scroll-rubric";
  var GRAIN_ID = "cx-vellum-grain";
  var PEEK_ID = "cx-swipe-peek";
  var CON_BTN_ID = "cx-constellation-trigger";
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

  /* Static SVG noise data URI baked ONCE — never animated live */
  var GRAIN_SVG =
    "url(\"data:image/svg+xml;utf8," +
    "<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140' viewBox='0 0 140 140'>" +
    "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='2' stitchTiles='stitch'/></filter>" +
    "<rect width='100%' height='100%' filter='url(%23n)' opacity='0.52'/>" +
    "</svg>\")";

  function injectCSS() {
    var existing = document.getElementById(STYLE_ID);
    if (existing) existing.remove();
    var s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent =
      ":root{--cx-spring-ease:cubic-bezier(.22,1,.36,1);--cx-tilt-x:50%;--cx-tilt-y:0%}" +

      /* 1. Scroll-driven hairline rubric/gilt reading progress ribbon */
      "#" + RUBRIC_ID + "{" +
        "position:fixed;left:0;right:0;top:env(safe-area-inset-top,0px);height:2px;z-index:9940;" +
        "pointer-events:none;transform-origin:0 50%;transform:scaleX(var(--cx-scroll-p,0)) translateZ(0);" +
        "background:linear-gradient(90deg,var(--rubric,#a11a1e) 0%,var(--gilt,#866a2a) 68%,color-mix(in srgb,var(--gilt,#866a2a) 85%,#fff) 100%);" +
        "opacity:0.9;will-change:transform" +
      "}" +
      "@supports (animation-timeline:scroll()){" +
        "@keyframes cxRubricGrow{from{transform:scaleX(0) translateZ(0)}to{transform:scaleX(1) translateZ(0)}}" +
        "#" + RUBRIC_ID + "{animation:cxRubricGrow linear both;animation-timeline:scroll(root block)}" +
        "@keyframes cxArtParallax{from{transform:translate3d(0,0,0) scale3d(1.04,1.04,1)}to{transform:translate3d(0,-3.5%,0) scale3d(1.08,1.08,1)}}" +
        "#cx-art-stage{animation:cxArtParallax linear both;animation-timeline:scroll(root block);will-change:transform}" +
        "@keyframes cxSecArrive{from{opacity:.78;transform:translate3d(0,12px,0) scale3d(.992,.992,1)}to{opacity:1;transform:translate3d(0,0,0) scale3d(1,1,1)}}" +
        ".cx-nat-sec{animation:cxSecArrive linear both;animation-timeline:view();animation-range:entry 0% entry 24%}" +
      "}" +

      /* 2. Baked static vellum micro-grain */
      "#" + GRAIN_ID + "{" +
        "position:fixed;inset:0;z-index:9925;pointer-events:none;opacity:0.024;" +
        "background-image:" + GRAIN_SVG + ";background-size:140px 140px;background-repeat:repeat;" +
        "mix-blend-mode:multiply" +
      "}" +
      ":root[data-theme=\"dark\"] #" + GRAIN_ID + "{opacity:0.03;mix-blend-mode:soft-light}" +

      /* 3. Compositor-only gilt specular sheen on real Cursus tiles & cards */
      ".cx-tile,.cx-nat-sec,.vol,.rf-card{position:relative}" +
      "@media (hover:hover) and (pointer:fine){" +
        ".cx-tile::before,.vol::after,.rf-card::after{" +
          "content:\"\";position:absolute;inset:0;border-radius:inherit;pointer-events:none;" +
          "opacity:0;transition:opacity 240ms ease;" +
          "background:radial-gradient(220px circle at var(--lg-x,50%) var(--lg-y,0%)," +
            "color-mix(in srgb,var(--gilt,#866a2a) 18%,transparent) 0%," +
            "color-mix(in srgb,var(--rubric,#a11a1e) 6%,transparent) 45%," +
            "transparent 72%)" +
        "}" +
        ".cx-tile:hover::before,.vol:hover::after,.rf-card:hover::after{opacity:1}" +
      "}" +
      "@media (pointer:coarse){" +
        ".cx-tile.is-open::before,.vol::after{" +
          "content:\"\";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:.55;" +
          "background:radial-gradient(240px circle at var(--cx-tilt-x,50%) var(--cx-tilt-y,12%)," +
            "color-mix(in srgb,var(--gilt,#866a2a) 16%,transparent) 0%,transparent 70%)" +
        "}" +
      "}" +

      /* 4. Staggered horizontal rail folio fan-in (.cx-rail > .cx-tile) */
      "@keyframes cxFolioIn{" +
        "from{opacity:0;transform:translate3d(16px,0,0) scale3d(.965,.965,1)}" +
        "to{opacity:1;transform:translate3d(0,0,0) scale3d(1,1,1)}" +
      "}" +
      ".cx-fx-folio{animation:cxFolioIn 360ms var(--cx-spring-ease) both;animation-delay:calc(var(--cx-i,0) * 26ms);will-change:transform,opacity}" +

      /* 5. Ink-unroll clip-path reveal & jump arrival halo */
      "@keyframes cxInkUnroll{" +
        "from{clip-path:inset(0 0 100% 0);opacity:0;transform:translate3d(0,8px,0)}" +
        "to{clip-path:inset(0 0 0 0);opacity:1;transform:translate3d(0,0,0)}" +
      "}" +
      ".cx-fx-unroll{animation:cxInkUnroll 400ms var(--cx-spring-ease) both;will-change:transform,opacity,clip-path}" +
      "@keyframes cxJumpHalo{" +
        "0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--rubric,#a11a1e) 58%,transparent)}" +
        "55%{box-shadow:0 0 0 8px color-mix(in srgb,var(--gilt,#866a2a) 28%,transparent)}" +
        "100%{box-shadow:0 0 0 0 transparent}" +
      "}" +
      ".cx-jump-halo{animation:cxJumpHalo 1100ms cubic-bezier(.22,1,.36,1) 1}" +

      /* 6. Desktop mouse-drag cursor on .cx-rail */
      ".cx-rail.cx-rail-grab{cursor:grab}" +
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
        "transition:opacity 160ms ease,transform 180ms var(--cx-spring-ease)" +
      "}" +
      "#" + PEEK_ID + ".show{opacity:1;transform:translate3d(-50%,0,0) scale(1)}" +
      "#" + PEEK_ID + ".armed{background:var(--rubric,#a11a1e);color:#fff}" +
      ".cx-fx-dragging{transition:none!important;will-change:transform,opacity}" +

      /* 8. View Transitions API shared-element timing */
      "@supports (view-transition-name:none){" +
        "::view-transition-old(root),::view-transition-new(root){animation-duration:280ms;animation-timing-function:cubic-bezier(.22,1,.36,1)}" +
        "::view-transition-group(cx-active-card){animation-duration:360ms;animation-timing-function:cubic-bezier(.22,1,.36,1)}" +
      "}" +

      /* 9. Constellation button on BOTTOM-LEFT (cleanly above Sync chip; never blocks bottom-right FAB dock) */
      "#" + CON_BTN_ID + "{" +
        "position:fixed;left:calc(14px + env(safe-area-inset-left,0px));bottom:calc(58px + env(safe-area-inset-bottom,0px));right:auto;z-index:94;" +
        "appearance:none;min-height:34px;padding:6px 13px;border-radius:999px;cursor:pointer;" +
        "font-family:var(--sans,system-ui,sans-serif);font-size:12px;font-weight:600;letter-spacing:.04em;" +
        "color:var(--gilt,#866a2a);background:color-mix(in srgb,var(--panel,#fbf7ed) 90%,transparent);" +
        "border:1px solid color-mix(in srgb,var(--gilt,#866a2a) 45%,var(--line,#d9cbae));" +
        "box-shadow:0 6px 18px -8px rgba(0,0,0,.28);" +
        "transition:transform 180ms var(--cx-spring-ease),border-color 180ms ease,color 180ms ease" +
      "}" +
      "#" + CON_BTN_ID + ":hover{border-color:var(--rubric,#a11a1e);color:var(--rubric,#a11a1e);transform:translateY(-1px)}" +
      "#" + CON_BTN_ID + ":active{transform:scale(.96)}" +
      "@media (pointer:coarse){#" + CON_BTN_ID + "{min-height:44px;padding:8px 15px;font-size:13px;bottom:calc(62px + env(safe-area-inset-bottom,0px))}}" +

      /* Accessibility & thermal guards */
      "@media (prefers-reduced-motion:reduce){" +
        ".cx-fx-folio,.cx-fx-unroll,.cx-jump-halo,.cx-nat-sec,#cx-art-stage,#" + RUBRIC_ID + "{animation:none!important;clip-path:none!important;transform:none!important}" +
      "}" +
      ":root[data-motion=\"reduced\"] .cx-fx-folio," +
      ":root[data-motion=\"reduced\"] .cx-fx-unroll," +
      ":root[data-motion=\"reduced\"] .cx-jump-halo," +
      ":root[data-motion=\"reduced\"] .cx-nat-sec," +
      ":root[data-motion=\"reduced\"] #cx-art-stage," +
      ":root[data-motion=\"reduced\"] #" + RUBRIC_ID + "{animation:none!important;clip-path:none!important;transform:none!important}" +
      "body.cx-scrolling .cx-nat-sec,body.cx-scrolling .cx-tile,body.cx-scrolling .vol,body.cx-scrolling .rf-card{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}" +
      "@media (prefers-reduced-transparency:reduce){#" + GRAIN_ID + "{display:none!important}}";
    (document.head || document.documentElement).appendChild(s);
  }

  function ensureOverlays() {
    if (!document.body) return;
    if (!document.getElementById(RUBRIC_ID)) {
      var bar = document.createElement("div");
      bar.id = RUBRIC_ID;
      bar.setAttribute("aria-hidden", "true");
      document.body.appendChild(bar);
    }
    if (!document.getElementById(GRAIN_ID)) {
      var g = document.createElement("div");
      g.id = GRAIN_ID;
      g.setAttribute("aria-hidden", "true");
      document.body.appendChild(g);
    }
    if (!document.getElementById(PEEK_ID)) {
      var pk = document.createElement("div");
      pk.id = PEEK_ID;
      pk.setAttribute("aria-hidden", "true");
      document.body.appendChild(pk);
    }
    /* Mount Constellation button on bottom-left in shell & trackers (never over cosmos/ships 3D) */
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

  /* Critically damped spring solver (interruptible, velocity-preserving) */
  function spring(opts) {
    var from = opts.from || 0;
    var to = opts.to || 0;
    var v = opts.velocity || 0;
    var k = opts.stiffness || 220;
    var d = opts.damping || 26;
    var onUpdate = opts.onUpdate || function () {};
    var onDone = opts.onDone || function () {};
    if (reducedMotion()) { onUpdate(to); onDone(); return { cancel: function () {} }; }

    var x = from, raf = 0, last = performance.now(), alive = true;
    function tick(now) {
      if (!alive || document.hidden) { alive = false; onUpdate(to); onDone(); return; }
      var dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      last = now;
      var f = -k * (x - to) - d * v;
      v += f * dt;
      x += v * dt;
      if (Math.abs(x - to) < 0.5 && Math.abs(v) < 2) {
        onUpdate(to); alive = false; onDone(); return;
      }
      onUpdate(x);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return { cancel: function () { alive = false; if (raf) cancelAnimationFrame(raf); } };
  }

  /* Smooth spring scroll helper that stops immediately on user wheel/touch */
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
    if (Math.abs(dest - start) < 2 || reducedMotion()) {
      window.scrollTo(0, dest);
      return;
    }
    activeScrollSpring = spring({
      from: start,
      to: dest,
      stiffness: 170,
      damping: 26,
      onUpdate: function (y) { window.scrollTo(0, Math.round(y)); },
      onDone: function () { activeScrollSpring = null; }
    });
  }

  function springScrollElementTo(el, targetY) {
    if (!el) return;
    var dest = Math.max(0, Math.round(targetY));
    var start = el.scrollTop || 0;
    if (Math.abs(dest - start) < 2 || reducedMotion()) {
      el.scrollTop = dest;
      return;
    }
    spring({
      from: start,
      to: dest,
      stiffness: 180,
      damping: 26,
      onUpdate: function (y) { el.scrollTop = Math.round(y); }
    });
  }

  /* =========================================================================
     BULLETPROOF "LATEST IN PROGRESS" + "BACK TO TOP" BRIDGE (SHELL + IFRAME)
     ========================================================================= */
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
    if (document.documentElement && document.documentElement.scrollTop > 0) {
      springScrollElementTo(document.documentElement, 0);
    }
    if (document.body && document.body.scrollTop > 0) {
      springScrollElementTo(document.body, 0);
    }
  }

  function initShellQuickJumpBridge() {
    if (!IS_SHELL) return;

    /* Intercept clicks inside #cx-top-pop in capture phase so both options ALWAYS work reliably */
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

    /* Listen for accurate v3 scroll-to-y messages from tracker iframes */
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

  /* Tracker-side bulletproof resolver for Latest "In Progress" & Back to Top */
  function initTrackerQuickJumpBridge() {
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

      /* Live DOM verification / fallback */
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
          if (sels[k].value === "prog") {
            art = sels[k].closest("article, .entry, .k-entry");
            break;
          }
        }
      }
      var sec = (tile && tile.closest(".cx-nat-sec")) || (art && art.closest(".cx-nat-sec")) || null;
      if (!sec) {
        var progSegs = document.querySelectorAll(".cx-nat-sec .cx-seg-prog");
        for (var m = progSegs.length - 1; m >= 0; m--) {
          var w = parseFloat(progSegs[m].style.width || "0");
          if (w > 0) { sec = progSegs[m].closest(".cx-nat-sec"); break; }
        }
      }
      return { id: chosenId, tile: tile, art: art, sec: sec };
    }

    function executeJumpInProgress() {
      /* 1. Ensure tracker tab is active */
      var tabSel = document.getElementById("tab-select") || document.getElementById("k-tab-select");
      if (tabSel && tabSel.value !== "track") {
        tabSel.value = "track";
        tabSel.dispatchEvent(new Event("change", { bubbles: true }));
      } else {
        var trackTabBtn = document.querySelector('[data-tab="track"], [data-view="track"]');
        if (trackTabBtn && trackTabBtn.getAttribute("aria-selected") !== "true") {
          try { trackTabBtn.click(); } catch (e) {}
        }
      }

      /* 2. Clear filters if needed */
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

      /* 3. Open parent big-tile <details class="cx-nat-sec"> FIRST, then click tile, then scroll accurately */
      setTimeout(function () {
        var res = findLatestInProgressEntry();
        var sec = res.sec;
        var tile = res.tile;
        if (sec && sec.tagName === "DETAILS" && !sec.open) {
          sec.open = true;
          sec.dispatchEvent(new Event("toggle"));
        }

        requestAnimationFrame(function () {
          /* Re-query in case opening details populated tiles */
          if (!tile && res.id) tile = document.querySelector('.cx-tile[data-eid="' + res.id + '"]');
          if (!tile && sec) tile = sec.querySelector(".cx-tile.st-prog") || sec.querySelector(".cx-tile");

          if (tile) {
            try { tile.scrollIntoView({ behavior: "auto", inline: "center", block: "nearest" }); } catch (e) {}
            if (!tile.classList.contains("is-open")) {
              try { tile.click(); } catch (e) {}
            }
          }

          /* Wait past TAP_BEAT_MS (140ms) so the stage is mounted and laid out before measuring Y */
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
            /* Also scroll iframe itself in case iframe has internal overflow scroll */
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
      if (m.op === "scroll-top-force") {
        forceScrollAllToTop();
      } else if (m.op === "jump-in-progress-v3") {
        executeJumpInProgress();
      }
    });
  }

  /* Scroll-progress JS fallback */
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

  /* GPU-only FLIP morph helper */
  function flip(el, mutateFn, ms) {
    if (!el || typeof mutateFn !== "function") return;
    if (reducedMotion()) { mutateFn(); return; }
    var first = el.getBoundingClientRect();
    mutateFn();
    var last = el.getBoundingClientRect();
    var dx = first.left - last.left, dy = first.top - last.top;
    var sx = last.width ? first.width / last.width : 1;
    var sy = last.height ? first.height / last.height : 1;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;
    try {
      el.animate([
        { transformOrigin: "0 0", transform: "translate3d(" + dx + "px," + dy + "px,0) scale3d(" + sx + "," + sy + ",1)" },
        { transformOrigin: "0 0", transform: "translate3d(0,0,0) scale3d(1,1,1)" }
      ], { duration: ms || 380, easing: "cubic-bezier(.22,1,.36,1)" });
    } catch (e) {}
  }

  /* View Transitions API helper */
  function transition(mutateFn, activeEl) {
    if (reducedMotion() || typeof document.startViewTransition !== "function") {
      if (typeof mutateFn === "function") mutateFn();
      return Promise.resolve();
    }
    if (activeEl && activeEl.style) activeEl.style.viewTransitionName = "cx-active-card";
    var vt;
    try {
      vt = document.startViewTransition(function () { if (typeof mutateFn === "function") mutateFn(); });
    } catch (e) {
      if (activeEl && activeEl.style) activeEl.style.viewTransitionName = "";
      if (typeof mutateFn === "function") mutateFn();
      return Promise.resolve();
    }
    return vt.finished.finally(function () {
      if (activeEl && activeEl.style) activeEl.style.viewTransitionName = "";
    });
  }

  /* Staggered folio fan-in when .cx-nat-sec opens (uses capture toggle event — zero MutationObserver) */
  function fanRail(rail) {
    if (!rail || reducedMotion()) return;
    var tiles = rail.querySelectorAll(".cx-tile");
    var max = Math.min(tiles.length, 12);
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

  /* Desktop mouse drag-to-scroll with inertia on .cx-rail */
  function initRailMomentum() {
    if (IS_TOUCH) return;
    var activeRail = null, downX = 0, startScroll = 0, lastX = 0, lastT = 0, vel = 0, moved = false, inertiaAnim = null;

    document.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      var rail = e.target && e.target.closest ? e.target.closest(".cx-rail") : null;
      if (!rail) return;
      if (inertiaAnim) { inertiaAnim.cancel(); inertiaAnim = null; }
      activeRail = rail;
      downX = lastX = e.clientX;
      startScroll = rail.scrollLeft;
      lastT = performance.now();
      vel = 0;
      moved = false;
    });

    window.addEventListener("mousemove", function (e) {
      if (!activeRail) return;
      var dx = e.clientX - downX;
      if (!moved && Math.abs(dx) > 6) {
        moved = true;
        activeRail.classList.add("cx-rail-grabbing");
      }
      if (!moved) return;
      var now = performance.now();
      var dt = Math.max(8, now - lastT);
      vel = (lastX - e.clientX) / dt;
      lastX = e.clientX;
      lastT = now;
      activeRail.scrollLeft = startScroll - dx;
    }, { passive: true });

    window.addEventListener("mouseup", function () {
      if (!activeRail) return;
      var r = activeRail;
      activeRail = null;
      r.classList.remove("cx-rail-grabbing");
      if (!moved || Math.abs(vel) < 0.15) return;
      var target = Math.max(0, Math.min(r.scrollWidth - r.clientWidth, r.scrollLeft + vel * 220));
      inertiaAnim = spring({
        from: r.scrollLeft,
        to: target,
        velocity: vel * 480,
        stiffness: 110,
        damping: 22,
        onUpdate: function (x) { r.scrollLeft = x; },
        onDone: function () { inertiaAnim = null; }
      });
    });

    document.addEventListener("click", function (e) {
      if (moved && e.target && e.target.closest && e.target.closest(".cx-rail")) {
        e.stopPropagation();
        e.preventDefault();
        moved = false;
      }
    }, true);
  }

  /* Real-DOM touch swipe Prev/Next + pull-down-to-close on .cx-stage */
  function initStageTouchGestures() {
    if (!IS_TOUCH || IS_SHELL) return;
    var activeSpring = null;
    var startX = 0, startY = 0, startT = 0, lastX = 0, lastY = 0, axis = null, targetStage = null;

    function showPeek(text, armed) {
      var pk = document.getElementById(PEEK_ID);
      if (!pk) return;
      pk.textContent = text;
      pk.classList.add("show");
      pk.classList.toggle("armed", !!armed);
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
      startX = lastX = t.clientX;
      startY = lastY = t.clientY;
      startT = performance.now();
      axis = null;
      targetStage = stage;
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
        var goPrev = dx > 0;
        var btn = goPrev ? findPrevBtn(targetStage) : findNextBtn(targetStage);
        var enabled = !!(btn && !btn.disabled);
        var resist = enabled ? 0.42 : 0.14;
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
      var dt = Math.max(16, performance.now() - startT);
      var vx = dx / dt, vy = dy / dt, curAxis = axis;
      targetStage = null; axis = null;
      el.classList.remove("cx-fx-dragging");
      hidePeek();

      if (curAxis === "x" && (Math.abs(dx) > window.innerWidth * 0.22 || Math.abs(vx) > 0.42)) {
        var navBtn = dx > 0 ? findPrevBtn(el) : findNextBtn(el);
        if (navBtn && navBtn.isConnected && !navBtn.disabled) {
          el.style.transform = ""; el.style.opacity = ""; navBtn.click(); return;
        }
      }
      if (curAxis === "y" && (dy > 105 || vy > 0.52)) {
        var closeBtn = findCloseBtn(el);
        if (closeBtn && closeBtn.isConnected && !closeBtn.disabled) {
          el.style.transform = ""; el.style.opacity = ""; closeBtn.click(); return;
        }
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

  /* Gentle low-pass DeviceOrientation specular sheen on iPad/iPhone */
  function initTiltSheen() {
    if (!IS_TOUCH || typeof window.DeviceOrientationEvent === "undefined") return;
    var tx = 50, ty = 12, raf = 0;
    window.addEventListener("deviceorientation", function (e) {
      if (reducedMotion() || document.hidden || e.gamma == null || e.beta == null) return;
      var nx = Math.max(10, Math.min(90, 50 + e.gamma * 1.1));
      var ny = Math.max(0, Math.min(85, 18 + (e.beta - 40) * 0.9));
      tx += (nx - tx) * 0.16; ty += (ny - ty) * 0.16;
      if (!raf) {
        raf = requestAnimationFrame(function () {
          raf = 0;
          document.documentElement.style.setProperty("--cx-tilt-x", tx.toFixed(1) + "%");
          document.documentElement.style.setProperty("--cx-tilt-y", ty.toFixed(1) + "%");
        });
      }
    }, { passive: true });
  }

  /* Suspend card backdrop-filter during active fast scroll */
  function initScrollBlurGuard() {
    var timer = 0;
    window.addEventListener("scroll", function () {
      if (!document.body) return;
      if (!timer) document.body.classList.add("cx-scrolling");
      clearTimeout(timer);
      timer = setTimeout(function () {
        timer = 0;
        if (document.body) document.body.classList.remove("cx-scrolling");
      }, 140);
    }, { passive: true });
  }

  /* Pause ambient painting CSS animations when tab is hidden */
  function initVisibilityPause() {
    document.addEventListener("visibilitychange", function () {
      var stage = document.getElementById("cx-art-stage");
      if (stage) stage.style.animationPlayState = document.hidden ? "paused" : "running";
    });
  }

  /* Upgrade .cx-stage desktop height-fold animations to GPU-only clip-path + transform */
  function upgradeStageFoldToGPU() {
    if (IS_SHELL || typeof Element === "undefined" || !Element.prototype.animate) return;
    if (Element.prototype.animate.__cxGpuFold) return;
    var origAnimate = Element.prototype.animate;
    var wrapped = function (keyframes, options) {
      try {
        if (!reducedMotion() && this && this.classList && this.classList.contains("cx-stage") && Array.isArray(keyframes) && keyframes.length === 2) {
          var f0 = keyframes[0], f1 = keyframes[1];
          if (f0 && f1 && ("height" in f0 || "height" in f1)) {
            var opening = String(f0.height || "") === "0px";
            var gpuFrames = opening
              ? [
                  { clipPath: "inset(0 0 100% 0 round 10px)", opacity: 0, transform: "scale3d(0.986,0.965,1) translate3d(0,-8px,0)" },
                  { clipPath: "inset(0 0 0% 0 round 10px)", opacity: 1, transform: "scale3d(1,1,1) translate3d(0,0,0)" }
                ]
              : [
                  { clipPath: "inset(0 0 0% 0 round 10px)", opacity: 1, transform: "scale3d(1,1,1) translate3d(0,0,0)" },
                  { clipPath: "inset(0 0 100% 0 round 10px)", opacity: 0, transform: "scale3d(0.986,0.965,1) translate3d(0,-6px,0)" }
                ];
            return origAnimate.call(this, gpuFrames, options);
          }
        }
      } catch (e) {}
      return origAnimate.call(this, keyframes, options);
    };
    wrapped.__cxGpuFold = true;
    Element.prototype.animate = wrapped;
  }

  function boot() {
    upgradeStageFoldToGPU();
    injectCSS();
    ensureOverlays();
    initShellQuickJumpBridge();
    initTrackerQuickJumpBridge();
    initScrollFallback();
    initFolioChoreography();
    initRailMomentum();
    initStageTouchGestures();
    initTiltSheen();
    initScrollBlurGuard();
    initVisibilityPause();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  window.CursusMotionFX = {
    __mounted: true,
    __v: "3.0",
    spring: spring,
    flip: flip,
    transition: transition,
    fanRail: fanRail,
    openConstellation: openConstellation,
    scrollTop: forceScrollAllToTop
  };
})();
