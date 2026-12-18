/* Cursus Motion & Dynamic Flow Engine (assets/cursus-motion-fx.js)
   Hardware-calibrated for Intel MacBook Pro, iPad Pro (120Hz ProMotion), and iPhone Safari.
   Pure compositor-only transforms, opacity, and clip-path. Zero backdrop-filter over WebGL.
   Zero MutationObserver churn (0% CPU at rest). Full prefers-reduced-motion compliance.
   Does NOT modify cursus-progress-ui.js guards — delegates open/close/nav via native clicks. */
(function () {
  "use strict";
  if (window.CursusMotionFX && window.CursusMotionFX.__mounted) return;

  var STYLE_ID = "cursus-motion-fx-css";
  var RUBRIC_ID = "cx-scroll-rubric";
  var GRAIN_ID = "cx-vellum-grain";
  var IS_SHELL = !!(document.getElementById("desk") && document.getElementById("room"));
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

  /* Static SVG noise data URI baked ONCE — never animated live (keeps Intel GPU silent) */
  var GRAIN_SVG =
    "url(\"data:image/svg+xml;utf8," +
    "<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140' viewBox='0 0 140 140'>" +
    "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='2' stitchTiles='stitch'/></filter>" +
    "<rect width='100%' height='100%' filter='url(%23n)' opacity='0.55'/>" +
    "</svg>\")";

  function injectCSS() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent =
      ":root{--cx-mx:50%;--cx-my:0%;--cx-sheen-a:0.14;--cx-spring-ease:cubic-bezier(.22,1,.36,1)}" +

      /* 1. Hairline scroll-driven gilt/rubric reading-progress ribbon */
      "#" + RUBRIC_ID + "{" +
        "position:fixed;left:0;right:0;top:env(safe-area-inset-top,0px);height:2px;z-index:9940;" +
        "pointer-events:none;transform-origin:0 50%;transform:scaleX(var(--cx-scroll-p,0)) translateZ(0);" +
        "background:linear-gradient(90deg,var(--rubric,#a11a1e) 0%,var(--gilt,#866a2a) 68%,color-mix(in srgb,var(--gilt,#866a2a) 85%,#fff) 100%);" +
        "opacity:0.88;will-change:transform" +
      "}" +
      "@supports (animation-timeline:scroll()){" +
        "@keyframes cxRubricGrow{from{transform:scaleX(0) translateZ(0)}to{transform:scaleX(1) translateZ(0)}}" +
        "#" + RUBRIC_ID + "{animation:cxRubricGrow linear both;animation-timeline:scroll(root block)}" +
      "}" +

      /* 2. Baked static vellum micro-grain overlay (zero live filter cost) */
      "#" + GRAIN_ID + "{" +
        "position:fixed;inset:0;z-index:9930;pointer-events:none;opacity:0.026;" +
        "background-image:" + GRAIN_SVG + ";background-size:140px 140px;background-repeat:repeat;" +
        "mix-blend-mode:multiply" +
      "}" +
      ":root[data-theme=\"dark\"] #" + GRAIN_ID + "{opacity:0.032;mix-blend-mode:soft-light}" +

      /* 3. Compositor-only pointer/tilt gilt specular sheen on cards (no backdrop-filter added) */
      ".vol,.rf-card,.cx-bigtile,.cx-unit,.k-unit{" +
        "position:relative;" +
        "transition:transform 260ms var(--cx-spring-ease),border-color 240ms ease" +
      "}" +
      "@media (hover:hover) and (pointer:fine){" +
        ".vol::after,.rf-card::after,.cx-bigtile::after{" +
          "content:\"\";position:absolute;inset:0;border-radius:inherit;pointer-events:none;" +
          "opacity:var(--cx-card-hover,0);transition:opacity 280ms ease;" +
          "background:radial-gradient(240px circle at var(--cx-lx,50%) var(--cx-ly,0%)," +
            "color-mix(in srgb,var(--gilt,#866a2a) 18%,transparent) 0%," +
            "color-mix(in srgb,var(--rubric,#a11a1e) 7%,transparent) 42%," +
            "transparent 72%)" +
        "}" +
        ".vol:hover,.rf-card:hover,.cx-bigtile:hover{--cx-card-hover:1}" +
      "}" +

      /* 4. Ink-unroll clip-path reveal for newly shown entries & quotes */
      "@keyframes cxInkUnroll{" +
        "from{clip-path:inset(0 0 100% 0);opacity:0;transform:translate3d(0,8px,0)}" +
        "to{clip-path:inset(0 0 0 0);opacity:1;transform:translate3d(0,0,0)}" +
      "}" +
      ".cx-fx-unroll{animation:cxInkUnroll 420ms var(--cx-spring-ease) both;will-change:transform,opacity,clip-path}" +

      /* 5. Staggered horizontal rail folio fan-in */
      "@keyframes cxFolioIn{" +
        "from{opacity:0;transform:translate3d(14px,0,0) scale3d(.97,.97,1)}" +
        "to{opacity:1;transform:translate3d(0,0,0) scale3d(1,1,1)}" +
      "}" +
      ".cx-fx-folio{animation:cxFolioIn 380ms var(--cx-spring-ease) both;animation-delay:calc(var(--cx-i,0) * 26ms);will-change:transform,opacity}" +

      /* 6. Shared-element View Transitions API styling */
      "@supports (view-transition-name:none){" +
        "::view-transition-old(root),::view-transition-new(root){animation-duration:280ms;animation-timing-function:cubic-bezier(.22,1,.36,1)}" +
        "::view-transition-group(cx-active-card){animation-duration:360ms;animation-timing-function:cubic-bezier(.22,1,.36,1)}" +
      "}" +

      /* 7. Tactile spring swipe / pull-down-to-close feedback layer */
      ".cx-fx-dragging{transition:none!important;will-change:transform,opacity}" +
      ".cx-fx-press{transform:scale3d(.975,.975,1)!important;transition:transform 110ms ease-out!important}" +

      /* 8. Subtle Ken Burns GPU drift for painting slideshows */
      "@keyframes cxAmbientDrift{" +
        "0%{transform:scale3d(1,1,1) translate3d(0,0,0)}" +
        "50%{transform:scale3d(1.045,1.045,1) translate3d(-0.8%,-0.5%,0)}" +
        "100%{transform:scale3d(1,1,1) translate3d(0,0,0)}" +
      "}" +
      ".cx-drift-layer{animation:cxAmbientDrift 38s ease-in-out infinite;will-change:transform}" +

      /* Accessibility & thermal guards */
      "@media (prefers-reduced-motion:reduce){" +
        ".cx-fx-unroll,.cx-fx-folio,.cx-drift-layer{animation:none!important;clip-path:none!important;opacity:1!important;transform:none!important}" +
        "#" + RUBRIC_ID + "{animation:none!important}" +
        ".vol,.rf-card,.cx-bigtile,.cx-unit,.k-unit{transition:none!important}" +
      "}" +
      ":root[data-motion=\"reduced\"] .cx-fx-unroll," +
      ":root[data-motion=\"reduced\"] .cx-fx-folio," +
      ":root[data-motion=\"reduced\"] .cx-drift-layer{animation:none!important;clip-path:none!important;opacity:1!important;transform:none!important}" +
      ":root[data-motion=\"reduced\"] #" + RUBRIC_ID + "{animation:none!important}" +
      "@media (prefers-reduced-transparency:reduce){" +
        "#" + GRAIN_ID + "{display:none!important}" +
      "}";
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
    var k = opts.stiffness || 210;
    var d = opts.damping || 26;
    var onUpdate = opts.onUpdate || function () {};
    var onDone = opts.onDone || function () {};
    if (reducedMotion()) { onUpdate(to); onDone(); return { cancel: function () {} }; }

    var x = from;
    var raf = 0;
    var last = performance.now();
    var alive = true;

    function tick(now) {
      if (!alive || document.hidden) { alive = false; onUpdate(to); onDone(); return; }
      var dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      last = now;
      var f = -k * (x - to) - d * v;
      v += f * dt;
      x += v * dt;
      if (Math.abs(x - to) < 0.002 && Math.abs(v) < 0.01) {
        onUpdate(to);
        alive = false;
        onDone();
        return;
      }
      onUpdate(x);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return {
      cancel: function () { alive = false; if (raf) cancelAnimationFrame(raf); }
    };
  }

  /* GPU-only FLIP morph helper */
  function flip(el, mutateFn, ms) {
    if (!el || typeof mutateFn !== "function") return;
    if (reducedMotion()) { mutateFn(); return; }
    var first = el.getBoundingClientRect();
    mutateFn();
    var last = el.getBoundingClientRect();
    var dx = first.left - last.left;
    var dy = first.top - last.top;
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

  /* View Transitions API wrapper with graceful fallback */
  function transition(mutateFn, activeEl) {
    if (reducedMotion() || typeof document.startViewTransition !== "function") {
      if (typeof mutateFn === "function") mutateFn();
      return Promise.resolve();
    }
    if (activeEl && activeEl.style) activeEl.style.viewTransitionName = "cx-active-card";
    var vt;
    try {
      vt = document.startViewTransition(function () {
        if (typeof mutateFn === "function") mutateFn();
      });
    } catch (e) {
      if (activeEl && activeEl.style) activeEl.style.viewTransitionName = "";
      if (typeof mutateFn === "function") mutateFn();
      return Promise.resolve();
    }
    return vt.finished.finally(function () {
      if (activeEl && activeEl.style) activeEl.style.viewTransitionName = "";
    });
  }

  /* Pointer-reactive gilt spotlight (fine pointers only, rAF-throttled) */
  function initPointerSheen() {
    if (IS_TOUCH) return;
    var pending = null;
    document.addEventListener("pointermove", function (e) {
      if (reducedMotion() || document.hidden) return;
      var card = e.target && e.target.closest ? e.target.closest(".vol,.rf-card,.cx-bigtile") : null;
      if (!card) return;
      pending = { card: card, x: e.clientX, y: e.clientY };
    }, { passive: true });

    var rafId = 0;
    function flush() {
      rafId = 0;
      if (!pending || document.hidden) return;
      var p = pending;
      pending = null;
      var r = p.card.getBoundingClientRect();
      if (r.width && r.height) {
        p.card.style.setProperty("--cx-lx", ((p.x - r.left) / r.width * 100).toFixed(1) + "%");
        p.card.style.setProperty("--cx-ly", ((p.y - r.top) / r.height * 100).toFixed(1) + "%");
      }
    }
    document.addEventListener("pointermove", function () {
      if (!rafId && pending) rafId = requestAnimationFrame(flush);
    }, { passive: true });
  }

  /* Staggered folio reveal for visible sub-tiles on load (zero MutationObserver) */
  function revealInitialFolios() {
    if (reducedMotion()) return;
    var items = document.querySelectorAll(".vol,.rf-card,.cx-bigtile");
    var max = Math.min(items.length, 14);
    for (var i = 0; i < max; i++) {
      items[i].style.setProperty("--cx-i", String(i));
      items[i].classList.add("cx-fx-folio");
    }
  }

  /* Tactile press feedback + touch swipe Prev/Next + pull-down-to-close on open stages */
  function initTouchGestures() {
    if (!IS_TOUCH || IS_SHELL) return;
    var activeSpring = null;
    var startX = 0, startY = 0, startT = 0, lastX = 0, lastY = 0, axis = null, targetStage = null;

    function findOpenStage(el) {
      return el && el.closest ? el.closest(".cx-stage,.k-stage,article[open],.entry.open,.k-entry.open") : null;
    }

    function clickIfPresent(selectors, scope) {
      for (var i = 0; i < selectors.length; i++) {
        var btn = (scope || document).querySelector(selectors[i]);
        if (btn && btn.isConnected && !btn.disabled) { btn.click(); return true; }
      }
      return false;
    }

    document.addEventListener("touchstart", function (e) {
      if (reducedMotion() || !e.touches || e.touches.length !== 1) return;
      var stage = findOpenStage(e.target);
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
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.35) {
          axis = "x";
        } else if (dy > 0 && (window.scrollY || 0) <= 2 && targetStage.getBoundingClientRect().top >= -12) {
          axis = "y";
        } else {
          targetStage = null;
          return;
        }
        targetStage.classList.add("cx-fx-dragging");
      }

      if (axis === "x") {
        var dampedX = dx * 0.42;
        var fadeX = Math.max(0.72, 1 - Math.abs(dx) / (window.innerWidth * 1.6));
        targetStage.style.transform = "translate3d(" + dampedX.toFixed(1) + "px,0,0)";
        targetStage.style.opacity = fadeX.toFixed(3);
      } else if (axis === "y" && dy > 0) {
        var dampedY = dy * 0.48;
        var sc = Math.max(0.94, 1 - dy / 2200);
        targetStage.style.transform = "translate3d(0," + dampedY.toFixed(1) + "px,0) scale3d(" + sc.toFixed(3) + "," + sc.toFixed(3) + ",1)";
      }
    }, { passive: true });

    function finishGesture() {
      if (!targetStage) return;
      var el = targetStage;
      var dx = lastX - startX;
      var dy = lastY - startY;
      var dt = Math.max(16, performance.now() - startT);
      var vx = dx / dt;
      var vy = dy / dt;
      var curAxis = axis;
      targetStage = null;
      axis = null;

      el.classList.remove("cx-fx-dragging");

      if (curAxis === "x" && (Math.abs(dx) > window.innerWidth * 0.24 || Math.abs(vx) > 0.45)) {
        var goPrev = dx > 0;
        var fired = goPrev
          ? clickIfPresent(["[data-nav=\"prev\"]", ".cx-prev", ".k-prev", "button[aria-label*=\"Prev\" i]"], el)
          : clickIfPresent(["[data-nav=\"next\"]", ".cx-next", ".k-next", "button[aria-label*=\"Next\" i]"], el);
        if (fired) {
          el.style.transform = "";
          el.style.opacity = "";
          return;
        }
      }

      if (curAxis === "y" && (dy > 110 || vy > 0.55)) {
        var closed = clickIfPresent(["[data-close]", ".cx-close", ".k-close", "button[aria-label*=\"Close\" i]"], el);
        if (closed) {
          el.style.transform = "";
          el.style.opacity = "";
          return;
        }
      }

      /* Snap smoothly back via damped spring */
      var startVal = curAxis === "x" ? dx * 0.42 : (curAxis === "y" ? dy * 0.48 : 0);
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

  /* Pause ambient CSS animations when tab is hidden (thermal/battery guard) */
  function initVisibilityPause() {
    document.addEventListener("visibilitychange", function () {
      var drifts = document.querySelectorAll(".cx-drift-layer");
      var state = document.hidden ? "paused" : "running";
      for (var i = 0; i < drifts.length; i++) drifts[i].style.animationPlayState = state;
    });
  }

  function boot() {
    injectCSS();
    ensureOverlays();
    initScrollFallback();
    initPointerSheen();
    revealInitialFolios();
    initTouchGestures();
    initVisibilityPause();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  window.CursusMotionFX = {
    __mounted: true,
    version: "1.0.0",
    spring: spring,
    flip: flip,
    transition: transition,
    refresh: revealInitialFolios
  };
})();
