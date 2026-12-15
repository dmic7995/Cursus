/* Cursus unified motion & view-transition engine (macOS Safari, iPad Safari, iOS, Brave/Chrome)
   plus Offline Service Worker registration.
   Built around Emil Kowalski's motion curves (--ease-out, --ease-in-out, --ease-drawer):
   1. Window / Room transitions: GPU-composited folio cross-fade veil (#cx-veil) with centered
      rubricated ornament so Dashboard <-> Logica <-> Philosophia Naturalis <-> Cosmos <-> Ships
      transition smoothly without WebKit/WebGL snapping.
   2. Direction-aware tab & view cross-slides across Dashboard, Logica, and Philosophia Naturalis.
   3. Smooth WAAPI accordion roll-out & roll-up on opening/closing Logica units (.k-ubody),
      Logica & Natural Philosophy entries (.k-ebody / .ebody), Study Guide cards, and <details>.
   4. Calligraphic left-to-right fade-in text writing (clip-path sweep) on Hugon's Latin text
      paired with a tight, non-uniform overlapping wave on translations & analogues.
   5. Smooth header minimize/maximize roll-up & roll-down synced with the bottom-right circle.
   6. Strict interruption handling, hover-only lift gating, and prefers-reduced-motion collapse. */
(function(){
  "use strict";
  if(window.__cursusTransitions) return;
  window.__cursusTransitions=true;

  var EASE_OUT="cubic-bezier(0.23, 1, 0.32, 1)";
  var EASE_DRAWER="cubic-bezier(0.32, 0.72, 0, 1)";
  var OUT_MS=180, IN_MS=260, TAB_OUT_MS=165, TAB_IN_MS=230;
  var timer=null, replaying=false, activeAccAnims=new WeakMap();

  function reduced(){
    var m=document.documentElement && document.documentElement.getAttribute("data-motion");
    if(m==="full") return false;
    if(m==="reduced") return true;
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function hasWAAPI(el){
    return !!(el && typeof el.animate==="function");
  }

  function addCSS(){
    if(document.getElementById("cursus-trans-css")) return;
    var s=document.createElement("style");
    s.id="cursus-trans-css";
    s.textContent=
      ":root{" +
        "--ease-out:"+EASE_OUT+";" +
        "--ease-in-out:cubic-bezier(0.77, 0, 0.175, 1);" +
        "--ease-drawer:"+EASE_DRAWER+";" +
      "}" +
      /* Tactile press-to-0.97 & release-to-1 for buttons and dashboard cards (excludes selects, date controls, and collapsible module buttons) */
      "button:not(:disabled):not(.k-utl):not(.k-ttl):not(.ttl):not([data-unit]):not([data-open]):not([data-qzopen]):not([data-sgopen]),.vol:not(.planned){" +
        "transition:transform 160ms var(--ease-out),background-color 160ms ease,border-color 160ms ease,color 160ms ease" +
      "}" +
      ".cx-pressed{transform:scale(0.97)!important;transition:transform 110ms var(--ease-out)!important}" +
      "select,input[type='date'],.k-dinput,.dinput,.k-dl,.dl{transform:none!important}" +
      /* GPU-composited folio cross-fade veil for macOS/iPad Safari & WebGL smoothness */
      "#cx-veil{" +
        "position:fixed;inset:0;z-index:2147482000;pointer-events:none;" +
        "display:grid;place-items:center;" +
        "background:var(--bg,#f7f0de);opacity:0;" +
        "will-change:opacity;transform:translate3d(0,0,0);-webkit-transform:translate3d(0,0,0);" +
        "transition:opacity "+OUT_MS+"ms var(--ease-out);" +
      "}" +
      "#cx-veil .cx-mark{" +
        "font:400 1.6rem var(--serif,Georgia,serif);color:var(--rubric,#a11a1e);" +
        "opacity:0;transform:scale(0.92);" +
        "transition:opacity 160ms var(--ease-out),transform 200ms var(--ease-out);" +
      "}" +
      "#cx-veil.cx-veil-in{opacity:1;transition:opacity "+OUT_MS+"ms var(--ease-out)}" +
      "#cx-veil.cx-veil-in .cx-mark{opacity:.72;transform:scale(1)}" +
      "#cx-veil.cx-veil-out{opacity:0;transition:opacity "+IN_MS+"ms var(--ease-out)}" +
      "#cx-veil.cx-veil-out .cx-mark{opacity:0;transform:scale(1.04)}" +
      /* Direction-aware tab/view cross-slides */
      "@keyframes cxViewOutL{from{opacity:1;transform:translate3d(0,0,0)}to{opacity:0;transform:translate3d(-10px,0,0)}}" +
      "@keyframes cxViewInR{from{opacity:0;transform:translate3d(12px,0,0)}to{opacity:1;transform:translate3d(0,0,0)}}" +
      "@keyframes cxViewOutR{from{opacity:1;transform:translate3d(0,0,0)}to{opacity:0;transform:translate3d(10px,0,0)}}" +
      "@keyframes cxViewInL{from{opacity:0;transform:translate3d(-12px,0,0)}to{opacity:1;transform:translate3d(0,0,0)}}" +
      "@keyframes cxViewOut{from{opacity:1;transform:translate3d(0,0,0)}to{opacity:0;transform:translate3d(0,6px,0)}}" +
      "@keyframes cxViewIn{from{opacity:0;transform:translate3d(0,7px,0)}to{opacity:1;transform:translate3d(0,0,0)}}" +
      ".cx-fade-out{will-change:opacity,transform;animation:cxViewOut "+TAB_OUT_MS+"ms var(--ease-out) both!important;pointer-events:none!important}" +
      ".cx-fade-out-l{will-change:opacity,transform;animation:cxViewOutL "+TAB_OUT_MS+"ms var(--ease-out) both!important;pointer-events:none!important}" +
      ".cx-fade-out-r{will-change:opacity,transform;animation:cxViewOutR "+TAB_OUT_MS+"ms var(--ease-out) both!important;pointer-events:none!important}" +
      ".cx-fade-in{will-change:opacity,transform;animation:cxViewIn "+TAB_IN_MS+"ms var(--ease-out) both!important}" +
      ".cx-fade-in-r{will-change:opacity,transform;animation:cxViewInR "+TAB_IN_MS+"ms var(--ease-out) both!important}" +
      ".cx-fade-in-l{will-change:opacity,transform;animation:cxViewInL "+TAB_IN_MS+"ms var(--ease-out) both!important}" +
      /* Room settle-in after veil lifts */
      "@keyframes cxRoomIn{from{opacity:0;transform:translate3d(0,6px,0) scale(0.992)}to{opacity:1;transform:translate3d(0,0,0) scale(1)}}" +
      ".cx-room-in{animation:cxRoomIn 260ms var(--ease-out) both}" +
      /* Calligraphic fade-in text writing sweep (GPU clip-path + opacity) */
      "@keyframes cxInkWrite{" +
        "from{opacity:.18;clip-path:inset(0 100% 0 0);transform:translate3d(-4px,0,0)}" +
        "to{opacity:1;clip-path:inset(0 0 0 0);transform:translate3d(0,0,0)}" +
      "}" +
      "@keyframes cxSoftRise{" +
        "from{opacity:0;transform:translate3d(0,6px,0)}" +
        "to{opacity:1;transform:translate3d(0,0,0)}" +
      "}" +
      ".cx-ink-write{animation:cxInkWrite 320ms var(--ease-out) both}" +
      ".cx-soft-rise{animation:cxSoftRise 220ms var(--ease-out) both;animation-delay:var(--cx-d,0ms)}" +
      /* Menu popover item micro-glide (instant clickability, subtle wave) */
      "@keyframes cxMenuRow{" +
        "from{opacity:0;transform:translate3d(6px,0,0)}" +
        "to{opacity:1;transform:translate3d(0,0,0)}" +
      "}" +
      ".cursus-fab-popover.open .cursus-fab-pop-item," +
      ".cursus-fab-popover.open .cursus-sec-max{" +
        "animation:cxMenuRow 170ms var(--ease-out) both;animation-delay:var(--cx-md,0ms)" +
      "}" +
      /* Dashboard folio entrance wave (non-uniform shrinking gaps, < 300ms total) */
      "@keyframes cxFolioIn{" +
        "from{opacity:0;transform:translate3d(0,9px,0)}" +
        "to{opacity:1;transform:translate3d(0,0,0)}" +
      "}" +
      ".cx-folio-enter .desk-head-copy{animation:cxFolioIn 260ms var(--ease-out) 0ms both}" +
      ".cx-folio-enter .desk-codices{animation:cxFolioIn 260ms var(--ease-out) 45ms both}" +
      ".cx-folio-enter .vols .vol:nth-child(1){animation:cxFolioIn 240ms var(--ease-out) 75ms both}" +
      ".cx-folio-enter .vols .vol:nth-child(2){animation:cxFolioIn 240ms var(--ease-out) 110ms both}" +
      ".cx-folio-enter .vols .vol:nth-child(3){animation:cxFolioIn 240ms var(--ease-out) 140ms both}" +
      ".cx-folio-enter .aids-sec{animation:cxFolioIn 240ms var(--ease-out) 165ms both}" +
      /* Header maximize smooth roll-in */
      "@keyframes cxHdrIn{from{opacity:0;transform:translate3d(0,-8px,0)}to{opacity:1;transform:translate3d(0,0,0)}}" +
      ".cx-hdr-in{animation:cxHdrIn 230ms var(--ease-out) both}" +
      /* Reduced motion: collapse all movement, keep gentle opacity fade only */
      "@keyframes cxFadeOnly{from{opacity:0}to{opacity:1}}" +
      ":root[data-motion='reduced'] #cx-veil,:root[data-motion='reduced'] .cx-fade-out,:root[data-motion='reduced'] .cx-fade-out-l,:root[data-motion='reduced'] .cx-fade-out-r,:root[data-motion='reduced'] .cx-fade-in,:root[data-motion='reduced'] .cx-fade-in-r,:root[data-motion='reduced'] .cx-fade-in-l,:root[data-motion='reduced'] .cx-room-in,:root[data-motion='reduced'] .cx-ink-write,:root[data-motion='reduced'] .cx-soft-rise,:root[data-motion='reduced'] .cx-hdr-in,:root[data-motion='reduced'] .cursus-fab-popover.open .cursus-fab-pop-item,:root[data-motion='reduced'] .cursus-fab-popover.open .cursus-sec-max,:root[data-motion='reduced'] .cx-folio-enter .desk-head-copy,:root[data-motion='reduced'] .cx-folio-enter .desk-codices,:root[data-motion='reduced'] .cx-folio-enter .vols .vol,:root[data-motion='reduced'] .cx-folio-enter .aids-sec{" +
        "animation-name:cxFadeOnly!important;animation-duration:140ms!important;animation-delay:0ms!important;transition-duration:140ms!important;transform:none!important;clip-path:none!important" +
      "}" +
      ":root[data-motion='reduced'] .cx-pressed{transform:none!important}" +
      "@media (prefers-reduced-motion: reduce){" +
        ":root:not([data-motion='full']) #cx-veil,:root:not([data-motion='full']) .cx-fade-out,:root:not([data-motion='full']) .cx-fade-out-l,:root:not([data-motion='full']) .cx-fade-out-r,:root:not([data-motion='full']) .cx-fade-in,:root:not([data-motion='full']) .cx-fade-in-r,:root:not([data-motion='full']) .cx-fade-in-l," +
        ":root:not([data-motion='full']) .cx-room-in,:root:not([data-motion='full']) .cx-ink-write,:root:not([data-motion='full']) .cx-soft-rise,:root:not([data-motion='full']) .cx-hdr-in," +
        ":root:not([data-motion='full']) .cursus-fab-popover.open .cursus-fab-pop-item,:root:not([data-motion='full']) .cursus-fab-popover.open .cursus-sec-max," +
        ":root:not([data-motion='full']) .cx-folio-enter .desk-head-copy,:root:not([data-motion='full']) .cx-folio-enter .desk-codices,:root:not([data-motion='full']) .cx-folio-enter .vols .vol,:root:not([data-motion='full']) .cx-folio-enter .aids-sec{" +
          "animation-name:cxFadeOnly!important;animation-duration:140ms!important;animation-delay:0ms!important;transition-duration:140ms!important;transform:none!important;clip-path:none!important" +
        "}" +
        ":root:not([data-motion='full']) .cx-pressed{transform:none!important}" +
      "}";
    (document.head||document.documentElement).appendChild(s);
  }

  function getVeil(){
    var v=document.getElementById("cx-veil");
    if(!v && document.body){
      v=document.createElement("div");
      v.id="cx-veil";
      v.setAttribute("aria-hidden","true");
      v.innerHTML='<span class="cx-mark">✠</span>';
      document.body.appendChild(v);
    }
    return v;
  }

  function clearClasses(el){
    if(!el) return;
    el.classList.remove("cx-fade-out","cx-fade-out-l","cx-fade-out-r","cx-fade-in","cx-fade-in-r","cx-fade-in-l");
  }

  function clearAllPending(){
    if(timer){ clearTimeout(timer); timer=null; }
    document.querySelectorAll(".cx-fade-out,.cx-fade-out-l,.cx-fade-out-r").forEach(clearClasses);
  }

  function fadeIn(el, dir){
    if(!el || reduced()) return;
    clearClasses(el);
    var cls=dir>0?"cx-fade-in-r":dir<0?"cx-fade-in-l":"cx-fade-in";
    el.style.opacity="0";
    requestAnimationFrame(function(){
      requestAnimationFrame(function(){
        el.style.opacity="";
        el.classList.add(cls);
      });
    });
  }

  function triggerFolioEntrance(){
    var desk=document.getElementById("desk");
    if(!desk || desk.hidden || reduced()) return;
    desk.classList.remove("cx-folio-enter");
    void desk.offsetWidth;
    desk.classList.add("cx-folio-enter");
    setTimeout(function(){ desk.classList.remove("cx-folio-enter"); }, 460);
  }

  function veilSwap(action){
    if(reduced()){
      replaying=true;
      try{ action(); } finally { replaying=false; }
      return;
    }
    var veil=getVeil();
    if(!veil){
      replaying=true;
      try{ action(); } finally { replaying=false; }
      return;
    }
    if(timer){ clearTimeout(timer); timer=null; }
    veil.classList.remove("cx-veil-out");
    void veil.offsetWidth;
    veil.classList.add("cx-veil-in");

    timer=setTimeout(function(){
      timer=null;
      replaying=true;
      try{ action(); } finally { replaying=false; }
      var desk=document.getElementById("desk");
      var room=document.getElementById("room");
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){
          veil.classList.remove("cx-veil-in");
          veil.classList.add("cx-veil-out");
          if(desk && !desk.hidden){
            triggerFolioEntrance();
          } else if(room && !room.hidden){
            room.classList.remove("cx-room-in");
            void room.offsetWidth;
            room.classList.add("cx-room-in");
          }
        });
      });
    }, OUT_MS);
  }
  window.__cursusVeilSwap=veilSwap;

  function fadeSwap(outEl, dur, dir, action, afterFn){
    if(reduced() || !outEl){
      replaying=true;
      try{ action(); } finally { replaying=false; }
      if(afterFn) afterFn(dir);
      return;
    }
    clearAllPending();
    outEl.classList.remove("cx-fade-in","cx-fade-in-r","cx-fade-in-l","anim-view","anim-frame","anim-tab");
    void outEl.offsetWidth;
    var outCls=dir>0?"cx-fade-out-l":dir<0?"cx-fade-out-r":"cx-fade-out";
    outEl.classList.add(outCls);
    timer=setTimeout(function(){
      timer=null;
      clearClasses(outEl);
      replaying=true;
      try{ action(); } finally { replaying=false; }
      if(afterFn) afterFn(dir);
    }, dur);
  }

  /* ---------- WAAPI Accordion Roll-Out / Roll-Up + Calligraphic Ink-Write Reveal ---------- */
  function stopAcc(el){
    var prev=activeAccAnims.get(el);
    if(prev){ try{ prev.cancel(); }catch(e){} activeAccAnims.delete(el); }
  }

  function animateRollOpen(bodyEl, isEntry){
    if(!bodyEl || reduced()) return;
    stopAcc(bodyEl);
    if(hasWAAPI(bodyEl)){
      var fullH=bodyEl.scrollHeight;
      if(fullH > 0){
        var prevOverflow=bodyEl.style.overflow;
        bodyEl.style.overflow="hidden";
        var dur=Math.max(190, Math.min(280, Math.round(180 + fullH * 0.14)));
        var anim=bodyEl.animate([
          { height:"0px", opacity:0, transform:"translate3d(0,-4px,0)" },
          { height:fullH+"px", opacity:1, transform:"translate3d(0,0,0)" }
        ], { duration:dur, easing:EASE_DRAWER });
        activeAccAnims.set(bodyEl, anim);
        var clean=function(){
          bodyEl.style.overflow=prevOverflow;
          if(activeAccAnims.get(bodyEl)===anim) activeAccAnims.delete(bodyEl);
        };
        anim.onfinish=clean;
        anim.oncancel=clean;
      }
    }
    if(isEntry){
      /* Lead: Latin quotation ink-write sweep; Support: shrinking-gap soft rise on analogues & notes */
      var latinQs=bodyEl.querySelectorAll('blockquote[lang="la"], p.la[lang="la"], .k-laq, .sgans');
      for(var i=0;i<latinQs.length && i<2;i++){
        latinQs[i].classList.remove("cx-ink-write");
        void latinQs[i].offsetWidth;
        latinQs[i].classList.add("cx-ink-write");
      }
      var wave=[];
      var rightCol=bodyEl.querySelector(".k-ecol-analog, .ecols > .ec:last-child");
      var leftKids=bodyEl.querySelectorAll(".k-ecol-hugon > p, .k-ecol-hugon > .k-note, .ecols > .ec:first-child > .tr, .ecols > .ec:first-child > p");
      if(leftKids.length) wave.push(leftKids[0]);
      if(rightCol) wave.push(rightCol);
      var deps=bodyEl.querySelector(".deps, .k-chips");
      if(deps) wave.push(deps);
      var delays=[35, 75, 110, 135];
      for(var j=0;j<wave.length && j<delays.length;j++){
        wave[j].style.setProperty("--cx-d", delays[j]+"ms");
        wave[j].classList.remove("cx-soft-rise");
        void wave[j].offsetWidth;
        wave[j].classList.add("cx-soft-rise");
      }
    } else {
      /* Article unit opened (.k-ubody): stagger first 5 entries with shrinking delays */
      var rows=bodyEl.querySelectorAll(":scope > .k-entry");
      var rDelays=[0, 28, 52, 72, 88];
      for(var k=0;k<rows.length;k++){
        var d=rDelays[Math.min(k, rDelays.length-1)];
        rows[k].style.setProperty("--cx-d", d+"ms");
        rows[k].classList.remove("cx-soft-rise");
        void rows[k].offsetWidth;
        rows[k].classList.add("cx-soft-rise");
      }
    }
  }

  function animateRollClose(bodyEl, done){
    if(!bodyEl || reduced() || !hasWAAPI(bodyEl)){ done(); return; }
    stopAcc(bodyEl);
    var h=bodyEl.offsetHeight;
    if(h <= 0){ done(); return; }
    bodyEl.style.overflow="hidden";
    var finished=false;
    var finishOnce=function(){
      if(finished) return;
      finished=true;
      done();
    };
    var anim=bodyEl.animate([
      { height:h+"px", opacity:1, transform:"translate3d(0,0,0)" },
      { height:"0px", opacity:0, transform:"translate3d(0,-4px,0)" }
    ], { duration:185, easing:EASE_DRAWER, fill:"forwards" });
    activeAccAnims.set(bodyEl, anim);
    anim.onfinish=finishOnce;
    anim.oncancel=finishOnce;
  }

  /* Smooth <details> roll-out / roll-up (Appearance drawer & in-page cards) */
  function handleDetailsClick(sum, ev){
    var det=sum.parentElement;
    if(!det || det.tagName!=="DETAILS" || reduced() || !hasWAAPI(det)) return false;
    var body=sum.nextElementSibling;
    if(!body) return false;
    if(det.open){
      ev.preventDefault();
      ev.stopImmediatePropagation();
      animateRollClose(body, function(){
        det.open=false;
        body.style.overflow="";
        det.dispatchEvent(new Event("toggle"));
      });
      return true;
    } else {
      /* Let browser open <details>, then roll-out its content smoothly on next frame */
      requestAnimationFrame(function(){
        if(det.open) animateRollOpen(body, false);
      });
      return false;
    }
  }

  /* Smooth header minimize / maximize roll-up & roll-down */
  function handleHeaderToggle(btn, ev){
    if(reduced()) return false;
    var isCol=document.body.classList.contains("k-hdr-collapsed") || document.body.classList.contains("hdr-collapsed");
    var hdr=document.querySelector("header.k-top, header.top");
    var sticky=document.querySelector(".k-sticky, .sticky");
    if(!isCol){
      /* Minimizing: roll header & sticky bar up smoothly before collapsing */
      var targets=[hdr, sticky].filter(Boolean);
      if(!targets.length || !hasWAAPI(targets[0])) return false;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      var anims=targets.map(function(el){
        return el.animate([
          { opacity:1, transform:"translate3d(0,0,0)" },
          { opacity:0, transform:"translate3d(0,-10px,0)" }
        ], { duration:175, easing:EASE_DRAWER, fill:"forwards" });
      });
      Promise.all(anims.map(function(a){ return a.finished.catch(function(){}); })).then(function(){
        anims.forEach(function(a){ try{ a.cancel(); }catch(e){} });
        replaying=true;
        try{ btn.click(); } finally { replaying=false; }
      });
      return true;
    } else {
      /* Maximizing: let state expand, then smoothly glide header in */
      requestAnimationFrame(function(){
        [hdr, sticky].forEach(function(el){
          if(!el) return;
          el.classList.remove("cx-hdr-in");
          void el.offsetWidth;
          el.classList.add("cx-hdr-in");
        });
      });
      return false;
    }
  }

  /* Menu popover item non-uniform delay stamps whenever a popover opens */
  function stampPopoverDelays(){
    if(typeof MutationObserver==="undefined") return;
    var pops=document.querySelectorAll(".cursus-fab-popover");
    var delays=[0, 18, 34, 48, 60, 70];
    function stamp(pop){
      if(!pop.classList.contains("open")) return;
      var items=pop.querySelectorAll(".cursus-sec-max, .cursus-fab-pop-item");
      for(var i=0;i<items.length;i++){
        items[i].style.setProperty("--cx-md", delays[Math.min(i, delays.length-1)]+"ms");
      }
    }
    pops.forEach(function(pop){
      new MutationObserver(function(){ stamp(pop); }).observe(pop, { attributes:true, attributeFilter:["class"], childList:true, subtree:true });
    });
  }

  function isShell(){
    return !!(document.getElementById("desk") && document.getElementById("room"));
  }

  /* ---------- Direction detection for sibling tab strips ---------- */
  function tabDirection(btn){
    var bar=btn.closest(".dtabs, .k-tabs, .tabs");
    if(!bar) return 0;
    var list=[].slice.call(bar.querySelectorAll('button[role="tab"], button[data-v]'));
    var curIdx=list.findIndex(function(b){ return b.getAttribute("aria-selected")==="true"; });
    var nextIdx=list.indexOf(btn);
    if(curIdx<0 || nextIdx<0 || curIdx===nextIdx) return 0;
    return nextIdx>curIdx ? 1 : -1;
  }

  /* ---------- Dashboard shell (index.html) ---------- */
  function shellAction(btn){
    var desk=document.getElementById("desk");
    var room=document.getElementById("room");
    if(!desk || !room) return null;
    var inDesk=!desk.hidden;

    if(inDesk){
      if(btn.id==="t-vols" || btn.id==="t-refs"){
        if(btn.getAttribute("aria-selected")==="true") return null;
        var panel=document.querySelector(".dpanel:not([hidden])");
        return panel ? {mode:"panel", el:panel, dir:tabDirection(btn)} : null;
      }
      if(btn.id==="t-cosmos" || btn.id==="t-ships" || btn.classList.contains("open") || btn.hasAttribute("data-go")){
        return {mode:"veil"};
      }
      if(btn.closest && btn.closest("#desk-fab-content") && btn.classList.contains("cursus-fab-pop-item") && !btn.classList.contains("active")){
        var txt=(btn.textContent||"").trim();
        if(txt==="Library referencing"){
          var p2=document.querySelector(".dpanel:not([hidden])");
          return p2 ? {mode:"panel", el:p2, dir:1} : null;
        }
        return {mode:"veil"};
      }
      return null;
    }

    if(btn.id==="back"){
      return {mode:"veil"};
    }
    if(btn.closest && btn.closest("#swap") && btn.getAttribute("aria-current")!=="page"){
      return {mode:"veil"};
    }
    if(btn.closest && btn.closest("#desk-fab-content") && btn.classList.contains("cursus-fab-pop-item") && !btn.classList.contains("active")){
      /* Distinguish Cursus page switch (veil) vs in-module tab switch (instant postMessage, iframe handles fadeSwap) */
      var ul=btn.closest("ul");
      var prevHead=ul && ul.previousElementSibling;
      if(prevHead && /Cursus Pages/i.test(prevHead.textContent||"")){
        return {mode:"veil"};
      }
    }
    return null;
  }

  /* ---------- Embedded tracker pages (Logica, Philosophia Naturalis, etc.) ---------- */
  function activeView(){
    return document.querySelector(
      "section.view.on, section.k-view.on, .pane.on, .pane.active, .k-pane.on, .k-pane.active, " +
      ".tab-pane.active, [role=\"tabpanel\"]:not([hidden]), .pane:not([hidden]), .tab-pane:not([hidden])"
    );
  }

  function isTrackerViewButton(btn){
    if(!btn) return false;
    var cur=activeView();
    if(btn.getAttribute("role")==="tab" || btn.hasAttribute("data-v") || btn.hasAttribute("data-tab") || btn.hasAttribute("data-view")){
      if(btn.getAttribute("aria-selected")==="true") return false;
      return true;
    }
    if(btn.hasAttribute("data-lake") && (!cur || cur.id!=="v-lake")) return true;
    if(btn.hasAttribute("data-who")  && (!cur || cur.id!=="v-who"))  return true;
    if(btn.hasAttribute("data-dep")  && (!cur || cur.id!=="v-dep"))  return true;
    if(btn.hasAttribute("data-sgq")  && (!cur || cur.id!=="v-sg"))   return true;
    if(btn.hasAttribute("data-go")   && cur && cur.id && cur.id!=="v-track") return true;
    return false;
  }

  /* Accordion toggle interceptor for Logica & Natural Philosophy entries/units */
  function handleAccordionClick(btn, ev){
    if(reduced()) return false;
    if(document.documentElement.classList.contains("cx-nat-rail-on") && btn.closest("#list")) return false;
    var d=btn.dataset||{};
    var isUnit=!!d.unit;
    var isEntry=!!(d.open || d.qzopen || d.sgopen);
    if(!isUnit && !isEntry) return false;

    var expanded=btn.getAttribute("aria-expanded")==="true";
    var card=btn.closest(".k-unit, .k-entry, .entry");
    if(!card) return false;
    var cardId=card.id;

    if(expanded){
      var openBody=isUnit
        ? card.querySelector(":scope > .k-ubody")
        : card.querySelector(":scope > .k-ebody, :scope > .ebody");
      if(!openBody) return false;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      animateRollClose(openBody, function(){
        replaying=true;
        try{ btn.click(); } finally { replaying=false; }
      });
      return true;
    } else {
      /* Let tracker render open body synchronously, then animate smooth roll-out + ink write */
      requestAnimationFrame(function(){
        var nextCard=cardId ? document.getElementById(cardId) : card;
        if(!nextCard) return;
        var nextBody=isUnit
          ? nextCard.querySelector(":scope > .k-ubody")
          : nextCard.querySelector(":scope > .k-ebody, :scope > .ebody");
        if(nextBody) animateRollOpen(nextBody, isEntry);
      });
      return false;
    }
  }

  document.addEventListener("click", function(ev){
    if(replaying || reduced()) return;

    var sum=ev.target && ev.target.closest ? ev.target.closest("summary") : null;
    if(sum && handleDetailsClick(sum, ev)) return;

    var btn=ev.target && ev.target.closest ? ev.target.closest("button") : null;
    if(!btn) return;

    if(isShell()){
      var st=shellAction(btn);
      if(!st) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if(st.mode==="veil"){
        veilSwap(function(){ btn.click(); });
      } else {
        fadeSwap(st.el, TAB_OUT_MS, st.dir||0, function(){ btn.click(); }, function(dir){
          fadeIn(document.querySelector(".dpanel:not([hidden])"), dir);
        });
      }
      return;
    }

    if(btn.id==="k-hdr-toggle" || btn.id==="hdr-toggle"){
      if(handleHeaderToggle(btn, ev)) return;
    }

    if(handleAccordionClick(btn, ev)) return;

    if(!isTrackerViewButton(btn)) return;
    var cur=activeView();
    if(!cur) return;
    var dir=tabDirection(btn);
    ev.preventDefault();
    ev.stopImmediatePropagation();
    fadeSwap(cur, TAB_OUT_MS, dir, function(){ btn.click(); }, function(d){
      fadeIn(activeView(), d);
    });
  }, true);

  document.addEventListener("change", function(ev){
    if(replaying || reduced() || isShell()) return;
    var t=ev.target;
    if(!t || (t.id!=="tab-select" && t.id!=="k-tab-select")) return;
    var cur=activeView();
    if(!cur) return;
    ev.stopImmediatePropagation();
    fadeSwap(cur, TAB_OUT_MS, 0, function(){
      t.dispatchEvent(new Event("change",{bubbles:true}));
    }, function(){
      fadeIn(activeView(), 0);
    });
  }, true);

  /* Notify embedded 3D iframes (cosmos/ships) when they become active or hidden so
     inactive WebGL render loops pause immediately. */
  function syncFramesActive(){
    if(!isShell()) return;
    var room=document.getElementById("room");
    var roomVis=!!(room && !room.hidden && room.style.display!=="none");
    var iframes=document.querySelectorAll("#stage iframe");
    for(var i=0;i<iframes.length;i++){
      var fr=iframes[i];
      var isAct=roomVis && !fr.hidden && fr.style.display!=="none";
      try{ if(fr.contentWindow) fr.contentWindow.postMessage({__cursus:1,op:"active",active:isAct},"*"); }catch(e){}
    }
  }
  function watchShellFrames(){
    if(!isShell() || typeof MutationObserver==="undefined") return;
    var room=document.getElementById("room"), stage=document.getElementById("stage");
    var mo=new MutationObserver(syncFramesActive);
    if(room) mo.observe(room, {attributes:true, attributeFilter:["hidden","style"]});
    if(stage) mo.observe(stage, {childList:true, subtree:true, attributes:true, attributeFilter:["hidden","style"]});
    syncFramesActive();
  }

  /* Register offline Service Worker in top-level HTTPS shell (Safari & Brave, regular tabs) */
  function registerOfflineSW(){
    if(!isShell()) return;
    var proto=location.protocol, host=location.hostname;
    if(proto!=="https:" && host!=="localhost" && host!=="127.0.0.1") return;
    if(!("serviceWorker" in navigator)) return;
    try{
      var hadController=!!navigator.serviceWorker.controller;
      var swReloaded=false;
      if(hadController){
        navigator.serviceWorker.addEventListener("controllerchange", function(){
          if(swReloaded) return;
          swReloaded=true;
          location.reload();
        });
      }
      navigator.serviceWorker.register("./sw.js", {scope:"./"}).then(function(reg){
        if(reg && typeof reg.update==="function"){
          reg.update().catch(function(){});
        }
      }).catch(function(){});
      if(navigator.storage && navigator.storage.persist){
        navigator.storage.persist().catch(function(){});
      }
    }catch(e){}
  }

  /* ---------- Tactile press-to-0.97 & release-to-1 controller ---------- */
  var NO_PRESS_SEL="select,input[type='date'],.k-dinput,.dinput,.k-dl,.dl,.sgex,.k-kdset,input[type='search'],input[type='text'],input[type='number'],textarea,[contenteditable='true'],.k-cells button,.log button,button.k-utl,button.k-ttl,button.ttl,button[data-unit],button[data-open],button[data-qzopen],button[data-sgopen],summary,.k-fold,#foldbtn";
  var pressedEl=null, pressStartAt=0, releaseTimer=null;

  function resolvePressTarget(raw){
    if(!raw || !raw.closest) return null;
    if(raw.closest(NO_PRESS_SEL)) return null;
    var btn=raw.closest("button:not(:disabled), a.open");
    if(btn) return btn;
    var vol=raw.closest(".vol:not(.planned)");
    if(vol) return vol;
    return null;
  }

  function startPress(el){
    if(!el || reduced()) return;
    if(releaseTimer){ clearTimeout(releaseTimer); releaseTimer=null; }
    if(pressedEl && pressedEl!==el) pressedEl.classList.remove("cx-pressed");
    pressedEl=el;
    pressStartAt=Date.now();
    el.classList.add("cx-pressed");
  }

  function endPress(immediate){
    if(!pressedEl) return;
    var el=pressedEl;
    var elapsed=Date.now()-pressStartAt;
    var hold=immediate ? 0 : Math.max(0, 70 - elapsed);
    if(releaseTimer){ clearTimeout(releaseTimer); releaseTimer=null; }
    if(hold > 0){
      releaseTimer=setTimeout(function(){
        releaseTimer=null;
        el.classList.remove("cx-pressed");
        if(pressedEl===el) pressedEl=null;
      }, hold);
    } else {
      el.classList.remove("cx-pressed");
      pressedEl=null;
    }
  }

  function wirePressFeedback(){
    document.addEventListener("pointerdown", function(ev){
      if(ev.button && ev.button!==0) return;
      var target=resolvePressTarget(ev.target);
      if(target) startPress(target);
      else endPress(true);
    }, { passive:true, capture:true });
    document.addEventListener("pointerup", function(){ endPress(false); }, { passive:true, capture:true });
    document.addEventListener("pointercancel", function(){ endPress(true); }, { passive:true, capture:true });
    window.addEventListener("blur", function(){ endPress(true); });
    document.addEventListener("keydown", function(ev){
      if((ev.key==="Enter" || ev.key===" ") && !ev.repeat){
        var target=resolvePressTarget(ev.target);
        if(target) startPress(target);
      }
    }, true);
    document.addEventListener("keyup", function(ev){
      if(ev.key==="Enter" || ev.key===" ") endPress(false);
    }, true);
  }

  function boot(){
    addCSS();
    wirePressFeedback();
    watchShellFrames();
    stampPopoverDelays();
    registerOfflineSW();
    if(isShell()) triggerFolioEntrance();
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
