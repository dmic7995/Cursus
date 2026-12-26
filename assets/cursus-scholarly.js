/* =====================================================================
   cursus-scholarly.js — Cursus Scholarly Instrument Layer (Read-Only)

   Follows the Cursus 5-Ring Skills Hierarchy:
   - Ring 0 (Core): Rubricated Liturgical Printing tokens (DESIGN.md) &
     Chicago pre-1955 citation formatting (chicago-ish).
   - Ring 1A/1C: Live Scholastic Command Palette (Cmd+K / /), Read-Only
     Study Progress Ledger (A) with Wilke proportional-ink bars &
     Storytelling-with-Data headlines.
   - Ring 2/3: Lectio Focus Reading Mode (F), 2.5px gilt reading hairline,
     [ / ] sub-module stepping, Liquid Glass surfaces with
     prefers-reduced-transparency & prefers-reduced-motion fallbacks,
     and 44px iPad Safari coarse-pointer hit targets.
   - Cross-Frame Architecture:
     * When running inside the Cursus shell (window.parent !== window),
       Logica & Philosophia Naturalis run in tall auto-sized iframes while
       the shell owns scrolling. Therefore the SHELL owns the fixed dock,
       modals, reading hairline, and toasts in the true visible viewport,
       communicating with the active iframe via postMessage({ __cursus: 1 }).
     * When opened standalone, the same script renders locally.
   - Strict Safety Invariants:
     * NEVER mutates localStorage progress keys or data/progress/**.
     * NEVER restructures sections, subsections, tiles, or paragraphs.
     * Zero MutationObservers (0% CPU at rest; scrapes DOM only on demand).
     * Zero backdrop-filter on WebGL pages (cosmos / ships skipped).
   ===================================================================== */
(function () {
  "use strict";
  if (window.__CURSUS_SCHOLARLY__) return;
  window.__CURSUS_SCHOLARLY__ = true;

  var STYLE_ID = "cursus-scholarly-css";
  var DOCK_ID = "cx-scholar-bar";
  var MODAL_ID = "cx-scholar-modal";
  var TOAST_ID = "cx-scholar-toast";
  var RAIL_ID = "cx-lectio-rail";

  var IS_EMBEDDED = false;
  try { IS_EMBEDDED = !!(window.parent && window.parent !== window); } catch (e) {}

  function isTrackerPage() {
    return !!(document.getElementById("list") || document.getElementById("v-track"));
  }

  function isDeskShell() {
    return !IS_EMBEDDED && !!(document.getElementById("desk") && document.getElementById("room"));
  }

  function isLogica() {
    return !!(document.getElementById("k-tab-select") || document.getElementById("k-hdr-toggle"));
  }

  function isWebGLPage() {
    var t = (document.title || "").toLowerCase();
    return t.indexOf("cosmos") !== -1 || t.indexOf("ships") !== -1 || t.indexOf("fleet") !== -1;
  }

  function reducedMotion() {
    try {
      var attr = document.documentElement && document.documentElement.getAttribute("data-motion");
      if (attr === "reduced") return true;
      if (attr === "full") return false;
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) { return false; }
  }

  function isTypingTarget(el) {
    if (!el) return false;
    var tag = (el.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || !!el.isContentEditable;
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ===================================================================
     A. READ-ONLY TRACKER ENGINE (runs in standalone OR embedded iframe)
     =================================================================== */
  var lastScrapeNodes = { sections: [], items: [] };
  var lectioOn = false;

  function classifyTile(tile) {
    var stEl = tile.querySelector(".cx-tile-st-lbl");
    var t = (stEl ? stEl.textContent : "").trim().toLowerCase();
    var skipped = tile.classList.contains("cx-tile-sk");
    if (t.indexOf("master") !== -1) return { key: "done", label: "Mastered", color: "var(--master,#6a2c70)", skipped: skipped };
    if (t.indexOf("review") !== -1) return { key: "rev2", label: "Reviewed", color: "var(--rev2,#2b633c)", skipped: skipped };
    if (t.indexOf("done") !== -1 || t.indexOf("class") !== -1) return { key: "rev", label: "Done in Class", color: "var(--water,#1e5c6b)", skipped: skipped };
    if (t.indexOf("prog") !== -1) return { key: "prog", label: "In progress", color: "var(--oil,#866a2a)", skipped: skipped };
    return { key: "todo", label: "Not started", color: "var(--mute,#6b5d4e)", skipped: skipped };
  }

  function scrapeLocalTracker() {
    var sections = [];
    var items = [];
    var secNodes = [];
    var itemNodes = [];
    var counts = { total: 0, done: 0, rev2: 0, rev: 0, prog: 0, todo: 0, skipped: 0 };

    var secEls = document.querySelectorAll(".cx-nat-sec");
    for (var i = 0; i < secEls.length; i++) {
      var secEl = secEls[i];
      var titleEl = secEl.querySelector(".cx-nat-title");
      var secTitle = titleEl ? titleEl.textContent.trim() : ("Section " + (i + 1));
      var tiles = secEl.querySelectorAll(".cx-tile");
      var sStat = { total: tiles.length, done: 0, rev2: 0, rev: 0, prog: 0, todo: 0, skipped: 0 };
      var secIdx = secNodes.length;
      secNodes.push(secEl);

      for (var j = 0; j < tiles.length; j++) {
        var tile = tiles[j];
        var cls = classifyTile(tile);
        var refEl = tile.querySelector(".cx-tile-ref");
        var laEl = tile.querySelector(".cx-tile-la");
        var enEl = tile.querySelector(".cx-tile-en");
        var ref = refEl ? refEl.textContent.trim() : "";
        var la = laEl ? laEl.textContent.trim() : "";
        var en = enEl ? enEl.textContent.trim() : "";
        var title = (ref ? ref + " · " : "") + (la || en || ("Module " + (j + 1)));
        var itemIdx = itemNodes.length;
        itemNodes.push({ el: tile, secEl: secEl });

        counts.total++;
        counts[cls.key]++;
        sStat[cls.key]++;
        if (cls.skipped) { counts.skipped++; sStat.skipped++; }

        items.push({
          idx: itemIdx,
          kind: "tile",
          title: title,
          sub: secTitle + (en && la ? " — " + en : ""),
          search: (title + " " + secTitle + " " + en + " " + cls.label).toLowerCase(),
          statusKey: cls.key,
          statusLabel: cls.label,
          color: cls.color,
          skipped: cls.skipped
        });
      }

      sections.push({
        idx: secIdx,
        index: i,
        title: secTitle,
        stats: sStat
      });
    }

    lastScrapeNodes = { sections: secNodes, items: itemNodes };
    return {
      isTracker: true,
      tractName: isLogica() ? "Logica" : "Philosophia Naturalis",
      sections: sections,
      items: items,
      counts: counts
    };
  }

  function injectLectioCSS() {
    if (document.getElementById("cursus-lectio-css")) return;
    var s = document.createElement("style");
    s.id = "cursus-lectio-css";
    s.textContent = [
      "body.cx-lectio-focus .cx-nat-sec:not(.has-open){opacity:.22;transition:opacity 280ms cubic-bezier(.22,1,.36,1)}",
      "@media (hover:hover){body.cx-lectio-focus .cx-nat-sec:not(.has-open):hover{opacity:.82}}",
      "body.cx-lectio-focus .cx-nat-sec.has-open{box-shadow:0 16px 44px -18px rgba(24,16,8,.34),0 0 0 1px color-mix(in srgb,var(--gilt,#866a2a) 45%,transparent)!important}",
      "body.cx-lectio-focus .k-sticky,body.cx-lectio-focus .sticky{opacity:.28;transition:opacity 240ms ease}",
      "@media (hover:hover){body.cx-lectio-focus .k-sticky:hover,body.cx-lectio-focus .sticky:hover{opacity:1}}",
      "@media (prefers-reduced-motion:reduce){body.cx-lectio-focus .cx-nat-sec,body.cx-lectio-focus .k-sticky,body.cx-lectio-focus .sticky{transition:none!important}}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(s);
  }

  function executeLocalJump(kind, idx) {
    if (kind === "section") {
      var sec = lastScrapeNodes.sections[idx];
      if (!sec) return;
      scrollTargetIntoView(sec);
      return;
    }
    var rec = lastScrapeNodes.items[idx];
    if (!rec || !rec.el) return;
    scrollTargetIntoView(rec.secEl || rec.el);
    setTimeout(function () {
      try { rec.el.click(); } catch (e) {}
    }, reducedMotion() ? 10 : 120);
  }

  function scrollTargetIntoView(el) {
    try {
      if (IS_EMBEDDED) {
        var top = Math.max(0, Math.round(el.getBoundingClientRect().top + (window.scrollY || 0) - 64));
        window.parent.postMessage({ __cursus: 1, op: "scholar-scroll-parent", y: top }, "*");
      } else {
        el.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
      }
    } catch (e) {}
  }

  function buildOpenCitation() {
    var openEntry = document.querySelector(".cx-stage .entry.open, .cx-stage .k-entry.open");
    if (!openEntry) return null;
    var sec = openEntry.closest(".cx-nat-sec");
    var secTitle = sec && sec.querySelector(".cx-nat-title") ? sec.querySelector(".cx-nat-title").textContent.trim() : "";
    var hEl = openEntry.querySelector("h3, .k-etitle, .et, .title");
    var entryTitle = hEl ? hEl.textContent.trim() : "";
    var refEl = openEntry.querySelector(".ref, .k-ref, .cx-tile-ref");
    var ref = refEl ? refEl.textContent.trim() : "";
    var vol = isLogica() ? "Vol. I: Logica" : "Vol. II–III: Philosophia Naturalis";
    var parts = ["Édouard Hugon, O.P., Cursus Philosophiae Thomisticae, " + vol];
    if (secTitle) parts.push(secTitle);
    if (ref) parts.push(ref);
    if (entryTitle && entryTitle !== ref) parts.push("\u201c" + entryTitle + "\u201d");
    return parts.join(", ") + " (Paris: Lethielleux).";
  }

  function stepOpenModule(dir) {
    var openSec = document.querySelector(".cx-nat-sec.has-open");
    if (!openSec) return false;
    var sel = dir < 0
      ? ".cx-stage-nav button[data-dir='-1'], .cx-stage-nav button:first-child"
      : ".cx-stage-nav button[data-dir='1'], .cx-stage-nav button:last-child";
    var btn = openSec.querySelector(sel);
    if (btn && !btn.disabled) { btn.click(); return true; }
    var tiles = Array.prototype.slice.call(openSec.querySelectorAll(".cx-tile"));
    var idx = tiles.findIndex(function (t) { return t.classList.contains("is-open"); });
    if (idx !== -1 && tiles[idx + dir]) { tiles[idx + dir].click(); return true; }
    return false;
  }

  /* Embedded Tracker Child Mode: defer DOM check until DOMContentLoaded (script is injected in <head>!) */
  if (IS_EMBEDDED) {
    function bootEmbeddedChild() {
      if (!isTrackerPage() || isWebGLPage()) return;
      injectLectioCSS();

      window.addEventListener("message", function (ev) {
        var d = ev && ev.data;
        if (!d || !d.__cursus) return;
        if (d.op === "scholar-scrape") {
          var payload = scrapeLocalTracker();
          window.parent.postMessage({ __cursus: 1, op: "scholar-data", req: d.req || "palette", data: payload }, "*");
        } else if (d.op === "scholar-jump") {
          executeLocalJump(d.kind, d.idx);
        } else if (d.op === "scholar-lectio") {
          lectioOn = !!d.on;
          document.body.classList.toggle("cx-lectio-focus", lectioOn);
          window.parent.postMessage({ __cursus: 1, op: "scholar-lectio-state", on: lectioOn }, "*");
        } else if (d.op === "scholar-cite") {
          var cite = buildOpenCitation();
          window.parent.postMessage({ __cursus: 1, op: "scholar-cite-result", cite: cite }, "*");
        } else if (d.op === "scholar-step") {
          stepOpenModule(d.dir || 1);
        }
      });

      /* Forward keyboard shortcuts pressed while focus is inside the iframe up to shell */
      document.addEventListener("keydown", function (e) {
        if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
          e.preventDefault();
          window.parent.postMessage({ __cursus: 1, op: "scholar-shortcut", act: "palette" }, "*");
          return;
        }
        if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key === "/") {
          e.preventDefault();
          window.parent.postMessage({ __cursus: 1, op: "scholar-shortcut", act: "palette" }, "*");
        } else if (e.key === "a" || e.key === "A") {
          e.preventDefault();
          window.parent.postMessage({ __cursus: 1, op: "scholar-shortcut", act: "analytics" }, "*");
        } else if (e.key === "f" || e.key === "F") {
          e.preventDefault();
          window.parent.postMessage({ __cursus: 1, op: "scholar-shortcut", act: "lectio" }, "*");
        } else if (e.key === "Escape" && lectioOn) {
          e.preventDefault();
          lectioOn = false;
          document.body.classList.remove("cx-lectio-focus");
          window.parent.postMessage({ __cursus: 1, op: "scholar-lectio-state", on: false }, "*");
        } else if (e.key === "[") {
          if (stepOpenModule(-1)) e.preventDefault();
        } else if (e.key === "]") {
          if (stepOpenModule(1)) e.preventDefault();
        }
      });

      /* Notify shell that a tracker room with scholarly tools is live */
      try {
        window.parent.postMessage({ __cursus: 1, op: "scholar-ready", tract: isLogica() ? "logic" : "natural" }, "*");
      } catch (e) {}
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bootEmbeddedChild, { once: true });
    } else {
      bootEmbeddedChild();
    }
    return;
  }

  /* ===================================================================
     B. TOP-LEVEL VIEWPORT HOST (Desk Shell OR Standalone Tracker)
     =================================================================== */

  function injectHostCSS() {
    if (document.getElementById(STYLE_ID)) return;
    injectLectioCSS();
    var s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = [
      "#" + DOCK_ID + "{" +
        "position:fixed;left:50%;bottom:max(14px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);" +
        "z-index:9420;display:inline-flex;align-items:center;gap:4px;padding:4px 6px;border-radius:999px;" +
        "background:color-mix(in srgb,var(--panel,#fbf7ed) 88%,transparent);" +
        "-webkit-backdrop-filter:blur(14px) saturate(130%);backdrop-filter:blur(14px) saturate(130%);" +
        "border:1px solid color-mix(in srgb,var(--rubric-soft,#cb847d) 55%,var(--line,#d9cbae));" +
        "box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 10px 28px -10px rgba(20,14,8,.34);" +
        "font-family:var(--sans,system-ui,sans-serif);transition:opacity 220ms cubic-bezier(.22,1,.36,1),transform 220ms cubic-bezier(.22,1,.36,1)" +
      "}",
      "#" + DOCK_ID + "[hidden]{display:none!important}",
      ":root[data-theme='dark'] #" + DOCK_ID + "{" +
        "background:color-mix(in srgb,var(--panel,#1e1812) 86%,transparent);" +
        "box-shadow:inset 0 1px 0 rgba(255,255,255,.10),0 12px 32px -10px rgba(0,0,0,.62)" +
      "}",
      ".cx-sc-btn{" +
        "appearance:none;display:inline-flex;align-items:center;gap:5px;min-height:32px;padding:4px 10px;" +
        "border-radius:999px;border:1px solid transparent;background:transparent;color:var(--ink,#22190f);" +
        "font:500 12px/1 var(--sans,system-ui,sans-serif);cursor:pointer;white-space:nowrap;" +
        "transition:background-color 160ms ease,border-color 160ms ease,color 160ms ease,transform 140ms ease" +
      "}",
      "@media (hover:hover){.cx-sc-btn:hover{background:color-mix(in srgb,var(--tint,#f0e6cf) 82%,transparent);border-color:var(--line,#d9cbae);color:var(--rubric,#a11a1e)}}",
      ".cx-sc-btn:active{transform:scale(.97)}",
      ".cx-sc-btn[aria-pressed='true']{background:var(--rubric-bg,#f4e5e0);border-color:var(--rubric-soft,#cb847d);color:var(--rubric,#a11a1e);font-weight:600}",
      ".cx-sc-kbd{display:inline-block;padding:1px 5px;border-radius:4px;font:600 10.5px/1.2 var(--sans,system-ui,sans-serif);" +
        "background:color-mix(in srgb,var(--tint,#f0e6cf) 85%,transparent);border:1px solid var(--line,#d9cbae);color:var(--mute,#6b5d4e)}",
      ".cx-sc-sep{width:1px;height:16px;background:var(--line,#d9cbae);opacity:.7;margin:0 1px}",
      "@media (max-width:640px){#" + DOCK_ID + " .cx-sc-hide-sm,#" + DOCK_ID + " .cx-sc-kbd{display:none}}",
      "@media (pointer:coarse){.cx-sc-btn{min-height:44px;padding:6px 12px;font-size:13px;touch-action:manipulation}}",

      "#" + RAIL_ID + "{position:fixed;top:0;left:0;right:0;height:2.5px;z-index:9950;pointer-events:none;opacity:0;transition:opacity 240ms ease}",
      "#" + RAIL_ID + " i{display:block;height:100%;width:0%;background:linear-gradient(90deg,var(--rubric,#a11a1e),var(--gilt,#866a2a));transition:width 120ms linear}",
      "body.cx-lectio-host #" + RAIL_ID + "{opacity:1}",

      "#" + MODAL_ID + "{" +
        "position:fixed;inset:0;z-index:9970;display:flex;align-items:flex-start;justify-content:center;" +
        "padding:max(5vh,env(safe-area-inset-top,16px)) 16px max(24px,env(safe-area-inset-bottom,16px));" +
        "background:rgba(16,12,8,.46);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);" +
        "opacity:0;pointer-events:none;transition:opacity 200ms cubic-bezier(.22,1,.36,1)" +
      "}",
      "#" + MODAL_ID + ".open{opacity:1;pointer-events:auto}",
      ".cx-sc-sheet{" +
        "width:min(760px,100%);max-height:min(82vh,760px);display:flex;flex-direction:column;overflow:hidden;" +
        "border-radius:14px;background:color-mix(in srgb,var(--panel,#fbf7ed) 96%,transparent);" +
        "border:1px solid color-mix(in srgb,var(--rubric-soft,#cb847d) 60%,var(--line,#d9cbae));" +
        "box-shadow:inset 0 1px 0 rgba(255,255,255,.32),0 24px 64px -16px rgba(15,10,5,.52);" +
        "color:var(--ink,#22190f);transform:translateY(8px) scale(.985);transition:transform 220ms cubic-bezier(.22,1,.36,1)" +
      "}",
      "#" + MODAL_ID + ".open .cx-sc-sheet{transform:translateY(0) scale(1)}",
      ".cx-sc-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 16px;border-bottom:1px solid var(--line,#d9cbae);background:color-mix(in srgb,var(--tint,#f0e6cf) 45%,var(--panel,#fbf7ed))}",
      ".cx-sc-title{font-family:var(--serif,Georgia,serif);font-size:1.12rem;font-weight:600;color:var(--ink,#22190f);margin:0;line-height:1.25}",
      ".cx-sc-sub{font:400 12px/1.35 var(--sans,system-ui,sans-serif);color:var(--mute,#6b5d4e);margin:2px 0 0;font-variant-numeric:tabular-nums}",
      ".cx-sc-search-wrap{display:flex;align-items:center;gap:8px;padding:10px 16px;border-bottom:1px solid var(--line,#d9cbae)}",
      ".cx-sc-input{flex:1;min-width:0;min-height:36px;padding:6px 10px;border-radius:8px;border:1px solid var(--line,#d9cbae);background:var(--bg,#f7f0de);color:var(--ink,#22190f);font:400 14px/1.3 var(--sans,system-ui,sans-serif)}",
      "@media (pointer:coarse){.cx-sc-input{font-size:16px;min-height:44px}}",
      ".cx-sc-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:8px 16px;border-bottom:1px solid var(--line,#d9cbae)}",
      ".cx-sc-chip{appearance:none;min-height:28px;padding:3px 10px;border-radius:999px;cursor:pointer;border:1px solid var(--line,#d9cbae);background:transparent;color:var(--mute,#6b5d4e);font:500 11.5px/1 var(--sans,system-ui,sans-serif);font-variant-numeric:tabular-nums;transition:border-color 140ms ease,color 140ms ease,background-color 140ms ease}",
      ".cx-sc-chip.active{background:var(--rubric-bg,#f4e5e0);border-color:var(--rubric,#a11a1e);color:var(--rubric,#a11a1e);font-weight:600}",
      "@media (pointer:coarse){.cx-sc-chip{min-height:38px;padding:6px 12px;font-size:12.5px}}",
      ".cx-sc-body{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 12px 14px;flex:1;min-height:0}",
      ".cx-sc-item{width:100%;text-align:left;appearance:none;display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:9px;border:1px solid transparent;background:transparent;color:var(--ink,#22190f);cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease}",
      ".cx-sc-item.sel,.cx-sc-item:focus-visible{background:color-mix(in srgb,var(--rubric-bg,#f4e5e0) 72%,var(--tint,#f0e6cf));border-color:var(--rubric-soft,#cb847d);outline:none}",
      "@media (hover:hover){.cx-sc-item:hover{background:color-mix(in srgb,var(--tint,#f0e6cf) 72%,transparent)}}",
      ".cx-sc-dot{width:9px;height:9px;border-radius:50%;flex:none}",
      ".cx-sc-it-main{min-width:0;flex:1}",
      ".cx-sc-it-title{font:500 .96rem/1.3 var(--serif,Georgia,serif);color:var(--ink,#22190f);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cx-sc-it-meta{font:400 11.5px/1.3 var(--sans,system-ui,sans-serif);color:var(--mute,#6b5d4e);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}",
      ".cx-sc-badge{flex:none;padding:2px 8px;border-radius:999px;font:600 11px/1.3 var(--sans,system-ui,sans-serif);border:1px solid var(--line,#d9cbae);color:var(--mute,#6b5d4e)}",
      ".cx-sc-empty{padding:28px 16px;text-align:center;font:italic .95rem var(--serif,Georgia,serif);color:var(--mute,#6b5d4e)}",

      ".cx-an-kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(122px,1fr));gap:8px;margin-bottom:12px}",
      ".cx-an-kpi{padding:10px 12px;border-radius:10px;border:1px solid var(--line,#d9cbae);background:color-mix(in srgb,var(--tint,#f0e6cf) 42%,var(--panel,#fbf7ed))}",
      ".cx-an-kpi-lbl{font:500 11px/1.2 var(--sans,system-ui,sans-serif);color:var(--mute,#6b5d4e)}",
      ".cx-an-kpi-val{font:600 1.45rem/1.15 var(--serif,Georgia,serif);color:var(--ink,#22190f);font-variant-numeric:tabular-nums;margin-top:3px}",
      ".cx-an-kpi-sub{font:400 11px/1.2 var(--sans,system-ui,sans-serif);color:var(--mute,#6b5d4e);margin-top:2px;font-variant-numeric:tabular-nums}",
      ".cx-an-bar{display:flex;height:12px;border-radius:999px;overflow:hidden;background:var(--track,#e6dbc3);border:1px solid var(--line,#d9cbae);margin:4px 0 8px}",
      ".cx-an-bar i{display:block;height:100%;transition:width 260ms cubic-bezier(.22,1,.36,1)}",
      ".cx-an-legend{display:flex;flex-wrap:wrap;gap:10px 14px;font:400 11.5px/1.3 var(--sans,system-ui,sans-serif);color:var(--mute,#6b5d4e);margin-bottom:14px;font-variant-numeric:tabular-nums}",
      ".cx-an-legend span{display:inline-flex;align-items:center;gap:5px}",
      ".cx-an-h{font:600 .92rem/1.3 var(--serif,Georgia,serif);font-variant-caps:small-caps;letter-spacing:.04em;color:var(--rubric,#a11a1e);margin:12px 0 6px}",
      ".cx-an-row{width:100%;appearance:none;text-align:left;display:grid;grid-template-columns:minmax(0,1fr) 110px 54px;align-items:center;gap:10px;padding:7px 10px;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--ink,#22190f);cursor:pointer}",
      "@media (hover:hover){.cx-an-row:hover{background:color-mix(in srgb,var(--tint,#f0e6cf) 72%,transparent);border-color:var(--line,#d9cbae)}}",
      ".cx-an-rtitle{font:500 .92rem/1.25 var(--serif,Georgia,serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cx-an-rbar{height:7px;border-radius:999px;background:var(--track,#e6dbc3);overflow:hidden;display:flex}",
      ".cx-an-rfrac{text-align:right;font:500 11.5px/1 var(--sans,system-ui,sans-serif);color:var(--mute,#6b5d4e);font-variant-numeric:tabular-nums}",

      "#" + TOAST_ID + "{position:fixed;left:50%;bottom:max(62px,calc(env(safe-area-inset-bottom,0px) + 56px));transform:translateX(-50%) translateY(8px);z-index:9990;padding:8px 14px;border-radius:999px;pointer-events:none;opacity:0;background:var(--panel,#fbf7ed);color:var(--ink,#22190f);border:1px solid var(--rubric-soft,#cb847d);box-shadow:0 12px 30px -10px rgba(0,0,0,.38);font:500 12.5px/1.3 var(--sans,system-ui,sans-serif);transition:opacity 200ms ease,transform 200ms cubic-bezier(.22,1,.36,1)}",
      "#" + TOAST_ID + ".show{opacity:1;transform:translateX(-50%) translateY(0)}",

      "@media (prefers-reduced-transparency:reduce){#" + DOCK_ID + ",#" + MODAL_ID + ",.cx-sc-sheet{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:var(--panel,#fbf7ed)!important}}",
      "@media (prefers-reduced-motion:reduce){#" + DOCK_ID + ",#" + MODAL_ID + ",.cx-sc-sheet,#" + TOAST_ID + ",.cx-an-bar i{transition:none!important}}",
      ":root[data-motion='reduced'] #" + DOCK_ID + ",:root[data-motion='reduced'] #" + MODAL_ID + ",:root[data-motion='reduced'] .cx-sc-sheet{transition:none!important}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(s);
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById(TOAST_ID);
    if (!el) {
      el = document.createElement("div");
      el.id = TOAST_ID;
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 3200);
  }

  function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          showToast(successMsg);
        }, function () { fallbackCopy(text, successMsg); });
      } else {
        fallbackCopy(text, successMsg);
      }
    } catch (e) { fallbackCopy(text, successMsg); }
  }

  function fallbackCopy(text, successMsg) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;left:-9999px;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast(successMsg);
    } catch (e) {
      showToast("Citation: " + text.slice(0, 72));
    }
  }

  /* Detect which room iframe is currently visible in the Desk Shell */
  function getActiveRoomFrame() {
    if (!isDeskShell()) return null;
    var room = document.getElementById("room");
    if (!room || room.hidden) return null;
    var frames = room.querySelectorAll("iframe");
    for (var i = 0; i < frames.length; i++) {
      var f = frames[i];
      if (!f.hidden && f.style.display !== "none" && f.offsetParent !== null) return f;
    }
    return null;
  }

  function getActiveRoomKind() {
    if (!isDeskShell()) return isTrackerPage() ? "tracker" : "none";
    var room = document.getElementById("room");
    if (!room || room.hidden) return "desk";
    if (document.body.classList.contains("room-viewport")) return "viewport"; /* cosmos / ships / folio */
    return getActiveRoomFrame() ? "tracker" : "desk";
  }

  var deskNodes = [];
  function scrapeDeskVolumes() {
    var items = [];
    deskNodes = [];
    var vols = document.querySelectorAll("#desk .vol, #desk .rf-card");
    for (var v = 0; v < vols.length; v++) {
      var card = vols[v];
      var h = card.querySelector("h2,h3");
      var p = card.querySelector(".en,.stat");
      var btn = card.querySelector("button.open:not([aria-hidden='true']),a.open:not([aria-hidden='true'])");
      var tText = h ? h.textContent.trim() : ("Volume " + (v + 1));
      var idx = deskNodes.length;
      deskNodes.push((btn && btn.offsetParent !== null) ? btn : card);
      items.push({
        idx: idx,
        kind: "volume",
        title: tText,
        sub: p ? p.textContent.trim() : "Cursus Volume",
        search: (tText + " " + (p ? p.textContent : "")).toLowerCase(),
        statusKey: "rev",
        statusLabel: "Volume",
        color: "var(--rubric,#a11a1e)",
        skipped: false
      });
    }
    return {
      isTracker: false,
      tractName: "Cursus Desk",
      sections: [],
      items: items,
      counts: { total: items.length, done: 0, rev2: 0, rev: 0, prog: 0, todo: 0, skipped: 0 }
    };
  }

  /* Host state */
  var activeMode = null; /* "palette" | "analytics" | null */
  var lastFocusedEl = null;
  var modalData = null;
  var paletteFilter = "all";
  var paletteSelIdx = 0;
  var paletteFiltered = [];
  var analyticsSort = "remaining";
  var hostLectio = false;
  var scrollTicking = false;

  function updateHostRail() {
    scrollTicking = false;
    var rail = document.getElementById(RAIL_ID);
    if (!rail || !hostLectio) return;
    var bar = rail.firstElementChild;
    if (!bar) return;
    var docH = Math.max(1, (document.documentElement.scrollHeight || 1) - window.innerHeight);
    var pct = Math.max(0, Math.min(100, (window.scrollY / docH) * 100));
    bar.style.width = pct.toFixed(1) + "%";
  }

  function ensureModal() {
    var m = document.getElementById(MODAL_ID);
    if (m) return m;
    m = document.createElement("div");
    m.id = MODAL_ID;
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.innerHTML = '<div class="cx-sc-sheet"></div>';
    document.body.appendChild(m);
    m.addEventListener("click", function (e) { if (e.target === m) closeModal(); });
    return m;
  }

  function closeModal() {
    activeMode = null;
    var m = document.getElementById(MODAL_ID);
    if (m) m.classList.remove("open");
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      try { lastFocusedEl.focus(); } catch (e) {}
    }
    lastFocusedEl = null;
  }

  function dispatchJump(kind, idx) {
    closeModal();
    if (kind === "volume") {
      var target = deskNodes[idx];
      if (target) try { target.click(); } catch (e) {}
      return;
    }
    var frame = getActiveRoomFrame();
    if (frame && frame.contentWindow) {
      frame.contentWindow.postMessage({ __cursus: 1, op: "scholar-jump", kind: kind, idx: idx }, "*");
    } else {
      executeLocalJump(kind, idx);
    }
  }

  function requestAndOpen(mode) {
    lastFocusedEl = document.activeElement;
    var rk = getActiveRoomKind();
    if (rk === "viewport") return;
    if (rk === "desk") {
      if (mode === "analytics") {
        showToast("Open Logica or Philosophia Naturalis to view the Study Ledger");
        return;
      }
      renderPaletteModal(scrapeDeskVolumes());
      return;
    }
    var frame = getActiveRoomFrame();
    if (frame && frame.contentWindow) {
      frame.contentWindow.postMessage({ __cursus: 1, op: "scholar-scrape", req: mode }, "*");
    } else {
      var data = scrapeLocalTracker();
      if (mode === "analytics") renderAnalyticsModal(data);
      else renderPaletteModal(data);
    }
  }

  function toggleLectio() {
    var rk = getActiveRoomKind();
    if (rk !== "tracker") return;
    hostLectio = !hostLectio;
    document.body.classList.toggle("cx-lectio-host", hostLectio);
    var btn = document.querySelector("#" + DOCK_ID + " [data-sc='lectio']");
    if (btn) btn.setAttribute("aria-pressed", hostLectio ? "true" : "false");

    var frame = getActiveRoomFrame();
    if (frame && frame.contentWindow) {
      frame.contentWindow.postMessage({ __cursus: 1, op: "scholar-lectio", on: hostLectio }, "*");
    } else {
      lectioOn = hostLectio;
      document.body.classList.toggle("cx-lectio-focus", hostLectio);
    }
    if (hostLectio) {
      updateHostRail();
      showToast("Lectio focus on · Press [ / ] to step modules, Esc to exit");
    } else {
      showToast("Lectio focus off");
    }
  }

  function requestCitation() {
    var frame = getActiveRoomFrame();
    if (frame && frame.contentWindow) {
      frame.contentWindow.postMessage({ __cursus: 1, op: "scholar-cite" }, "*");
    } else {
      var cite = buildOpenCitation();
      if (cite) copyText(cite, "Copied Chicago citation to clipboard");
      else showToast("Open any module entry first to copy its Chicago citation");
    }
  }

  function chipHTML(key, text, active) {
    return '<button type="button" class="cx-sc-chip' + (active ? " active" : "") + '" data-pf="' + key + '">' + esc(text) + '</button>';
  }

  function renderPaletteModal(data) {
    activeMode = "palette";
    modalData = data;
    paletteFilter = "all";
    paletteSelIdx = 0;

    var m = ensureModal();
    m.setAttribute("aria-label", "Scholastic Index and Command Palette");
    var sheet = m.querySelector(".cx-sc-sheet");
    var scopeLabel = data.isTracker
      ? data.tractName + " · " + data.counts.total + " modules"
      : "Cursus Desk";

    sheet.innerHTML =
      '<div class="cx-sc-head">' +
        '<div><h2 class="cx-sc-title">Scholastic Index &amp; Quick Jump</h2>' +
        '<p class="cx-sc-sub">' + esc(scopeLabel) + ' · ↑/↓ navigate · Enter opens module · Esc closes</p></div>' +
        '<button type="button" class="cx-sc-btn" data-sc-close="1" aria-label="Close">Close ✕</button>' +
      '</div>' +
      '<div class="cx-sc-search-wrap">' +
        '<input type="search" class="cx-sc-input" id="cx-sc-q" placeholder="Search tract, Latin incipit, English gloss, or ref…" autocomplete="off" spellcheck="false">' +
      '</div>' +
      (data.isTracker
        ? '<div class="cx-sc-chips" id="cx-sc-chips">' +
            chipHTML("all", "All (" + data.counts.total + ")", true) +
            chipHTML("prog", "In progress (" + data.counts.prog + ")", false) +
            chipHTML("rev", "Done in Class (" + data.counts.rev + ")", false) +
            chipHTML("rev2", "Reviewed (" + data.counts.rev2 + ")", false) +
            chipHTML("done", "Mastered (" + data.counts.done + ")", false) +
            chipHTML("todo", "Not started (" + data.counts.todo + ")", false) +
          '</div>'
        : '') +
      '<div class="cx-sc-body" id="cx-sc-list" role="listbox" aria-label="Matching modules"></div>';

    m.classList.add("open");

    var input = sheet.querySelector("#cx-sc-q");
    var closeBtn = sheet.querySelector("[data-sc-close]");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);

    var chips = sheet.querySelector("#cx-sc-chips");
    if (chips) {
      chips.addEventListener("click", function (e) {
        var b = e.target && e.target.closest ? e.target.closest("[data-pf]") : null;
        if (!b) return;
        paletteFilter = b.getAttribute("data-pf") || "all";
        paletteSelIdx = 0;
        var all = chips.querySelectorAll("[data-pf]");
        for (var i = 0; i < all.length; i++) all[i].classList.toggle("active", all[i] === b);
        renderPaletteList(input ? input.value : "");
      });
    }

    if (input) {
      input.addEventListener("input", function () {
        paletteSelIdx = 0;
        renderPaletteList(input.value);
      });
      setTimeout(function () { try { input.focus(); } catch (e) {} }, 30);
    }

    renderPaletteList("");
  }

  function renderPaletteList(query) {
    var listEl = document.getElementById("cx-sc-list");
    if (!listEl || !modalData) return;
    var q = (query || "").trim().toLowerCase();
    var terms = q ? q.split(/\s+/).filter(Boolean) : [];
    var out = [];

    for (var i = 0; i < modalData.items.length; i++) {
      var it = modalData.items[i];
      if (paletteFilter !== "all" && it.statusKey !== paletteFilter) continue;
      var ok = true;
      for (var t = 0; t < terms.length; t++) {
        if (it.search.indexOf(terms[t]) === -1) { ok = false; break; }
      }
      if (ok) out.push(it);
      if (out.length >= 90) break;
    }

    paletteFiltered = out;
    if (paletteSelIdx >= out.length) paletteSelIdx = Math.max(0, out.length - 1);

    if (!out.length) {
      listEl.innerHTML = '<div class="cx-sc-empty">No matching modules in this view.</div>';
      return;
    }

    var frag = document.createDocumentFragment();
    for (var k = 0; k < out.length; k++) {
      (function (idx, item) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cx-sc-item" + (idx === paletteSelIdx ? " sel" : "");
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", idx === paletteSelIdx ? "true" : "false");
        btn.innerHTML =
          '<span class="cx-sc-dot" style="background:' + item.color + '"></span>' +
          '<span class="cx-sc-it-main">' +
            '<div class="cx-sc-it-title">' + esc(item.title) + '</div>' +
            '<div class="cx-sc-it-meta">' + esc(item.sub) + '</div>' +
          '</span>' +
          '<span class="cx-sc-badge">' + esc(item.statusLabel + (item.skipped ? " · skip" : "")) + '</span>';
        btn.addEventListener("click", function () { dispatchJump(item.kind, item.idx); });
        frag.appendChild(btn);
      })(k, out[k]);
    }
    listEl.innerHTML = "";
    listEl.appendChild(frag);
  }

  function renderAnalyticsModal(data) {
    activeMode = "analytics";
    modalData = data;
    var c = data.counts;
    var total = Math.max(1, c.total);
    var cleared = c.done + c.rev2 + c.rev;
    var clearedPct = (100 * cleared / total);
    var reviewedOrBetterPct = (100 * (c.done + c.rev2) / total);

    var headline;
    if (c.total === 0) {
      headline = "No study modules detected in the active filter";
    } else if (cleared === c.total) {
      headline = "All " + c.total + " modules cleared in class · " + (c.done + c.rev2) + " reviewed or mastered";
    } else if (c.rev > 0) {
      headline = clearedPct.toFixed(1) + "% cleared in class · " + c.rev + " awaiting review · " + c.prog + " in progress";
    } else {
      headline = clearedPct.toFixed(1) + "% cleared across " + c.total + " modules · " + c.todo + " untouched";
    }

    var m = ensureModal();
    m.setAttribute("aria-label", "Cursus Study Progress Ledger");
    var sheet = m.querySelector(".cx-sc-sheet");
    sheet.innerHTML =
      '<div class="cx-sc-head">' +
        '<div><h2 class="cx-sc-title">' + esc(headline) + '</h2>' +
        '<p class="cx-sc-sub">' + esc(data.tractName) + ' · Read-only live tally · n = ' + c.total + ' modules across ' + data.sections.length + ' sections</p></div>' +
        '<button type="button" class="cx-sc-btn" data-sc-close="1" aria-label="Close">Close ✕</button>' +
      '</div>' +
      '<div class="cx-sc-body" id="cx-an-body"></div>';

    var body = sheet.querySelector("#cx-an-body");
    var wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="cx-an-kpi-grid">' +
        kpiCard("Cleared in class", clearedPct.toFixed(1) + "%", cleared + " of " + c.total + " modules") +
        kpiCard("Reviewed / Mastered", reviewedOrBetterPct.toFixed(1) + "%", (c.rev2 + c.done) + " consolidated") +
        kpiCard("Ready for review", String(c.rev), "Done in Class → Review") +
        kpiCard("Active in progress", String(c.prog), c.todo + " not started · " + c.skipped + " skipped") +
      '</div>' +
      '<div class="cx-an-bar" role="img" aria-label="Status of ' + total + ' modules: ' + c.done + ' mastered, ' + c.rev2 + ' reviewed, ' + c.rev + ' done in class, ' + c.prog + ' in progress">' +
        segHTML(c.done, total, "var(--master,#6a2c70)") +
        segHTML(c.rev2, total, "var(--rev2,#2b633c)") +
        segHTML(c.rev, total, "var(--water,#1e5c6b)") +
        segHTML(c.prog, total, "var(--oil,#866a2a)") +
      '</div>' +
      '<div class="cx-an-legend">' +
        '<span><i class="cx-sc-dot" style="background:var(--master,#6a2c70)"></i>Mastered ' + c.done + '</span>' +
        '<span><i class="cx-sc-dot" style="background:var(--rev2,#2b633c)"></i>Reviewed ' + c.rev2 + '</span>' +
        '<span><i class="cx-sc-dot" style="background:var(--water,#1e5c6b)"></i>Done in Class ' + c.rev + '</span>' +
        '<span><i class="cx-sc-dot" style="background:var(--oil,#866a2a)"></i>In progress ' + c.prog + '</span>' +
        '<span><i class="cx-sc-dot" style="background:var(--track,#e6dbc3);border:1px solid var(--line,#d9cbae)"></i>Not started ' + c.todo + '</span>' +
      '</div>';

    var queue = data.items.filter(function (it) { return it.statusKey === "prog"; })
      .concat(data.items.filter(function (it) { return it.statusKey === "rev"; }))
      .slice(0, 6);

    if (queue.length) {
      var qh = document.createElement("div");
      qh.className = "cx-an-h";
      qh.textContent = "Recommended Next Study Queue (Click to Jump)";
      wrap.appendChild(qh);
      for (var q = 0; q < queue.length; q++) {
        (function (it) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "cx-sc-item";
          b.innerHTML =
            '<span class="cx-sc-dot" style="background:' + it.color + '"></span>' +
            '<span class="cx-sc-it-main"><div class="cx-sc-it-title">' + esc(it.title) + '</div>' +
            '<div class="cx-sc-it-meta">' + esc(it.sub) + '</div></span>' +
            '<span class="cx-sc-badge">' + esc(it.statusLabel) + '</span>';
          b.addEventListener("click", function () { dispatchJump("tile", it.idx); });
          wrap.appendChild(b);
        })(queue[q]);
      }
    }

    var shRow = document.createElement("div");
    shRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:12px";
    shRow.innerHTML =
      '<div class="cx-an-h" style="margin:0">Section Readiness Breakdown (' + data.sections.length + ' sections)</div>' +
      '<div style="display:flex;gap:5px">' +
        '<button type="button" class="cx-sc-chip' + (analyticsSort === "remaining" ? " active" : "") + '" data-asort="remaining">Most remaining</button>' +
        '<button type="button" class="cx-sc-chip' + (analyticsSort === "review" ? " active" : "") + '" data-asort="review">Ready for review</button>' +
        '<button type="button" class="cx-sc-chip' + (analyticsSort === "order" ? " active" : "") + '" data-asort="order">Book order</button>' +
      '</div>';
    wrap.appendChild(shRow);

    var secContainer = document.createElement("div");
    wrap.appendChild(secContainer);

    function drawSections() {
      var list = data.sections.slice();
      if (analyticsSort === "remaining") {
        list.sort(function (a, b) {
          return (b.stats.todo + b.stats.prog) - (a.stats.todo + a.stats.prog) || a.index - b.index;
        });
      } else if (analyticsSort === "review") {
        list.sort(function (a, b) { return b.stats.rev - a.stats.rev || a.index - b.index; });
      }
      secContainer.innerHTML = "";
      for (var s = 0; s < list.length; s++) {
        (function (sec) {
          var st = sec.stats;
          var tot = Math.max(1, st.total);
          var doneCnt = st.done + st.rev2 + st.rev;
          var row = document.createElement("button");
          row.type = "button";
          row.className = "cx-an-row";
          row.innerHTML =
            '<span class="cx-an-rtitle">' + esc(sec.title) + '</span>' +
            '<span class="cx-an-rbar">' +
              segHTML(st.done, tot, "var(--master,#6a2c70)") +
              segHTML(st.rev2, tot, "var(--rev2,#2b633c)") +
              segHTML(st.rev, tot, "var(--water,#1e5c6b)") +
              segHTML(st.prog, tot, "var(--oil,#866a2a)") +
            '</span>' +
            '<span class="cx-an-rfrac">' + doneCnt + '/' + st.total + '</span>';
          row.addEventListener("click", function () { dispatchJump("section", sec.idx); });
          secContainer.appendChild(row);
        })(list[s]);
      }
    }

    drawSections();
    shRow.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-asort]") : null;
      if (!b) return;
      analyticsSort = b.getAttribute("data-asort") || "remaining";
      var all = shRow.querySelectorAll("[data-asort]");
      for (var i = 0; i < all.length; i++) all[i].classList.toggle("active", all[i] === b);
      drawSections();
    });

    body.innerHTML = "";
    body.appendChild(wrap);

    var closeBtn = sheet.querySelector("[data-sc-close]");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    m.classList.add("open");
  }

  function kpiCard(label, val, sub) {
    return '<div class="cx-an-kpi"><div class="cx-an-kpi-lbl">' + esc(label) + '</div>' +
      '<div class="cx-an-kpi-val">' + esc(val) + '</div>' +
      '<div class="cx-an-kpi-sub">' + esc(sub) + '</div></div>';
  }

  function segHTML(count, total, color) {
    if (!count || !total) return "";
    return '<i style="width:' + (100 * count / total).toFixed(2) + '%;background:' + color + '"></i>';
  }

  /* Sync the viewport-fixed dock buttons whenever the shell switches Desk <-> Tracker <-> WebGL/Folia */
  var lastDockMode = "";
  function syncDock() {
    var dock = document.getElementById(DOCK_ID);
    if (!dock) return;
    var rk = getActiveRoomKind();
    if (rk === lastDockMode) return;
    lastDockMode = rk;

    if (rk === "viewport" || rk === "none") {
      dock.hidden = true;
      hostLectio = false;
      document.body.classList.remove("cx-lectio-host");
      return;
    }

    dock.hidden = false;
    if (rk === "tracker") {
      dock.innerHTML =
        '<button type="button" class="cx-sc-btn" data-sc="palette" title="Search &amp; jump to any module (⌘K or /)">Index <span class="cx-sc-kbd">⌘K</span></button>' +
        '<span class="cx-sc-sep" aria-hidden="true"></span>' +
        '<button type="button" class="cx-sc-btn" data-sc="analytics" title="Read-only study progress ledger (A)">Ledger <span class="cx-sc-kbd">A</span></button>' +
        '<button type="button" class="cx-sc-btn cx-sc-hide-sm" data-sc="lectio" aria-pressed="' + (hostLectio ? "true" : "false") + '" title="Toggle Lectio Focus Reading Mode (F)">Lectio <span class="cx-sc-kbd">F</span></button>' +
        '<button type="button" class="cx-sc-btn cx-sc-hide-sm" data-sc="cite" title="Copy pre-1955 Chicago citation for open entry">Cite</button>';
    } else {
      hostLectio = false;
      document.body.classList.remove("cx-lectio-host");
      dock.innerHTML =
        '<button type="button" class="cx-sc-btn" data-sc="palette" title="Quick jump to any Cursus volume (⌘K)">Index <span class="cx-sc-kbd">⌘K</span></button>';
    }
  }

  function mountHost() {
    if (isWebGLPage()) return;
    if (!isDeskShell() && !isTrackerPage()) return;
    injectHostCSS();
    if (!document.getElementById(RAIL_ID)) {
      var rail = document.createElement("div");
      rail.id = RAIL_ID;
      rail.setAttribute("aria-hidden", "true");
      rail.innerHTML = "<i></i>";
      document.body.appendChild(rail);
      window.addEventListener("scroll", function () {
        if (!hostLectio || scrollTicking) return;
        scrollTicking = true;
        requestAnimationFrame(updateHostRail);
      }, { passive: true });
    }

    if (!document.getElementById(DOCK_ID)) {
      var dock = document.createElement("nav");
      dock.id = DOCK_ID;
      dock.setAttribute("aria-label", "Scholarly reading instruments");
      dock.addEventListener("click", function (e) {
        var b = e.target && e.target.closest ? e.target.closest("[data-sc]") : null;
        if (!b) return;
        var act = b.getAttribute("data-sc");
        if (act === "palette") requestAndOpen("palette");
        else if (act === "analytics") requestAndOpen("analytics");
        else if (act === "lectio") toggleLectio();
        else if (act === "cite") requestCitation();
      });
      document.body.appendChild(dock);
    }

    syncDock();
    clearBottomControls();
    window.addEventListener("resize", clearBottomControls, { passive: true });
    window.addEventListener("orientationchange", function () { setTimeout(clearBottomControls, 250); });
    [600, 1800, 4500].forEach(function (t) { setTimeout(clearBottomControls, t); });

    /* Lightweight click/hash listener to sync dock on shell navigation (zero MutationObserver!) */
    if (isDeskShell()) {
      document.addEventListener("click", function () {
        setTimeout(syncDock, 60);
        setTimeout(syncDock, 260);
        setTimeout(clearBottomControls, 300);
      });
      window.addEventListener("hashchange", function () { setTimeout(syncDock, 60); });
    }
  }

  /* Keep the dock clear of the shell's other bottom controls (the art slideshow pill, the
     Constellation button, the sync chip, the desk FAB dock): when one overlaps the dock's
     horizontal span, lift the dock just above it. Measured on load, resize, rotation and
     navigation only, so nothing runs at rest (no MutationObserver, no polling). */
  var BOTTOM_CONTROLS = ["#cx-art-pill", "#cx-constellation-trigger", "#cx-sync", "#desk-fab-dock", ".cursus-fab-dock"];
  function clearBottomControls() {
    var dock = document.getElementById(DOCK_ID);
    if (!dock || dock.hidden) return;
    dock.style.bottom = "";
    for (var pass = 0; pass < 3; pass++) {
      var r = dock.getBoundingClientRect(), lift = 0;
      BOTTOM_CONTROLS.forEach(function (sel) {
        var el = document.querySelector(sel);
        if (!el || el === dock || !el.offsetWidth) return;
        var o = el.getBoundingClientRect();
        var overlapX = o.left < r.right - 2 && o.right > r.left + 2;
        var overlapY = o.top < r.bottom - 2 && o.bottom > r.top + 2;
        if (overlapX && overlapY) lift = Math.max(lift, window.innerHeight - o.top + 10);
      });
      if (!lift) break;
      dock.style.bottom = Math.round(lift) + "px";
    }
  }

  /* Receive messages from embedded tracker iframes */
  window.addEventListener("message", function (ev) {
    var d = ev && ev.data;
    if (!d || !d.__cursus) return;
    if (d.op === "scholar-ready" || d.op === "alive" || d.op === "tabs") {
      syncDock();
    } else if (d.op === "scholar-data" && d.data) {
      if (d.req === "analytics") renderAnalyticsModal(d.data);
      else renderPaletteModal(d.data);
    } else if (d.op === "scholar-scroll-parent") {
      var frame = getActiveRoomFrame();
      var baseY = frame ? (frame.getBoundingClientRect().top + (window.scrollY || 0)) : 0;
      var targetY = Math.max(0, Math.round(baseY + (d.y || 0)));
      window.scrollTo({ top: targetY, behavior: reducedMotion() ? "auto" : "smooth" });
    } else if (d.op === "scholar-lectio-state") {
      hostLectio = !!d.on;
      document.body.classList.toggle("cx-lectio-host", hostLectio);
      var btn = document.querySelector("#" + DOCK_ID + " [data-sc='lectio']");
      if (btn) btn.setAttribute("aria-pressed", hostLectio ? "true" : "false");
    } else if (d.op === "scholar-cite-result") {
      if (d.cite) copyText(d.cite, "Copied Chicago citation to clipboard");
      else showToast("Open any module entry first to copy its Chicago citation");
    } else if (d.op === "scholar-shortcut") {
      if (d.act === "palette") requestAndOpen("palette");
      else if (d.act === "analytics") requestAndOpen("analytics");
      else if (d.act === "lectio") toggleLectio();
    }
  });

  function updatePaletteHighlight() {
    var listEl = document.getElementById("cx-sc-list");
    if (!listEl) return;
    var items = listEl.querySelectorAll(".cx-sc-item");
    for (var i = 0; i < items.length; i++) {
      var on = i === paletteSelIdx;
      items[i].classList.toggle("sel", on);
      items[i].setAttribute("aria-selected", on ? "true" : "false");
      if (on) { try { items[i].scrollIntoView({ block: "nearest" }); } catch (e) {} }
    }
  }

  document.addEventListener("keydown", function (e) {
    if (getActiveRoomKind() === "viewport") return;

    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
      e.preventDefault();
      if (activeMode === "palette") closeModal();
      else requestAndOpen("palette");
      return;
    }

    if (activeMode === "palette") {
      if (e.key === "Escape") { e.preventDefault(); closeModal(); return; }
      if (e.key === "ArrowDown" && paletteFiltered.length) {
        e.preventDefault();
        paletteSelIdx = (paletteSelIdx + 1) % paletteFiltered.length;
        updatePaletteHighlight();
        return;
      }
      if (e.key === "ArrowUp" && paletteFiltered.length) {
        e.preventDefault();
        paletteSelIdx = (paletteSelIdx - 1 + paletteFiltered.length) % paletteFiltered.length;
        updatePaletteHighlight();
        return;
      }
      if (e.key === "Enter" && paletteFiltered[paletteSelIdx]) {
        e.preventDefault();
        var item = paletteFiltered[paletteSelIdx];
        dispatchJump(item.kind, item.idx);
        return;
      }
      return;
    }

    if (activeMode === "analytics") {
      if (e.key === "Escape") { e.preventDefault(); closeModal(); }
      return;
    }

    if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === "/") {
      e.preventDefault();
      requestAndOpen("palette");
    } else if ((e.key === "a" || e.key === "A") && getActiveRoomKind() === "tracker") {
      e.preventDefault();
      requestAndOpen("analytics");
    } else if ((e.key === "f" || e.key === "F") && getActiveRoomKind() === "tracker") {
      e.preventDefault();
      toggleLectio();
    } else if (e.key === "Escape" && hostLectio) {
      e.preventDefault();
      toggleLectio();
    } else if ((e.key === "[" || e.key === "]") && getActiveRoomKind() === "tracker") {
      var frame = getActiveRoomFrame();
      var dir = e.key === "[" ? -1 : 1;
      if (frame && frame.contentWindow) {
        frame.contentWindow.postMessage({ __cursus: 1, op: "scholar-step", dir: dir }, "*");
        e.preventDefault();
      } else if (stepOpenModule(dir)) {
        e.preventDefault();
      }
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountHost, { once: true });
  } else {
    mountHost();
  }

  window.CursusScholarly = {
    openPalette: function () { requestAndOpen("palette"); },
    openAnalytics: function () { requestAndOpen("analytics"); },
    toggleLectio: toggleLectio,
    copyOpenCitation: requestCitation
  };
})();
