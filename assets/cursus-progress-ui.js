/* Cursus class-progress UI alignment (Logica & Philosophia Naturalis):
   1. Re-labels status "rev" from "Reviewed" -> "Done in Class" (preserving all
      existing progress, dates, and history) and adds a new "Reviewed" option
      ("rev2") styled in distinct forest green (--rev2).
   2. Unified Encompassing Big Tile + Horizontal Sub-Tile Rail + Downward Stage:
      - Works on BOTH Philosophia Naturalis (#list inside #v-track) AND Logica (#list
        inside #v-track):
        * Encompasses each major article/unit heading, its horizontal swipe/scroll rail
          of modular sub-tiles, and the expanded module contents inside ONE unified
          Liquid-Glass "big tile" (.cx-nat-sec).
        * Each sub-tile bears a translucent tint of its completion-status color
          (--oil In progress, --water Done in Class, --rev2 Reviewed, --master Mastered)
          with clean reference/title metadata (ignoring hidden "skipped in class" spans).
        * Includes horizontal scroll progress/position awareness, clear active-tile
          selection state, and quick previous/next sub-module stepping inside the
          unfolded stage while keeping the big tile title pinned at the top of the view.
   3. Quick-Jump to Latest "In Progress" Module:
      - Responds to shell postMessage({ __cursus: 1, op: "jump-in-progress" }) and
        broadcasts live "in-progress-info" metadata for the Back-to-Top quick menu
        in both Philosophia Naturalis and Logica.
   4. Apple HIG & Impeccable craft pass: 44px coarse-pointer hit targets, :focus-visible
      rings, prefers-reduced-motion & prefers-reduced-transparency guards, scoped
      MutationObserver, and inline Undo toast for bulk edits.
   Only touches the main class progress; leaves Study Guide and all other tabs intact. */
(function(){
  "use strict";
  if(window.__cursusProgressUI) return;
  window.__cursusProgressUI=true;

  var busy=false;
  var undoTimer=null;
  var railScrollMap={};
  var pendingOpenSec=null;
  var pendingOpenEntry=null;
  var pendingOpenOriginX=null;
  var pendingAutoSelectFirstSub=false;
  var pendingAnchorSecId=null;
  var activeStageAnims=new WeakMap();
  var restoringRails=false;
  /* The list observer. runAll empties its queue when it finishes, so the
     edits runAll makes itself never wake it (that fed an endless loop). */
  var listObserver=null;

  var STAT_LABELS={
    "": "Not started",
    "prog": "In progress",
    "rev": "Done in Class",
    "class": "Done in Class",
    "rev2": "Reviewed",
    "done": "Mastered"
  };

  function isNat(){
    if(document.getElementById("k-tab-select") || document.getElementById("k-hdr-toggle")) return false;
    return !!(
      document.getElementById("tab-select") ||
      document.getElementById("ft") ||
      document.getElementById("hdr-toggle") ||
      document.querySelector("#v-track #list")
    );
  }

  function isLogica(){
    return !!(document.getElementById("k-tab-select") || document.getElementById("k-hdr-toggle"));
  }

  function isRailTracker(){
    return isNat() || isLogica();
  }

  function isCoarsePointer(){
    try{
      if(window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return true;
    }catch(e){}
    return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || "") || (navigator.maxTouchPoints > 1);
  }

  function isReducedMotion(){
    var m=document.documentElement && document.documentElement.getAttribute("data-motion");
    if(m==="reduced") return true;
    if(m==="full") return false;
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function isEmbeddedWindow(){
    try{ return !!(window.parent && window.parent!==window); }catch(e){ return false; }
  }

  function readSavedState(){
    var key=isNat() ? "hugon-natphil-v1" : "hugon-logica-merged-v1";
    try{
      var raw=localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    }catch(e){ return null; }
  }

  function addCSS(){
    if(document.getElementById("cursus-prog-ui-css")) return;
    var s=document.createElement("style");
    s.id="cursus-prog-ui-css";
    s.textContent=
      ":root,:root[data-theme=\"light\"]{--rev2:#2b633c;--rev2-bg:#dceadd}" +
      ":root[data-theme=\"dark\"]{--rev2:#6eb884;--rev2-bg:#172e1e}" +

      /* Prevent any momentary flash of raw native vertical layout during #list re-renders */
      ":root.cx-nat-rail-on #list > h2,:root.cx-nat-rail-on #list > article.entry," +
      ":root.cx-nat-rail-on #list > section.k-unit,:root.cx-nat-rail-on #list > .k-entry{display:none!important}" +

      /* Green styling for the "Reviewed" (rev2) option in both trackers */
      ".entry.s-b-rev2,.cx-entry-rev2,.k-entry.s-b-rev2,.k-entry.cx-entry-rev2{border-left:5px solid var(--rev2)!important}" +
      ".log button.s-rev2,.k-log button.s-rev2{background-color:var(--rev2)!important}" +
      ".cx-legend-rev2{display:inline-flex;align-items:center;gap:4px}" +
      ".cx-legend-rev2 i{display:inline-block;width:12px;height:12px;border-radius:2px;background:var(--rev2);border:1px solid var(--line)}" +

      /* Gentle spotlight pulse when jumping to the latest In Progress module */
      "@keyframes cxJumpPulse{" +
        "0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--oil,#866a2a) 68%,transparent)}" +
        "55%{box-shadow:0 0 0 6px color-mix(in srgb,var(--oil,#866a2a) 28%,transparent)}" +
        "100%{box-shadow:0 0 0 0 transparent}" +
      "}" +
      ".cx-jump-pulse{animation:cxJumpPulse 1.1s ease-out 1}" +

      /* ---------- Unified Encompassing Big Tile (.cx-nat-sec) for Natural Philosophy & Logica ---------- */
      ".cx-nat-sec{" +
        "margin:18px 0 24px;position:relative;overflow-x:clip;overflow-y:visible;scroll-margin-top:12px;" +
        "background-color:color-mix(in srgb,var(--panel,#fbf7ed) 78%,transparent);" +
        "background-image:" +
          "radial-gradient(420px circle at var(--lg-x,50%) var(--lg-y,-12%),var(--lg-spot,rgba(255,253,246,.22)) 0%,var(--lg-halo,transparent) 42%,transparent 74%)," +
          "linear-gradient(164deg,var(--lg-top-sheen,rgba(255,253,248,.22)) 0%,transparent 36%,var(--lg-bot-tint,transparent) 100%);" +
        "backdrop-filter:blur(min(var(--lg-blur,14px),12px)) saturate(135%);" +
        "-webkit-backdrop-filter:blur(min(var(--lg-blur,14px),12px)) saturate(135%);" +
        "border:1px solid color-mix(in srgb,var(--rubric-soft,#cb847d) 58%,var(--line,#d9cbae));" +
        "border-radius:12px;" +
        "box-shadow:" +
          "inset 0 1px 0 var(--lg-rim-top,rgba(255,254,250,.55))," +
          "inset 0 0 0 3px color-mix(in srgb,var(--panel,#fbf7ed) 26%,transparent)," +
          "inset 0 0 0 4px var(--lg-rim-inner,rgba(134,106,42,.22))," +
          "0 10px 28px -8px var(--lg-shadow,rgba(0,0,0,.26));" +
        "transition:border-color 280ms cubic-bezier(.22,1,.36,1),box-shadow 280ms cubic-bezier(.22,1,.36,1);" +
      "}" +
      ".cx-nat-sec.has-open{" +
        "border-color:color-mix(in srgb,var(--rubric,#a11a1e) 78%,var(--line,#d9cbae));" +
        "box-shadow:" +
          "inset 0 1px 0 var(--lg-rim-top,rgba(255,254,250,.65))," +
          "inset 0 0 0 3px color-mix(in srgb,var(--panel,#fbf7ed) 30%,transparent)," +
          "inset 0 0 0 4px color-mix(in srgb,var(--rubric,#a11a1e) 38%,var(--lg-rim-inner,transparent))," +
          "0 16px 38px -10px var(--lg-shadow-hover,rgba(0,0,0,.38));" +
      "}" +

      /* Top part of the Big Tile: Major Heading (pins cleanly at top of screen when module is open) */
      ".cx-nat-head{" +
        "display:flex;flex-direction:column;gap:5px;" +
        "padding:14px 18px 12px;" +
        "background-color:color-mix(in srgb,var(--panel,#fbf7ed) 86%,transparent);" +
        "border-bottom:1px solid color-mix(in srgb,var(--line,#d9cbae) 65%,transparent);" +
        "border-top-left-radius:11px;border-top-right-radius:11px;" +
      "}" +
      ".cx-nat-sec.has-open > .cx-nat-head{" +
        "position:sticky;top:env(safe-area-inset-top,0px);z-index:12;" +
        "background-color:var(--panel,#fbf7ed);" +
        "box-shadow:0 6px 18px -8px var(--lg-shadow,rgba(0,0,0,.28));" +
      "}" +
      ".cx-nat-htop{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap}" +
      ".cx-nat-title{font-family:var(--serif);font-size:clamp(1.24rem,1.05rem + .55vw,1.56rem);font-weight:600;line-height:1.2;color:var(--rubric);margin:0}" +
      ".cx-nat-hright{display:inline-flex;align-items:center;gap:10px;flex:none}" +
      ".cx-nat-frac{font-family:var(--sans);font-size:.82rem;font-weight:600;font-variant-numeric:tabular-nums;color:var(--mute)}" +
      ".cx-nat-frac.has{color:var(--water)}" +
      ".cx-nat-frac.all{color:var(--master)}" +
      ".cx-nat-sub{font-family:var(--sans);font-size:max(12px,.86rem);color:var(--mute);line-height:1.4;margin:0}" +
      ".cx-nat-meta{font-family:var(--sans);font-size:max(11.5px,.76rem);color:var(--mute);line-height:1.35}" +
      ".cx-ubar{height:4px;border-radius:2px;background:color-mix(in srgb,var(--line,#d9cbae) 70%,transparent);overflow:hidden;display:flex;width:100%;margin-top:2px}" +
      ".cx-ubar span{display:block;height:100%;transition:width 320ms cubic-bezier(.22,1,.36,1)}" +
      ".cx-seg-done{background:var(--master)}" +
      ".cx-seg-rev2{background:var(--rev2)}" +
      ".cx-seg-rev{background:var(--water)}" +
      ".cx-seg-prog{background:var(--oil)}" +

      /* Collapsible Bulk Controls inside the Big Tile Header */
      ".cx-bulk-det{margin-top:2px}" +
      ".cx-bulk-det summary{cursor:pointer;list-style:none;display:inline-flex;align-items:center;gap:5px;font-family:var(--sans);font-size:12px;font-weight:500;color:var(--mute);padding:2px 0;user-select:none}" +
      ".cx-bulk-det summary::-webkit-details-marker{display:none}" +
      "@media (hover:hover){.cx-bulk-det summary:hover{color:var(--rubric)}}" +
      ".cx-bulk-det summary:focus-visible{outline:2px solid var(--rubric);outline-offset:2px;border-radius:3px}" +
      ".cx-ubulk{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0 2px;font-family:var(--sans);font-size:.82rem;color:var(--mute)}" +
      ".cx-ubulk select{min-height:32px;padding:4px 8px;border:1px solid var(--line);border-radius:4px;background:var(--bg);color:var(--ink);font-size:.82rem}" +
      ".cx-ubulk button{min-height:32px;padding:4px 11px;border:1px solid var(--line);border-radius:4px;background:var(--tint);color:var(--ink);font-size:.82rem;cursor:pointer}" +
      "@media (hover:hover){.cx-ubulk button:hover{border-color:var(--rubric);color:var(--rubric);background:var(--rubric-bg)}}" +

      /* Encompassed Body inside the Big Tile (holds horizontal rail + expanding module contents) */
      ".cx-nat-body{padding:12px 16px 14px;display:flex;flex-direction:column;gap:0}" +

      /* Horizontal Scroll / Swipe Rail */
      ".cx-rail-wrap{position:relative}" +
      ".cx-rail{" +
        "display:flex;flex-direction:row;align-items:stretch;gap:11px;" +
        "overflow-x:auto;overflow-y:visible;" +
        "scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;" +
        "padding:2px 2px 10px;margin:0;" +
        "scrollbar-width:thin;scrollbar-color:var(--rubric-soft) transparent;" +
      "}" +
      ".cx-rail::-webkit-scrollbar{height:6px}" +
      ".cx-rail::-webkit-scrollbar-track{background:transparent}" +
      ".cx-rail::-webkit-scrollbar-thumb{background:color-mix(in srgb,var(--rubric-soft,#cb847d) 65%,transparent);border-radius:999px}" +

      /* Subtle horizontal rail track indicator showing scroll position & module count */
      ".cx-rail-meter{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 8px;padding:0 2px}" +
      ".cx-rail-track{position:relative;flex:1;height:3px;border-radius:999px;background:color-mix(in srgb,var(--line,#d9cbae) 70%,transparent);overflow:hidden}" +
      ".cx-rail-thumb{position:absolute;top:0;bottom:0;left:0;width:100%;border-radius:999px;background:color-mix(in srgb,var(--rubric,#a11a1e) 65%,var(--gilt,#866a2a));transition:width 240ms cubic-bezier(.22,1,.36,1),transform 240ms cubic-bezier(.22,1,.36,1)}" +
      ".cx-rail-count{flex:none;font-family:var(--sans);font-size:11px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--mute)}" +

      /* Desktop subtle horizontal scroll arrows on rail edges */
      ".cx-rail-nav{" +
        "position:absolute;top:50%;transform:translateY(-58%);z-index:4;" +
        "width:30px;height:30px;border-radius:50%;border:1px solid var(--rubric-soft);" +
        "background:color-mix(in srgb,var(--panel,#fbf7ed) 86%,transparent);color:var(--rubric);" +
        "box-shadow:0 4px 12px rgba(0,0,0,.22);cursor:pointer;" +
        "display:none;align-items:center;justify-content:center;font-size:16px;line-height:1;padding:0;" +
        "transition:opacity 240ms cubic-bezier(.22,1,.36,1),background-color 220ms cubic-bezier(.22,1,.36,1),border-color 220ms cubic-bezier(.22,1,.36,1),transform 240ms cubic-bezier(.22,1,.36,1);" +
      "}" +
      ".cx-rail-nav.prev{left:-6px}" +
      ".cx-rail-nav.next{right:-6px}" +
      "@media (hover:hover) and (pointer:fine){" +
        ".cx-rail-wrap.has-overflow .cx-rail-nav{display:inline-flex;opacity:.88}" +
        ".cx-rail-nav:hover{opacity:1;background:var(--rubric);color:#fbf7ed;border-color:var(--rubric)}" +
      "}" +
      ".cx-rail-nav:focus-visible{display:inline-flex;outline:2px solid var(--rubric);outline-offset:2px}" +

      /* Individual Horizontal Modular Sub-Tile (tinted by completion status color) */
      ".cx-tile{" +
        "--cx-st-color:var(--line);" +
        "position:relative;flex:0 0 clamp(224px,23vw,284px);min-height:126px;" +
        "scroll-snap-align:start;text-align:left;cursor:pointer;" +
        "display:flex;flex-direction:column;justify-content:space-between;gap:8px;" +
        "padding:11px 13px 10px;" +
        "background-color:color-mix(in srgb,var(--panel,#fbf7ed) 78%,transparent);" +
        "background-image:linear-gradient(162deg,var(--lg-top-sheen,rgba(255,253,248,.22)) 0%,transparent 52%);" +
        "border:1px solid color-mix(in srgb,var(--line,#d9cbae) 78%,transparent);" +
        "border-top:3px solid var(--cx-st-color);" +
        "border-radius:8px;color:var(--ink);" +
        "box-shadow:inset 0 1px 0 var(--lg-rim-top,rgba(255,254,250,.45)),0 4px 14px -6px var(--lg-shadow,rgba(0,0,0,.22));" +
        "transition:transform 260ms cubic-bezier(.22,1,.36,1),border-color 240ms cubic-bezier(.22,1,.36,1),box-shadow 260ms cubic-bezier(.22,1,.36,1),background-color 240ms cubic-bezier(.22,1,.36,1);" +
        "-webkit-tap-highlight-color:transparent;" +
      "}" +
      ".cx-tile.st-prog{" +
        "--cx-st-color:var(--oil);" +
        "background-color:color-mix(in srgb,var(--oil) 22%,color-mix(in srgb,var(--panel,#fbf7ed) 76%,transparent));" +
        "border-color:color-mix(in srgb,var(--oil) 48%,var(--line));" +
      "}" +
      ".cx-tile.st-rev,.cx-tile.st-class{" +
        "--cx-st-color:var(--water);" +
        "background-color:color-mix(in srgb,var(--water) 22%,color-mix(in srgb,var(--panel,#fbf7ed) 76%,transparent));" +
        "border-color:color-mix(in srgb,var(--water) 48%,var(--line));" +
      "}" +
      ".cx-tile.st-rev2{" +
        "--cx-st-color:var(--rev2);" +
        "background-color:color-mix(in srgb,var(--rev2) 24%,color-mix(in srgb,var(--panel,#fbf7ed) 76%,transparent));" +
        "border-color:color-mix(in srgb,var(--rev2) 50%,var(--line));" +
      "}" +
      ".cx-tile.st-done{" +
        "--cx-st-color:var(--master);" +
        "background-color:color-mix(in srgb,var(--master) 22%,color-mix(in srgb,var(--panel,#fbf7ed) 76%,transparent));" +
        "border-color:color-mix(in srgb,var(--master) 48%,var(--line));" +
      "}" +

      "@media (hover:hover) and (pointer:fine){" +
        ".cx-tile:hover{transform:translateY(-2px);border-color:var(--rubric);box-shadow:inset 0 1px 0 var(--lg-rim-top,rgba(255,254,250,.6)),0 10px 22px -8px var(--lg-shadow-hover,rgba(0,0,0,.32))}" +
      "}" +
      ".cx-tile:focus-visible{outline:2px solid var(--rubric);outline-offset:2px}" +
      /* Press feedback paints on touch-down, before the tap's work runs. */
      ".cx-tile:active,.cx-tile.cx-pressed{transform:scale(.975);transition-duration:160ms}" +
      ".cx-stage-close:active,.cx-stage-close.cx-pressed{transform:scale(.97);transition:transform 160ms ease-out}" +
      ".cx-tile.is-open{" +
        "border-color:var(--rubric)!important;" +
        "border-bottom-left-radius:4px;border-bottom-right-radius:4px;" +
        "box-shadow:inset 0 1px 0 var(--lg-rim-top,rgba(255,254,250,.75)),0 0 0 1px var(--rubric),0 10px 24px -8px var(--lg-shadow-hover,rgba(0,0,0,.35));" +
      "}" +
      ".cx-tile.is-open::after{" +
        "content:\"\";position:absolute;left:50%;bottom:-8px;width:13px;height:13px;" +
        "background:var(--rubric);transform:translateX(-50%) rotate(45deg);border-radius:1px;pointer-events:none;z-index:2;" +
      "}" +

      ".cx-tile-top{display:flex;align-items:flex-start;justify-content:space-between;gap:6px}" +
      ".cx-tile-ref{font-family:var(--sans);font-size:11.5px;font-weight:600;color:var(--rubric);line-height:1.3;letter-spacing:.01em}" +
      ".cx-tile-kind{flex:none;font-family:var(--sans);font-size:10.5px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;padding:2px 6px;border-radius:999px;background:color-mix(in srgb,var(--panel,#fbf7ed) 78%,transparent);color:var(--mute);border:1px solid color-mix(in srgb,var(--line,#d9cbae) 75%,transparent)}" +
      ".cx-tile-body{display:flex;flex-direction:column;gap:3px;min-width:0}" +
      ".cx-tile-la{font-family:var(--serif);font-size:1.05rem;font-weight:600;line-height:1.22;color:var(--ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}" +
      ".cx-tile-en{font-family:var(--sans);font-size:12px;line-height:1.35;color:var(--mute);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}" +
      ".cx-tile-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:auto;padding-top:6px;border-top:1px solid color-mix(in srgb,var(--line,#d9cbae) 60%,transparent);font-family:var(--sans);font-size:11px;color:var(--mute)}" +
      ".cx-tile-st{display:inline-flex;align-items:center;gap:5px;font-weight:600;color:var(--ink)}" +
      ".cx-tile-dot{width:8px;height:8px;border-radius:50%;background:var(--cx-st-color);flex:none}" +
      ".cx-tile-sk{font-size:10.5px;padding:1px 5px;border-radius:3px;border:1px dashed var(--line);color:var(--mute)}" +
      ".cx-tile-chev{font-size:11px;color:var(--rubric);opacity:.9;transition:transform 260ms cubic-bezier(.22,1,.36,1)}" +
      ".cx-tile.is-open .cx-tile-chev{transform:rotate(180deg)}" +

      /* Expanded Module Contents inside the Big Tile (unfolds from the active sub-tile) */
      ".cx-stage{" +
        "margin-top:4px;padding-top:10px;" +
        "border-top:1.5px solid color-mix(in srgb,var(--rubric,#a11a1e) 55%,var(--line,#d9cbae));" +
        "overflow:visible;" +
      "}" +
      ".cx-stage[hidden]{display:none!important}" +
      ".cx-stage .entry,.cx-stage .k-entry{" +
        "margin:0!important;" +
        "background-color:color-mix(in srgb,var(--cx-stage-tint,var(--panel)) 10%,var(--lg-surface-read,var(--panel)))!important;" +
        "border:1px solid color-mix(in srgb,var(--cx-stage-tint,var(--rubric)) 55%,var(--line))!important;" +
        "border-radius:8px!important;" +
        "box-shadow:inset 0 1px 0 var(--lg-rim-top,rgba(255,254,250,.45)),0 8px 22px -8px var(--lg-shadow,rgba(0,0,0,.28))!important;" +
      "}" +
      ".cx-stage-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px;flex-wrap:wrap}" +
      ".cx-stage-crumb{flex:1;min-width:0;font-family:var(--sans);font-size:11.5px;font-weight:600;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".cx-stage-actions{display:inline-flex;align-items:center;gap:6px;flex:none}" +
      ".cx-stage-step,.cx-stage-close{" +
        "appearance:none;min-height:30px;padding:4px 11px;border-radius:999px;" +
        "border:1px solid var(--rubric-soft);background:color-mix(in srgb,var(--panel,#fbf7ed) 85%,transparent);" +
        "color:var(--rubric);font-family:var(--sans);font-size:12px;font-weight:600;cursor:pointer;" +
        "transition:background-color 220ms cubic-bezier(.22,1,.36,1),color 220ms cubic-bezier(.22,1,.36,1),border-color 220ms cubic-bezier(.22,1,.36,1),transform 220ms cubic-bezier(.22,1,.36,1);" +
      "}" +
      ".cx-stage-step:disabled{opacity:.38;cursor:not-allowed}" +
      "@media (hover:hover){.cx-stage-step:hover:not(:disabled),.cx-stage-close:hover{background:var(--rubric);color:#fbf7ed;border-color:var(--rubric)}}" +
      ".cx-stage-step:focus-visible,.cx-stage-close:focus-visible{outline:2px solid var(--rubric);outline-offset:2px}" +
      ".cx-pool{display:none!important}" +

      "@media (pointer:coarse){" +
        ".cx-nat-sec{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background-color:color-mix(in srgb,var(--panel,#fbf7ed) 90%,transparent)!important}" +
        ".cx-tile{flex:0 0 clamp(236px,74vw,300px);backdrop-filter:none!important;-webkit-backdrop-filter:none!important;touch-action:pan-x pan-y}" +
        ".cx-ubulk select,.cx-ubulk button,.cx-stage-step,.cx-stage-close{min-height:44px;font-size:15px;padding:8px 14px;touch-action:manipulation}" +
      "}" +

      /* Inline Undo / Status toast */
      "#cx-undo-toast{position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9980;display:inline-flex;align-items:center;gap:12px;padding:10px 14px;background:var(--panel);color:var(--ink);border:1.5px solid var(--rubric);border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,.22);font-family:var(--sans);font-size:.86rem;max-width:calc(100vw - 28px)}" +
      "#cx-undo-toast[hidden]{display:none}" +
      ".cx-undo-btn{min-height:30px;padding:4px 10px;border:1px solid var(--rubric);border-radius:3px;background:var(--rubric);color:#fbf7ed;font-family:var(--sans);font-size:.82rem;font-weight:600;cursor:pointer}" +
      ".cx-undo-btn:focus-visible{outline:2px solid var(--rubric);outline-offset:2px}" +
      "@media (pointer:coarse){.cx-undo-btn{min-height:44px;padding:8px 14px}}" +
      "@media (prefers-reduced-transparency:reduce){" +
        ".cx-nat-sec,.cx-rail-nav,.cx-stage-step,.cx-stage-close{background-color:var(--panel)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}" +
      "}" +
      "@media (prefers-reduced-motion:reduce){" +
        ".cx-ubar span,.cx-tile,.cx-tile-chev,.cx-rail-nav,.cx-nat-sec,.cx-rail-thumb,.cx-stage-step,.cx-stage-close{transition:none!important}" +
        ".cx-jump-pulse{animation:none!important}" +
      "}";
    (document.head||document.documentElement).appendChild(s);
  }

  /* m: optional {sw, cw, sl} measured beforehand, so a batch of rails is
     measured in one layout pass instead of one forced layout per rail. */
  function updateRailMeter(railEl, thumbEl, countEl, totalCount, m){
    if(!railEl) return;
    var sw=m ? m.sw : railEl.scrollWidth, cw=m ? m.cw : railEl.clientWidth, sl=m ? m.sl : railEl.scrollLeft;
    var maxScroll=Math.max(0, sw - cw);
    if(countEl){
      setText(countEl, totalCount + (totalCount===1 ? " module" : " modules"));
    }
    if(!thumbEl) return;
    if(maxScroll <= 4){
      thumbEl.style.width="100%";
      thumbEl.style.transform="translateX(0%)";
      return;
    }
    var ratio=Math.max(0.18, Math.min(1, cw / sw));
    var pctWidth=ratio * 100;
    var progress=Math.max(0, Math.min(1, sl / maxScroll));
    var maxShiftPct=(100 - pctWidth) / Math.max(0.01, ratio);
    thumbEl.style.width=pctWidth.toFixed(1) + "%";
    thumbEl.style.transform="translateX(" + (progress * maxShiftPct).toFixed(1) + "%)";
  }

  function pinBigTileTop(secEl){
    if(!secEl) return;
    var headEl=secEl.querySelector(":scope > .cx-nat-head") || secEl;
    var rect=headEl.getBoundingClientRect();
    var padTop=isEmbeddedWindow() ? 8 : 14;
    if(isEmbeddedWindow()){
      try{
        window.parent.postMessage({
          __cursus: 1,
          op: "scroll-to-y",
          y: rect.top - padTop,
          instant: true
        }, "*");
        return;
      }catch(e){}
    }

    var vTrack=document.getElementById("v-track");
    if(vTrack && vTrack.scrollHeight > vTrack.clientHeight + 4){
      var vRect=vTrack.getBoundingClientRect();
      var nextVTop=Math.max(0, Math.round(vTrack.scrollTop + (rect.top - vRect.top) - padTop));
      vTrack.scrollTop=nextVTop;
      return;
    }

    var targetY=Math.max(0, Math.round((window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0) + rect.top - padTop));
    try{
      window.scrollTo({ top: targetY, behavior: "auto" });
    }catch(e){
      window.scrollTo(0, targetY);
    }
    if(document.documentElement) document.documentElement.scrollTop=targetY;
    if(document.body) document.body.scrollTop=targetY;
  }

  function bindTap(el, handler){
    if(!el) return;
    var touchStartX=0, touchStartY=0, moved=false, touchHandledAt=0;

    el.addEventListener("touchstart", function(ev){
      if(!ev.touches || !ev.touches.length) return;
      touchStartX=ev.touches[0].clientX;
      touchStartY=ev.touches[0].clientY;
      moved=false;
      el.classList.add("cx-pressed");
    }, { passive: true });

    el.addEventListener("touchmove", function(ev){
      if(!ev.touches || !ev.touches.length || moved) return;
      var dx=Math.abs(ev.touches[0].clientX - touchStartX);
      var dy=Math.abs(ev.touches[0].clientY - touchStartY);
      if(dx > 10 || dy > 10){ moved=true; el.classList.remove("cx-pressed"); }
    }, { passive: true });

    el.addEventListener("touchcancel", function(){ el.classList.remove("cx-pressed"); }, { passive: true });

    el.addEventListener("touchend", function(ev){
      if(moved) return;
      touchHandledAt=Date.now();
      if(ev.cancelable) ev.preventDefault();
      setTimeout(function(){
        try{ if(el.isConnected) handler(ev); } finally { el.classList.remove("cx-pressed"); }
      }, TAP_BEAT_MS);
    }, { passive: false });

    el.addEventListener("click", function(ev){
      if(Date.now() - touchHandledAt < 450) return;
      el.classList.add("cx-pressed");
      setTimeout(function(){
        try{ if(el.isConnected) handler(ev); } finally { el.classList.remove("cx-pressed"); }
      }, TAP_BEAT_MS);
    });
  }

  function showUndoToast(message, restoreFn){
    var toast=document.getElementById("cx-undo-toast");
    if(!toast){
      toast=document.createElement("div");
      toast.id="cx-undo-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.innerHTML="";
    var msg=document.createElement("span");
    msg.textContent=message;
    toast.appendChild(msg);
    if(typeof restoreFn==="function"){
      var btn=document.createElement("button");
      btn.type="button";
      btn.className="cx-undo-btn";
      btn.textContent="Undo";
      bindTap(btn, function(){
        if(undoTimer){ clearTimeout(undoTimer); undoTimer=null; }
        toast.hidden=true;
        restoreFn();
      });
      toast.appendChild(btn);
    }
    toast.hidden=false;
    if(undoTimer) clearTimeout(undoTimer);
    undoTimer=setTimeout(function(){
      toast.hidden=true;
      undoTimer=null;
    }, restoreFn ? 6500 : 3200);
  }

  /* 1. Enhance status dropdowns in BOTH Logica & Natural Philosophy (skip Study Guide selects) */
  function patchSelect(sel, savedSt){
    if(!sel || sel.dataset.sgst || sel.id==="sgset" || sel.id==="tab-select" || sel.id==="k-tab-select") return;
    var optRev=sel.querySelector('option[value="rev"]');
    if(!optRev) return;
    if(optRev.textContent!=="Done in Class") optRev.textContent="Done in Class";
    var optRev2=sel.querySelector('option[value="rev2"]');
    if(!optRev2){
      optRev2=document.createElement("option");
      optRev2.value="rev2";
      optRev2.textContent="Reviewed";
      var optDone=sel.querySelector('option[value="done"]');
      if(optDone) sel.insertBefore(optRev2, optDone);
      else optRev.insertAdjacentElement("afterend", optRev2);
    }
    var eid=sel.dataset.st || (sel.id && sel.id.indexOf("st-")===0 ? sel.id.slice(3) : "");
    if(eid && savedSt && savedSt[eid]==="rev2" && sel.value!=="rev2"){
      sel.value="rev2";
    }
    var art=sel.closest && sel.closest(".entry, .k-entry, [data-entry]");
    if(art){
      var isR2=(sel.value==="rev2") || (eid && savedSt && savedSt[eid]==="rev2");
      art.classList.toggle("s-b-rev2", !!isR2);
      art.classList.toggle("cx-entry-rev2", !!isR2);
    }
  }

  function patchAllSelects(){
    var saved=readSavedState() || {};
    var st=saved.st || (saved.s && saved.s.st) || {};
    var sels=document.querySelectorAll("select");
    for(var i=0;i<sels.length;i++) patchSelect(sels[i], st);
  }

  function patchLabelsAndLegend(){
    var leg=document.getElementById("legend");
    if(leg && !leg.querySelector(".cx-legend-rev2")){
      var spans=leg.querySelectorAll("span");
      for(var i=0;i<spans.length;i++){
        if(/\breviewed\b/i.test(spans[i].textContent) && !/done in class/i.test(spans[i].textContent)){
          spans[i].innerHTML=spans[i].innerHTML.replace(/reviewed/i, "done in class");
          var sp=document.createElement("span");
          sp.className="cx-legend-rev2";
          sp.innerHTML="<i></i>reviewed";
          spans[i].insertAdjacentElement("afterend", sp);
          break;
        }
      }
    }
    var cnt=document.getElementById("count");
    if(cnt && /\breviewed or mastered\b/i.test(cnt.textContent)){
      var saved=readSavedState() || {};
      var st=saved.st || (saved.s && saved.s.st) || {};
      var r2=0;
      Object.keys(st).forEach(function(k){ if(st[k]==="rev2") r2++; });
      var txt=cnt.textContent.replace(/reviewed or mastered/i, "done in class or mastered");
      if(r2>0 && txt.indexOf("reviewed")<0) txt=txt.replace(/done in class or mastered/i, "done in class or mastered, "+r2+" reviewed");
      if(cnt.textContent!==txt) cnt.textContent=txt;
    }
    if(!isNat()){
      var metas=document.querySelectorAll(".k-umeta, .umeta, .u-meta, .sec-meta, .unit-meta, p, span, small");
      for(var j=0;j<metas.length;j++){
        var el=metas[j];
        if(el.children.length>0) continue;
        var t=el.textContent||"";
        if(/\b\d+\s+reviewed\b/.test(t) && !/done in class/i.test(t)){
          el.textContent=t.replace(/(\b\d+\s+)reviewed\b/g, "$1done in class");
        }
      }
    }
  }

  /* 2. Extract clean tile metadata from native entries (Natural Philosophy & Logica) */
  function extractTractPrefix(secSub){
    var m=/^(Prolegomena|Tract\.[^,.;]+(?:,\s*Q\.[^,.;]+)?)/i.exec(secSub || "");
    return m ? m[1].trim() : "";
  }

  function cleanMetaText(raw){
    return (raw || "")
      .replace(/\s*[·•,|–—-]?\s*skipped\s+in\s+class\b/gi, "")
      .replace(/skipped\s+in\s+class/gi, "")
      .replace(/\s+/g, " ")
      .replace(/[·,\s]+$/, "")
      .trim();
  }

  function extractCleanNodeText(node, skipBadgeSelectors){
    if(!node) return "";
    var out=[];
    for(var i=0;i<node.childNodes.length;i++){
      var cn=node.childNodes[i];
      if(cn.nodeType===3){
        out.push(cn.nodeValue || "");
      } else if(cn.nodeType===1){
        if(cn.hidden || cn.getAttribute("aria-hidden")==="true") continue;
        var cls=(cn.className || "").toString().toLowerCase();
        if(/skip|sktag|skmark|badge|kind|ktag|\btag\b/.test(cls)) continue;
        if(skipBadgeSelectors && cn.matches && cn.matches(skipBadgeSelectors)) continue;
        var txt=(cn.textContent || "").trim();
        if(/^skipped(\s+in\s+class)?$/i.test(txt)) continue;
        try{
          var cs=window.getComputedStyle(cn);
          if(cs && (cs.display==="none" || cs.visibility==="hidden")) continue;
        }catch(e){}
        out.push(extractCleanNodeText(cn, skipBadgeSelectors));
      }
    }
    return cleanMetaText(out.join(" "));
  }

  function getEntryId(art){
    if(!art) return "";
    if(art.dataset && art.dataset.entry) return art.dataset.entry;
    var openBtn=art.querySelector("[data-open]");
    if(openBtn && openBtn.dataset && openBtn.dataset.open) return openBtn.dataset.open;
    return (art.id || "").replace(/^e-/, "");
  }

  function extractEntryMeta(art, tractPrefix, fallbackTitle){
    var eid=getEntryId(art);
    var ttl=art.querySelector(".ttl, .k-ttl");
    var ref="", kind="", la="", en="";
    if(ttl){
      var kindCandidates=ttl.querySelectorAll(".kind, .ktag, .badge, .tag, em");
      for(var ki=0;ki<kindCandidates.length;ki++){
        var kt=(kindCandidates[ki].textContent || "").trim();
        if(kt && !/skipped/i.test(kt)){
          kind=kt;
          break;
        }
      }

      var refEl=ttl.querySelector(".ref, .er, .meta, .eref, .k-num, .k-ref");
      if(refEl){
        ref=extractCleanNodeText(refEl, ".kind, .ktag, .badge, .tag, em");
      }

      var laEl=ttl.querySelector('[lang="la"], .la, .ela, .k-la');
      if(laEl) la=cleanMetaText(laEl.textContent);

      var enEl=ttl.querySelector(".en, .een, .sub, .k-en, small");
      if(enEl && enEl!==refEl && enEl!==laEl) en=cleanMetaText(enEl.textContent);

      if(!ref || !la){
        var lines=[];
        for(var i=0;i<ttl.children.length;i++){
          var ch=ttl.children[i];
          var txt=cleanMetaText(ch.textContent);
          if(txt) lines.push({el: ch, txt: txt});
        }
        if(!ref && lines.length>=1){
          if(!kind){
            var k0=lines[0].el.querySelector(".kind, .ktag, .badge, .tag");
            if(k0){
              var kt0=(k0.textContent || "").trim();
              if(kt0 && !/skipped/i.test(kt0)) kind=kt0;
            }
          }
          ref=extractCleanNodeText(lines[0].el, ".kind, .ktag, .badge, .tag, em");
        }
        if(!la && lines.length>=2) la=lines[1].txt;
        if(!en && lines.length>=3) en=lines[2].txt;
      }

      if(!la){
        var rawTtl=extractCleanNodeText(ttl, ".kind, .ktag, .badge, .tag, .ref, .er, .meta, .eref, .k-num, .k-ref, .en, .een, .sub, .k-en, small, em");
        if(rawTtl) la=rawTtl;
      }
    }

    ref=cleanMetaText(ref);
    la=cleanMetaText(la);
    en=cleanMetaText(en);

    var fullRef=ref;
    if(tractPrefix && fullRef){
      var qMatch=/^(Tract\.[^,]+),\s*(Q\.[^,]+)$/i.exec(tractPrefix);
      if(qMatch && fullRef.toLowerCase().indexOf(qMatch[2].toLowerCase())===0){
        fullRef=qMatch[1].trim() + ", " + fullRef;
      } else if(fullRef.toLowerCase().indexOf(tractPrefix.toLowerCase().slice(0, 6))<0){
        fullRef=tractPrefix + " · " + fullRef;
      }
    } else if(!fullRef){
      fullRef=tractPrefix || fallbackTitle || eid;
    }
    return { ref: cleanMetaText(fullRef), kind: cleanMetaText(kind), la: la || eid, en: en };
  }

  function statusColorVar(sKey){
    if(sKey==="prog") return "var(--oil)";
    if(sKey==="rev" || sKey==="class") return "var(--water)";
    if(sKey==="rev2") return "var(--rev2)";
    if(sKey==="done") return "var(--master)";
    return "var(--rubric)";
  }

  /* Smooth, calm downward stage expansion using gentle cubic-bezier(.22,1,.36,1) */
  /* Stage motion. Desktop folds the stage open and shut by height. Touch
     devices fade and slide it instead (transform and opacity only), since
     animating height there re-lays-out the whole tall tracker each frame.
     Reduced motion gets a short crossfade, not a cut. A close that is
     already running ignores further taps, so it can't toggle twice; a
     close started mid-open begins from the height on screen. */
  /* Gentle curves: the open eases in softly and settles slowly; the close
     starts unhurried and lands softly. (The earlier expo-out curve began at
     full speed, which read as sharp.) Tunable in one place: */
  var STAGE_EASE_OPEN="cubic-bezier(0.33, 0.06, 0.18, 1)";
  var STAGE_EASE_CLOSE="cubic-bezier(0.45, 0.05, 0.25, 1)";
  var STAGE_TIME={ fold:[620, 820], foldClose:520, slide:580, slideClose:440, fade:320, fadeClose:260 };
  /* A short, deliberate beat between the press and the motion. */
  var TAP_BEAT_MS=140;
  function stageMode(){
    if(isReducedMotion()) return "fade";
    return isCoarsePointer() ? "slide" : "fold";
  }

  function animateStageDown(stageEl, originX, onAfter){
    if(!stageEl || typeof stageEl.animate!=="function"){
      if(onAfter) onAfter();
      return;
    }
    var prev=activeStageAnims.get(stageEl);
    if(prev){ try{ prev.cancel(); }catch(e){} }
    var mode=stageMode();
    var fullH=stageEl.scrollHeight;
    if(fullH<=0){
      if(onAfter) onAfter();
      return;
    }
    var prevOv=stageEl.style.overflow;
    var ox=(typeof originX==="number" && !isNaN(originX)) ? Math.round(originX) + "px" : "50%";
    stageEl.style.transformOrigin=ox + " top";
    var frames, dur;
    if(mode==="fade"){
      frames=[{ opacity: 0 }, { opacity: 1 }];
      dur=STAGE_TIME.fade;
    } else if(mode==="slide"){
      frames=[
        { opacity: 0, transform: "scale(0.985) translate3d(0,-10px,0)" },
        { opacity: 1, transform: "scale(1) translate3d(0,0,0)" }
      ];
      dur=STAGE_TIME.slide;
    } else {
      stageEl.style.overflow="hidden";
      frames=[
        { height: "0px", opacity: 0, transform: "scale(0.985, 0.96) translate3d(0,-6px,0)" },
        { height: fullH + "px", opacity: 1, transform: "scale(1, 1) translate3d(0,0,0)" }
      ];
      dur=Math.max(STAGE_TIME.fold[0], Math.min(STAGE_TIME.fold[1], Math.round(560 + fullH * 0.12)));
    }
    var anim=stageEl.animate(frames, { duration: dur, easing: STAGE_EASE_OPEN });
    anim.__cxDir="down";
    activeStageAnims.set(stageEl, anim);
    var done=function(){
      stageEl.style.overflow=prevOv;
      stageEl.style.transformOrigin="";
      if(activeStageAnims.get(stageEl)===anim) activeStageAnims.delete(stageEl);
      if(mode==="fold"){ try{ window.dispatchEvent(new Event("resize")); }catch(e){} }
      if(onAfter) onAfter();
    };
    anim.onfinish=done;
    anim.oncancel=done;
  }

  function animateStageUp(stageEl, originX, onDone){
    if(!stageEl || typeof stageEl.animate!=="function"){
      onDone();
      return;
    }
    var prev=activeStageAnims.get(stageEl);
    if(prev && prev.__cxDir==="up") return;
    var mode=stageMode();
    /* Read the live height before cancelling an opening fold. */
    var h=stageEl.offsetHeight;
    if(prev){ try{ prev.cancel(); }catch(e){} }
    if(h<=0){ onDone(); return; }
    var ox=(typeof originX==="number" && !isNaN(originX)) ? Math.round(originX) + "px" : "50%";
    stageEl.style.transformOrigin=ox + " top";
    var frames, dur;
    if(mode==="fade"){
      frames=[{ opacity: 1 }, { opacity: 0 }];
      dur=STAGE_TIME.fadeClose;
    } else if(mode==="slide"){
      frames=[
        { opacity: 1, transform: "scale(1) translate3d(0,0,0)" },
        { opacity: 0, transform: "scale(0.985) translate3d(0,-8px,0)" }
      ];
      dur=STAGE_TIME.slideClose;
    } else {
      stageEl.style.overflow="hidden";
      frames=[
        { height: h + "px", opacity: 1, transform: "scale(1, 1) translate3d(0,0,0)" },
        { height: "0px", opacity: 0, transform: "scale(0.985, 0.96) translate3d(0,-5px,0)" }
      ];
      dur=STAGE_TIME.foldClose;
    }
    var finished=false;
    var anim=stageEl.animate(frames, { duration: dur, easing: STAGE_EASE_CLOSE, fill: "forwards" });
    anim.__cxDir="up";
    activeStageAnims.set(stageEl, anim);
    anim.onfinish=function(){
      if(finished) return;
      finished=true;
      if(activeStageAnims.get(stageEl)===anim) activeStageAnims.delete(stageEl);
      stageEl.style.overflow="";
      stageEl.style.transformOrigin="";
      onDone();
    };
    /* A cancelled close does nothing: the module stays open. */
    anim.oncancel=function(){
      finished=true;
      if(activeStageAnims.get(stageEl)===anim) activeStageAnims.delete(stageEl);
      stageEl.style.overflow="";
      stageEl.style.transformOrigin="";
    };
  }

  /* Write text only when it changed, so refreshes don't churn the DOM
     (every write wakes the list observer and the frame's height probe). */
  function setText(el, v){
    if(el && el.textContent!==v) el.textContent=v;
  }

  function formatSecCounts(c){
    var parts=[];
    if(c.rev)  parts.push(c.rev+" done in class");
    if(c.rev2) parts.push(c.rev2+" reviewed");
    if(c.done) parts.push(c.done+" mastered");
    if(c.prog) parts.push(c.prog+" in progress");
    if(c.sk)   parts.push(c.sk+" skipped in class");
    return parts.join(", ");
  }

  /* True while this script clicks a title itself, so the title's own close
     wiring (below, in the stage) lets the click through to the tracker. */
  var nativeToggling=false;

  function triggerNativeOpenToggle(entryId, artEl){
    /* The tracker redraws its list after each toggle, so an element found
       before the first toggle may be gone: always use the one on the page. */
    var targetArt=(artEl && artEl.isConnected) ? artEl : document.getElementById("e-"+entryId);
    var btn=(targetArt && targetArt.isConnected && targetArt.querySelector("[data-open]")) ||
            document.querySelector('#list [data-open="'+entryId+'"]') ||
            document.querySelector('[data-open="'+entryId+'"]');
    if(!btn) return false;
    nativeToggling=true;
    try{ btn.click(); } finally { nativeToggling=false; }
    return true;
  }

  function atomicNativeToggle(ids, artMap){
    if(!ids || !ids.length) return;
    busy=true;
    try{
      for(var i=0;i<ids.length;i++){
        var id=ids[i];
        triggerNativeOpenToggle(id, artMap && artMap[id]);
      }
    } finally {
      busy=false;
    }
    runAll();
  }

  function clickLogicaUnitAndSync(secId, toggleBtn){
    var uid=(secId || "").replace(/^u-/, "");
    var realBtn=(toggleBtn && toggleBtn.isConnected)
      ? toggleBtn
      : (uid && document.querySelector('#list button.k-utl[data-unit="'+uid+'"]'));
    if(!realBtn) return false;
    realBtn.click();
    return true;
  }

  /* ---------- Latest "In Progress" Finder & Jump Controller ---------- */
  function findLatestInProgress(){
    var saved=readSavedState() || {};
    var root=(!isNat() && saved.s) ? saved.s : saved;
    var st=root.st || {};
    var progIds=Object.keys(st).filter(function(k){ return st[k]==="prog"; });
    if(!progIds.length) return { hasProg: false, id: "", label: "" };

    var progSet={};
    progIds.forEach(function(id){ progSet[id]=true; });

    var chosenId="";
    var hx=Array.isArray(root.hx) ? root.hx : (Array.isArray(saved.hx) ? saved.hx : []);
    var bestTs=-1;
    for(var i=0;i<hx.length;i++){
      var h=hx[i];
      if(!h) continue;
      var hid=h.id || h.e || (Array.isArray(h) ? h[1] : "");
      if(!hid || !progSet[hid]) continue;
      var ts=Number(h.at || h.t || (Array.isArray(h) ? h[0] : 0)) || i;
      if(ts>=bestTs){
        bestTs=ts;
        chosenId=hid;
      }
    }

    if(!chosenId){
      var dt=root.dt || {};
      var bestDate="";
      progIds.forEach(function(id){
        var d=dt[id];
        var dStr=(d && (d.s || d.k || (typeof d==="string" ? d : ""))) || "";
        if(dStr && dStr>=bestDate){
          bestDate=dStr;
          chosenId=id;
        }
      });
    }

    if(!chosenId){
      var domArts=document.querySelectorAll("article.entry, .k-entry, .cx-tile.st-prog");
      for(var j=domArts.length-1;j>=0;j--){
        var aid=(domArts[j].dataset && domArts[j].dataset.eid) || getEntryId(domArts[j]);
        if(aid && progSet[aid]){ chosenId=aid; break; }
      }
      if(!chosenId) chosenId=progIds[progIds.length-1];
    }

    var label=chosenId;
    var tile=document.querySelector('.cx-tile[data-eid="'+chosenId+'"]');
    if(tile){
      var tLa=tile.querySelector(".cx-tile-la");
      var tRef=tile.querySelector(".cx-tile-ref");
      label=(tLa && tLa.textContent) || (tRef && tRef.textContent) || chosenId;
    } else {
      var artEl=document.getElementById("e-"+chosenId) || document.querySelector('[data-entry="'+chosenId+'"]');
      if(artEl){
        var laNode=artEl.querySelector('[lang="la"], .k-ttl, .ttl');
        if(laNode) label=cleanMetaText(laNode.textContent).slice(0, 64);
      }
    }
    return { hasProg: true, id: chosenId, label: label };
  }

  function broadcastInProgressInfo(){
    try{
      if(!window.parent || window.parent===window) return;
      var info=findLatestInProgress();
      window.parent.postMessage({
        __cursus: 1,
        op: "in-progress-info",
        room: isNat() ? "natural" : "logic",
        hasProg: info.hasProg,
        id: info.id,
        label: info.label
      }, "*");
    }catch(e){}
  }

  function scrollTargetIntoView(el){
    if(!el) return;
    if(!isCoarsePointer()){
      el.classList.remove("cx-jump-pulse");
      void el.offsetWidth;
      el.classList.add("cx-jump-pulse");
    }
    var rect=el.getBoundingClientRect();
    var embedded=false;
    try{ embedded=!!(window.parent && window.parent!==window); }catch(e){}
    if(embedded){
      try{
        window.parent.postMessage({ __cursus: 1, op: "scroll-to-y", y: rect.top }, "*");
        return;
      }catch(e){}
    }
    try{
      el.scrollIntoView({ behavior: (isReducedMotion() || isCoarsePointer()) ? "auto" : "smooth", block: "start" });
    }catch(e){}
  }

  function jumpToLatestInProgress(){
    var info=findLatestInProgress();
    if(!info.hasProg || !info.id){
      showUndoToast("No module is currently marked “In Progress”.");
      return;
    }

    var tabSel=document.getElementById("tab-select") || document.getElementById("k-tab-select");
    if(tabSel && tabSel.value!=="track"){
      tabSel.value="track";
      tabSel.dispatchEvent(new Event("change", { bubbles: true }));
    }

    var targetArt=document.getElementById("e-"+info.id) || document.querySelector('.cx-tile[data-eid="'+info.id+'"]');
    if(!targetArt){
      var fclear=document.getElementById("fclear");
      if(fclear && !fclear.hidden){
        fclear.click();
      } else {
        ["q","ft","fs","fk","fx","fp"].forEach(function(fid){
          var el=document.getElementById(fid);
          if(!el) return;
          if(el.tagName==="INPUT" && el.value){ el.value=""; el.dispatchEvent(new Event("input", { bubbles: true })); }
          else if(el.tagName==="SELECT" && el.value!=="*"){ el.value="*"; el.dispatchEvent(new Event("change", { bubbles: true })); }
        });
      }
    }

    setTimeout(function(){
      runAll();
      var tile=document.querySelector('.cx-tile[data-eid="'+info.id+'"]');
      if(tile && !tile.classList.contains("is-open")){
        tile.click();
      }
      setTimeout(function(){
        var freshTile=document.querySelector('.cx-tile[data-eid="'+info.id+'"]');
        var freshSec=freshTile ? freshTile.closest(".cx-nat-sec") : document.getElementById("e-"+info.id);
        if(freshTile && typeof freshTile.scrollIntoView==="function"){
          try{ freshTile.scrollIntoView({ behavior: "auto", inline: "center", block: "nearest" }); }catch(e){}
        }
        scrollTargetIntoView(freshSec || freshTile);
      }, 60);
    }, 50);
  }

  /* ---------- 2. Unified Big-Tile + Horizontal Sub-Tile Rail Builder (Natural Philosophy & Logica) ---------- */
  function collectGroupsFromList(list){
    var groups=[], cur=null, currentPartLabel="";
    var kids=Array.prototype.slice.call(list.children);

    if(isNat()){
      for(var i=0;i<kids.length;i++){
        var ch=kids[i];
        if(ch.tagName==="H2"){
          var sm=ch.querySelector("small");
          var sub=sm ? sm.textContent.trim() : "";
          var fracEl=ch.querySelector(".sec-frac");
          var fracTxt=fracEl ? fracEl.textContent.trim() : "";
          var titleEl=ch.querySelector('[lang="la"]');
          var titleTxt=titleEl ? titleEl.textContent.trim() : "";
          if(!titleTxt){
            var clone=ch.cloneNode(true);
            clone.querySelectorAll("small, .sec-frac").forEach(function(n){ n.remove(); });
            titleTxt=clone.textContent.trim();
          }
          cur={
            id: ch.id || ("sec-"+i),
            title: titleTxt,
            sub: sub,
            fracTxt: fracTxt,
            entries: []
          };
          groups.push(cur);
        } else if(cur && ch.classList.contains("entry")){
          cur.entries.push(ch);
        }
      }
      return groups;
    }

    for(var j=0;j<kids.length;j++){
      var node=kids[j];
      if(node.tagName==="H2" && node.classList.contains("k-h2")){
        currentPartLabel=cleanMetaText(node.textContent);
      } else if(node.tagName==="SECTION" && node.classList.contains("k-unit")){
        var utl=node.querySelector(".k-utl");
        var uTitleEl=utl && utl.querySelector(".k-ut, [lang='la']");
        var uTitle=uTitleEl ? cleanMetaText(uTitleEl.textContent) : (utl ? cleanMetaText(utl.textContent) : (node.id || "Unit"));
        var uMetaEl=utl && utl.querySelector(".k-um");
        var uSub=uMetaEl ? cleanMetaText(uMetaEl.textContent) : "";
        if(currentPartLabel){
          uSub=uSub ? (currentPartLabel + " · " + uSub) : currentPartLabel;
        }
        var uFracEl=utl && utl.querySelector(".k-frac");
        var uFracTxt=uFracEl ? cleanMetaText(uFracEl.textContent) : "";

        var uBody=node.querySelector(".k-ubody");
        var uEntries=uBody
          ? Array.prototype.slice.call(uBody.querySelectorAll(":scope > .k-entry, :scope > article.k-entry, .k-entry"))
          : [];
        var unitObj={
          id: node.id || ("unit-"+j),
          title: uTitle,
          sub: uSub,
          fracTxt: uFracTxt,
          entries: uEntries,
          nativeUnitEl: node,
          nativeToggleBtn: node.querySelector("button.k-utl[data-unit]")
        };
        groups.push(unitObj);
      }
    }
    return groups;
  }

  function transformNatList(){
    if(!isRailTracker()) return;
    document.documentElement.classList.add("cx-nat-rail-on");
    var list=document.getElementById("list");
    if(!list) return;
    if(list.querySelector(":scope > .cx-nat-sec")) return;

    var hasRawNodes=isNat()
      ? !!list.querySelector(":scope > h2")
      : !!list.querySelector(":scope > section.k-unit");
    if(!hasRawNodes) return;

    var saved=readSavedState() || {};
    var root=(!isNat() && saved.s) ? saved.s : saved;
    var st=root.st || {}, sk=root.sk || {};
    var groups=collectGroupsFromList(list);
    if(!groups.length) return;

    var frag=document.createDocumentFragment();
    var railsToMeasure=[];
    var stageToAnimate=null;
    var animateOrigin=null;
    var secToPinTop=null;
    var followUpUnitSecId=null;
    var followUpUnitToggleBtn=null;

    groups.forEach(function(g){
      var c={rev:0, rev2:0, done:0, prog:0, sk:0};
      var openEntries=[];
      var closedEntries=[];
      var entryById={};

      var isLogicaGroup=!!g.nativeUnitEl;
      var unitOpenAttr=g.nativeToggleBtn && g.nativeToggleBtn.getAttribute("aria-expanded")==="true";

      g.entries.forEach(function(art){
        var id=getEntryId(art);
        if(id) entryById[id]=art;
        var s=st[id] || "";
        if(s==="rev" || s==="class") c.rev++;
        else if(s==="rev2") c.rev2++;
        else if(s==="done") c.done++;
        else if(s==="prog") c.prog++;
        if(sk[id]) c.sk++;

        if(isLogicaGroup){
          if(pendingOpenEntry){
            if(id===pendingOpenEntry) openEntries.push(art);
            else closedEntries.push(art);
          } else if(art.classList.contains("open")){
            openEntries.push(art);
          } else {
            closedEntries.push(art);
          }
        } else if(art.classList.contains("open")){
          openEntries.push(art);
        } else {
          closedEntries.push(art);
        }
      });

      if(isLogicaGroup && unitOpenAttr && g.entries.length>0 && openEntries.length===0 && !pendingOpenEntry){
        if(pendingAutoSelectFirstSub){
          openEntries.push(g.entries[0]);
          closedEntries=g.entries.slice(1);
          pendingAutoSelectFirstSub=false;
        }
      }

      var tot=g.entries.length || 1;
      var pct=function(n){ return (100*n/tot).toFixed(2)+"%"; };
      var doneTotal=c.rev + c.rev2 + c.done;
      var fracStr=g.fracTxt || (g.entries.length ? (doneTotal + "/" + g.entries.length) : "");
      var fracClass="cx-nat-frac" + (g.entries.length && doneTotal>=g.entries.length ? " all" : doneTotal>0 ? " has" : "");
      var baseMeta=g.entries.length ? (g.entries.length + (g.entries.length===1 ? " module" : " modules")) : "";
      var cntStr=formatSecCounts(c);
      var metaText=[baseMeta, cntStr].filter(Boolean).join(" · ");
      var tractPrefix=extractTractPrefix(g.sub);

      var sec=document.createElement("section");
      sec.className="cx-nat-sec" + (openEntries.length ? " has-open" : "");
      sec.id=g.id;
      sec.dataset.sec=g.id;

      var head=document.createElement("div");
      head.className="cx-nat-head";
      head.innerHTML=
        '<div class="cx-nat-htop">' +
          '<h2 class="cx-nat-title" lang="la"></h2>' +
          '<div class="cx-nat-hright"><span class="'+fracClass+'"></span></div>' +
        '</div>' +
        '<p class="cx-nat-sub"></p>' +
        '<div class="cx-nat-meta"></div>' +
        '<div class="cx-ubar" role="img">' +
          '<span class="cx-seg-done" style="width:'+pct(c.done)+'"></span>' +
          '<span class="cx-seg-rev2" style="width:'+pct(c.rev2)+'"></span>' +
          '<span class="cx-seg-rev" style="width:'+pct(c.rev)+'"></span>' +
          '<span class="cx-seg-prog" style="width:'+pct(c.prog)+'"></span>' +
        '</div>';
      head.querySelector(".cx-nat-title").textContent=g.title;
      var fracNode=head.querySelector(".cx-nat-frac");
      if(fracStr) fracNode.textContent=fracStr;
      else fracNode.hidden=true;
      var subEl=head.querySelector(".cx-nat-sub");
      if(g.sub) subEl.textContent=g.sub;
      else subEl.hidden=true;
      var metaEl=head.querySelector(".cx-nat-meta");
      if(metaText){
        metaEl.dataset.base=baseMeta;
        metaEl.textContent=metaText;
      } else {
        metaEl.hidden=true;
      }
      var ubar=head.querySelector(".cx-ubar");
      if(ubar) ubar.setAttribute("aria-label", "Section progress: "+(metaText || g.title));

      if(g.entries.length>0){
        var bulkDet=document.createElement("details");
        bulkDet.className="cx-bulk-det";
        bulkDet.innerHTML=
          '<summary>Bulk status &amp; skip controls ▾</summary>' +
          '<div class="cx-ubulk">' +
            '<span>Set All Entries</span>' +
            '<select class="cx-bulk-st" aria-label="Set every entry in this section">' +
              '<option value="__none">Choose status…</option>' +
              '<option value="">Not started</option>' +
              '<option value="prog">In progress</option>' +
              '<option value="rev">Done in Class</option>' +
              '<option value="rev2">Reviewed</option>' +
              '<option value="done">Mastered</option>' +
            '</select>' +
            '<button type="button" class="cx-bulk-sk">Skip All in Class</button>' +
          '</div>';
        head.appendChild(bulkDet);

        bulkDet.querySelector(".cx-bulk-st").addEventListener("change", function(ev){
          var val=ev.target.value;
          if(val==="__none") return;
          ev.target.value="__none";
          var prev=[];
          sec.querySelectorAll("select.status[data-st], select[id^='st-']").forEach(function(sel){
            if(sel.value!==val){
              prev.push({sel: sel, val: sel.value});
              sel.value=val;
              sel.dispatchEvent(new Event("change", {bubbles:true}));
            }
          });
          if(prev.length){
            showUndoToast("Updated "+prev.length+(prev.length===1?" entry":" entries")+" in "+g.title, function(){
              prev.forEach(function(item){
                item.sel.value=item.val;
                item.sel.dispatchEvent(new Event("change", {bubbles:true}));
              });
              setTimeout(refreshUnitBars, 20);
            });
          }
          setTimeout(refreshUnitBars, 20);
        });

        bindTap(bulkDet.querySelector(".cx-bulk-sk"), function(){
          var toggled=[];
          sec.querySelectorAll("button.skipbtn[data-sk], button[data-sk]").forEach(function(b){
            if(b.getAttribute("aria-pressed")!=="true"){
              toggled.push(b);
              b.click();
            }
          });
          if(toggled.length){
            showUndoToast("Marked "+toggled.length+(toggled.length===1?" entry":" entries")+" skipped in class", function(){
              toggled.forEach(function(b){ b.click(); });
              setTimeout(refreshUnitBars, 20);
            });
          }
          setTimeout(refreshUnitBars, 20);
        });
      }

      var body=document.createElement("div");
      body.className="cx-nat-body";

      var railWrap=document.createElement("div");
      railWrap.className="cx-rail-wrap";
      var prevBtn=document.createElement("button");
      prevBtn.type="button";
      prevBtn.className="cx-rail-nav prev";
      prevBtn.setAttribute("aria-label", "Scroll modules left");
      prevBtn.textContent="‹";
      var nextBtn=document.createElement("button");
      nextBtn.type="button";
      nextBtn.className="cx-rail-nav next";
      nextBtn.setAttribute("aria-label", "Scroll modules right");
      nextBtn.textContent="›";

      var rail=document.createElement("div");
      rail.className="cx-rail";
      rail.setAttribute("role", "list");
      rail.setAttribute("aria-label", g.title + " modules");

      var meter=document.createElement("div");
      meter.className="cx-rail-meter";
      meter.setAttribute("aria-hidden", "true");
      var meterTrack=document.createElement("div");
      meterTrack.className="cx-rail-track";
      var meterThumb=document.createElement("div");
      meterThumb.className="cx-rail-thumb";
      meterTrack.appendChild(meterThumb);
      var meterCount=document.createElement("span");
      meterCount.className="cx-rail-count";
      meter.appendChild(meterTrack);
      meter.appendChild(meterCount);

      var stage=document.createElement("div");
      stage.className="cx-stage";
      stage.hidden=(openEntries.length===0);

      var pool=document.createElement("div");
      pool.className="cx-pool";
      pool.setAttribute("aria-hidden", "true");

      var openSubIndex=-1;
      if(openEntries.length>0){
        var firstOpenId=getEntryId(openEntries[0]);
        openSubIndex=g.entries.findIndex(function(item){ return getEntryId(item)===firstOpenId; });
        var activeStatusKey=st[firstOpenId] || "";
        var activeMeta=extractEntryMeta(openEntries[0], tractPrefix, g.title);
        stage.style.setProperty("--cx-stage-tint", statusColorVar(activeStatusKey));

        var bar=document.createElement("div");
        bar.className="cx-stage-bar";
        var crumb=document.createElement("span");
        crumb.className="cx-stage-crumb";
        crumb.textContent=(activeMeta.ref ? activeMeta.ref + " — " : "") + activeMeta.la;

        var actions=document.createElement("div");
        actions.className="cx-stage-actions";

        var stepPrevBtn=document.createElement("button");
        stepPrevBtn.type="button";
        stepPrevBtn.className="cx-stage-step";
        stepPrevBtn.textContent="← Prev";
        stepPrevBtn.setAttribute("aria-label", "Previous sub-module in rail");
        stepPrevBtn.disabled=(openSubIndex <= 0);

        var stepNextBtn=document.createElement("button");
        stepNextBtn.type="button";
        stepNextBtn.className="cx-stage-step";
        stepNextBtn.textContent="Next →";
        stepNextBtn.setAttribute("aria-label", "Next sub-module in rail");
        stepNextBtn.disabled=(openSubIndex < 0 || openSubIndex >= g.entries.length - 1);

        var selectAdjacentSub=function(delta){
          if(openSubIndex < 0) return;
          var targetIdx=openSubIndex + delta;
          if(targetIdx < 0 || targetIdx >= g.entries.length) return;
          var targetArt=g.entries[targetIdx];
          var targetEid=getEntryId(targetArt);
          if(!targetEid) return;
          railScrollMap[g.id]=rail.scrollLeft;
          pendingAnchorSecId=g.id;
          pendingOpenSec=g.id;
          pendingOpenEntry=targetEid;
          var adjTile=rail.querySelector('.cx-tile[data-eid="'+targetEid+'"]');
          if(adjTile){
            var atr=adjTile.getBoundingClientRect(), br=body.getBoundingClientRect();
            pendingOpenOriginX=(atr.left - br.left) + atr.width/2;
          }
          if(isLogicaGroup && !unitOpenAttr){
            clickLogicaUnitAndSync(g.id, g.nativeToggleBtn);
          } else {
            var toggleIds=openEntries
              .map(function(a){ return getEntryId(a); })
              .filter(function(oid){ return oid && oid!==targetEid; });
            toggleIds.push(targetEid);
            atomicNativeToggle(toggleIds, entryById);
          }
        };

        bindTap(stepPrevBtn, function(){ selectAdjacentSub(-1); });
        bindTap(stepNextBtn, function(){ selectAdjacentSub(1); });

        var closeBtn=document.createElement("button");
        closeBtn.type="button";
        closeBtn.className="cx-stage-close";
        closeBtn.textContent="Close module ↑";
        var handleClose=function(){
          railScrollMap[g.id]=rail.scrollLeft;
          pendingAnchorSecId=g.id;
          var activeTile=rail.querySelector(".cx-tile.is-open");
          var ox=null;
          if(activeTile){
            var tr=activeTile.getBoundingClientRect(), br=body.getBoundingClientRect();
            ox=(tr.left - br.left) + tr.width/2;
          }
          var ids=openEntries.map(function(a){ return getEntryId(a); });
          animateStageUp(stage, ox, function(){
            pendingOpenEntry=null;
            atomicNativeToggle(ids, entryById);
          });
        };
        bindTap(closeBtn, handleClose);
        actions.appendChild(stepPrevBtn);
        actions.appendChild(stepNextBtn);
        actions.appendChild(closeBtn);
        bar.appendChild(crumb);
        bar.appendChild(actions);
        stage.appendChild(bar);
        openEntries.forEach(function(art){
          var nativeTtl=art.querySelector("button[data-open]");
          if(nativeTtl && !nativeTtl.__cxStageCloseWired){
            nativeTtl.__cxStageCloseWired=true;
            nativeTtl.addEventListener("click", function(ev){
              if(nativeToggling) return;
              ev.preventDefault();
              ev.stopImmediatePropagation();
              /* After this click ends: a button ignores click() while its own
                 click is still running, which is what closing does next. */
              setTimeout(handleClose, 0);
            });
          }
          stage.appendChild(art);
        });
      }
      closedEntries.forEach(function(art){ pool.appendChild(art); });

      if(g.entries.length>0){
        g.entries.forEach(function(art){
          var eid=getEntryId(art);
          var isOpen=openEntries.indexOf(art)>=0;
          var sKey=st[eid] || "";
          var isSkipped=!!sk[eid];
          var meta=extractEntryMeta(art, tractPrefix, g.title);

          var tile=document.createElement("button");
          tile.type="button";
          tile.className="cx-tile" + (sKey ? " st-"+sKey : "") + (isOpen ? " is-open" : "");
          tile.dataset.eid=eid;
          tile.setAttribute("role", "listitem");
          tile.setAttribute("aria-expanded", isOpen ? "true" : "false");
          tile.innerHTML=
            '<div class="cx-tile-top">' +
              '<span class="cx-tile-ref"></span>' +
              (meta.kind ? '<span class="cx-tile-kind"></span>' : '') +
            '</div>' +
            '<div class="cx-tile-body">' +
              '<span class="cx-tile-la" lang="la"></span>' +
              (meta.en ? '<span class="cx-tile-en"></span>' : '') +
            '</div>' +
            '<div class="cx-tile-foot">' +
              '<span class="cx-tile-st"><i class="cx-tile-dot" aria-hidden="true"></i><span class="cx-tile-st-lbl"></span></span>' +
              (isSkipped ? '<span class="cx-tile-sk">Skipped</span>' : '') +
              '<span class="cx-tile-chev" aria-hidden="true">▾</span>' +
            '</div>';

          tile.querySelector(".cx-tile-ref").textContent=meta.ref;
          if(meta.kind) tile.querySelector(".cx-tile-kind").textContent=meta.kind;
          tile.querySelector(".cx-tile-la").textContent=meta.la;
          if(meta.en) tile.querySelector(".cx-tile-en").textContent=meta.en;
          tile.querySelector(".cx-tile-st-lbl").textContent=STAT_LABELS[sKey] || "Not started";

          bindTap(tile, function(){
            railScrollMap[g.id]=rail.scrollLeft;
            pendingAnchorSecId=g.id;
            var tr=tile.getBoundingClientRect(), br=body.getBoundingClientRect();
            var ox=(tr.left - br.left) + tr.width/2;

            if(isOpen){
              animateStageUp(stage, ox, function(){
                pendingOpenEntry=null;
                atomicNativeToggle([eid], entryById);
              });
              return;
            }
            pendingOpenSec=g.id;
            pendingOpenEntry=eid;
            pendingOpenOriginX=ox;
            if(isLogicaGroup && !unitOpenAttr){
              clickLogicaUnitAndSync(g.id, g.nativeToggleBtn);
            } else {
              var toggleIds=openEntries
                .map(function(a){ return getEntryId(a); })
                .filter(function(oid){ return oid && oid!==eid; });
              toggleIds.push(eid);
              atomicNativeToggle(toggleIds, entryById);
            }
          });

          rail.appendChild(tile);
        });
      } else if(isLogicaGroup && g.nativeToggleBtn){
        var uTile=document.createElement("button");
        uTile.type="button";
        uTile.className="cx-tile";
        uTile.setAttribute("role", "listitem");
        uTile.setAttribute("aria-expanded", "false");
        uTile.innerHTML=
          '<div class="cx-tile-top"><span class="cx-tile-ref"></span></div>' +
          '<div class="cx-tile-body"><span class="cx-tile-la" lang="la"></span><span class="cx-tile-en">Tap to load sub-modules in rail</span></div>' +
          '<div class="cx-tile-foot"><span class="cx-tile-st"><i class="cx-tile-dot" aria-hidden="true"></i><span>Load Sub-Modules</span></span><span class="cx-tile-chev" aria-hidden="true">▸</span></div>';
        uTile.querySelector(".cx-tile-ref").textContent=g.sub || "Logica Article";
        uTile.querySelector(".cx-tile-la").textContent=g.title;
        var activateUnitRail=function(){
          railScrollMap[g.id]=rail.scrollLeft;
          pendingAnchorSecId=g.id;
          var tr=uTile.getBoundingClientRect(), br=body.getBoundingClientRect();
          pendingOpenSec=g.id;
          pendingOpenOriginX=(tr.left - br.left) + tr.width/2;
          pendingAutoSelectFirstSub=true;
          clickLogicaUnitAndSync(g.id, g.nativeToggleBtn);
        };
        if(pendingOpenSec===g.id && !unitOpenAttr){
          followUpUnitSecId=g.id;
          followUpUnitToggleBtn=g.nativeToggleBtn;
          pendingAutoSelectFirstSub=true;
        }
        bindTap(uTile, activateUnitRail);
        rail.appendChild(uTile);
      }

      if(isLogicaGroup && g.nativeUnitEl){
        pool.appendChild(g.nativeUnitEl);
      }

      var tileCountForMeter=g.entries.length || (isLogicaGroup && g.nativeToggleBtn ? 1 : 0);
      var meterFrame=0;
      rail.addEventListener("scroll", function(){
        if(restoringRails) return;
        railScrollMap[g.id]=rail.scrollLeft;
        if(meterFrame) return;   /* at most one meter update per frame */
        meterFrame=requestAnimationFrame(function(){
          meterFrame=0;
          updateRailMeter(rail, meterThumb, meterCount, tileCountForMeter);
        });
      }, { passive: true });
      bindTap(prevBtn, function(){
        rail.scrollBy({ left: -Math.max(260, rail.clientWidth * 0.72), behavior: (isReducedMotion() || isCoarsePointer()) ? "auto" : "smooth" });
      });
      bindTap(nextBtn, function(){
        rail.scrollBy({ left: Math.max(260, rail.clientWidth * 0.72), behavior: (isReducedMotion() || isCoarsePointer()) ? "auto" : "smooth" });
      });

      railWrap.appendChild(prevBtn);
      railWrap.appendChild(rail);
      railWrap.appendChild(nextBtn);

      body.appendChild(railWrap);
      body.appendChild(meter);
      body.appendChild(stage);
      body.appendChild(pool);

      sec.appendChild(head);
      sec.appendChild(body);
      frag.appendChild(sec);

      railsToMeasure.push({
        id: g.id,
        rail: rail,
        wrap: railWrap,
        thumb: meterThumb,
        countEl: meterCount,
        total: tileCountForMeter
      });
      if(pendingAnchorSecId===g.id){
        secToPinTop=sec;
      }
      if(pendingOpenSec===g.id && openEntries.length>0){
        stageToAnimate=stage;
        animateOrigin=pendingOpenOriginX;
      }
    });

    list.innerHTML="";
    list.appendChild(frag);

    if(followUpUnitSecId){
      var fSecId=followUpUnitSecId, fBtn=followUpUnitToggleBtn;
      followUpUnitSecId=null;
      followUpUnitToggleBtn=null;
      clickLogicaUnitAndSync(fSecId, fBtn);
      return;
    }

    /* Restore, then measure, then write: one layout for all rails. Measuring
       inside the loop forced a full-page layout per rail (about 75 per tap). */
    restoringRails=true;
    railsToMeasure.forEach(function(item){
      if(typeof railScrollMap[item.id]==="number") item.rail.scrollLeft=railScrollMap[item.id];
    });
    var railMetrics=railsToMeasure.map(function(item){
      return { sw:item.rail.scrollWidth, cw:item.rail.clientWidth, sl:item.rail.scrollLeft };
    });
    railsToMeasure.forEach(function(item, i){
      var m=railMetrics[i];
      if(m.sw > m.cw + 6) item.wrap.classList.add("has-overflow");
      updateRailMeter(item.rail, item.thumb, item.countEl, item.total, m);
    });
    requestAnimationFrame(function(){ restoringRails=false; });

    if(secToPinTop){
      pinBigTileTop(secToPinTop);
    }
    if(stageToAnimate){
      animateStageDown(stageToAnimate, animateOrigin, function(){
        if(secToPinTop) pinBigTileTop(secToPinTop);
      });
    }
    pendingOpenSec=null;
    pendingOpenEntry=null;
    pendingOpenOriginX=null;
    pendingAnchorSecId=null;
  }

  function refreshUnitBars(){
    if(!isRailTracker()) return;
    var saved=readSavedState() || {};
    var root=(!isNat() && saved.s) ? saved.s : saved;
    var st=root.st || {}, sk=root.sk || {};
    document.querySelectorAll("#list > .cx-nat-sec").forEach(function(sec){
      var entries=sec.querySelectorAll("article.entry, .k-entry");
      if(!entries.length) return;
      var c={rev:0, rev2:0, done:0, prog:0, sk:0};
      var openStKey=null;
      entries.forEach(function(art){
        var id=getEntryId(art);
        var s=st[id] || "";
        if(s==="rev" || s==="class") c.rev++;
        else if(s==="rev2") c.rev2++;
        else if(s==="done") c.done++;
        else if(s==="prog") c.prog++;
        if(sk[id]) c.sk++;
        if((art.classList.contains("open") || sec.classList.contains("has-open")) && openStKey===null) openStKey=s;

        var tile=sec.querySelector('.cx-tile[data-eid="'+id+'"]');
        if(tile){
          tile.classList.remove("st-prog","st-rev","st-class","st-rev2","st-done");
          if(s) tile.classList.add("st-"+s);
          var lbl=tile.querySelector(".cx-tile-st-lbl");
          if(lbl) setText(lbl, STAT_LABELS[s] || "Not started");
          var skBadge=tile.querySelector(".cx-tile-sk");
          if(sk[id] && !skBadge){
            skBadge=document.createElement("span");
            skBadge.className="cx-tile-sk";
            skBadge.textContent="Skipped";
            var chev=tile.querySelector(".cx-tile-chev");
            if(chev) chev.insertAdjacentElement("beforebegin", skBadge);
          } else if(!sk[id] && skBadge){
            skBadge.remove();
          }
        }
      });

      var stage=sec.querySelector(".cx-stage");
      if(stage && openStKey!==null){
        stage.style.setProperty("--cx-stage-tint", statusColorVar(openStKey));
      }

      var tot=entries.length || 1;
      var pct=function(n){ return (100*n/tot).toFixed(2)+"%"; };
      var sd=sec.querySelector(".cx-seg-done"); if(sd) sd.style.width=pct(c.done);
      var sr2=sec.querySelector(".cx-seg-rev2"); if(sr2) sr2.style.width=pct(c.rev2);
      var sr=sec.querySelector(".cx-seg-rev"); if(sr) sr.style.width=pct(c.rev);
      var sp=sec.querySelector(".cx-seg-prog"); if(sp) sp.style.width=pct(c.prog);
      var doneTotal=c.rev + c.rev2 + c.done;
      var frac=sec.querySelector(".cx-nat-frac");
      if(frac && !frac.hidden){
        setText(frac, doneTotal+"/"+entries.length);
        frac.className="cx-nat-frac" + (doneTotal>=entries.length && entries.length ? " all" : doneTotal>0 ? " has" : "");
      }
      var meta=sec.querySelector(".cx-nat-meta");
      var ubar=sec.querySelector(".cx-ubar");
      if(meta && !meta.hidden){
        var base=meta.dataset.base || "";
        var cntStr=formatSecCounts(c);
        var full=[base, cntStr].filter(Boolean).join(" · ");
        setText(meta, full);
        if(ubar) ubar.setAttribute("aria-label", "Section progress: "+full);
      }
    });
  }

  function runAll(){
    if(busy) return;
    busy=true;
    try{
      transformNatList();
      patchAllSelects();
      patchLabelsAndLegend();
      refreshUnitBars();
      broadcastInProgressInfo();
    } finally {
      if(listObserver){ try{ listObserver.takeRecords(); }catch(e){} }
      busy=false;
    }
  }

  document.addEventListener("change", function(ev){
    var t=ev.target;
    if(!t || t.tagName!=="SELECT") return;
    if((t.dataset && t.dataset.st) || (t.id && t.id.indexOf("st-")===0)){
      var art=t.closest && t.closest(".entry, .k-entry");
      if(art){
        var isR2=(t.value==="rev2");
        art.classList.toggle("s-b-rev2", isR2);
        art.classList.toggle("cx-entry-rev2", isR2);
      }
      setTimeout(runAll, 40);
    }
  }, false);

  document.addEventListener("click", function(ev){
    var b=ev.target && ev.target.closest ? ev.target.closest("button[data-sk]") : null;
    if(b) setTimeout(runAll, 30);
  }, false);

  document.addEventListener("keydown", function(ev){
    if(!isRailTracker() || ev.key!=="Escape") return;
    var activeTag=(ev.target && ev.target.tagName) || "";
    if(activeTag==="INPUT" || activeTag==="TEXTAREA" || activeTag==="SELECT") return;
    var openCloseBtn=document.querySelector("#list .cx-stage:not([hidden]) .cx-stage-close");
    if(openCloseBtn) openCloseBtn.click();
  });

  window.addEventListener("message", function(ev){
    var m=ev && ev.data;
    if(!m || m.__cursus!==1) return;
    if(m.op==="jump-in-progress"){
      jumpToLatestInProgress();
    } else if(m.op==="query-in-progress"){
      broadcastInProgressInfo();
    }
  });

  function init(){
    addCSS();
    if(isRailTracker()) document.documentElement.classList.add("cx-nat-rail-on");
    runAll();
    setTimeout(runAll, 150);
    setTimeout(runAll, 600);
    window.addEventListener("load", runAll);
    if(typeof MutationObserver!=="undefined"){
      var target=document.getElementById("list") || document.getElementById("v-track") || document.querySelector("main") || document.body;
      var moT=null;
      listObserver=new MutationObserver(function(){
        if(busy) return;
        if(isRailTracker() && document.querySelector("#list > h2, #list > section.k-unit")){
          if(moT){ clearTimeout(moT); moT=null; }
          runAll();
          return;
        }
        if(moT) return;
        moT=setTimeout(function(){ moT=null; runAll(); }, 30);
      });
      listObserver.observe(target, {childList:true, subtree:true});
    }
    window.addEventListener("resize", function(){
      if(!isRailTracker()) return;
      document.querySelectorAll(".cx-nat-sec").forEach(function(sec){
        var wrap=sec.querySelector(".cx-rail-wrap");
        var r=sec.querySelector(".cx-rail");
        var thumb=sec.querySelector(".cx-rail-thumb");
        var countEl=sec.querySelector(".cx-rail-count");
        var nTiles=sec.querySelectorAll(".cx-tile").length;
        if(r && wrap) wrap.classList.toggle("has-overflow", r.scrollWidth > r.clientWidth + 6);
        if(r) updateRailMeter(r, thumb, countEl, nTiles);
      });
    }, { passive: true });
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
