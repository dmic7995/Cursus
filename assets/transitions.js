/* Cursus view transitions (macOS Safari + iPad Safari + Brave/Chrome/Firefox)
   and Offline Service Worker registration:
   Uses a GPU-composited full-viewport cross-fade veil (#cx-veil) in the
   dashboard shell so macOS Safari WebKit/WebGL iframes fade out and in just as
   smoothly as on iPad Safari (where animating opacity directly on blob/WebGL
   iframes can otherwise snap). Also handles smooth fade-out -> fade-in for
   in-tracker tab/view switches, respects prefers-reduced-motion, registers
   ./sw.js so regular tabs in iPad Safari, macOS Safari, and Brave work offline,
   and keeps initial dashboard / tab hydration flash-free. */
(function(){
  "use strict";
  if(window.__cursusTransitions) return;
  window.__cursusTransitions=true;

  var VEIL_ID="cx-veil";
  var STYLE_ID="cx-veil-css";
  var FADE_MS=165;
  var busy=false;
  var queued=null;

  function reducedMotion(){
    try{
      var m=document.documentElement.getAttribute("data-motion");
      if(m==="reduced") return true;
      if(m==="full") return false;
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }catch(e){ return false; }
  }

  function isShell(){
    return !!(document.getElementById("stage") && document.getElementById("room") && document.getElementById("desk"));
  }

  function isTracker(){
    return !!(document.getElementById("tab-select") || document.getElementById("k-tab-select") || document.getElementById("hdr-toggle") || document.getElementById("k-hdr-toggle"));
  }

  function addCSS(){
    if(document.getElementById(STYLE_ID)) return;
    var s=document.createElement("style");
    s.id=STYLE_ID;
    s.textContent=
      "#"+VEIL_ID+"{" +
        "position:fixed;inset:0;z-index:9990;pointer-events:none;" +
        "background:var(--bg,#f7f0de);opacity:0;" +
        "transition:opacity "+FADE_MS+"ms cubic-bezier(.22,1,.36,1);" +
        "will-change:opacity;" +
      "}" +
      "#"+VEIL_ID+".is-on{opacity:1}" +
      "#"+VEIL_ID+".is-instant{transition:none!important}" +
      ":root[data-cx-booting=\"1\"] #desk,:root[data-cx-booting=\"1\"] #room," +
      ":root[data-cx-booting=\"1\"] .wrap,:root[data-cx-booting=\"1\"] .k-wrap," +
      ":root[data-cx-booting=\"1\"] .k-pane,:root[data-cx-booting=\"1\"] .pane{" +
        "opacity:0!important;" +
      "}" +
      "#desk,#room,.wrap,.k-wrap,.k-pane,.pane{" +
        "transition:opacity "+FADE_MS+"ms cubic-bezier(.22,1,.36,1);" +
      "}" +
      "@media (prefers-reduced-motion:reduce){" +
        "#"+VEIL_ID+"{transition-duration:60ms}" +
        "#desk,#room,.wrap,.k-wrap,.k-pane,.pane{transition-duration:60ms}" +
      "}" +
      ":root[data-motion=\"reduced\"] #"+VEIL_ID+"{transition-duration:60ms}" +
      ":root[data-motion=\"reduced\"] #desk,:root[data-motion=\"reduced\"] #room," +
      ":root[data-motion=\"reduced\"] .wrap,:root[data-motion=\"reduced\"] .k-wrap," +
      ":root[data-motion=\"reduced\"] .k-pane,:root[data-motion=\"reduced\"] .pane{" +
        "transition-duration:60ms" +
      "}";
    (document.head||document.documentElement).appendChild(s);
  }

  function clearBootReveal(){
    if(!document.documentElement.hasAttribute("data-cx-booting")) return;
    var reveal=function(){
      document.documentElement.removeAttribute("data-cx-booting");
    };
    if(typeof requestAnimationFrame==="function"){
      requestAnimationFrame(function(){ requestAnimationFrame(reveal); });
    } else {
      setTimeout(reveal, 0);
    }
  }

  function ensureVeil(){
    addCSS();
    var v=document.getElementById(VEIL_ID);
    if(!v && document.body){
      v=document.createElement("div");
      v.id=VEIL_ID;
      v.setAttribute("aria-hidden","true");
      document.body.appendChild(v);
    }
    return v;
  }

  function showVeil(instant){
    var v=ensureVeil();
    if(!v) return;
    if(instant || reducedMotion()) v.classList.add("is-instant");
    else v.classList.remove("is-instant");
    void v.offsetWidth;
    v.classList.add("is-on");
  }

  function hideVeil(instant){
    var v=document.getElementById(VEIL_ID);
    if(!v) return;
    if(instant || reducedMotion()) v.classList.add("is-instant");
    else v.classList.remove("is-instant");
    void v.offsetWidth;
    v.classList.remove("is-on");
  }

  function syncFramesActive(){
    if(!isShell()) return;
    var room=document.getElementById("room");
    var inRoom=!!(room && !room.hidden);
    var iframes=document.querySelectorAll("#stage iframe");
    for(var i=0;i<iframes.length;i++){
      var f=iframes[i];
      var active=inRoom && !f.hidden && f.style.display!=="none";
      try{
        if(f.contentWindow){
          f.contentWindow.postMessage({__cursus:1,op:"frame-active",active:active}, "*");
        }
      }catch(e){}
    }
  }

  function fadeSwap(mutator){
    if(reducedMotion()){
      mutator();
      syncFramesActive();
      return;
    }
    if(busy){ queued=mutator; return; }
    busy=true;

    var useVeil=isShell();
    var targets=[];
    if(!useVeil){
      var panes=document.querySelectorAll(".k-pane:not([hidden]), .pane:not([hidden]), .k-view.on, .view.on");
      for(var i=0;i<panes.length;i++) targets.push(panes[i]);
    }

    if(useVeil) showVeil(false);
    else targets.forEach(function(el){ el.style.opacity="0"; });

    setTimeout(function(){
      try{ mutator(); }
      finally{
        syncFramesActive();
        var reveal=function(){
          if(useVeil){
            hideVeil(false);
          } else {
            var after=document.querySelectorAll(".k-pane:not([hidden]), .pane:not([hidden]), .k-view.on, .view.on");
            for(var j=0;j<after.length;j++){
              after[j].style.opacity="0";
              void after[j].offsetWidth;
              after[j].style.opacity="";
            }
          }
          setTimeout(function(){
            busy=false;
            var next=queued;
            queued=null;
            if(next) fadeSwap(next);
          }, FADE_MS+20);
        };
        if(typeof requestAnimationFrame==="function") requestAnimationFrame(reveal);
        else reveal();
      }
    }, FADE_MS);
  }

  function wrapGlobal(name){
    var fn=window[name];
    if(typeof fn!=="function" || fn.__cxWrapped) return;
    var wrapped=function(){
      var args=arguments, ctx=this;
      fadeSwap(function(){ return fn.apply(ctx, args); });
    };
    wrapped.__cxWrapped=true;
    window[name]=wrapped;
  }

  function hookTrackerControls(){
    if(!isTracker()) return;
    document.addEventListener("change", function(ev){
      var t=ev.target;
      if(!t || t.tagName!=="SELECT") return;
      if(t.id==="tab-select" || t.id==="k-tab-select"){
        var nextVal=t.value;
        var sel=document.getElementById("tab-select") || document.getElementById("k-tab-select");
        if(sel && sel.dataset.cxSkipping){ delete sel.dataset.cxSkipping; return; }
        ev.preventDefault();
        ev.stopImmediatePropagation();
        fadeSwap(function(){
          if(!sel) return;
          sel.value=nextVal;
          sel.dataset.cxSkipping="1";
          sel.dispatchEvent(new Event("change", {bubbles:true}));
        });
      }
    }, true);

    document.addEventListener("click", function(ev){
      var btn=ev.target && ev.target.closest ? ev.target.closest(".k-tab, .tab, [role='tab'], [data-tab]") : null;
      if(!btn) return;
      if(btn.dataset.cxSkipping){ delete btn.dataset.cxSkipping; return; }
      if(btn.getAttribute("aria-selected")==="true" || btn.classList.contains("on") || btn.classList.contains("active")) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      fadeSwap(function(){
        btn.dataset.cxSkipping="1";
        btn.click();
      });
    }, true);
  }

  function watchShellFrames(){
    if(!isShell()) return;
    wrapGlobal("navigate");
    wrapGlobal("show");
    wrapGlobal("goHome");

    window.addEventListener("pageshow", function(ev){
      if(ev.persisted){
        clearBootReveal();
        hideVeil(true);
        syncFramesActive();
      }
    });

    var stage=document.getElementById("stage");
    if(stage && typeof MutationObserver==="function"){
      new MutationObserver(function(){
        clearBootReveal();
        syncFramesActive();
      }).observe(stage, {
        subtree:true, childList:true, attributes:true,
        attributeFilter:["hidden","style","class","src"]
      });
    }

    var room=document.getElementById("room");
    if(room && typeof MutationObserver==="function"){
      new MutationObserver(function(){
        clearBootReveal();
        syncFramesActive();
      }).observe(room, {
        attributes:true, attributeFilter:["hidden","class"]
      });
    }
    syncFramesActive();
  }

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

  function boot(){
    addCSS();
    ensureVeil();
    watchShellFrames();
    hookTrackerControls();
    registerOfflineSW();
    if(document.readyState==="complete"){
      clearBootReveal();
      hideVeil(true);
    } else {
      window.addEventListener("load", function(){
        clearBootReveal();
        hideVeil(true);
      }, { once: true });
    }
    setTimeout(function(){
      clearBootReveal();
      hideVeil(true);
    }, 900);
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
