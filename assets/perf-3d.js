/* Cursus 3D performance guard (cosmos & ships):
   1. Caps WebGLRenderer pixelRatio (<=1.5 desktop, <=1.25 mobile) instead of 2.5-3.5x supersampling.
   2. Pauses requestAnimationFrame completely whenever this iframe is hidden/inactive so cosmos
      and ships never compete for the GPU in the background.
   3. Unblocks smooth page scrolling over Ship Preview cards (touch-action: pan-y, wheel passthrough
      unless Ctrl/Cmd is held, disables expensive backdrop-filter blur over the WebGL canvas). */
(function(){
  "use strict";
  if(window.__cursusPerf3D) return;
  window.__cursusPerf3D=true;

  var IS_MOBILE=/iPad|iPhone|iPod|Android/i.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
  var MAX_DPR=Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.25 : 1.5);

  /* 1. Cap Three.js WebGLRenderer pixelRatio as soon as THREE loads */
  function patchThree(T){
    if(!T || !T.WebGLRenderer || !T.WebGLRenderer.prototype || T.WebGLRenderer.prototype.__cxPatched) return;
    var origPR=T.WebGLRenderer.prototype.setPixelRatio;
    T.WebGLRenderer.prototype.setPixelRatio=function(r){
      return origPR.call(this, Math.min(r || 1, MAX_DPR));
    };
    T.WebGLRenderer.prototype.__cxPatched=true;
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

  /* 2. Pause rAF when iframe is hidden or parent signals inactive */
  var origRAF=window.requestAnimationFrame.bind(window);
  var origCAF=window.cancelAnimationFrame.bind(window);
  var active=true, nextFakeId=1, parked={}, parkedOrder=[];

  function checkVisible(){
    if(document.hidden) return false;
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
    if(checkVisible()) return origRAF(cb);
    var fid=-(++nextFakeId);
    parked[fid]=cb;
    parkedOrder.push(fid);
    return fid;
  };
  window.cancelAnimationFrame=function(id){
    if(id<0){ delete parked[id]; return; }
    return origCAF(id);
  };

  window.addEventListener("message", function(ev){
    var m=ev.data;
    if(!m || m.__cursus!==1 || m.op!=="active") return;
    active=!!m.active;
    if(active) flushParked();
  });
  document.addEventListener("visibilitychange", function(){
    if(!document.hidden) flushParked();
  });
  window.addEventListener("resize", function(){
    if(checkVisible()) flushParked();
  });

  /* 3. Ship Preview scroll smoothness: allow vertical touch & wheel scrolling over cards,
        remove expensive backdrop-filter blur over the full-screen WebGL canvas */
  function applyScrollCSS(){
    if(document.getElementById("cursus-perf3d-css")) return;
    var s=document.createElement("style");
    s.id="cursus-perf3d-css";
    s.textContent=
      "html{scroll-behavior:auto!important}" +
      "header{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}" +
      ".card .viewport{touch-action:pan-y!important}" +
      ".card{contain:layout style}";
    (document.head||document.documentElement).appendChild(s);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", applyScrollCSS);
  else applyScrollCSS();

  /* Let regular wheel scrolling scroll the Ships page instead of being trapped by card zoom;
     hold Ctrl/Cmd (or pinch-zoom) to zoom an individual ship card. */
  document.addEventListener("wheel", function(ev){
    if(ev.ctrlKey || ev.metaKey) return;
    var vp=ev.target && ev.target.closest ? ev.target.closest(".card .viewport") : null;
    if(!vp) return;
    ev.stopImmediatePropagation();
  }, { capture: true, passive: true });
})();
