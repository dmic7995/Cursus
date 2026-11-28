/* Cursus view transitions: adds a smooth fade-out -> fade-in whenever a button
   or tab control switches views, both in the dashboard shell (index.html) and
   inside embedded tracker pages (Logica, Philosophia Naturalis, etc.).
   Respects prefers-reduced-motion and cancels cleanly on rapid taps. */
(function(){
  "use strict";
  if(window.__cursusTransitions) return;
  window.__cursusTransitions=true;

  var OUT_MS=230, TAB_OUT_MS=200, IN_MS=300, timer=null, replaying=false;

  function reduced(){
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function addCSS(){
    if(document.getElementById("cursus-trans-css")) return;
    var s=document.createElement("style");
    s.id="cursus-trans-css";
    s.textContent=
      "@keyframes cxViewOut{from{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(6px)}}" +
      "@keyframes cxViewIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}" +
      "@keyframes cxFrameOut{from{opacity:1;transform:scale(1)}to{opacity:0;transform:scale(.994)}}" +
      ".cx-fade-out{animation:cxViewOut "+TAB_OUT_MS+"ms cubic-bezier(.4,0,.2,1) both!important;pointer-events:none!important}" +
      ".cx-view-out{animation:cxViewOut "+OUT_MS+"ms cubic-bezier(.4,0,.2,1) both!important;pointer-events:none!important}" +
      ".cx-frame-out{animation:cxFrameOut "+OUT_MS+"ms cubic-bezier(.4,0,.2,1) both!important;pointer-events:none!important}" +
      ".cx-fade-in{animation:cxViewIn "+IN_MS+"ms cubic-bezier(.22,1,.36,1) both!important}" +
      "@media (prefers-reduced-motion: reduce){.cx-fade-out,.cx-view-out,.cx-frame-out,.cx-fade-in{animation:none!important}}";
    (document.head||document.documentElement).appendChild(s);
  }

  function clearClasses(el){
    if(!el) return;
    el.classList.remove("cx-fade-out","cx-view-out","cx-frame-out","cx-fade-in");
  }

  function clearAllPending(){
    if(timer){ clearTimeout(timer); timer=null; }
    document.querySelectorAll(".cx-fade-out,.cx-view-out,.cx-frame-out").forEach(clearClasses);
  }

  function fadeIn(el){
    if(!el || reduced()) return;
    clearClasses(el);
    void el.offsetWidth;
    el.classList.add("cx-fade-in");
  }

  function fadeSwap(outEl, outCls, dur, action, afterFn){
    if(reduced() || !outEl){
      replaying=true;
      try{ action(); } finally { replaying=false; }
      if(afterFn) afterFn();
      return;
    }
    clearAllPending();
    outEl.classList.remove("cx-fade-in","anim-view","anim-frame","anim-tab");
    void outEl.offsetWidth;
    outEl.classList.add(outCls);
    timer=setTimeout(function(){
      timer=null;
      outEl.classList.remove(outCls);
      replaying=true;
      try{ action(); } finally { replaying=false; }
      if(afterFn) afterFn();
    }, dur);
  }

  function isShell(){
    return !!(document.getElementById("desk") && document.getElementById("room"));
  }

  /* ---------- Dashboard shell (index.html) ---------- */
  function shellTarget(btn){
    var desk=document.getElementById("desk");
    var room=document.getElementById("room");
    if(!desk || !room) return null;
    var inDesk=!desk.hidden;

    if(inDesk){
      if(btn.id==="t-vols" || btn.id==="t-refs"){
        if(btn.getAttribute("aria-selected")==="true") return null;
        var panel=document.querySelector(".dpanel:not([hidden])");
        return panel ? {el:panel, cls:"cx-fade-out", dur:TAB_OUT_MS} : null;
      }
      if(btn.id==="t-cosmos" || btn.id==="t-ships" || btn.classList.contains("open") || btn.hasAttribute("data-go")){
        return {el:desk, cls:"cx-view-out", dur:OUT_MS};
      }
      return null;
    }

    if(btn.id==="back"){
      return {el:room, cls:"cx-view-out", dur:OUT_MS};
    }
    if(btn.closest && btn.closest("#swap") && btn.getAttribute("aria-current")!=="page"){
      var fr=document.querySelector("#stage iframe:not([hidden])");
      return {el:fr||room, cls:fr?"cx-frame-out":"cx-view-out", dur:OUT_MS};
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
      var st=shellTarget(btn);
      if(!st) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      fadeSwap(st.el, st.cls, st.dur, function(){ btn.click(); });
      return;
    }

    if(!isTrackerViewButton(btn)) return;
    var cur=activeView();
    if(!cur) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    fadeSwap(cur, "cx-fade-out", TAB_OUT_MS, function(){ btn.click(); }, function(){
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
    fadeSwap(cur, "cx-fade-out", TAB_OUT_MS, function(){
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

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", function(){ addCSS(); watchShellFrames(); });
  else { addCSS(); watchShellFrames(); }
})();
