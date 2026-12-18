/* Cursus Motion & Dynamic Flow Engine v2.1 (assets/cursus-motion-fx.js)
   Deeply wired to real Cursus DOM: .cx-nat-sec, .cx-rail, .cx-tile, .cx-stage,
   .cx-stage-step, .cx-stage-close, #cx-art-stage, .cx-art-layer, .vol, .rf-card.
   Hardware-calibrated for Intel MacBook Pro, iPad Pro (120Hz ProMotion), and iPhone Safari:
   - Pure compositor transforms, opacity, and clip-path (zero layout thrash)
   - Suspends card backdrop-filter during active fast scroll (body.cx-scrolling)
   - Zero MutationObserver churn (0% CPU at rest)
   - Full prefers-reduced-motion & prefers-reduced-transparency compliance */
(function () {
  "use strict";
  if (window.CursusMotionFX && window.CursusMotionFX.__v === "2.1") return;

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
        /* Scroll-driven subtle depth parallax on painting backdrop */
        "@keyframes cxArtParallax{from{transform:translate3d(0,0,0) scale3d(1.04,1.04,1)}to{transform:translate3d(0,-3.5%,0) scale3d(1.08,1.08,1)}}" +
        "#cx-art-stage{animation:cxArtParallax linear both;animation-timeline:scroll(root block);will-change:transform}" +
        /* Gentle arrival curve on treatise big-tile sections */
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

      /* 3. Compositor-only gilt specular sheen on real Cursus tiles & cards (no backdrop-filter) */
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
      /* Subtle DeviceOrientation tilt sheen on touch devices */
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

      /* 5. Ink-unroll clip-path reveal for stage content */
      "@keyframes cxInkUnroll{" +
        "from{clip-path:inset(0 0 100% 0);opacity:0;transform:translate3d(0,8px,0)}" +
        "to{clip-path:inset(0 0 0 0);opacity:1;transform:translate3d(0,0,0)}" +
      "}" +
      ".cx-fx-unroll{animation:cxInkUnroll 400ms var(--cx-spring-ease) both;will-change:transform,opacity,clip-path}" +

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

      /* 9. Subtle lazy-load Constellation button (stacked cleanly above bottom-right FAB, never crowding bottom-left Sync chip) */
      "#" + CON_BTN_ID + "{" +
        "position:fixed;right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(68px + env(safe-area-inset-bottom,0px));z-index:9935;" +
        "appearance:none;min-height:34px;padding:6px 13px;border-radius:999px;cursor:pointer;" +
        "font-family:var(--sans,system-ui,sans-serif);font-size:12px;font-weight:600;letter-spacing:.04em;" +
        "color:var(--gilt,#866a2a);background:color-mix(in srgb,var(--panel,#fbf7ed) 90%,transparent);" +
        "border:1px solid color-mix(in srgb,var(--gilt,#866a2a) 45%,var(--line,#d9cbae));" +
        "box-shadow:0 6px 18px -8px rgba(0,0,0,.28);" +
        "transition:transform 180ms var(--cx-spring-ease),border-color 180ms ease,color 180ms ease" +
      "}" +
      "#" + CON_BTN_ID + ":hover{border-color:var(--rubric,#a11a1e);color:var(--rubric,#a11a1e);transform:translateY(-1px)}" +
      "#" + CON_BTN_ID + ":active{transform:scale(.96)}" +
      "@media (pointer:coarse){#" + CON_BTN_ID + "{min-height:44px;padding:8px 15px;font-size:13px}}" +

      /* Accessibility & thermal guards */
      "@media (prefers-reduced-motion:reduce){" +
        ".cx-fx-folio,.cx-fx-unroll,.cx-nat-sec,#cx-art-stage,#" + RUBRIC_ID + "{animation:none!important;clip-path:none!important;transform:none!important}" +
      "}" +
      ":root[data-motion=\"reduced\"] .cx-fx-folio," +
      ":root[data-motion=\"reduced\"] .cx-fx-unroll," +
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
    /* Mount Constellation trigger on trackers & shell (never over cosmos/ships 3D canvases) */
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

  /* Scroll-progress JS fallback (only when CSS animation-timeline:scroll() is absent) */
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
      if (Math.abs(x - to) < 0.002 && Math.abs(v) < 0.01) {
        onUpdate(to); alive = false; onDone(); return;
      }
      onUpdate(x);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return { cancel: function () { alive = false; if (raf) cancelAnimationFrame(raf); } };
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

  /* Staggered folio fan-in when a real .cx-nat-sec opens (uses capture toggle event — zero MutationObserver) */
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

  /* Desktop mouse drag-to-scroll with inertia on real .cx-rail horizontal rails */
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

    /* Suppress accidental tile click right after a rail drag */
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

    function findPrevBtn(stage) {
      return stage.querySelector('button.cx-stage-step[aria-label*="Previous" i]');
    }
    function findNextBtn(stage) {
      return stage.querySelector('button.cx-stage-step[aria-label*="Next" i]');
    }
    function findCloseBtn(stage) {
      return stage.querySelector("button.cx-stage-close");
    }

    document.addEventListener("touchstart", function (e) {
      if (reducedMotion() || !e.touches || e.touches.length !== 1) return;
      /* Don't hijack horizontal rail scrolling */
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
      var dx = t.clientX - startX;
      var dy = t.clientY - startY;
      lastX = t.clientX;
      lastY = t.clientY;

      if (!axis) {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.4) {
          axis = "x";
        } else if (dy > 0 && (e.target.closest(".cx-stage-bar") || ((window.scrollY || 0) <= 4 && targetStage.getBoundingClientRect().top >= -14))) {
          axis = "y";
        } else {
          targetStage = null;
          return;
        }
        targetStage.classList.add("cx-fx-dragging");
      }

      if (axis === "x") {
        var goPrev = dx > 0;
        var btn = goPrev ? findPrevBtn(targetStage) : findNextBtn(targetStage);
        var enabled = !!(btn && !btn.disabled);
        var resist = enabled ? 0.42 : 0.14;
        var dampedX = dx * resist;
        var armed = enabled && Math.abs(dx) > window.innerWidth * 0.22;
        targetStage.style.transform = "translate3d(" + dampedX.toFixed(1) + "px,0,0)";
        targetStage.style.opacity = Math.max(0.75, 1 - Math.abs(dx) / (window.innerWidth * 1.8)).toFixed(3);
        showPeek(enabled ? (goPrev ? "← Previous Module" : "Next Module →") : (goPrev ? "First Module" : "Last Module"), armed);
      } else if (axis === "y" && dy > 0) {
        var dampedY = dy * 0.46;
        var sc = Math.max(0.94, 1 - dy / 2200);
        targetStage.style.transform = "translate3d(0," + dampedY.toFixed(1) + "px,0) scale3d(" + sc.toFixed(3) + "," + sc.toFixed(3) + ",1)";
        showPeek(dy > 105 ? "Release to Close" : "Pull to Close", dy > 105);
      }
    }, { passive: true });

    function finishGesture() {
      if (!targetStage) return;
      var el = targetStage;
      var dx = lastX - startX;
      var dy = lastY - startY;
      var dt = Math.max(16, performance.now() - startT);
      var vx = dx / dt, vy = dy / dt;
      var curAxis = axis;
      targetStage = null;
      axis = null;

      el.classList.remove("cx-fx-dragging");
      hidePeek();

      if (curAxis === "x" && (Math.abs(dx) > window.innerWidth * 0.22 || Math.abs(vx) > 0.42)) {
        var navBtn = dx > 0 ? findPrevBtn(el) : findNextBtn(el);
        if (navBtn && navBtn.isConnected && !navBtn.disabled) {
          el.style.transform = "";
          el.style.opacity = "";
          navBtn.click();
          return;
        }
      }

      if (curAxis === "y" && (dy > 105 || vy > 0.52)) {
        var closeBtn = findCloseBtn(el);
        if (closeBtn && closeBtn.isConnected && !closeBtn.disabled) {
          el.style.transform = "";
          el.style.opacity = "";
          closeBtn.click();
          return;
        }
      }

      var startVal = curAxis === "x" ? dx * 0.35 : (curAxis === "y" ? dy * 0.46 : 0);
      if (Math.abs(startVal) < 2) { el.style.transform = ""; el.style.opacity = ""; return; }
      activeSpring = spring({
        from: startVal,
        to: 0,
        stiffness: 260,
        damping: 28,
        onUpdate: function (v) {
          el.style.transform = curAxis === "x"
            ? "translate3d(" + v.toFixed(1) + "px,0,0)"
            : "translate3d(0," + v.toFixed(1) + "px,0)";
        },
        onDone: function () {
          el.style.transform = "";
          el.style.opacity = "";
          activeSpring = null;
        }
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
      tx += (nx - tx) * 0.16;
      ty += (ny - ty) * 0.16;
      if (!raf) {
        raf = requestAnimationFrame(function () {
          raf = 0;
          document.documentElement.style.setProperty("--cx-tilt-x", tx.toFixed(1) + "%");
          document.documentElement.style.setProperty("--cx-tilt-y", ty.toFixed(1) + "%");
        });
      }
    }, { passive: true });
  }

  /* Suspend card backdrop-filter during active fast scroll (protects Intel Mac & iPad Pro frame pacing) */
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

  /* Upgrade .cx-stage desktop height-fold animations to GPU-only clip-path + transform (zero layout thrash) */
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
    __v: "2.1",
    spring: spring,
    flip: flip,
    transition: transition,
    fanRail: fanRail,
    openConstellation: openConstellation
  };
})();
