/* Cursus unified FAB navigation & top-level scroll bridge.
   Injected into embedded subpages (logic, natural, cosmos, ships) by assets/loader.js.
   When running inside the Cursus shell (window.parent !== window):
   1. Hides the subpage's duplicate bottom-right FAB dock/popover (the shell owns it).
   2. Removes the legacy 50px top padding that used to clear #room .bar.
   3. For scrollable HTML trackers (logic, natural), auto-reports true document height
      so the outer browser window scrolls natively (allowing mobile browser toolbars
      to minimize on scroll down).
   4. Syncs the tracker's internal tab select (#k-tab-select / #tab-select) to the
      shell's bottom-right circle-with-bars popover and handles tab-switch commands. */
(function(){
  "use strict";
  if(window.__cursusFabNavLoaded) return;
  window.__cursusFabNavLoaded = true;

  var embedded = false;
  try { embedded = !!(window.parent && window.parent !== window); } catch(e) { embedded = false; }
  if(!embedded) return;

  function detectPageId(){
    var s = document.querySelectorAll("script");
    for(var i = 0; i < s.length; i++){
      var txt = s[i].textContent || "";
      var m = /op:"alive",id:"([^"]+)"/.exec(txt);
      if(m) return m[1];
    }
    if(document.getElementById("k-tab-select")) return "logic";
    if(document.getElementById("tab-select")) return "natural";
    return "";
  }

  function isScrollableRoom(id){
    return id === "logic" || id === "natural";
  }

  function postParent(msg){
    try {
      msg.__cursus = 1;
      window.parent.postMessage(msg, "*");
    } catch(e) {}
  }

  function injectEmbedStyle(scrollable){
    if(document.getElementById("cursus-embed-fab-css")) return;
    var css =
      "#cursus-fab-dock,#cursus-fab-pop,.cursus-fab-dock,.cursus-fab-popover{display:none!important;}" +
      "body{padding-top:env(safe-area-inset-top,0px)!important;}";
    if(scrollable){
      css +=
        "html{height:auto!important;min-height:0!important;overflow-y:hidden!important;}" +
        "body{height:auto!important;min-height:0!important;overflow-y:hidden!important;padding-bottom:88px!important;}";
    }
    var st = document.createElement("style");
    st.id = "cursus-embed-fab-css";
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  function getTabSelect(){
    return document.getElementById("k-tab-select") || document.getElementById("tab-select");
  }

  function sendTabs(pageId){
    var sel = getTabSelect();
    if(!sel || !sel.options || !sel.options.length){
      postParent({ op: "tabs", id: pageId, title: "", items: [] });
      return;
    }
    var title = pageId === "logic" ? "Logica Tabs"
      : pageId === "natural" ? "Philosophia Naturalis"
      : "Section Tabs";
    var items = [];
    for(var i = 0; i < sel.options.length; i++){
      var opt = sel.options[i];
      items.push({
        value: opt.value,
        label: opt.textContent || opt.value,
        active: opt.value === sel.value
      });
    }
    postParent({ op: "tabs", id: pageId, title: title, items: items });
  }

  function boot(){
    var pageId = detectPageId();
    var scrollable = isScrollableRoom(pageId);
    injectEmbedStyle(scrollable);

    var lastH = 0;
    var rafId = 0;
    function measureHeight(force){
      if(!scrollable || !document.body) return;
      var h = Math.ceil(Math.max(
        document.body.scrollHeight || 0,
        document.body.offsetHeight || 0,
        document.body.getBoundingClientRect ? document.body.getBoundingClientRect().height : 0
      ));
      if(h > 0 && (force || Math.abs(h - lastH) >= 2)){
        lastH = h;
        postParent({ op: "height", id: pageId, height: h });
      }
    }
    function scheduleMeasure(force){
      if(!scrollable) return;
      if(rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(function(){
        rafId = 0;
        measureHeight(!!force);
      });
    }

    if(scrollable){
      if(typeof ResizeObserver === "function" && document.body){
        try {
          var ro = new ResizeObserver(function(){ scheduleMeasure(false); });
          ro.observe(document.body);
        } catch(e) {}
      }
      if(typeof MutationObserver === "function" && document.body){
        try {
          var mo = new MutationObserver(function(){
            scheduleMeasure(false);
          });
          mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden", "open", "style"] });
        } catch(e) {}
      }
      window.addEventListener("load", function(){ scheduleMeasure(true); });
      window.addEventListener("resize", function(){ scheduleMeasure(true); });
      document.addEventListener("click", function(){ setTimeout(function(){ scheduleMeasure(false); sendTabs(pageId); }, 40); }, true);
      scheduleMeasure(true);
      setTimeout(function(){ scheduleMeasure(true); }, 250);
      setTimeout(function(){ scheduleMeasure(true); }, 900);
    }

    function wireSelect(){
      var sel = getTabSelect();
      if(!sel) return;
      if(!sel.__cursusFabWired){
        sel.__cursusFabWired = true;
        sel.addEventListener("change", function(){
          sendTabs(pageId);
          setTimeout(function(){ scheduleMeasure(true); }, 40);
        });
      }
      sendTabs(pageId);
    }

    wireSelect();
    setTimeout(wireSelect, 300);
    setTimeout(wireSelect, 1000);

    window.addEventListener("message", function(ev){
      if(!ev || ev.source !== window.parent) return;
      var m = ev.data;
      if(!m || m.__cursus !== 1 || !m.op) return;
      if(m.op === "select-tab"){
        var sel = getTabSelect();
        if(sel && typeof m.value === "string" && sel.value !== m.value){
          sel.value = m.value;
          sel.dispatchEvent(new Event("change", { bubbles: true }));
        }
        sendTabs(pageId);
        setTimeout(function(){ scheduleMeasure(true); }, 50);
      } else if(m.op === "sync-nav"){
        sendTabs(pageId);
        if(scrollable) scheduleMeasure(true);
      } else if(m.op === "scroll-top"){
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
