/* Cursus view transitions (macOS Safari + iPad Safari + Brave/Chrome/Firefox)
   and Offline Service Worker registration:
   Uses a GPU-composited full-viewport cross-fade veil (#cx-veil) in the
   dashboard shell so macOS Safari WebKit/WebGL iframes fade out and in just as
   smoothly as on iPad Safari (where animating opacity directly on blob/WebGL
   iframes can otherwise snap). Also handles smooth fade-out -> fade-in for
   in-tracker tab/view switches, respects prefers-reduced-motion, and registers
   ./sw.js so regular tabs in iPad Safari, macOS Safari, and Brave work offline. */
(function(){
  "use strict";
  if(window.__cursusTransitions) return;
  window.__cursusTransitions=true;

  var OUT_MS=210, IN_MS=280, TAB_OUT_MS=190, timer=null, replaying=false;

  function reduced(){
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function addCSS(){
    if(document.getElementById("cursus-trans-css")) return;
    var s=document.createElement("style");
    s.id="cursus-trans-css";
    s.textContent=
      /* GPU-composited cross-fade veil for macOS Safari iframe/WebGL smoothness */
      "#cx-veil{" +
        "position:fixed;inset:0;z-index:2147482000;pointer-events:none;" +
        "background:var(--bg,#f7f0de);opacity:0;" +
        "will-change:opacity;transform:translate3d(0,0,0);-webkit-transform:translate3d(0,0,0);" +
        "transition:opacity "+OUT_MS+"ms cubic-bezier(.4,0,.2,1);" +
      "}" +
      "#cx-veil.cx-veil-in{opacity:1;transition:opacity "+OUT_MS+"ms cubic-bezier(.4,0,.2,1)}" +
      "#cx-veil.cx-veil-out{opacity:0;transition:opacity "+IN_MS+"ms cubic-bezier(.22,1,.36,1)}" +
      /* In-tracker & panel fade transitions (GPU-promoted for macOS Safari) */
      "@keyframes cxViewOut{from{opacity:1;transform:translate3d(0,0,0)}to{opacity:0;transform:translate3d(0,6px,0)}}" +
      "@keyframes cxViewIn{from{opacity:0;transform:translate3d(0,6px,0)}to{opacity:1;transform:translate3d(0,0,0)}}" +
      ".cx-fade-out{will-change:opacity,transform;animation:cxViewOut "+TAB_OUT_MS+"ms cubic-bezier(.4,0,.2,1) both!important;pointer-events:none!important}" +
      ".cx-fade-in{will-change:opacity,transform;animation:cxViewIn "+IN_MS+"ms cubic-bezier(.22,1,.36,1) both!important}" +
      "@media (prefers-reduced-motion: reduce){#cx-veil,.cx-fade-out,.cx-fade-in{animation:none!important;transition:none!important}}";
    (document.head||document.documentElement).appendChild(s);
  }

  function getVeil(){
    var v=document.getElementById("cx-veil");
    if(!v && document.body){
      v=document.createElement("div");
      v.id="cx-veil";
      v.setAttribute("aria-hidden","true");
      document.body.appendChild(v);
    }
    return v;
  }

  function clearClasses(el){
    if(!el) return;
    el.classList.remove("cx-fade-out","cx-fade-in");
  }

  function clearAllPending(){
    if(timer){ clearTimeout(timer); timer=null; }
    document.querySelectorAll(".cx-fade-out").forEach(clearClasses);
  }

  function fadeIn(el){
    if(!el || reduced()) return;
    clearClasses(el);
    /* Two-frame handoff ensures macOS Safari never skips the initial opacity:0 state */
    el.style.opacity="0";
    requestAnimationFrame(function(){
      requestAnimationFrame(function(){
        el.style.opacity="";
        el.classList.add("cx-fade-in");
      });
    });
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
      /* Wait two animation frames so macOS Safari paints the newly unhidden view/iframe
         underneath before lifting the veil */
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){
          veil.classList.remove("cx-veil-in");
          veil.classList.add("cx-veil-out");
        });
      });
    }, OUT_MS);
  }

  function fadeSwap(outEl, dur, action, afterFn){
    if(reduced() || !outEl){
      replaying=true;
      try{ action(); } finally { replaying=false; }
      if(afterFn) afterFn();
      return;
    }
    clearAllPending();
    outEl.classList.remove("cx-fade-in","anim-view","anim-frame","anim-tab");
    void outEl.offsetWidth;
    outEl.classList.add("cx-fade-out");
    timer=setTimeout(function(){
      timer=null;
      outEl.classList.remove("cx-fade-out");
      replaying=true;
      try{ action(); } finally { replaying=false; }
      if(afterFn) afterFn();
    }, dur);
  }

  function isShell(){
    return !!(document.getElementById("desk") && document.getElementById("room"));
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
        return panel ? {mode:"panel", el:panel} : null;
      }
      if(btn.id==="t-cosmos" || btn.id==="t-ships" || btn.classList.contains("open") || btn.hasAttribute("data-go")){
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
    return null;
  }

  /* ---------- Embedded tracker pages (Logica, Philosophia Naturalis, etc.) ---------- */
  function activeView(){
    return document.querySelector(
      "section.view.on, .pane.on, .pane.active, .k-pane.on, .k-pane.active, " +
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

  document.addEventListener("click", function(ev){
    if(replaying || reduced()) return;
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
        fadeSwap(st.el, TAB_OUT_MS, function(){ btn.click(); }, function(){
          fadeIn(document.querySelector(".dpanel:not([hidden])"));
        });
      }
      return;
    }

    if(!isTrackerViewButton(btn)) return;
    var cur=activeView();
    if(!cur) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    fadeSwap(cur, TAB_OUT_MS, function(){ btn.click(); }, function(){
      fadeIn(activeView());
    });
  }, true);

  document.addEventListener("change", function(ev){
    if(replaying || reduced() || isShell()) return;
    var t=ev.target;
    if(!t || (t.id!=="tab-select" && t.id!=="k-tab-select")) return;
    var cur=activeView();
    if(!cur) return;
    ev.stopImmediatePropagation();
    fadeSwap(cur, TAB_OUT_MS, function(){
      t.dispatchEvent(new Event("change",{bubbles:true}));
    }, function(){
      fadeIn(activeView());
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
      navigator.serviceWorker.register("./sw.js", {scope:"./"}).catch(function(){});
      if(navigator.storage && navigator.storage.persist){
        navigator.storage.persist().catch(function(){});
      }
    }catch(e){}
  }

  function boot(){ addCSS(); watchShellFrames(); registerOfflineSW(); }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
