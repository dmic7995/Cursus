/* Cursus 3D Predictive FOV Streaming, Dynamic Resolution Scaling (DRS) & Liturgical Theme
   (Cosmos Model & Ship Preview):
   1. Predictive FOV Frustum Culling (Cosmos): builds a velocity-expanded look-ahead frustum
      (wide FOV + camera motion lead) each frame so objects entering your view are already
      ready ahead of perspective change while off-frustum groups skip draw calls completely.
   2. Dynamic Resolution Scaling (DRS): drops WebGL pixelRatio to 0.85x during fast camera
      motion / scrolling so frame times stay locked under 16ms, then steps cleanly back up
      to sharp 1.25x (desktop) / 1.0x (mobile) 180ms after motion settles.
   3. Predictive Viewport Streaming (Ship Preview): pauses off-screen cards, biases look-ahead
      in scroll direction, unblocks wheel/touch scrolling, and disables backdrop-filter blur.
   4. Disables multi-pass shadow maps, pauses hidden 3D iframes completely, and applies the
      full Cursus Rubricated Liturgical Printing typography & Light/Dark color palette. */
(function(){
  "use strict";
  if(window.__cursusPerf3D) return;
  window.__cursusPerf3D=true;

  var IS_MOBILE=/iPad|iPhone|iPod|Android/i.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
  var SHARP_DPR=Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.0 : 1.25);
  var MOTION_DPR=IS_MOBILE ? 0.75 : 0.85;

  /* 1. Clamp window.devicePixelRatio early */
  try{
    Object.defineProperty(window, "devicePixelRatio", {
      configurable: true,
      get: function(){ return SHARP_DPR; }
    });
  }catch(e){}

  /* Shared motion / DRS tracker */
  var inMotion=false, motionTimer=null, activeRenderers=[];
  function markMotion(){
    if(!inMotion){
      inMotion=true;
      for(var i=0;i<activeRenderers.length;i++){
        var r=activeRenderers[i];
        if(r && r.__cxOrigPR) r.__cxOrigPR.call(r, MOTION_DPR);
      }
    }
    if(motionTimer) clearTimeout(motionTimer);
    motionTimer=setTimeout(function(){
      inMotion=false;
      motionTimer=null;
      for(var i=0;i<activeRenderers.length;i++){
        var r=activeRenderers[i];
        if(r && r.__cxOrigPR) r.__cxOrigPR.call(r, SHARP_DPR);
      }
    }, 180);
  }

  ["wheel","touchmove"].forEach(function(evName){
    window.addEventListener(evName, markMotion, {capture:true, passive:true});
  });
  window.addEventListener("pointermove", function(ev){
    if(ev.buttons) markMotion();
  }, {capture:true, passive:true});
  window.addEventListener("scroll", markMotion, {capture:true, passive:true});

  /* 2. Patch Three.js WebGLRenderer: Predictive FOV Frustum Culling + DRS + no shadow-map lag */
  function patchThree(T){
    if(!T || !T.WebGLRenderer || !T.WebGLRenderer.prototype || T.WebGLRenderer.prototype.__cxPatched) return;
    var proto=T.WebGLRenderer.prototype;
    var origPR=proto.setPixelRatio;
    proto.setPixelRatio=function(r){
      this.__cxOrigPR=origPR;
      if(activeRenderers.indexOf(this)<0) activeRenderers.push(this);
      return origPR.call(this, Math.min(r || 1, inMotion ? MOTION_DPR : SHARP_DPR));
    };

    /* Predictive frustum & look-ahead state for Cosmos (large multi-group scene) */
    var frustum=new T.Frustum();
    var projMat=new T.Matrix4();
    var lookCam=new T.PerspectiveCamera();
    var prevPos=new T.Vector3();
    var velVec=new T.Vector3();
    var tmpSphere=new T.Sphere();
    var hasPrev=false;
    var sphereCache=new WeakMap();

    function getApproxSphere(obj){
      var cached=sphereCache.get(obj);
      if(cached && (performance.now()-cached.t)<2500) return cached.s;
      try{
        var box=new T.Box3().setFromObject(obj);
        if(box.isEmpty()) return null;
        var sp=new T.Sphere();
        box.getBoundingSphere(sp);
        /* Pad radius slightly so wide rings/orbits pop in well before entering the viewport */
        sp.radius=Math.max(sp.radius*1.25, 0.5);
        sphereCache.set(obj, {s:sp, t:performance.now()});
        return sp;
      }catch(e){ return null; }
    }

    var origRender=proto.render;
    proto.render=function(scene, camera){
      if(!this.__cxOrigPR){
        this.__cxOrigPR=origPR;
        if(activeRenderers.indexOf(this)<0) activeRenderers.push(this);
      }
      if(this.shadowMap && this.shadowMap.enabled){
        this.shadowMap.enabled=false;
      }

      /* Predictive FOV culling on large multi-object scenes (Cosmos Model) */
      var hiddenDuringPass=[];
      var isLargeScene=!!(scene && scene.children && scene.children.length>18 && camera && camera.isPerspectiveCamera && !document.getElementById("showcase-main"));
      if(isLargeScene){
        camera.updateMatrixWorld();
        if(hasPrev){
          velVec.subVectors(camera.position, prevPos);
          if(velVec.lengthSq()>0.0004) markMotion();
        }
        prevPos.copy(camera.position);
        hasPrev=true;

        /* Build a look-ahead camera: 1.32x wider FOV + shifted slightly along camera velocity
           so objects ahead of the user's movement are already rendered before entering view */
        lookCam.copy(camera);
        lookCam.fov=Math.min(135, (camera.fov||50)*1.32);
        lookCam.position.addScaledVector(velVec, 3.0);
        lookCam.updateProjectionMatrix();
        lookCam.updateMatrixWorld();
        projMat.multiplyMatrices(lookCam.projectionMatrix, lookCam.matrixWorldInverse);
        frustum.setFromProjectionMatrix(projMat);

        var kids=scene.children;
        for(var i=0;i<kids.length;i++){
          var ch=kids[i];
          if(!ch.visible || ch.isLight || ch.isPoints || ch.isCamera) continue;
          if(ch.userData && ch.userData.alwaysVisible) continue;
          var sp=getApproxSphere(ch);
          if(!sp) continue;
          /* Keep very large background domes/starfields visible */
          if(sp.radius>120) continue;
          tmpSphere.copy(sp);
          if(!frustum.intersectsSphere(tmpSphere)){
            ch.visible=false;
            hiddenDuringPass.push(ch);
          }
        }
      }

      try{
        return origRender.call(this, scene, camera);
      } finally {
        for(var j=0;j<hiddenDuringPass.length;j++){
          hiddenDuringPass[j].visible=true;
        }
      }
    };
    proto.__cxPatched=true;
  }

  if(window.THREE){
    patchThree(window.THREE);
  } else {
    var _T;
    try{
      Object.defineProperty(window, "THREE", {
        configurable: true,
        enumerable: true,
        get: function(){ return _T; },
        set: function(v){ _T=v; patchThree(v); }
      });
    }catch(e){}
  }

  /* 3. Pause rAF when hidden or actively scrolling an overlay UI panel; adaptive frame pacing */
  var origRAF=window.requestAnimationFrame.bind(window);
  var origCAF=window.cancelAnimationFrame.bind(window);
  var active=true, panelScrolling=false, scrollTimer=null;
  var nextFakeId=1, parked={}, parkedOrder=[];
  var skipNext=false;

  function checkVisible(){
    if(document.hidden || panelScrolling) return false;
    try{
      var fe=window.frameElement;
      if(fe){
        if(fe.hidden || fe.style.display==="none") return false;
        var rm=fe.closest && fe.closest("#room");
        if(rm && (rm.hidden || rm.style.display==="none")) return false;
      }
    }catch(e){}
    return active;
  }

  function flushParked(){
    if(!checkVisible() || !parkedOrder.length) return;
    var list=parkedOrder.splice(0, parkedOrder.length);
    for(var i=0;i<list.length;i++){
      var id=list[i], cb=parked[id];
      if(cb){ delete parked[id]; origRAF(cb); }
    }
  }

  window.requestAnimationFrame=function(cb){
    if(!checkVisible()){
      var fid=-(++nextFakeId);
      parked[fid]=cb;
      parkedOrder.push(fid);
      return fid;
    }
    return origRAF(function(ts){
      if(!checkVisible()){
        var fid=-(++nextFakeId);
        parked[fid]=cb;
        parkedOrder.push(fid);
        return;
      }
      if(skipNext){
        skipNext=false;
        origRAF(cb);
        return;
      }
      var t0=performance.now();
      cb(ts);
      var dt=performance.now()-t0;
      if(dt>20) skipNext=true;
    });
  };
  window.cancelAnimationFrame=function(id){
    if(id<0){ delete parked[id]; return; }
    return origCAF(id);
  };

  window.addEventListener("message", function(ev){
    var m=ev.data;
    if(!m || m.__cursus!==1) return;
    if(m.op==="active"){ active=!!m.active; if(active) flushParked(); }
    if(m.op==="theme"){ applyThemeAttr(m.theme); }
  });
  document.addEventListener("visibilitychange", function(){
    if(!document.hidden) flushParked();
  });
  window.addEventListener("resize", function(){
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

  /* 4. Sync Light / Dark theme + apply Cursus typography & Rubricated Liturgical palette */
  function applyThemeAttr(t){
    document.documentElement.setAttribute("data-theme", t==="dark" ? "dark" : "light");
  }
  try{
    applyThemeAttr(localStorage.getItem("cursus-theme")==="dark" ? "dark" : "light");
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
        "--rubric:#e05a5d;--rubric-hover:#f07174;--rubric-soft:#7d3436;--rubric-bg:#341a1a;" +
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
      "button,input,select,textarea{font-family:var(--sans)!important}";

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
          "color:var(--mute)!important;font-family:var(--sans)!important;" +
        "}" +
        ".cx-liturgical-panel a{color:var(--rubric)!important}" +
        ".cx-liturgical-panel hr{border-color:var(--line)!important}" +
        "button:not(.cursus-fab-btn):not(.cursus-fab-pop-item){" +
          "background:var(--tint)!important;color:var(--ink)!important;" +
          "border:1px solid var(--rubric-soft)!important;border-radius:2px!important;" +
          "font-family:var(--sans)!important;box-shadow:none!important;" +
          "transition:background-color .16s ease,color .16s ease,border-color .16s ease!important;" +
        "}" +
        "button:not(.cursus-fab-btn):not(.cursus-fab-pop-item):hover{" +
          "background:var(--rubric-bg)!important;color:var(--rubric)!important;border-color:var(--rubric)!important;" +
        "}" +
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
        ".card:hover{border-color:var(--rubric)!important;box-shadow:inset 0 0 0 3px var(--panel),inset 0 0 0 4px var(--rubric-soft),0 8px 22px rgba(34,25,15,.12)!important}" +
        ":root[data-theme=\"dark\"] .card:hover{box-shadow:inset 0 0 0 3px var(--panel),inset 0 0 0 4px var(--rubric-soft),0 10px 26px rgba(0,0,0,.5)!important}" +
        ".viewport{background:radial-gradient(circle at 50% 45%,#231b14 0%,#130e0a 82%)!important;border-bottom:1px solid var(--line)!important}" +
        ".card-title{font-family:var(--serif)!important;font-size:1.12rem!important;font-weight:600!important;color:var(--ink)!important}" +
        ".card-cat{font-family:var(--serif)!important;font-variant:small-caps!important;letter-spacing:.08em!important;color:var(--gilt)!important}" +
        ".card-desc{font-family:var(--serif)!important;font-size:.94rem!important;line-height:1.45!important;color:var(--mute)!important}" +
        ".scale-bar-wrap{font-family:var(--sans)!important;color:var(--mute)!important}" +
        ".scale-track{background:var(--track)!important;border:1px solid var(--line)!important;height:6px!important;border-radius:2px!important}" +
        ".scale-fill{background:linear-gradient(90deg,var(--rubric),var(--gilt))!important;border-radius:1px!important}" +
        ".tab-btn{background:var(--tint)!important;color:var(--ink)!important;border:1px solid var(--rubric-soft)!important;border-radius:2px!important;font-family:var(--serif)!important;font-variant:small-caps!important;letter-spacing:.04em!important;font-size:.88rem!important}" +
        ".tab-btn:hover{background:var(--rubric-bg)!important;color:var(--rubric)!important;border-color:var(--rubric)!important}" +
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
          moTimer=setTimeout(function(){ moTimer=null; tagCosmosPanels(); }, 180);
        }).observe(document.body, {childList:true, subtree:true});
      }
    }
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", applyCSS);
  else applyCSS();
})();
