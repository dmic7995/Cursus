/* Cursus class-progress UI alignment (Logica & Philosophia Naturalis):
   1. Re-labels status "rev" from "Reviewed" -> "Done in Class" (preserving all
      existing progress, dates, and history) and adds a new "Reviewed" option
      ("rev2") styled in distinct forest green (--rev2).
   2. Natural Philosophy (#list inside #v-track):
      - Renders each major heading (e.g., "An mundus sit ens contingens / Tract. I, Q. I, Art. 2...")
        in a clean vertical scroll-down list with a progress counter, 4px segmented bar,
        and collapsible bulk controls (with inline Undo toast).
      - Directly beneath each major heading, mounts a horizontal swipe/scroll rail of
        Liquid-Glass rectangular tiles detailing the Tract/Question, Article, Number,
        Pages, Kind badge, Latin & English section title, and status.
      - Tapping/clicking any tile elegantly opens the exact native entry module downward
        below the rail (pushing the rest of the list down smoothly via WAAPI) with all
        original 2-column reading room content, status/skip controls, notes, and dependency
        links intact. Tapping again (or pressing Escape / Close) rolls it smoothly back up.
   3. Apple HIG & Impeccable craft pass: 44px coarse-pointer hit targets, :focus-visible
      rings, prefers-reduced-motion & prefers-reduced-transparency guards, scoped
      MutationObserver, and Liquid-Glass variable integration.
   Only touches the main class progress; leaves Study Guide and all other tabs intact. */
(function(){
  "use strict";
  if(window.__cursusProgressUI) return;
  window.__cursusProgressUI=true;

  var isNat=!!(document.getElementById("tab-select") || document.getElementById("ft")) && !document.getElementById("k-tab-select");
  var busy=false;
  var undoTimer=null;
  var railScrollMap={};
  var pendingOpenSec=null;
  var pendingOpenEntry=null;
  var activeStageAnims=new WeakMap();

  var STAT_LABELS={
    "": "Not started",
    "prog": "In progress",
    "rev": "Done in Class",
    "rev2": "Reviewed",
    "done": "Mastered"
  };

  function isReducedMotion(){
    var m=document.documentElement && document.documentElement.getAttribute("data-motion");
    if(m==="reduced") return true;
    if(m==="full") return false;
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function readSavedState(){
    var key=isNat ? "hugon-natphil-v1" : "hugon-logica-merged-v1";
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

      /* Green styling for the "Reviewed" (rev2) option in both trackers */
      ".entry.s-b-rev2,.cx-entry-rev2{border-left:5px solid var(--rev2)!important}" +
      ".log button.s-rev2{background-color:var(--rev2)!important}" +
      ".cx-legend-rev2{display:inline-flex;align-items:center;gap:4px}" +
      ".cx-legend-rev2 i{display:inline-block;width:12px;height:12px;border-radius:2px;background:var(--rev2);border:1px solid var(--line)}" +

      /* ---------- Natural Philosophy: Major Heading List + Horizontal Swipe Rail + Downward Stage ---------- */
      ".cx-nat-sec{margin:18px 0 26px;position:relative}" +
      ".cx-nat-head{" +
        "display:flex;flex-direction:column;gap:6px;" +
        "padding:12px 16px 11px;margin-bottom:10px;" +
        "background-color:var(--lg-surface-float,var(--panel));" +
        "background-image:linear-gradient(164deg,var(--lg-top-sheen,rgba(255,253,248,.22)) 0%,transparent 52%);" +
        "backdrop-filter:blur(var(--lg-blur,14px)) saturate(145%);" +
        "-webkit-backdrop-filter:blur(var(--lg-blur,14px)) saturate(145%);" +
        "border:1px solid color-mix(in srgb,var(--rubric-soft,#cb847d) 55%,var(--line,#d9cbae));" +
        "border-radius:9px;" +
        "box-shadow:inset 0 1px 0 var(--lg-rim-top,rgba(255,254,250,.5)),0 6px 20px -8px var(--lg-shadow,rgba(0,0,0,.22));" +
      "}" +
      ".cx-nat-htop{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap}" +
      ".cx-nat-title{font-family:var(--serif);font-size:clamp(1.24rem,1.05rem + .55vw,1.58rem);font-weight:600;line-height:1.2;color:var(--rubric);margin:0}" +
      ".cx-nat-hright{display:inline-flex;align-items:center;gap:10px;flex:none}" +
      ".cx-nat-frac{font-family:var(--sans);font-size:.8rem;font-weight:600;font-variant-numeric:tabular-nums;color:var(--mute)}" +
      ".cx-nat-frac.has{color:var(--water)}" +
      ".cx-nat-frac.all{color:var(--master)}" +
      ".cx-nat-sub{font-family:var(--sans);font-size:max(12px,.86rem);color:var(--mute);line-height:1.4;margin:0}" +
      ".cx-nat-meta{font-family:var(--sans);font-size:max(11.5px,.76rem);color:var(--mute);line-height:1.35}" +
      ".cx-ubar{height:4px;border-radius:2px;background:var(--line);overflow:hidden;display:flex;width:100%;margin-top:2px}" +
      ".cx-ubar span{display:block;height:100%;transition:width .25s ease}" +
      ".cx-seg-done{background:var(--master)}" +
      ".cx-seg-rev2{background:var(--rev2)}" +
      ".cx-seg-rev{background:var(--water)}" +
      ".cx-seg-prog{background:var(--oil)}" +

      /* Collapsible Bulk Controls tucked cleanly into major heading */
      ".cx-bulk-det{margin-top:2px}" +
      ".cx-bulk-det summary{cursor:pointer;list-style:none;display:inline-flex;align-items:center;gap:5px;font-family:var(--sans);font-size:12px;font-weight:500;color:var(--mute);padding:2px 0;user-select:none}" +
      ".cx-bulk-det summary::-webkit-details-marker{display:none}" +
      "@media (hover:hover){.cx-bulk-det summary:hover{color:var(--rubric)}}" +
      ".cx-bulk-det summary:focus-visible{outline:2px solid var(--rubric);outline-offset:2px;border-radius:3px}" +
      ".cx-ubulk{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0 2px;font-family:var(--sans);font-size:.82rem;color:var(--mute)}" +
      ".cx-ubulk select{min-height:32px;padding:4px 8px;border:1px solid var(--line);border-radius:4px;background:var(--bg);color:var(--ink);font-size:.82rem}" +
      ".cx-ubulk button{min-height:32px;padding:4px 11px;border:1px solid var(--line);border-radius:4px;background:var(--tint);color:var(--ink);font-size:.82rem;cursor:pointer}" +
      "@media (hover:hover){.cx-ubulk button:hover{border-color:var(--rubric);color:var(--rubric);background:var(--rubric-bg)}}" +

      /* Horizontal Scroll / Swipe Rail */
      ".cx-rail-wrap{position:relative}" +
      ".cx-rail{" +
        "display:flex;flex-direction:row;align-items:stretch;gap:12px;" +
        "overflow-x:auto;overflow-y:visible;" +
        "scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;" +
        "padding:4px 2px 12px;margin:0;" +
        "scrollbar-width:thin;scrollbar-color:var(--rubric-soft) transparent;" +
      "}" +
      ".cx-rail::-webkit-scrollbar{height:6px}" +
      ".cx-rail::-webkit-scrollbar-track{background:transparent}" +
      ".cx-rail::-webkit-scrollbar-thumb{background:color-mix(in srgb,var(--rubric-soft,#cb847d) 65%,transparent);border-radius:999px}" +

      /* Desktop subtle horizontal scroll arrows on rail edges */
      ".cx-rail-nav{" +
        "position:absolute;top:50%;transform:translateY(-58%);z-index:4;" +
        "width:32px;height:32px;border-radius:50%;border:1px solid var(--rubric-soft);" +
        "background:var(--lg-surface-float,var(--panel));color:var(--rubric);" +
        "backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);" +
        "box-shadow:0 4px 12px rgba(0,0,0,.22);cursor:pointer;" +
        "display:none;align-items:center;justify-content:center;font-size:16px;line-height:1;padding:0;" +
        "transition:opacity .18s ease,background-color .16s ease,border-color .16s ease;" +
      "}" +
      ".cx-rail-nav.prev{left:-10px}" +
      ".cx-rail-nav.next{right:-10px}" +
      "@media (hover:hover) and (pointer:fine){" +
        ".cx-rail-wrap.has-overflow .cx-rail-nav{display:inline-flex;opacity:.85}" +
        ".cx-rail-nav:hover{opacity:1;background:var(--rubric);color:#fbf7ed;border-color:var(--rubric)}" +
      "}" +
      ".cx-rail-nav:focus-visible{display:inline-flex;outline:2px solid var(--rubric);outline-offset:2px}" +

      /* Individual Horizontal Module Tile (Rectangle/Square) */
      ".cx-tile{" +
        "position:relative;flex:0 0 clamp(228px,24vw,292px);min-height:126px;" +
        "scroll-snap-align:start;text-align:left;cursor:pointer;" +
        "display:flex;flex-direction:column;justify-content:space-between;gap:8px;" +
        "padding:12px 14px 11px;" +
        "background-color:var(--lg-surface,var(--panel));" +
        "background-image:linear-gradient(162deg,var(--lg-top-sheen,rgba(255,253,248,.28)) 0%,transparent 44%,var(--lg-bot-tint,transparent) 100%);" +
        "backdrop-filter:blur(var(--lg-blur,14px)) saturate(148%);" +
        "-webkit-backdrop-filter:blur(var(--lg-blur,14px)) saturate(148%);" +
        "border:1px solid color-mix(in srgb,var(--rubric-soft,#cb847d) 50%,var(--line,#d9cbae));" +
        "border-top:3px solid var(--line);" +
        "border-radius:8px;color:var(--ink);" +
        "box-shadow:inset 0 1px 0 var(--lg-rim-top,rgba(255,254,250,.5)),0 6px 18px -8px var(--lg-shadow,rgba(0,0,0,.22));" +
        "transition:transform 160ms cubic-bezier(.23,1,.32,1),border-color 180ms ease,box-shadow 180ms ease,background-color 180ms ease;" +
        "-webkit-tap-highlight-color:transparent;" +
      "}" +
      "@media (hover:hover) and (pointer:fine){" +
        ".cx-tile:hover{transform:translateY(-2px);border-color:var(--rubric);box-shadow:inset 0 1px 0 var(--lg-rim-top,rgba(255,254,250,.6)),0 12px 26px -8px var(--lg-shadow-hover,rgba(0,0,0,.32))}" +
      "}" +
      ".cx-tile:focus-visible{outline:2px solid var(--rubric);outline-offset:2px}" +
      ".cx-tile.is-open{" +
        "border-color:var(--rubric)!important;" +
        "background-color:color-mix(in srgb,var(--lg-surface,var(--panel)) 84%,var(--rubric-bg,rgba(161,26,30,.12)) 16%);" +
        "box-shadow:inset 0 1px 0 var(--lg-rim-top,rgba(255,254,250,.7)),0 0 0 1px var(--rubric),0 12px 26px -8px var(--lg-shadow-hover,rgba(0,0,0,.32));" +
      "}" +
      /* Subtle downward pointer triangle under the active tile */
      ".cx-tile.is-open::after{" +
        "content:\"\";position:absolute;left:50%;bottom:-7px;width:12px;height:12px;" +
        "background:var(--rubric);transform:translateX(-50%) rotate(45deg);border-radius:1px;pointer-events:none;" +
      "}" +

      /* Tile status top-bar colors */
      ".cx-tile.st-prog{border-top-color:var(--oil)}" +
      ".cx-tile.st-rev{border-top-color:var(--water)}" +
      ".cx-tile.st-rev2{border-top-color:var(--rev2)}" +
      ".cx-tile.st-done{border-top-color:var(--master)}" +

      ".cx-tile-top{display:flex;align-items:flex-start;justify-content:space-between;gap:6px}" +
      ".cx-tile-ref{font-family:var(--sans);font-size:11.5px;font-weight:600;color:var(--rubric);line-height:1.3;letter-spacing:.01em}" +
      ".cx-tile-kind{flex:none;font-family:var(--sans);font-size:10.5px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;padding:2px 6px;border-radius:999px;background:var(--tint);color:var(--mute);border:1px solid var(--line)}" +
      ".cx-tile-body{display:flex;flex-direction:column;gap:3px;min-width:0}" +
      ".cx-tile-la{font-family:var(--serif);font-size:1.05rem;font-weight:600;line-height:1.22;color:var(--ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}" +
      ".cx-tile-en{font-family:var(--sans);font-size:12px;line-height:1.35;color:var(--mute);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}" +
      ".cx-tile-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:auto;padding-top:6px;border-top:1px solid color-mix(in srgb,var(--line,#d9cbae) 65%,transparent);font-family:var(--sans);font-size:11px;color:var(--mute)}" +
      ".cx-tile-st{display:inline-flex;align-items:center;gap:5px;font-weight:500}" +
      ".cx-tile-dot{width:7px;height:7px;border-radius:50%;background:var(--line);flex:none}" +
      ".cx-tile.st-prog .cx-tile-dot{background:var(--oil)}" +
      ".cx-tile.st-rev .cx-tile-dot{background:var(--water)}" +
      ".cx-tile.st-rev2 .cx-tile-dot{background:var(--rev2)}" +
      ".cx-tile.st-done .cx-tile-dot{background:var(--master)}" +
      ".cx-tile-sk{font-size:10.5px;padding:1px 5px;border-radius:3px;border:1px dashed var(--line);color:var(--mute)}" +
      ".cx-tile-chev{font-size:11px;color:var(--rubric);opacity:.85;transition:transform 180ms ease}" +
      ".cx-tile.is-open .cx-tile-chev{transform:rotate(180deg)}" +

      /* Downward-Opening Module Stage (pushes rest of list down elegantly) */
      ".cx-stage{margin-top:6px;overflow:visible}" +
      ".cx-stage[hidden]{display:none!important}" +
      ".cx-stage .entry{" +
        "margin:0 0 10px!important;" +
        "border:1.5px solid var(--rubric)!important;" +
        "border-radius:9px!important;" +
        "box-shadow:inset 0 1px 0 var(--lg-rim-top,rgba(255,254,250,.5)),0 14px 32px -10px var(--lg-shadow-hover,rgba(0,0,0,.35))!important;" +
      "}" +
      ".cx-stage-bar{display:flex;align-items:center;justify-content:flex-end;margin:0 0 6px}" +
      ".cx-stage-close{" +
        "appearance:none;min-height:30px;padding:4px 11px;border-radius:999px;" +
        "border:1px solid var(--rubric-soft);background:var(--lg-surface-float,var(--panel));" +
        "color:var(--rubric);font-family:var(--sans);font-size:12px;font-weight:600;cursor:pointer;" +
        "backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);" +
      "}" +
      "@media (hover:hover){.cx-stage-close:hover{background:var(--rubric);color:#fbf7ed;border-color:var(--rubric)}}" +
      ".cx-stage-close:focus-visible{outline:2px solid var(--rubric);outline-offset:2px}" +
      ".cx-pool{display:none!important}" +

      "@media (pointer:coarse){" +
        ".cx-tile{flex:0 0 clamp(236px,74vw,300px)}" +
        ".cx-ubulk select,.cx-ubulk button,.cx-stage-close{min-height:44px;font-size:15px;padding:8px 14px;touch-action:manipulation}" +
      "}" +

      /* Inline Undo toast for reversible bulk status/skip actions */
      "#cx-undo-toast{position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9980;display:inline-flex;align-items:center;gap:12px;padding:10px 14px;background:var(--panel);color:var(--ink);border:1.5px solid var(--rubric);border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,.22);font-family:var(--sans);font-size:.86rem;max-width:calc(100vw - 28px)}" +
      "#cx-undo-toast[hidden]{display:none}" +
      ".cx-undo-btn{min-height:30px;padding:4px 10px;border:1px solid var(--rubric);border-radius:3px;background:var(--rubric);color:#fbf7ed;font-family:var(--sans);font-size:.82rem;font-weight:600;cursor:pointer}" +
      ".cx-undo-btn:focus-visible{outline:2px solid var(--rubric);outline-offset:2px}" +
      "@media (pointer:coarse){.cx-undo-btn{min-height:44px;padding:8px 14px}}" +
      "@media (prefers-reduced-transparency:reduce){" +
        ".cx-nat-head,.cx-tile,.cx-rail-nav,.cx-stage-close{background-color:var(--panel)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}" +
      "}" +
      "@media (prefers-reduced-motion:reduce){" +
        ".cx-ubar span,.cx-tile,.cx-tile-chev,.cx-rail-nav{transition:none!important}" +
      "}";
    (document.head||document.documentElement).appendChild(s);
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
    var btn=document.createElement("button");
    btn.type="button";
    btn.className="cx-undo-btn";
    btn.textContent="Undo";
    btn.addEventListener("click", function(){
      if(undoTimer){ clearTimeout(undoTimer); undoTimer=null; }
      toast.hidden=true;
      restoreFn();
    });
    toast.appendChild(msg);
    toast.appendChild(btn);
    toast.hidden=false;
    if(undoTimer) clearTimeout(undoTimer);
    undoTimer=setTimeout(function(){
      toast.hidden=true;
      undoTimer=null;
    }, 6500);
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
    var st=(readSavedState()||{}).st || {};
    var sels=document.querySelectorAll("select");
    for(var i=0;i<sels.length;i++) patchSelect(sels[i], st);
  }

  /* Update legend & visible "reviewed" text labels to reflect "Done in Class" + "Reviewed" */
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
      var saved=readSavedState();
      var st=(saved && saved.st) || {};
      var r2=0;
      Object.keys(st).forEach(function(k){ if(st[k]==="rev2") r2++; });
      var txt=cnt.textContent.replace(/reviewed or mastered/i, "done in class or mastered");
      if(r2>0 && txt.indexOf("reviewed")<0) txt=txt.replace(/done in class or mastered/i, "done in class or mastered, "+r2+" reviewed");
      if(cnt.textContent!==txt) cnt.textContent=txt;
    }
    if(!isNat){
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

  /* 2. Natural Philosophy: Extract tile metadata from native <article class="entry"> */
  function extractTractPrefix(secSub){
    var m=/^(Prolegomena|Tract\.[^,.;]+(?:,\s*Q\.[^,.;]+)?)/i.exec(secSub || "");
    return m ? m[1].trim() : "";
  }

  function extractEntryMeta(art, tractPrefix){
    var ttl=art.querySelector(".ttl");
    var ref="", kind="", la="", en="";
    if(ttl){
      var kindEl=ttl.querySelector(".kind, .ktag, .badge, .tag, em");
      if(kindEl) kind=(kindEl.textContent || "").trim();

      var refEl=ttl.querySelector(".ref, .er, .meta, .eref");
      if(refEl){
        var rc=refEl.cloneNode(true);
        rc.querySelectorAll(".kind, .ktag, .badge, .tag, em").forEach(function(n){ n.remove(); });
        ref=(rc.textContent || "").trim();
      }

      var laEl=ttl.querySelector('[lang="la"], .la, .ela, strong, b');
      if(laEl) la=(laEl.textContent || "").trim();

      var enEl=ttl.querySelector(".en, .een, .sub, small");
      if(enEl && enEl!==refEl && enEl!==laEl) en=(enEl.textContent || "").trim();

      /* Fallback: read direct block/inline children in order if custom class names differ */
      if(!ref || !la){
        var lines=[];
        for(var i=0;i<ttl.children.length;i++){
          var ch=ttl.children[i];
          var txt=(ch.textContent || "").trim();
          if(txt) lines.push({el: ch, txt: txt});
        }
        if(!ref && lines.length>=1){
          var c0=lines[0].el.cloneNode(true);
          var k0=c0.querySelector(".kind, .ktag, .badge, .tag, span:last-child");
          if(k0 && !kind && c0.children.length>0){
            var kt=(k0.textContent || "").trim();
            if(kt.length<=16){ kind=kt; k0.remove(); }
          }
          ref=(c0.textContent || "").trim();
        }
        if(!la && lines.length>=2) la=lines[1].txt;
        if(!en && lines.length>=3) en=lines[2].txt;
      }
    }
    var fullRef=ref;
    if(tractPrefix && fullRef && fullRef.toLowerCase().indexOf(tractPrefix.toLowerCase().slice(0, 6))<0){
      fullRef=tractPrefix + " · " + fullRef;
    } else if(!fullRef){
      fullRef=tractPrefix || (art.id || "").replace(/^e-/, "");
    }
    return { ref: fullRef, kind: kind, la: la || (art.id || "").replace(/^e-/, ""), en: en };
  }

  function animateStageDown(stageEl){
    if(!stageEl || isReducedMotion() || typeof stageEl.animate!=="function") return;
    var prev=activeStageAnims.get(stageEl);
    if(prev){ try{ prev.cancel(); }catch(e){} }
    var fullH=stageEl.scrollHeight;
    if(fullH<=0) return;
    var prevOv=stageEl.style.overflow;
    stageEl.style.overflow="hidden";
    var dur=Math.max(220, Math.min(340, Math.round(200 + fullH * 0.14)));
    var anim=stageEl.animate([
      { height: "0px", opacity: 0, transform: "translate3d(0,-8px,0)" },
      { height: fullH + "px", opacity: 1, transform: "translate3d(0,0,0)" }
    ], { duration: dur, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
    activeStageAnims.set(stageEl, anim);
    var done=function(){
      stageEl.style.overflow=prevOv;
      if(activeStageAnims.get(stageEl)===anim) activeStageAnims.delete(stageEl);
    };
    anim.onfinish=done;
    anim.oncancel=done;
  }

  function animateStageUp(stageEl, onDone){
    if(!stageEl || isReducedMotion() || typeof stageEl.animate!=="function"){
      onDone();
      return;
    }
    var prev=activeStageAnims.get(stageEl);
    if(prev){ try{ prev.cancel(); }catch(e){} }
    var h=stageEl.offsetHeight;
    if(h<=0){ onDone(); return; }
    stageEl.style.overflow="hidden";
    var finished=false;
    var finishOnce=function(){
      if(finished) return;
      finished=true;
      stageEl.style.overflow="";
      onDone();
    };
    var anim=stageEl.animate([
      { height: h + "px", opacity: 1, transform: "translate3d(0,0,0)" },
      { height: "0px", opacity: 0, transform: "translate3d(0,-6px,0)" }
    ], { duration: 210, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "forwards" });
    activeStageAnims.set(stageEl, anim);
    anim.onfinish=finishOnce;
    anim.oncancel=finishOnce;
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

  function triggerNativeOpenToggle(entryId){
    var art=document.getElementById("e-"+entryId);
    if(!art) return false;
    var btn=art.querySelector("[data-open]");
    if(btn){
      btn.click();
      return true;
    }
    return false;
  }

  function transformNatList(){
    if(!isNat) return;
    var list=document.getElementById("list");
    if(!list) return;
    if(list.querySelector(":scope > .cx-nat-sec")) return;
    var firstH2=list.querySelector(":scope > h2");
    if(!firstH2) return;

    var saved=readSavedState() || {};
    var st=saved.st || {}, sk=saved.sk || {};
    var groups=[], cur=null;
    var kids=Array.prototype.slice.call(list.children);
    for(var i=0;i<kids.length;i++){
      var ch=kids[i];
      if(ch.tagName==="H2"){
        var sm=ch.querySelector("small");
        var sub=sm ? sm.textContent.trim() : "";
        var fracEl=ch.querySelector(".sec-frac");
        var fracTxt=fracEl ? fracEl.textContent.trim() : "";
        var fracCls=fracEl ? fracEl.className : "sec-frac";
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
          fracCls: fracCls,
          entries: []
        };
        groups.push(cur);
      } else if(cur && ch.classList.contains("entry")){
        cur.entries.push(ch);
      }
    }
    if(!groups.length) return;

    var frag=document.createDocumentFragment();
    var railsToMeasure=[];
    var stageToAnimate=null;
    var tileToReveal=null;

    groups.forEach(function(g){
      var c={rev:0, rev2:0, done:0, prog:0, sk:0};
      var openEntries=[];
      var closedEntries=[];

      g.entries.forEach(function(art){
        var id=(art.id||"").replace(/^e-/,"");
        var s=st[id] || "";
        if(s==="rev") c.rev++;
        else if(s==="rev2") c.rev2++;
        else if(s==="done") c.done++;
        else if(s==="prog") c.prog++;
        if(sk[id]) c.sk++;
        if(art.classList.contains("open")) openEntries.push(art);
        else closedEntries.push(art);
      });

      var tot=g.entries.length || 1;
      var pct=function(n){ return (100*n/tot).toFixed(2)+"%"; };
      var doneTotal=c.rev + c.rev2 + c.done;
      var fracStr=g.fracTxt || (doneTotal + "/" + g.entries.length);
      var fracClass="cx-nat-frac" + (doneTotal>=g.entries.length && g.entries.length ? " all" : doneTotal>0 ? " has" : "");
      var baseMeta=g.entries.length + (g.entries.length===1 ? " module" : " modules");
      var cntStr=formatSecCounts(c);
      var metaText=cntStr ? (baseMeta + " · " + cntStr) : baseMeta;
      var tractPrefix=extractTractPrefix(g.sub);

      var sec=document.createElement("section");
      sec.className="cx-nat-sec";
      sec.id=g.id;
      sec.dataset.sec=g.id;

      /* Major Heading Header (replicates image_ec7d6a.png + progress bar + compact bulk controls) */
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
      head.querySelector(".cx-nat-frac").textContent=fracStr;
      var subEl=head.querySelector(".cx-nat-sub");
      if(g.sub) subEl.textContent=g.sub;
      else subEl.hidden=true;
      var metaEl=head.querySelector(".cx-nat-meta");
      metaEl.dataset.base=baseMeta;
      metaEl.textContent=metaText;
      var ubar=head.querySelector(".cx-ubar");
      if(ubar) ubar.setAttribute("aria-label", "Section progress: "+metaText);

      /* Collapsible Bulk Actions inside Major Heading */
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

      /* Horizontal Swipe / Scroll Rail of Entry Tiles */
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

      /* Downward-Opening Module Stage + Hidden Pool for closed native articles */
      var stage=document.createElement("div");
      stage.className="cx-stage";
      stage.hidden=(openEntries.length===0);

      var pool=document.createElement("div");
      pool.className="cx-pool";
      pool.setAttribute("aria-hidden", "true");

      if(openEntries.length>0){
        var bar=document.createElement("div");
        bar.className="cx-stage-bar";
        var closeBtn=document.createElement("button");
        closeBtn.type="button";
        closeBtn.className="cx-stage-close";
        closeBtn.textContent="Close module ↑";
        closeBtn.addEventListener("click", function(){
          railScrollMap[g.id]=rail.scrollLeft;
          var ids=openEntries.map(function(a){ return (a.id||"").replace(/^e-/,""); });
          animateStageUp(stage, function(){
            ids.forEach(function(eid){ triggerNativeOpenToggle(eid); });
          });
        });
        bar.appendChild(closeBtn);
        stage.appendChild(bar);
        openEntries.forEach(function(art){ stage.appendChild(art); });
      }
      closedEntries.forEach(function(art){ pool.appendChild(art); });

      /* Build one horizontal tile per entry */
      g.entries.forEach(function(art){
        var eid=(art.id||"").replace(/^e-/,"");
        var isOpen=art.classList.contains("open");
        var sKey=st[eid] || "";
        var isSkipped=!!sk[eid];
        var meta=extractEntryMeta(art, tractPrefix);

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

        if(isOpen && pendingOpenEntry===eid) tileToReveal=tile;

        tile.addEventListener("click", function(){
          railScrollMap[g.id]=rail.scrollLeft;
          if(isOpen){
            /* Elegantly roll closed upward, then sync native openSet */
            animateStageUp(stage, function(){
              triggerNativeOpenToggle(eid);
            });
            return;
          }
          /* Opening a tile: close any other currently open entry in this section so the
             downward stage acts as a crisp single-module drawer, then open the clicked one */
          pendingOpenSec=g.id;
          pendingOpenEntry=eid;
          var otherIds=openEntries
            .map(function(a){ return (a.id||"").replace(/^e-/,""); })
            .filter(function(oid){ return oid!==eid; });
          otherIds.forEach(function(oid){ triggerNativeOpenToggle(oid); });
          triggerNativeOpenToggle(eid);
        });

        rail.appendChild(tile);
      });

      /* Wire horizontal scroll buttons & scroll memory */
      rail.addEventListener("scroll", function(){
        railScrollMap[g.id]=rail.scrollLeft;
      }, { passive: true });
      prevBtn.addEventListener("click", function(){
        rail.scrollBy({ left: -Math.max(260, rail.clientWidth * 0.72), behavior: isReducedMotion() ? "auto" : "smooth" });
      });
      nextBtn.addEventListener("click", function(){
        rail.scrollBy({ left: Math.max(260, rail.clientWidth * 0.72), behavior: isReducedMotion() ? "auto" : "smooth" });
      });

      /* Wire bulk actions across BOTH stage and pool entries */
      bulkDet.querySelector(".cx-bulk-st").addEventListener("change", function(ev){
        var val=ev.target.value;
        if(val==="__none") return;
        ev.target.value="__none";
        var prev=[];
        sec.querySelectorAll("select.status[data-st]").forEach(function(sel){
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

      bulkDet.querySelector(".cx-bulk-sk").addEventListener("click", function(){
        var toggled=[];
        sec.querySelectorAll("button.skipbtn[data-sk]").forEach(function(b){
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

      railWrap.appendChild(prevBtn);
      railWrap.appendChild(rail);
      railWrap.appendChild(nextBtn);

      sec.appendChild(head);
      sec.appendChild(railWrap);
      sec.appendChild(stage);
      sec.appendChild(pool);
      frag.appendChild(sec);

      railsToMeasure.push({ id: g.id, rail: rail, wrap: railWrap });
      if(pendingOpenSec===g.id && openEntries.length>0){
        stageToAnimate=stage;
      }
    });

    list.innerHTML="";
    list.appendChild(frag);

    /* Restore horizontal scroll offsets, flag overflow for desktop arrows, and animate newly opened stage */
    railsToMeasure.forEach(function(item){
      if(typeof railScrollMap[item.id]==="number"){
        item.rail.scrollLeft=railScrollMap[item.id];
      }
      if(item.rail.scrollWidth > item.rail.clientWidth + 6){
        item.wrap.classList.add("has-overflow");
      }
    });

    if(tileToReveal && typeof tileToReveal.scrollIntoView==="function"){
      try{ tileToReveal.scrollIntoView({ behavior: "auto", inline: "nearest", block: "nearest" }); }catch(e){}
    }
    if(stageToAnimate){
      animateStageDown(stageToAnimate);
    }
    pendingOpenSec=null;
    pendingOpenEntry=null;
  }

  function refreshUnitBars(){
    if(!isNat) return;
    var saved=readSavedState() || {};
    var st=saved.st || {}, sk=saved.sk || {};
    document.querySelectorAll("#list > .cx-nat-sec").forEach(function(sec){
      var entries=sec.querySelectorAll("article.entry");
      var c={rev:0, rev2:0, done:0, prog:0, sk:0};
      entries.forEach(function(art){
        var id=(art.id||"").replace(/^e-/,"");
        var s=st[id] || "";
        if(s==="rev") c.rev++;
        else if(s==="rev2") c.rev2++;
        else if(s==="done") c.done++;
        else if(s==="prog") c.prog++;
        if(sk[id]) c.sk++;

        var tile=sec.querySelector('.cx-tile[data-eid="'+id+'"]');
        if(tile){
          tile.classList.remove("st-prog","st-rev","st-rev2","st-done");
          if(s) tile.classList.add("st-"+s);
          var lbl=tile.querySelector(".cx-tile-st-lbl");
          if(lbl) lbl.textContent=STAT_LABELS[s] || "Not started";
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

      var tot=entries.length || 1;
      var pct=function(n){ return (100*n/tot).toFixed(2)+"%"; };
      var sd=sec.querySelector(".cx-seg-done"); if(sd) sd.style.width=pct(c.done);
      var sr2=sec.querySelector(".cx-seg-rev2"); if(sr2) sr2.style.width=pct(c.rev2);
      var sr=sec.querySelector(".cx-seg-rev"); if(sr) sr.style.width=pct(c.rev);
      var sp=sec.querySelector(".cx-seg-prog"); if(sp) sp.style.width=pct(c.prog);
      var doneTotal=c.rev + c.rev2 + c.done;
      var frac=sec.querySelector(".cx-nat-frac");
      if(frac){
        frac.textContent=doneTotal+"/"+entries.length;
        frac.className="cx-nat-frac" + (doneTotal>=entries.length && entries.length ? " all" : doneTotal>0 ? " has" : "");
      }
      var meta=sec.querySelector(".cx-nat-meta");
      var ubar=sec.querySelector(".cx-ubar");
      if(meta){
        var base=meta.dataset.base || meta.textContent;
        var cntStr=formatSecCounts(c);
        var full=cntStr ? (base+" · "+cntStr) : base;
        meta.textContent=full;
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
    } finally {
      busy=false;
    }
  }

  document.addEventListener("change", function(ev){
    var t=ev.target;
    if(!t || t.tagName!=="SELECT") return;
    if(t.dataset && t.dataset.st){
      var art=t.closest && t.closest(".entry");
      if(art){
        var isR2=(t.value==="rev2");
        art.classList.toggle("s-b-rev2", isR2);
        art.classList.toggle("cx-entry-rev2", isR2);
      }
      setTimeout(runAll, 30);
    }
  }, false);

  document.addEventListener("click", function(ev){
    var b=ev.target && ev.target.closest ? ev.target.closest("button[data-sk]") : null;
    if(b) setTimeout(runAll, 30);
  }, false);

  document.addEventListener("keydown", function(ev){
    if(!isNat || ev.key!=="Escape") return;
    var activeTag=(ev.target && ev.target.tagName) || "";
    if(activeTag==="INPUT" || activeTag==="TEXTAREA" || activeTag==="SELECT") return;
    var openCloseBtn=document.querySelector("#list .cx-stage:not([hidden]) .cx-stage-close");
    if(openCloseBtn) openCloseBtn.click();
  });

  function init(){
    addCSS();
    runAll();
    if(typeof MutationObserver!=="undefined"){
      var target=document.getElementById("list") || document.getElementById("v-track") || document.querySelector("main") || document.body;
      var moT=null;
      new MutationObserver(function(){
        if(busy || moT) return;
        /* Run synchronously on microtask for #list re-renders so there is no unstyled flash */
        if(isNat && document.querySelector("#list > h2")){
          runAll();
          return;
        }
        moT=setTimeout(function(){ moT=null; runAll(); }, 30);
      }).observe(target, {childList:true, subtree:true});
    }
    window.addEventListener("resize", function(){
      if(!isNat) return;
      document.querySelectorAll(".cx-rail-wrap").forEach(function(wrap){
        var r=wrap.querySelector(".cx-rail");
        if(r) wrap.classList.toggle("has-overflow", r.scrollWidth > r.clientWidth + 6);
      });
    }, { passive: true });
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
