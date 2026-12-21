/* Cursus unified FAB navigation, collapsible header sync & top-level scroll bridge.
   Injected into embedded subpages (logic, natural, cosmos, ships) by assets/loader.js.
   When running inside the Cursus shell (window.parent !== window):
   1. Hides the subpage's duplicate bottom-right FAB dock/popover (the shell owns it).
   2. On desktop/iPad (>= 680px), upgrades Logica & Natural Philosophy's sticky top bar with
      a 1-tap horizontal rubricated tab strip alongside the Minimize Header button.
   3. When the header is minimized (body.k-hdr-collapsed / body.hdr-collapsed), collapses the
      sticky top bar cleanly and notifies the parent shell so the dedicated Section/Header
      circle appears to the left of the main FAB circle at the bottom right.
   4. Reports document height for native window scroll and handles parent commands:
      select-tab, select-section, maximize-header, toggle-header, sync-nav, scroll-top. */
(function(){
  "use strict";
  if(window.__cursusFabNavLoaded) return;
  window.__cursusFabNavLoaded = true;

  var embedded = false;
  try { embedded = !!(window.parent && window.parent !== window); } catch(e) { embedded = false; }
  if(!embedded) return;

  function detectPageId(){
    if(document.getElementById("k-tab-select") || document.getElementById("k-hdr-toggle")) return "logic";
    if(document.getElementById("tab-select") || document.getElementById("hdr-toggle")) return "natural";
    var s = document.querySelectorAll("script");
    for(var i = 0; i < s.length; i++){
      if(s[i].id === "cursus-fab-nav") continue;
      var txt = s[i].textContent || "";
      var m = /op:"alive",id:"([a-z0-9_-]+)"/.exec(txt);
      if(m) return m[1];
    }
    return "";
  }

  function isScrollableRoom(id){
    return id === "logic" || id === "natural" || id === "mensura" || id === "repetitio";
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
        "html{height:auto!important;min-height:0!important;overflow-y:hidden!important;overflow-x:clip!important;}" +
        "body{height:auto!important;min-height:0!important;overflow-y:hidden!important;overflow-x:clip!important;padding-bottom:96px!important;}" +
        /* When header is minimized, hide the entire sticky bar so the reading canvas is 100% clean
           and the new bottom-right Section/Header circle takes over maximize + tab/section jumping. */
        "body.k-hdr-collapsed .k-sticky,body.hdr-collapsed .sticky{display:none!important;}" +
        "body.k-hdr-collapsed header.k-top,body.hdr-collapsed header.top{display:none!important;}" +
        /* Desktop & iPad landscape (>= 680px): 1-tap horizontal rubricated tab strip in the sticky bar */
        "@media (min-width:680px){" +
        "  .k-navrow,.navrow{flex-wrap:wrap;gap:6px 8px;align-items:flex-start}" +
        "  .k-tab-drop-wrap,.tab-drop-wrap{display:none!important}" +
        "  .k-tabs,.tabs{display:flex!important;flex-wrap:wrap;gap:4px;margin-top:0!important;flex:1;min-width:0;overflow:visible}" +
        "  .k-tabs button,.tabs button{flex:0 0 auto;border:1px solid var(--line,#d9cbae);background:var(--panel,#fbf7ed);color:var(--ink,#22190f);border-radius:2px;padding:5px 9px;font:500 .78rem var(--sans,system-ui,sans-serif);line-height:1.2;min-height:36px;transition:border-color .16s ease,background-color .16s ease,color .16s ease}" +
        "  .k-tabs button:hover,.tabs button:hover{border-color:var(--rubric,#a11a1e);color:var(--rubric,#a11a1e);background:var(--rubric-bg,#f4e5e0)}" +
        "  .k-tabs button[aria-selected='true'],.tabs button[aria-selected='true']{background:var(--rubric,#a11a1e)!important;border-color:var(--rubric,#a11a1e)!important;color:#fbf7ed!important;font-family:var(--serif,Georgia,serif)!important;font-variant:small-caps;letter-spacing:.04em}" +
        "  :root[data-theme='dark'] .k-tabs button[aria-selected='true'],:root[data-theme='dark'] .tabs button[aria-selected='true']{background:#9b1f23!important;border-color:#e05a5d!important;color:#fbf7ed!important}" +
        "}";
    }
    var st = document.createElement("style");
    st.id = "cursus-embed-fab-css";
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  function getTabSelect(){
    return document.getElementById("k-tab-select") || document.getElementById("tab-select");
  }

  function getHeaderToggle(){
    return document.getElementById("k-hdr-toggle") || document.getElementById("hdr-toggle");
  }

  function isCollapsed(){
    return document.body.classList.contains("k-hdr-collapsed") || document.body.classList.contains("hdr-collapsed");
  }

  function collectSections(pageId){
    var sel = pageId === "logic" ? document.getElementById("fp") : document.getElementById("ft");
    if(!sel || !sel.options) return [];
    var out = [];
    for(var i = 0; i < sel.options.length; i++){
      var opt = sel.options[i];
      out.push({
        value: opt.value,
        label: opt.textContent || opt.value,
        active: opt.value === sel.value
      });
    }
    return out;
  }

  function sendTabs(pageId){
    var sel = getTabSelect();
    if(!sel || !sel.options || !sel.options.length){
      postParent({ op: "tabs", id: pageId, title: "", items: [], sections: collectSections(pageId), collapsed: isCollapsed() });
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
    postParent({
      op: "tabs",
      id: pageId,
      title: title,
      items: items,
      sections: collectSections(pageId),
      collapsed: isCollapsed()
    });
  }

  function sendHeaderState(pageId){
    postParent({
      op: "header-state",
      id: pageId,
      collapsed: isCollapsed(),
      sections: collectSections(pageId)
    });
  }

  function setHeaderCollapsed(pageId, wantCollapsed){
    var btn = getHeaderToggle();
    if(isCollapsed() !== !!wantCollapsed){
      if(btn){
        btn.click();
      } else {
        document.body.classList.toggle("k-hdr-collapsed", !!wantCollapsed);
        document.body.classList.toggle("hdr-collapsed", !!wantCollapsed);
      }
    }
    setTimeout(function(){
      sendHeaderState(pageId);
      sendTabs(pageId);
    }, 30);
  }

  function boot(){
    var pageId = detectPageId();
    var scrollable = isScrollableRoom(pageId);
    injectEmbedStyle(scrollable);

    /* Move .k-tabs / .tabs directly inside .k-navrow / .navrow so the Minimize Header button
       and the 1-tap desktop tab strip sit cleanly on one aligned bar. */
    if(scrollable){
      var navRow = document.querySelector(".k-navrow") || document.querySelector(".navrow");
      var tabsEl = document.querySelector(".k-tabs") || document.querySelector(".tabs");
      if(navRow && tabsEl && tabsEl.parentNode !== navRow){
        navRow.appendChild(tabsEl);
      }
      /* Clarify toggle label to "Minimize header" when expanded */
      var lbl = document.getElementById("k-hdr-lbl") || document.getElementById("hdr-lbl");
      if(lbl && /Hide header/i.test(lbl.textContent || "")){
        lbl.textContent = "Minimize header";
      }
    }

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
          var lastCol = isCollapsed();
          var mo = new MutationObserver(function(){
            scheduleMeasure(false);
            var nowCol = isCollapsed();
            if(nowCol !== lastCol){
              lastCol = nowCol;
              sendHeaderState(pageId);
              sendTabs(pageId);
            }
          });
          mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden", "open", "style"] });
        } catch(e) {}
      }
      window.addEventListener("load", function(){ scheduleMeasure(true); sendHeaderState(pageId); sendTabs(pageId); });
      window.addEventListener("resize", function(){ scheduleMeasure(true); });
      document.addEventListener("click", function(){ setTimeout(function(){ scheduleMeasure(false); sendTabs(pageId); sendHeaderState(pageId); }, 40); }, true);
      scheduleMeasure(true);
      setTimeout(function(){ scheduleMeasure(true); sendHeaderState(pageId); sendTabs(pageId); }, 250);
      setTimeout(function(){ scheduleMeasure(true); sendHeaderState(pageId); sendTabs(pageId); }, 900);
    }

    function wireSelect(){
      var sel = getTabSelect();
      if(sel && !sel.__cursusFabWired){
        sel.__cursusFabWired = true;
        sel.addEventListener("change", function(){
          sendTabs(pageId);
          setTimeout(function(){ scheduleMeasure(true); }, 40);
        });
      }
      var partSel = pageId === "logic" ? document.getElementById("fp") : document.getElementById("ft");
      if(partSel && !partSel.__cursusSecWired){
        partSel.__cursusSecWired = true;
        partSel.addEventListener("change", function(){
          sendTabs(pageId);
          setTimeout(function(){ scheduleMeasure(true); }, 40);
        });
      }
      sendTabs(pageId);
      sendHeaderState(pageId);
    }

    wireSelect();
    setTimeout(wireSelect, 300);
    setTimeout(wireSelect, 1000);

    /* Desktop keyboard shortcuts: "/" focuses search, Escape clears search or minimizes/closes */
    if(scrollable){
      document.addEventListener("keydown", function(ev){
        if(ev.key === "/" && !ev.metaKey && !ev.ctrlKey && !ev.altKey){
          var tag = (ev.target && ev.target.tagName) || "";
          if(tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (ev.target && ev.target.isContentEditable)) return;
          var q = document.getElementById("q");
          if(q){
            ev.preventDefault();
            var sel = getTabSelect();
            if(sel && sel.value !== "track"){ sel.value = "track"; sel.dispatchEvent(new Event("change", { bubbles: true })); }
            q.focus();
            q.select && q.select();
          }
        }
      });
    }

    /* The dashboard scrolls, not this frame, and it resizes the frame after an entry opens. So keep
       the entry at the top until its place stops moving (2.5 s at most) or the reader scrolls. */
    function holdInView(id){
      var stop = false, last = null, same = 0, until = Date.now() + 2500, evs = ["wheel", "touchstart", "pointerdown", "keydown"];
      function quit(){ stop = true; evs.forEach(function(n){ window.removeEventListener(n, quit, true); }); }
      evs.forEach(function(n){ window.addEventListener(n, quit, { capture: true, passive: true }); });
      (function step(){
        var el = document.getElementById(id);
        if(stop || !el || Date.now() > until) return quit();
        var y = Math.round(el.getBoundingClientRect().top + (window.scrollY || 0)), h = window.innerHeight;
        same = last && last[0] === y && last[1] === h ? same + 1 : 0; last = [y, h];
        if(same > 6) return quit();
        try{ window.parent.postMessage({ __cursus: 1, op: "reveal", y: el.getBoundingClientRect().top - 12 }, "*"); }catch(e){}
        setTimeout(step, 100);
      })();
    }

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
      } else if(m.op === "select-section"){
        var sel2 = getTabSelect();
        if(sel2 && sel2.value !== "track"){
          sel2.value = "track";
          sel2.dispatchEvent(new Event("change", { bubbles: true }));
        }
        var partSel = pageId === "logic" ? document.getElementById("fp") : document.getElementById("ft");
        if(partSel && typeof m.value === "string"){
          partSel.value = m.value;
          partSel.dispatchEvent(new Event("change", { bubbles: true }));
          var listEl = document.getElementById("list");
          if(listEl){
            listEl.classList.remove("cx-soft-rise");
            void listEl.offsetWidth;
            listEl.classList.add("cx-soft-rise");
          }
        }
        sendTabs(pageId);
        setTimeout(function(){ scheduleMeasure(true); }, 60);
      } else if(m.op === "open-entry"){
        /* another page asks for one entry (Repetitio): both trackers' own go() opens and scrolls to it */
        if(typeof window.go === "function" && typeof m.entry === "string"){
          try{ window.parent.postMessage({ __cursus: 1, op: "opened", entry: m.entry }, "*"); }catch(e){}
          window.go(m.entry);
          sendTabs(pageId);
          scheduleMeasure(true);
          holdInView("e-" + m.entry);
        }
      } else if(m.op === "maximize-header"){
        setHeaderCollapsed(pageId, false);
        setTimeout(function(){ scheduleMeasure(true); }, 60);
      } else if(m.op === "minimize-header"){
        setHeaderCollapsed(pageId, true);
        setTimeout(function(){ scheduleMeasure(true); }, 60);
      } else if(m.op === "toggle-header"){
        setHeaderCollapsed(pageId, !isCollapsed());
        setTimeout(function(){ scheduleMeasure(true); }, 60);
      } else if(m.op === "sync-nav"){
        sendTabs(pageId);
        sendHeaderState(pageId);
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
