/* =====================================================================
   cursus-system.js — shared refinement layer (enhancement only)

   Adds one <style id="cursus-system"> on top of every page. It changes
   presentation only: no markup, ids, data attributes, storage keys or
   saved behaviour are touched, so the art, Liquid Glass housing, motion and
   modular sections keep working exactly as before. Delete this file and
   its loader line to return to the previous look.

   What it refines (see DESIGN.md §6):
   1. Latin text: switch off EB Garamond's Latin "locl" glyphs, which turned
      u into v in Logica titles ("Vocabvli fortvna").
   2. Open reading stage: the entry uses the full stage width as two
      balanced facing columns, each capped at a comfortable measure
      (the old 66ch cap was applied to both columns together).
   3. Reading prose inside an open Natural Philosophy entry is set in the
      reading serif, as in Logica.
   4. Labels inside open entries (both trackers) share one style: serif
      small caps in sentence case, no tracked uppercase.
   5. Rail arrows sit in their own gutter instead of on top of the tiles.
   6. Section header: the progress fraction never wraps onto its own line;
      on phones an open entry's status controls sit under its title.
   7. While a module is open, every other tile and section steps back.
   8. The progress strip is one stop for the Tab key, not one per entry
      (427 and 700 of them); the arrow keys move along it.
   9. The 10.5px label on a tile is a stronger grey (it measured 4.2:1).
   ===================================================================== */
(function () {
  "use strict";
  if (window.__CURSUS_SYSTEM__) return;
  window.__CURSUS_SYSTEM__ = true;

  var CSS = [
    /* 1. Latin: keep classical u (no u→v substitution) */
    '[lang="la"],[lang="la"] *{font-feature-settings:"locl" 0}',

    /* 2. Open stage: full-width facing columns, each at a reading measure */
    ':root .cx-stage .entry.open,:root .cx-stage .k-entry.open{max-width:min(100%,148ch)}',
    ':root .cx-stage .entry.open .ec:first-child{max-width:none}',
    ':root .cx-stage .entry.open .ec,:root .cx-stage .k-entry.open .k-ecol{min-width:0}',
    ':root .cx-stage .entry.open .ec > *,:root .cx-stage .k-entry.open .k-ecol > *{max-width:70ch}',
    '@media (min-width:1080px){' +
      ':root .cx-stage .entry.open .ecols,:root .cx-stage .k-entry.open .k-ecols{' +
        'grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:clamp(24px,3vw,44px)}' +
      ':root .cx-stage .entry.open .ec:last-child{padding-left:clamp(20px,2.4vw,36px)}' +
      ':root .cx-stage .k-entry.open .k-ecol-analog{padding-left:clamp(20px,2.4vw,36px)}' +
      ':root .cx-stage .k-entry.open .k-ecol-hugon{max-width:none}' +
    '}',

    /* 3. Natural Philosophy: reading prose in the reading serif */
    ':root .cx-stage .entry.open .ebody p,:root .cx-stage .entry.open .ebody li{' +
      'font-family:var(--serif);font-size:1.04rem;line-height:1.62}',
    ':root .cx-stage .entry.open .ebody blockquote.pe{' +
      'font-family:var(--serif);font-size:1.02rem;line-height:1.55}',
    ':root .cx-stage .entry.open .ebody .cite{font-family:var(--sans)}',

    /* 4. One label style inside open entries (keeps each label's colour) */
    ':root .cx-stage .entry.open .ebody h4,:root .cx-stage .entry.open .ebody h5,' +
    ':root .cx-stage .k-entry.open .lbl,:root .cx-stage .k-entry.open h4{' +
      'font-family:var(--serif)!important;font-variant-caps:small-caps;text-transform:none!important;' +
      'font-weight:500!important;letter-spacing:.045em!important;font-size:.95rem!important;line-height:1.3}',
    ':root .cx-stage .entry.open .ebody h4,:root .cx-stage .k-entry.open h4{color:var(--mute)}',

    /* 5. Rail arrows in their own gutter (only where they are shown) */
    '@media (hover:hover) and (pointer:fine) and (min-width:700px){' +
      '.cx-rail-wrap.has-overflow{padding-left:38px!important;padding-right:38px!important}' +
      '.cx-rail-wrap.has-overflow .cx-rail-nav.prev{left:4px}' +
      '.cx-rail-wrap.has-overflow .cx-rail-nav.next{right:4px}' +
    '}',

    /* 6. Section header: fraction stays on the title row */
    '.cx-nat-htop{flex-wrap:nowrap!important;align-items:baseline}',
    '.cx-nat-htop .cx-nat-title{min-width:0;flex:1 1 auto}',
    '.cx-nat-hright{white-space:nowrap}',

    /* 6b. Phone: an open entry's status controls go under its title */
    '@media (max-width:600px){' +
      ':root .cx-stage .entry.open .ehead{grid-template-columns:1fr}' +
      ':root .cx-stage .entry.open .ehead .ctl{width:100%;grid-template-columns:1fr 1fr;align-items:center}' +
    '}',

    /* 7. Figure–ground inside an open section */
    /* they lose their white ground and their red, not their contrast: fading the whole tile took its small text to 2.8:1 */
    '.cx-nat-sec.has-open .cx-tile:not(.is-open){background:color-mix(in srgb,var(--panel) 35%,var(--bg))!important}',
    '.cx-tile,.cx-tile-ref,.cx-tile-la{transition:background-color 240ms cubic-bezier(.22,1,.36,1),color 240ms cubic-bezier(.22,1,.36,1),border-color 240ms ease,transform 260ms cubic-bezier(.22,1,.36,1)}',
    '.cx-nat-sec.has-open .cx-tile:not(.is-open):not(:focus-visible) :is(.cx-tile-ref,.cx-tile-la){color:var(--mute)}',
    '#list:has(.cx-nat-sec.has-open) .cx-nat-sec:not(.has-open):not(:hover) :is(.cx-tile-ref,.cx-tile-la,.cx-nat-title){color:var(--mute)}',
    '#list:has(.cx-nat-sec.has-open) .cx-nat-sec:not(.has-open):not(:hover) .cx-tile{background:color-mix(in srgb,var(--panel) 35%,var(--bg))!important}',
    '@media (hover:hover){.cx-nat-sec.has-open .cx-tile:not(.is-open):hover{background:var(--panel)!important}.cx-nat-sec.has-open .cx-tile:not(.is-open):hover .cx-tile-la{color:var(--ink)}}',

    /* 8. Where the keyboard is on the strip */
    '#log button[data-go]:focus-visible{outline:3px solid var(--rubric)!important;outline-offset:1px!important;position:relative;z-index:2}',

    /* 9. The smallest label on a tile (10.5px) in a stronger grey */
    '.cx-tile-kind{color:color-mix(in srgb,var(--ink) 30%,var(--mute))}',

    /* 8. Liturgical typographic polish: optical wrap, hanging punctuation, tabular counts, facing-column divider */
    ':root .cx-stage .entry.open .ebody p,:root .cx-stage .k-entry.open p{text-wrap:pretty;hyphens:auto;-webkit-hyphens:auto}',
    ':root .cx-stage .entry.open blockquote,:root .cx-stage .k-entry.open blockquote{hanging-punctuation:first allow-end}',
    '.cx-nat-hright,.cx-nat-frac,.cx-tile-ref,.stat,.k-stat,.k-ago{font-variant-numeric:tabular-nums}',
    '@media (min-width:1080px){' +
      ':root .cx-stage .entry.open .ec:last-child,:root .cx-stage .k-entry.open .k-ecol-analog{' +
        'border-left:1px solid color-mix(in srgb,var(--line,#d9cbae) 78%,var(--gilt,#866a2a) 22%)}' +
    '}',

    /* 9. iPad Safari & touch ergonomics (mobile-native + apple-design HIG) */
    '.cx-nat-sec,.entry,.k-entry{scroll-margin-top:84px}',
    '@media (pointer:coarse){' +
      '.k-tabs button,.tabs button,.cx-rail-nav,.cx-stage-nav button,.k-ctl button,.ctl button,' +
      '.k-ctl select,.ctl select,.theme-btn,button.open,a.open{' +
        'min-height:44px;touch-action:manipulation}' +
      'input,select,textarea{font-size:16px}' +
    '}',

    /* 10. Reduced-transparency accessibility fallback (WCAG AA contrast guard) */
    '@media (prefers-reduced-transparency:reduce){' +
      '.cursus-fab-popover,.cursus-fab-menu,.k-sticky,.sticky,.vol,.cx-nat-sec,.entry,.k-entry{' +
        '-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:var(--panel)!important}' +
    '}',

    /* 11. Lethielleux pre-1955 print study-sheet stylesheet */
    '@media print{' +
      '#cursus-fab-dock,#cursus-fab-pop,.cursus-fab-dock,.cursus-fab-popover,#cx-constellation-trigger,' +
      '#cx-scholar-bar,#cx-scholar-modal,#cx-scholar-toast,.cx-rail-nav,.k-sticky,.sticky,.theme-btn{' +
        'display:none!important}' +
      'body{background:#fff!important;color:#111!important;font-family:var(--serif)!important;font-size:11pt!important;line-height:1.5!important}' +
      '.cx-nat-sec,.entry.open,.k-entry.open{break-inside:avoid;box-shadow:none!important;border-color:#999!important}' +
      'h1,h2,h3,h4{break-after:avoid}' +
    '}',

    /* Reduced motion: no fades on the step-back */
    ':root[data-motion="reduced"] .cx-tile,:root[data-motion="reduced"] .cx-tile *{transition:none}',
    '@media (prefers-reduced-motion:reduce){:root:not([data-motion="full"]) .cx-tile,:root:not([data-motion="full"]) .cx-tile *{transition:none}}'
  ].join("\n");

  function place() {
    var el = document.getElementById("cursus-system-css");
    if (!el) {
      el = document.createElement("style");
      el.id = "cursus-system-css";
      el.textContent = CSS;
    }
    /* keep it last so it refines the page's own and the modules' styles */
    var host = document.body || document.head || document.documentElement;
    if (el.parentNode !== host || el !== host.lastElementChild) host.appendChild(el);
  }

  /* 8. One Tab stop for the strip. Left and right move by entry, up and down by row, Home and End to the ends. */
  function strip() {
    var log = document.getElementById("log"), says = document.getElementById("log-hover"), at = null;
    if (!log || typeof MutationObserver !== "function") return;
    function cells() { return Array.prototype.slice.call(log.querySelectorAll("button[data-go]")); }
    function settle() {
      var c = cells(), on = c.filter(function (b) { return b.dataset.go === at; })[0] || log.querySelector("button.hit") || c[0];
      c.forEach(function (b) { b.tabIndex = b === on ? 0 : -1; });
    }
    function beside(c, b, way) {
      var r = b.getBoundingClientRect(), x = r.left + r.width / 2, best = null, d = 1e9;
      c.forEach(function (o) {
        var q = o.getBoundingClientRect(), dy = (q.top - r.top) * way;
        if (dy <= 1) return;
        var e = dy * 1000 + Math.abs(q.left + q.width / 2 - x);
        if (e < d) { d = e; best = o; }
      });
      return best;
    }
    new MutationObserver(settle).observe(log, { childList: true });
    settle();
    log.setAttribute("aria-label", log.getAttribute("aria-label") + ". Use the arrow keys to move along it.");
    log.addEventListener("focusin", function (ev) {
      var b = ev.target.closest("button[data-go]");
      if (!b) return;
      at = b.dataset.go;
      var was = log.querySelector('button[tabindex="0"]');
      if (was && was !== b) was.tabIndex = -1;
      b.tabIndex = 0;
      if (says && b.title) says.textContent = b.title;
    });
    log.addEventListener("focusout", function () { if (says) says.textContent = ""; });
    log.addEventListener("keydown", function (ev) {
      if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
      var c = cells(), i = c.indexOf(ev.target), k = ev.key, to = null;
      if (i < 0) return;
      if (k === "ArrowRight") to = c[i + 1];
      else if (k === "ArrowLeft") to = c[i - 1];
      else if (k === "ArrowDown") to = beside(c, c[i], 1);
      else if (k === "ArrowUp") to = beside(c, c[i], -1);
      else if (k === "Home") to = c[0];
      else if (k === "End") to = c[c.length - 1];
      else return;
      ev.preventDefault();
      ev.stopPropagation();
      if (to) to.focus();
    });
  }

  place();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", strip, { once: true });
  else strip();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", place, { once: true });
  }
  window.addEventListener("load", function () {
    place();
    /* modules that inject their styles late get one more chance to be refined */
    setTimeout(place, 600);
  }, { once: true });
})();
