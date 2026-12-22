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

  var VEIL_ID="cx-veil";
  var STYLE_ID="cursus-view-transitions-css";
  var FADE_OUT_MS=210;
  var FADE_IN_MS=280;

  function prefersReduced(){
    try{
      var attr=document.documentElement && document.documentElement.getAttribute("data-motion");
      if(attr==="reduced") return true;
      if(attr==="full") return false;
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }catch(e){ return false; }
  }

  function isShell(){
    return !!(document.getElementById("desk") && document.getElementById("room") && document.getElementById("stage"));
  }

  function addCSS(){
    if(document.getElementById(STYLE_ID)) return;
    var s=document.createElement("style");
    s.id=STYLE_ID;
    s.textContent=
      "#"+VEIL_ID+"{" +
        "position:fixed;inset:0;z-index:9950;pointer-events:none;opacity:0;" +
        "background:" +
          "radial-gradient(ellipse 78% 62% at 50% 42%,color-mix(in srgb,var(--panel,#fbf7ed) 72%,transparent) 0%,transparent 72%)," +
          "linear-gradient(180deg,color-mix(in srgb,var(--bg,#f7f0de) 92%,var(--panel,#fbf7ed)) 0%,var(--bg,#f7f0de) 100%);" +
        "transform:translateZ(0);will-change:opacity;" +
        "transition:opacity "+FADE_OUT_MS+"ms cubic-bezier(.22,1,.36,1);" +
      "}" +
      "#"+VEIL_ID+"::before{" +
        "content:\"\";position:absolute;inset:14px;pointer-events:none;" +
        "border:1px solid color-mix(in srgb,var(--rubric,#a11a1e) 26%,var(--line,#d9cbae));" +
        "border-radius:10px;" +
        "box-shadow:inset 0 0 0 3px color-mix(in srgb,var(--gilt,#866a2a) 16%,transparent);" +
      "}" +
      "#"+VEIL_ID+"::after{" +
        "content:\"CURSUS · MENSURA\";" +
        "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);" +
        "font-family:var(--serif);font-size:clamp(1.05rem,.9rem + .45vw,1.35rem);font-weight:600;" +
        "letter-spacing:.22em;text-transform:uppercase;" +
        "color:color-mix(in srgb,var(--rubric,#a11a1e) 76%,var(--ink,#22190f));" +
        "padding:10px 22px;border-radius:999px;" +
        "background:color-mix(in srgb,var(--panel,#fbf7ed) 82%,transparent);" +
        "border:1px solid color-mix(in srgb,var(--rubric,#a11a1e) 24%,var(--line,#d9cbae));" +
        "box-shadow:0 8px 24px -10px var(--lg-shadow,rgba(0,0,0,.22));" +
      "}" +
      "#"+VEIL_ID+".on{opacity:1;pointer-events:auto;transition-duration:"+FADE_OUT_MS+"ms}" +
      "#"+VEIL_ID+".fading-in{opacity:0;pointer-events:none;transition-duration:"+FADE_IN_MS+"ms}" +
      "body.cx-pane-out{opacity:0!important;transition:opacity "+FADE_OUT_MS+"ms cubic-bezier(.22,1,.36,1)!important}" +
      "body.cx-pane-in{opacity:1!important;transition:opacity "+FADE_IN_MS+"ms cubic-bezier(.22,1,.36,1)!important}" +
      "@media (prefers-reduced-transparency:reduce){" +
        "#"+VEIL_ID+"::after{background:var(--panel,#fbf7ed)!important}" +
      "}" +
      "@media (prefers-reduced-motion:reduce){" +
        ":root:not([data-motion=\"full\"]) #"+VEIL_ID+",:root:not([data-motion=\"full\"]) body.cx-pane-out,:root:not([data-motion=\"full\"]) body.cx-pane-in{transition:none!important}" +
      "}" +
      ":root[data-motion=\"reduced\"] #"+VEIL_ID+"," +
      ":root[data-motion=\"reduced\"] body.cx-pane-out," +
      ":root[data-motion=\"reduced\"] body.cx-pane-in{transition:none!important}";
    (document.head||document.documentElement).appendChild(s);
  }

  function ensureVeil(){
    if(!isShell() || !document.body) return null;
    var v=document.getElementById(VEIL_ID);
    if(!v){
      v=document.createElement("div");
      v.id=VEIL_ID;
      v.setAttribute("aria-hidden","true");
      document.body.appendChild(v);
    }
    return v;
  }

  function setVeilOpaque(v){
    if(!v) return;
    v.classList.remove("fading-in");
    v.classList.add("on");
  }

  function fadeVeilOut(v){
    if(!v) return;
    if(prefersReduced()){
      v.classList.remove("on","fading-in");
      return;
    }
    v.classList.add("on");
    void v.offsetWidth;
    v.classList.add("fading-in");
    window.setTimeout(function(){
      if(v.classList.contains("fading-in")){
        v.classList.remove("on","fading-in");
      }
    }, FADE_IN_MS + 40);
  }

  /* Dashboard shell transition hooks: fade out current view, swap, then fade in */
  function wrapShellHooks(){
    if(!isShell()) return;
    var v=ensureVeil();
    if(!v) return;

    function wrapGlobalFn(name, isEnter){
      var orig=window[name];
      if(typeof orig!=="function" || orig.__cxWrapped) return;
      var pendingTimer=0;
      var wrapped=function(){
        var args=arguments;
        var ctx=this;
        if(prefersReduced()){
          return orig.apply(ctx, args);
        }
        setVeilOpaque(v);
        if(pendingTimer){ window.clearTimeout(pendingTimer); pendingTimer=0; }
        pendingTimer=window.setTimeout(function(){
          pendingTimer=0;
          var ret=orig.apply(ctx, args);
          window.requestAnimationFrame(function(){
            window.requestAnimationFrame(function(){
              fadeVeilOut(v);
            });
          });
          return ret;
        }, isEnter ? 90 : 120);
      };
      wrapped.__cxWrapped=true;
      window[name]=wrapped;
    }

    wrapGlobalFn("openVol", true);
    wrapGlobalFn("openAid", true);
    wrapGlobalFn("goBack", false);
  }

  /* Smooth in-page pane / tab fade for logic.html and natural.html */
  function installPaneTransitions(){
    if(isShell()) return;
    if(!document.body) return;

    function fadeSwap(mutator){
      if(prefersReduced()){
        mutator();
        return;
      }
      document.body.classList.remove("cx-pane-in");
      document.body.classList.add("cx-pane-out");
      window.setTimeout(function(){
        mutator();
        document.body.classList.remove("cx-pane-out");
        document.body.classList.add("cx-pane-in");
        window.setTimeout(function(){
          document.body.classList.remove("cx-pane-in");
        }, FADE_IN_MS + 30);
      }, 110);
    }

    document.addEventListener("click", function(ev){
      var t=ev.target && ev.target.closest ? ev.target.closest("button, [role=\"tab\"], .tab, .k-tab") : null;
      if(!t) return;
      var sel=t.getAttribute("data-tab") || t.getAttribute("data-view") || t.getAttribute("aria-controls");
      if(!sel) return;
      if(prefersReduced()) return;
      fadeSwap(function(){});
    }, true);
  }

  /* Keep WebGL/iframe surfaces paused when hidden so Safari GPU/CPU stays calm */
  function syncFramesActive(){
    if(!isShell()) return;
    var room=document.getElementById("room");
    var roomVisible=!!(room && !room.hidden);
    var iframes=document.querySelectorAll("#stage iframe");
    for(var i=0;i<iframes.length;i++){
      var f=iframes[i];
      var frameVisible=roomVisible && !f.hidden && f.style.display!=="none";
      try{
        f.setAttribute("aria-hidden", frameVisible ? "false" : "true");
        if(f.contentWindow){
          f.contentWindow.postMessage({ __cursus: 1, op: "frame-active", active: frameVisible }, "*");
        }
      }catch(e){}
    }
  }

  function watchShellFrames(){
    if(!isShell()) return;
    syncFramesActive();
    if(typeof MutationObserver==="undefined") return;
    var room=document.getElementById("room");
    var stage=document.getElementById("stage");
    var mo=new MutationObserver(syncFramesActive);
    if(room) mo.observe(room, { attributes: true, attributeFilter: ["hidden", "class"] });
    if(stage) mo.observe(stage, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "style"] });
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

  /* Instant localStorage first-paint snapshot cache for dashboard counts & active view */
  var SNAP_KEY="cursus-first-paint-v1";

  function applyDashboardSnapshot(){
    if(!isShell()) return;
    try{
      var raw=localStorage.getItem(SNAP_KEY);
      if(!raw) return;
      var snap=JSON.parse(raw);
      if(!snap || typeof snap!=="object") return;
      var counts=snap.counts || {};
      Object.keys(counts).forEach(function(id){
        var info=counts[id];
        if(!info) return;
        var card=document.getElementById("card-"+id);
        if(!card) return;
        var cntEl=card.querySelector("[data-count], .count, .vcount");
        if(cntEl && info.count && !cntEl.textContent.trim()){
          cntEl.textContent=info.count;
        }
        var svEl=card.querySelector("[data-save], .save, .vsave");
        if(svEl && info.save && !svEl.textContent.trim()){
          svEl.textContent=info.save;
        }
      });
    }catch(e){}
  }

  function persistDashboardSnapshot(){
    if(!isShell()) return;
    try{
      var counts={};
      document.querySelectorAll(".vol[id^='card-']").forEach(function(card){
        var id=card.id.slice(5);
        var cntEl=card.querySelector("[data-count], .count, .vcount");
        var svEl=card.querySelector("[data-save], .save, .vsave");
        var cTxt=cntEl ? cntEl.textContent.trim() : "";
        var sTxt=svEl ? svEl.textContent.trim() : "";
        if(cTxt || sTxt){
          counts[id]={ count: cTxt, save: sTxt };
        }
      });
      localStorage.setItem(SNAP_KEY, JSON.stringify({ ts: Date.now(), counts: counts }));
    }catch(e){}
  }

  function clearInitialVeilWhenReady(v0){
    if(!v0) return;
    var cleared=false;
    function release(){
      if(cleared) return;
      cleared=true;
      fadeVeilOut(v0);
    }
    var room=document.getElementById("room");
    var stage=document.getElementById("stage");
    var mo=null;
    if(typeof MutationObserver==="undefined"){
      window.setTimeout(release, 600);
      return;
    }
    function checkReady(){
      var visFrame=stage && stage.querySelector("iframe:not([hidden])");
      if(room && !room.hidden && visFrame){
        if(mo) mo.disconnect();
        window.requestAnimationFrame(function(){
          window.requestAnimationFrame(release);
        });
      }
    }
    mo=new MutationObserver(checkReady);
    if(room) mo.observe(room, { attributes: true, attributeFilter: ["hidden", "class"] });
    if(stage) mo.observe(stage, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "style"] });
    checkReady();
    window.setTimeout(function(){
      if(mo) mo.disconnect();
      release();
    }, 1800);
  }

  function boot(){
    addCSS();
    if(isShell()){
      applyDashboardSnapshot();
      window.setTimeout(persistDashboardSnapshot, 800);
      window.addEventListener("pagehide", persistDashboardSnapshot, { passive: true });
      if(document.body){
        var h="";
        try{ h=(location.hash || "").replace(/^#/, ""); }catch(e){}
        if(h){
          var v0=ensureVeil();
          setVeilOpaque(v0);
          clearInitialVeilWhenReady(v0);
        }
      }
    }
    watchShellFrames();
    wrapShellHooks();
    installPaneTransitions();
    registerOfflineSW();
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
