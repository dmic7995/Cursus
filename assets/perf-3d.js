/* Cursus 3D performance guard + Apple HIG ergonomics + Liturgical Theme
   (Cosmos Model & Ship Preview):
   1. Fixes [P0-2] regressions from COSMOS_LAG_AND_UX_REVIEW.txt:
      - Removes the 2.5s Box3.setFromObject(trafficGroup) freeze inside render().
      - Removes the MSAA-reallocating DRS setPixelRatio flap during motion/scroll.
      - Removes the single-flag skipNext rAF wrapper that desynced multi-loop frames.
   2. Caps DPR (<= 1.5 desktop / <= 1.25 mobile), pauses all rAF loops cleanly when
      hidden/inactive, and lets a scene nobody touches come to rest.
   3. Unblocks vertical scrolling over Ship Preview cards, eliminates backdrop-filter
      blur over live WebGL canvases, and applies Apple HIG touch/focus/motion floors
      alongside the full Cursus Rubricated Liturgical Printing palette. */
(function(){
  "use strict";
  if(window.__cursusPerf3D) return;
  window.__cursusPerf3D=true;

  var IS_MOBILE=/iPad|iPhone|iPod|Android/i.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
  var MAX_DPR=Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.25 : 1.5);

  /* 1. Clamp window.devicePixelRatio early (covers ES module & UMD Three.js). The screen's own value
        stays readable for a page that has measured it can afford it. */
  window.__perf3dScreenDPR=window.devicePixelRatio || 1;
  try{
    Object.defineProperty(window, "devicePixelRatio", {
      configurable: true,
      get: function(){ return MAX_DPR; }
    });
  }catch(e){}

  /* 2. (Removed.) This used to patch WebGLRenderer.prototype to cap the pixel ratio and switch shadow maps
     off. It never took effect: three.js r128 puts those methods on each renderer, not on the prototype,
     and window.THREE was still empty when it was set. Each page now sets its own resolution and shadows. */

  /* 3. Pause all rAF loops cleanly when hidden/inactive or scrolling an overlay drawer
        (no global skipNext desync) */
  var origRAF=window.requestAnimationFrame.bind(window);
  var origCAF=window.cancelAnimationFrame.bind(window);
  var active=true, panelScrolling=false, scrollTimer=null;
  var nextFakeId=1, parked={}, parkedOrder=[];

  function checkVisible(){
    if(document.hidden || panelScrolling) return false;
    try{
      var fe=window.frameElement;
      if(fe){
        if(fe.hidden) return false;
        var st=window.getComputedStyle(fe);
        if(st && (st.display==="none" || st.visibility==="hidden")) return false;
        /* the shell hides a whole room (an ancestor), not only the frame */
        if(!fe.getClientRects().length) return false;
      }
    }catch(e){}
    return active;
  }

  /* Idle rate: a page may define window.__perf3dIdleOK() to say its scene can run slower while
     nobody is touching it (Cosmos does, when Auto-Orbit is off). After 6 s without input such a
     page gets about 15 frames a second instead of 60; any input restores the full rate at once.
     Animations stay correct because they are timed by the clock, not by frame count. */
  var lastInput=(window.performance&&performance.now())||0, lastFrame=0, IDLE_AFTER=6000, IDLE_GAP=66;

  /* Rest: after 30 s without input (4 s when the reader asks for reduced motion) the scene comes to
     rest and nothing is drawn or computed. Any input, scroll, resize or theme change wakes it on the
     next frame. A page says when it may rest with window.__perf3dRestOK(). The time spent resting is
     kept in window.__perf3dRested (ms), so a page that moves by the clock can leave it out and go on
     from where it stopped instead of jumping. */
  var REST_AFTER=30000, REST_REDUCED=4000, restFrom=0;
  window.__perf3dRested=0;
  /* The site's Motion setting first (the shell has it before this page's own copy is set), then the system's. */
  function motionReduced(){
    var m=document.documentElement.getAttribute("data-motion");
    try{ m=m || window.parent.document.documentElement.getAttribute("data-motion"); }catch(e){}
    if(m==="full") return false;
    try{ return m==="reduced" || window.matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){ return false; }
  }
  window.__perf3dMotionReduced=motionReduced;
  function shouldRest(now){
    if(restFrom) return true;
    if(now-lastInput < (motionReduced() ? REST_REDUCED : REST_AFTER)) return false;
    try{ if(typeof window.__perf3dRestOK!=="function" || !window.__perf3dRestOK()) return false; }catch(e){ return false; }
    restFrom=now;
    return true;
  }
  function wake(){
    lastInput=performance.now();
    if(!restFrom) return;
    window.__perf3dRested+=lastInput-restFrom;
    restFrom=0;
    flushParked();
  }
  ["pointerdown","pointermove","wheel","keydown","touchstart","resize","focusin"].forEach(function(t){
    window.addEventListener(t,wake,{passive:true,capture:true});
  });
  document.addEventListener("scroll",wake,{passive:true,capture:true});
  function throttled(now){
    var ok=false;
    try{ ok=typeof window.__perf3dIdleOK==="function" && !!window.__perf3dIdleOK(); }catch(e){}
    if(!ok || now-lastInput<IDLE_AFTER) return false;
    return now-lastFrame<IDLE_GAP;
  }

  function flushParked(){
    if(!checkVisible() || restFrom) return;
    var ids=parkedOrder.splice(0);
    for(var i=0;i<ids.length;i++){
      var id=ids[i], cb=parked[id];
      delete parked[id];
      if(cb) origRAF(cb);
    }
  }

  window.requestAnimationFrame=function(cb){
    if(restFrom || !checkVisible()){
      var fid=-(++nextFakeId);
      parked[fid]=cb;
      parkedOrder.push(fid);
      return fid;
    }
    var wrapped=function(ts){
      if(!checkVisible() || shouldRest(performance.now())){
        var fid=-(++nextFakeId);
        parked[fid]=cb;
        parkedOrder.push(fid);
        return;
      }
      /* every callback of a frame shares its timestamp, so the whole frame runs or waits together */
      if(ts!==lastFrame){
        if(throttled(ts)){ origRAF(wrapped); return; }
        lastFrame=ts;
      }
      cb(ts);
    };
    return origRAF(wrapped);
  };
  window.cancelAnimationFrame=function(id){
    if(id<0){ delete parked[id]; return; }
    origCAF(id);
  };

  window.addEventListener("message", function(ev){
    var m=ev.data;
    if(!m || m.__cursus!==1) return;
    if(m.op==="active"){ active=!!m.active; if(active){ wake(); flushParked(); } }
    if(m.op==="theme"){ applyThemeAttr(m.theme); wake(); }
  });
  document.addEventListener("visibilitychange", function(){
    if(!document.hidden){ wake(); flushParked(); }
  });
  window.addEventListener("focus", function(){
    wake();
    if(checkVisible()) flushParked();
  });

  document.addEventListener("scroll", function(ev){
    var t=ev.target;
    if(!t || t===document || t===document.documentElement || t===document.body) return;
    panelScrolling=true;
    if(scrollTimer) clearTimeout(scrollTimer);
    scrollTimer=setTimeout(function(){
      panelScrolling=false;
      scrollTimer=null;
      flushParked();
    }, 120);
  }, { capture: true, passive: true });

  /* Unblock smooth page scrolling over Ship Preview cards */
  document.addEventListener("wheel", function(ev){
    if(ev.ctrlKey || ev.metaKey) return;
    var vp=ev.target && ev.target.closest ? ev.target.closest(".card .viewport") : null;
    if(!vp) return;
    ev.stopImmediatePropagation();
  }, { capture: true, passive: true });

  /* 4. Sync Light / Dark theme + apply Cursus typography, Rubricated Liturgical palette,
        and Apple HIG accessibility / touch ergonomics */
  function applyThemeAttr(t){
    document.documentElement.setAttribute("data-theme", t==="dark" ? "dark" : "light");
  }
  try{
    var savedTheme=localStorage.getItem("cursus-theme");
    if(savedTheme==="dark" || savedTheme==="light"){
      applyThemeAttr(savedTheme);
    } else if(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches){
      applyThemeAttr("dark");
    } else {
      applyThemeAttr("light");
    }
  }catch(e){ applyThemeAttr("light"); }

  function ensureFonts(){
    if(document.getElementById("cursus-liturgical-fonts")) return;
    if(document.querySelector('link[href*="IBM+Plex+Sans"]') && document.querySelector('link[href*="UnifrakturMaguntia"]')) return;
    var l=document.createElement("link");
    l.id="cursus-liturgical-fonts";
    l.rel="stylesheet";
    l.href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=IBM+Plex+Sans:wght@400;500;600&family=UnifrakturMaguntia&display=swap";
    (document.head||document.documentElement).appendChild(l);
  }

  function tagCosmosPanels(){
    if(document.getElementById("showcase-main")) return;
    var vw=window.innerWidth||1200, vh=window.innerHeight||800;
    var nodes=document.querySelectorAll("body > div, body > aside, body > header, body > nav, body > section, body > footer, [class*='panel'], [class*='drawer'], [class*='toolbar'], [class*='sidebar'], [class*='inspector'], [class*='modal'], [class*='legend'], [class*='controls'], [class*='guide'], [id*='panel'], [id*='drawer'], [id*='toolbar'], [id*='sidebar'], [id*='inspector'], [id*='modal'], [id*='legend'], [id*='controls'], [id*='guide']");
    for(var i=0;i<nodes.length;i++){
      var el=nodes[i];
      if(!el || el.classList.contains("cx-liturgical-panel")) continue;
      if(el.closest && (el.closest(".cursus-fab-dock") || el.closest(".cursus-fab-popover"))) continue;
      var tag=el.tagName;
      if(tag==="CANVAS" || tag==="SVG" || tag==="SCRIPT" || tag==="STYLE") continue;
      var cs=window.getComputedStyle(el);
      if(cs.display==="none" || cs.pointerEvents==="none") continue;
      var bg=cs.backgroundColor||"";
      var m=/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/.exec(bg);
      var hasBg=!!(m && (m[4]===undefined || parseFloat(m[4])>0.06));
      if(!hasBg) continue;
      var r=el.getBoundingClientRect();
      if(r.width>=vw*0.97 && r.height>=vh*0.97) continue;
      el.classList.add("cx-liturgical-panel");
    }
  }

  function applyCSS(){
    ensureFonts();
    if(document.getElementById("cursus-perf3d-css")) return;
    var isShips=!!document.getElementById("showcase-main");
    var s=document.createElement("style");
    s.id="cursus-perf3d-css";
    var css=
      "*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}" +
      "html{scroll-behavior:auto!important}" +
      ".card .viewport{touch-action:pan-y!important}" +
      ".card{contain:layout style}" +

      ":root,:root[data-theme=\"light\"]{" +
        "--bg:#f7f0de;--panel:#fbf7ed;--tint:#f0e6cf;--ink:#22190f;--mute:#6b5d4e;--line:#d9cbae;" +
        "--rubric:#a11a1e;--rubric-hover:#831417;--rubric-soft:#cb847d;--rubric-bg:#f4e5e0;" +
        "--gilt:#866a2a;--gilt-bg:#f0e6cf;--oil:#866a2a;--water:#1e5c6b;--master:#6a2c70;--track:#e6dbc3;" +
        "--gold:#a11a1e;--cyan:#866a2a;" +
        "--card:rgba(251,247,237,.96);--surface:rgba(251,247,237,.96);--border:#cb847d;--text:#22190f;--muted:#6b5d4e;--accent:#a11a1e;" +
        "--fraktur:\"UnifrakturMaguntia\",\"EB Garamond\",\"Iowan Old Style\",Georgia,serif;" +
        "--serif:\"EB Garamond\",\"Iowan Old Style\",Georgia,serif;" +
        "--sans:\"IBM Plex Sans\",system-ui,-apple-system,\"Segoe UI\",sans-serif;" +
        "color-scheme:light;" +
      "}" +
      ":root[data-theme=\"dark\"]{" +
        "--bg:#15110d;--panel:#1e1812;--tint:#272017;--ink:#efe6d5;--mute:#afa08b;--line:#3e3226;" +
        "--rubric:#e05a5d;--rubric-hover:#f07174;--rubric-soft:#7d3436;--rubric-bg:#301717;" +
        "--gilt:#d4ae5a;--gilt-bg:#2c2315;--oil:#d8ae58;--water:#69b6c2;--master:#c49be6;--track:#2d241b;" +
        "--gold:#d4ae5a;--cyan:#e05a5d;" +
        "--card:rgba(30,24,18,.95);--surface:rgba(30,24,18,.95);--border:#7d3436;--text:#efe6d5;--muted:#afa08b;--accent:#e05a5d;" +
        "--fraktur:\"UnifrakturMaguntia\",\"EB Garamond\",\"Iowan Old Style\",Georgia,serif;" +
        "--serif:\"EB Garamond\",\"Iowan Old Style\",Georgia,serif;" +
        "--sans:\"IBM Plex Sans\",system-ui,-apple-system,\"Segoe UI\",sans-serif;" +
        "color-scheme:dark;" +
      "}" +
      "body{font-family:var(--serif)!important;color:var(--ink)!important}" +
      "h1{font-family:var(--fraktur)!important;font-weight:400!important;letter-spacing:.01em!important;color:var(--ink)!important}" +
      "h2,h3,h4{font-family:var(--serif)!important;color:var(--rubric)!important;font-weight:600!important}" +
      "button,input,select,textarea{font-family:var(--sans)!important}" +
      /* Apple HIG focus rings, safe-area & coarse-pointer ergonomics */
      "button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--rubric)!important;outline-offset:2px!important}" +
      ".app-shell{transition:none!important}" +
      ".sidebar-tabs{grid-template-columns:repeat(4,minmax(0,1fr))!important}" +
      "@media (pointer:coarse){" +
        "button:not(.cursus-fab-btn):not(.cursus-fab-pop-item),select{min-height:44px!important;touch-action:manipulation}" +
        "input[type=\"search\"],input[type=\"text\"],select,textarea{font-size:16px!important}" +
      "}" +
      "@media (prefers-reduced-motion:reduce){" +
        ":root:not([data-motion=\"full\"]) *,:root:not([data-motion=\"full\"]) *::before,:root:not([data-motion=\"full\"]) *::after{animation-duration:.01ms!important;transition-duration:.01ms!important}" +
      "}" +
      ":root[data-motion=\"reduced\"] *,:root[data-motion=\"reduced\"] *::before,:root[data-motion=\"reduced\"] *::after{animation-duration:.01ms!important;transition-duration:.01ms!important}";

    if(!isShips){
      css+=
        ".cx-liturgical-panel{" +
          "background-color:var(--card)!important;background-image:none!important;" +
          "color:var(--ink)!important;border:1px solid var(--rubric-soft)!important;" +
          "border-radius:3px!important;font-family:var(--serif)!important;" +
          "box-shadow:inset 0 0 0 2px var(--panel),inset 0 0 0 3px var(--line),0 6px 20px rgba(34,25,15,.18)!important;" +
          "scrollbar-color:var(--rubric-soft) var(--tint);scrollbar-width:thin;" +
        "}" +
        ":root[data-theme=\"dark\"] .cx-liturgical-panel{" +
          "box-shadow:inset 0 0 0 2px var(--panel),inset 0 0 0 3px var(--line),0 8px 26px rgba(0,0,0,.58)!important;" +
        "}" +
        ".cx-liturgical-panel h1{font-family:var(--fraktur)!important;color:var(--ink)!important}" +
        ".cx-liturgical-panel h2,.cx-liturgical-panel h3,.cx-liturgical-panel h4{" +
          "font-family:var(--serif)!important;color:var(--rubric)!important;letter-spacing:.02em;" +
        "}" +
        ".cx-liturgical-panel p,.cx-liturgical-panel li,.cx-liturgical-panel label,.cx-liturgical-panel td,.cx-liturgical-panel th{" +
          "color:var(--ink)!important;font-family:var(--serif);" +
        "}" +
        ".cx-liturgical-panel small,.cx-liturgical-panel [class*=\"mute\"],.cx-liturgical-panel [class*=\"sub\"],.cx-liturgical-panel [class*=\"meta\"]{" +
          "color:var(--mute)!important;font-family:var(--sans)!important;font-size:max(11px,0.75rem);" +
        "}" +
        ".cx-liturgical-panel a{color:var(--rubric)!important}" +
        ".cx-liturgical-panel hr{border-color:var(--line)!important}" +
        "button:not(.cursus-fab-btn):not(.cursus-fab-pop-item){" +
          "background:var(--tint)!important;color:var(--ink)!important;" +
          "border:1px solid var(--rubric-soft)!important;border-radius:2px!important;" +
          "font-family:var(--sans)!important;box-shadow:none!important;" +
          "transition:background-color .16s ease,color .16s ease,border-color .16s ease!important;" +
        "}" +
        "@media (hover:hover){button:not(.cursus-fab-btn):not(.cursus-fab-pop-item):hover{" +
          "background:var(--rubric-bg)!important;color:var(--rubric)!important;border-color:var(--rubric)!important;" +
        "}}" +
        "button:not(.cursus-fab-btn):not(.cursus-fab-pop-item):is(.active,.is-active,.on,.selected,[aria-pressed=\"true\"],[aria-selected=\"true\"]){" +
          "background:var(--rubric)!important;color:#fbf7ed!important;border-color:var(--rubric)!important;" +
        "}" +
        ":root[data-theme=\"dark\"] button:not(.cursus-fab-btn):not(.cursus-fab-pop-item):is(.active,.is-active,.on,.selected,[aria-pressed=\"true\"],[aria-selected=\"true\"]){" +
          "background:#9b1f23!important;color:#fbf7ed!important;border-color:#e05a5d!important;" +
        "}" +
        "input,select,textarea{" +
          "background:var(--bg)!important;color:var(--ink)!important;" +
          "border:1px solid var(--line)!important;border-radius:2px!important;font-family:var(--sans)!important;" +
        "}" +
        "input:focus,select:focus,textarea:focus{border-color:var(--rubric)!important;outline:2px solid var(--rubric-bg)!important}" +
        "input[type=\"range\"]{accent-color:var(--rubric)!important;background:transparent!important;border:0!important}" +
        "blockquote{border-left:3px solid var(--gilt)!important;background:var(--tint)!important;color:var(--ink)!important;font-family:var(--serif)!important}";
    } else {
      css+=
        "html,body{background:var(--bg)!important;background-image:none!important;color:var(--ink)!important}" +
        "header{background:var(--panel)!important;border-bottom:2px solid var(--rubric)!important;box-shadow:0 2px 10px rgba(34,25,15,.08)!important}" +
        ":root[data-theme=\"dark\"] header{box-shadow:0 4px 16px rgba(0,0,0,.45)!important}" +
        ".title-wrap h1{font-family:var(--fraktur)!important;font-size:clamp(1.35rem,2.4vw,1.85rem)!important;color:var(--ink)!important}" +
        ".title-wrap p{font-family:var(--serif)!important;font-size:.95rem!important;color:var(--mute)!important}" +
        ".section-head{border-bottom:1.5px solid var(--rubric-soft)!important}" +
        ".section-head h2{font-family:var(--serif)!important;font-size:1.3rem!important;color:var(--rubric)!important;font-variant:small-caps;letter-spacing:.04em}" +
        ".section-head span{font-family:var(--sans)!important;color:var(--mute)!important}" +
        ".card{background:var(--panel)!important;border:1px solid var(--rubric-soft)!important;border-radius:2px!important;box-shadow:inset 0 0 0 3px var(--panel),inset 0 0 0 4px var(--line)!important}" +
        "@media (hover:hover){.card:hover{border-color:var(--rubric)!important;box-shadow:inset 0 0 0 3px var(--panel),inset 0 0 0 4px var(--rubric-soft),0 8px 22px rgba(34,25,15,.12)!important}}" +
        "@media (hover:hover){:root[data-theme=\"dark\"] .card:hover{box-shadow:inset 0 0 0 3px var(--panel),inset 0 0 0 4px var(--rubric-soft),0 10px 26px rgba(0,0,0,.5)!important}}" +
        ".viewport{background:radial-gradient(circle at 50% 45%,#231b14 0%,#130e0a 82%)!important;border-bottom:1px solid var(--line)!important}" +
        ".card-title{font-family:var(--serif)!important;font-size:1.12rem!important;font-weight:600!important;color:var(--ink)!important}" +
        ".card-cat{font-family:var(--serif)!important;font-variant:small-caps!important;letter-spacing:.08em!important;color:var(--gilt)!important;font-size:max(11px,0.72rem)!important}" +
        ".card-desc{font-family:var(--serif)!important;font-size:.94rem!important;line-height:1.48!important;color:var(--mute)!important}" +
        ".scale-bar-wrap{font-family:var(--sans)!important;color:var(--mute)!important}" +
        ".scale-track{background:var(--track)!important;border:1px solid var(--line)!important;height:6px!important;border-radius:2px!important}" +
        ".scale-fill{background:linear-gradient(90deg,var(--rubric),var(--gilt))!important;border-radius:1px!important}" +
        ".tab-btn{background:var(--tint)!important;color:var(--ink)!important;border:1px solid var(--rubric-soft)!important;border-radius:2px!important;font-family:var(--serif)!important;font-variant:small-caps!important;letter-spacing:.04em!important;font-size:.88rem!important}" +
        "@media (hover:hover){.tab-btn:hover{background:var(--rubric-bg)!important;color:var(--rubric)!important;border-color:var(--rubric)!important}}" +
        ".tab-btn.is-active{background:var(--rubric)!important;color:#fbf7ed!important;border-color:var(--rubric)!important}" +
        ":root[data-theme=\"dark\"] .tab-btn.is-active{background:#9b1f23!important;border-color:#e05a5d!important;color:#fbf7ed!important}" +
        ".vp-badge{background:var(--panel)!important;color:var(--rubric)!important;border:1px solid var(--rubric-soft)!important;border-radius:2px!important;font-family:var(--sans)!important}";
    }

    s.textContent=css;
    (document.head||document.documentElement).appendChild(s);
    if(!isShips){
      tagCosmosPanels();
      setTimeout(tagCosmosPanels, 400);
      if(typeof MutationObserver!=="undefined"){
        var moTimer=null;
        new MutationObserver(function(){
          if(moTimer) return;
          moTimer=setTimeout(function(){ moTimer=null; tagCosmosPanels(); }, 250);
        }).observe(document.body, {childList:true, subtree:false});
      }
    }
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", applyCSS);
  else applyCSS();
})();
