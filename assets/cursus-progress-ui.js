/* Cursus class-progress UI alignment (Logica & Philosophia Naturalis):
   1. Re-labels status "rev" from "Reviewed" -> "Done in Class" (preserving all
      existing progress, dates, and history) and adds a new "Reviewed" option
      ("rev2") styled in distinct forest green (--rev2).
   2. Transforms Natural Philosophy's main class progress (#list inside #v-track)
      into Logica's collapsible article/section cards with summary counts,
      full-width segmented progress bar, and bulk status/skip controls.
   3. Apple HIG & Impeccable craft pass: 44px coarse-pointer hit targets,
      :focus-visible rings, prefers-reduced-motion support, dynamic aria-labels,
      scoped MutationObserver, tighter UX copy, and inline Undo toast for bulk edits.
   Only touches the main class progress; leaves Study Guide and all other tabs intact. */
(function(){
  "use strict";
  if(window.__cursusProgressUI) return;
  window.__cursusProgressUI=true;

  var isNat=!!document.getElementById("v-track");
  var openSecs=new Set();
  var busy=false;
  var undoTimer=null;

  function readSavedState(){
    var key=isNat ? "hugon-natphil-v1" : "hugon-logica-merged-v1";
    try{
      var raw=localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    }catch(e){ return null; }
  }

  function addCSS(){
    if(document.getElementById("cursus-prog-ui-css")) return;
    var s=document.createElement("style");
    s.id="cursus-prog-ui-css";
    s.textContent=
      ":root,:root[data-theme=\"light\"]{--rev2:#2b633c;--rev2-bg:#dceadd}" +
      ":root[data-theme=\"dark\"]{--rev2:#6eb884;--rev2-bg:#172e1e}" +
      /* Green styling for the "Reviewed" (rev2) option in both trackers */
      ".entry.s-b-rev2,.cx-entry-rev2{border-left:5px solid var(--rev2)!important}" +
      ".log button.s-rev2{background-color:var(--rev2)!important}" +
      ".cx-legend-rev2{display:inline-flex;align-items:center;gap:4px}" +
      ".cx-legend-rev2 i{display:inline-block;width:12px;height:12px;border-radius:2px;background:var(--rev2);border:1px solid var(--line)}" +
      /* Logica-style collapsible article/section cards for Natural Philosophy #list */
      ".cx-unit{background:var(--panel);border:1px solid var(--rubric-soft);border-radius:3px;margin:10px 0;overflow:hidden;transition:border-color .2s ease}" +
      "@media (hover:hover){.cx-unit:hover{border-color:var(--rubric)}}" +
      ".cx-uhead{width:100%;display:block;text-align:left;background:transparent;border:0;padding:12px 15px 10px;cursor:pointer;color:inherit;min-height:44px}" +
      ".cx-uhead:focus-visible,.cx-ubulk select:focus-visible,.cx-ubulk button:focus-visible,.cx-undo-btn:focus-visible{outline:2px solid var(--rubric);outline-offset:2px}" +
      ".cx-utop{display:flex;align-items:baseline;justify-content:space-between;gap:12px}" +
      ".cx-utitle{font-family:var(--serif);font-size:1.18rem;font-weight:600;line-height:1.25;color:var(--ink);margin:0}" +
      ".cx-utog{flex:none;font-family:var(--sans);font-size:.8rem;color:var(--mute);font-weight:500}" +
      ".cx-umeta{font-family:var(--sans);font-size:max(12px,.78rem);color:var(--mute);margin:3px 0 9px;line-height:1.35}" +
      ".cx-ubar{height:4px;border-radius:2px;background:var(--line);overflow:hidden;display:flex;width:100%}" +
      ".cx-ubar span{display:block;height:100%;transition:width .25s ease}" +
      ".cx-seg-done{background:var(--master)}" +
      ".cx-seg-rev2{background:var(--rev2)}" +
      ".cx-seg-rev{background:var(--water)}" +
      ".cx-seg-prog{background:var(--oil)}" +
      ".cx-ubody{padding:4px 14px 14px;border-top:1px solid var(--line)}" +
      ".cx-ubody[hidden]{display:none}" +
      ".cx-ubulk{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0 10px;font-family:var(--sans);font-size:.84rem;color:var(--mute)}" +
      ".cx-ubulk select{min-height:32px;padding:5px 8px;border:1px solid var(--line);border-radius:2px;background:var(--bg);color:var(--ink);font-size:.84rem}" +
      ".cx-ubulk button{min-height:32px;padding:5px 12px;border:1px solid var(--line);border-radius:2px;background:var(--tint);color:var(--ink);font-size:.84rem;cursor:pointer}" +
      "@media (hover:hover){.cx-ubulk button:hover{border-color:var(--rubric);color:var(--rubric);background:var(--rubric-bg)}}" +
      "@media (pointer:coarse){" +
        ".cx-ubulk select,.cx-ubulk button{min-height:44px;font-size:16px;padding:8px 12px;touch-action:manipulation}" +
      "}" +
      /* Inline Undo toast for reversible bulk status/skip actions */
      "#cx-undo-toast{position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9980;display:inline-flex;align-items:center;gap:12px;padding:10px 14px;background:var(--panel);color:var(--ink);border:1.5px solid var(--rubric);border-radius:4px;box-shadow:0 8px 24px rgba(0,0,0,.22);font-family:var(--sans);font-size:.86rem;max-width:calc(100vw - 28px)}" +
      "#cx-undo-toast[hidden]{display:none}" +
      ".cx-undo-btn{min-height:30px;padding:4px 10px;border:1px solid var(--rubric);border-radius:2px;background:var(--rubric);color:#fbf7ed;font-family:var(--sans);font-size:.82rem;font-weight:600;cursor:pointer}" +
      "@media (pointer:coarse){.cx-undo-btn{min-height:44px;padding:8px 14px}}" +
      "@media (prefers-reduced-motion:reduce){.cx-unit,.cx-ubar span{transition:none!important}}";
    (document.head||document.documentElement).appendChild(s);
  }

  function showUndoToast(message, restoreFn){
    var toast=document.getElementById("cx-undo-toast");
    if(!toast){
      toast=document.createElement("div");
      toast.id="cx-undo-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.innerHTML="";
    var msg=document.createElement("span");
    msg.textContent=message;
    var btn=document.createElement("button");
    btn.type="button";
    btn.className="cx-undo-btn";
    btn.textContent="Undo";
    btn.addEventListener("click", function(){
      if(undoTimer){ clearTimeout(undoTimer); undoTimer=null; }
      toast.hidden=true;
      restoreFn();
    });
    toast.appendChild(msg);
    toast.appendChild(btn);
    toast.hidden=false;
    if(undoTimer) clearTimeout(undoTimer);
    undoTimer=setTimeout(function(){
      toast.hidden=true;
      undoTimer=null;
    }, 6500);
  }

  /* 1. Enhance status dropdowns in BOTH Logica & Natural Philosophy (skip Study Guide selects) */
  function patchSelect(sel, savedSt){
    if(!sel || sel.dataset.sgst || sel.id==="sgset" || sel.id==="tab-select" || sel.id==="k-tab-select") return;
    var optRev=sel.querySelector('option[value="rev"]');
    if(!optRev) return;
    if(optRev.textContent!=="Done in Class") optRev.textContent="Done in Class";
    var optRev2=sel.querySelector('option[value="rev2"]');
    if(!optRev2){
      optRev2=document.createElement("option");
      optRev2.value="rev2";
      optRev2.textContent="Reviewed";
      var optDone=sel.querySelector('option[value="done"]');
      if(optDone) sel.insertBefore(optRev2, optDone);
      else optRev.insertAdjacentElement("afterend", optRev2);
    }
    var eid=sel.dataset.st || (sel.id && sel.id.indexOf("st-")===0 ? sel.id.slice(3) : "");
    if(eid && savedSt && savedSt[eid]==="rev2" && sel.value!=="rev2"){
      sel.value="rev2";
    }
    var art=sel.closest && sel.closest(".entry, .k-entry, [data-entry]");
    if(art){
      var isR2=(sel.value==="rev2") || (eid && savedSt && savedSt[eid]==="rev2");
      art.classList.toggle("s-b-rev2", !!isR2);
      art.classList.toggle("cx-entry-rev2", !!isR2);
    }
  }

  function patchAllSelects(){
    var st=(readSavedState()||{}).st || {};
    var sels=document.querySelectorAll("select");
    for(var i=0;i<sels.length;i++) patchSelect(sels[i], st);
  }

  /* Update legend & visible "reviewed" text labels to reflect "Done in Class" + "Reviewed" */
  function patchLabelsAndLegend(){
    var leg=document.getElementById("legend");
    if(leg && !leg.querySelector(".cx-legend-rev2")){
      var spans=leg.querySelectorAll("span");
      for(var i=0;i<spans.length;i++){
        if(/\breviewed\b/i.test(spans[i].textContent) && !/done in class/i.test(spans[i].textContent)){
          spans[i].innerHTML=spans[i].innerHTML.replace(/reviewed/i, "done in class");
          var sp=document.createElement("span");
          sp.className="cx-legend-rev2";
          sp.innerHTML="<i></i>reviewed";
          spans[i].insertAdjacentElement("afterend", sp);
          break;
        }
      }
    }
    var cnt=document.getElementById("count");
    if(cnt && /\breviewed or mastered\b/i.test(cnt.textContent)){
      var saved=readSavedState();
      var st=(saved && saved.st) || {};
      var r2=0;
      Object.keys(st).forEach(function(k){ if(st[k]==="rev2") r2++; });
      var txt=cnt.textContent.replace(/reviewed or mastered/i, "done in class or mastered");
      if(r2>0 && txt.indexOf("reviewed")<0) txt=txt.replace(/done in class or mastered/i, "done in class or mastered, "+r2+" reviewed");
      if(cnt.textContent!==txt) cnt.textContent=txt;
    }
    if(!isNat){
      var metas=document.querySelectorAll(".k-umeta, .umeta, .u-meta, .sec-meta, .unit-meta, p, span, small");
      for(var j=0;j<metas.length;j++){
        var el=metas[j];
        if(el.children.length>0) continue;
        var t=el.textContent||"";
        if(/\b\d+\s+reviewed\b/.test(t) && !/done in class/i.test(t)){
          el.textContent=t.replace(/(\b\d+\s+)reviewed\b/g, "$1done in class");
        }
      }
    }
  }

  /* 2. Natural Philosophy: group #list sections into Logica-style collapsible article cards */
  function formatSecCounts(c){
    var parts=[];
    if(c.rev)  parts.push(c.rev+" done in class");
    if(c.rev2) parts.push(c.rev2+" reviewed");
    if(c.done) parts.push(c.done+" mastered");
    if(c.prog) parts.push(c.prog+" in progress");
    if(c.sk)   parts.push(c.sk+" skipped in class");
    return parts.join(", ");
  }

  function isFiltered(){
    var q=document.getElementById("q");
    var fs=document.getElementById("fs");
    var fk=document.getElementById("fk");
    var fx=document.getElementById("fx");
    return !!((q && q.value.trim()) || (fs && fs.value!=="*") || (fk && fk.value!=="*") || (fx && fx.value!=="*"));
  }

  function transformNatList(){
    if(!isNat) return;
    var list=document.getElementById("list");
    if(!list) return;
    if(list.querySelector(":scope > .cx-unit")) return;
    var firstH2=list.querySelector(":scope > h2");
    if(!firstH2) return;

    var saved=readSavedState() || {};
    var st=saved.st || {}, sk=saved.sk || {};
    var filtered=isFiltered();
    var groups=[], cur=null;
    var kids=Array.prototype.slice.call(list.children);
    for(var i=0;i<kids.length;i++){
      var ch=kids[i];
      if(ch.tagName==="H2"){
        var sm=ch.querySelector("small");
        var sub=sm ? sm.textContent.trim() : "";
        var titleClone=ch.cloneNode(true);
        var sm2=titleClone.querySelector("small");
        if(sm2) sm2.remove();
        cur={ id: ch.id || ("sec-"+i), title: titleClone.textContent.trim(), sub: sub, entries: [] };
        groups.push(cur);
      } else if(cur && ch.classList.contains("entry")){
        cur.entries.push(ch);
      }
    }
    if(!groups.length) return;

    var frag=document.createDocumentFragment();
    groups.forEach(function(g){
      var c={rev:0, rev2:0, done:0, prog:0, sk:0}, hasOpenEntry=false;
      g.entries.forEach(function(art){
        var id=(art.id||"").replace(/^e-/,"");
        var s=st[id] || "";
        if(s==="rev") c.rev++;
        else if(s==="rev2") c.rev2++;
        else if(s==="done") c.done++;
        else if(s==="prog") c.prog++;
        if(sk[id]) c.sk++;
        if(art.classList.contains("open")) hasOpenEntry=true;
      });

      var isOpen=openSecs.has(g.id) || filtered || hasOpenEntry;
      if(hasOpenEntry) openSecs.add(g.id);

      var tot=g.entries.length || 1;
      var pct=function(n){ return (100*n/tot).toFixed(2)+"%"; };
      var baseMeta=[g.sub, g.entries.length+(g.entries.length===1?" entry":" entries")].filter(Boolean).join(" · ");
      var cntStr=formatSecCounts(c);
      var metaText=cntStr ? (baseMeta+" · "+cntStr) : baseMeta;

      var card=document.createElement("div");
      card.className="cx-unit";
      card.id=g.id;
      card.dataset.sec=g.id;

      var head=document.createElement("button");
      head.type="button";
      head.className="cx-uhead";
      head.setAttribute("aria-expanded", isOpen ? "true" : "false");
      head.innerHTML=
        '<div class="cx-utop"><span class="cx-utitle"></span><span class="cx-utog">'+(isOpen?"Close":"Open")+'</span></div>' +
        '<div class="cx-umeta"></div>' +
        '<div class="cx-ubar" role="img">' +
          '<span class="cx-seg-done" style="width:'+pct(c.done)+'"></span>' +
          '<span class="cx-seg-rev2" style="width:'+pct(c.rev2)+'"></span>' +
          '<span class="cx-seg-rev" style="width:'+pct(c.rev)+'"></span>' +
          '<span class="cx-seg-prog" style="width:'+pct(c.prog)+'"></span>' +
        '</div>';
      head.querySelector(".cx-utitle").textContent=g.title;
      var metaEl=head.querySelector(".cx-umeta");
      metaEl.dataset.base=baseMeta;
      metaEl.textContent=metaText;
      var ubar=head.querySelector(".cx-ubar");
      if(ubar) ubar.setAttribute("aria-label", "Section progress: "+metaText);

      var body=document.createElement("div");
      body.className="cx-ubody";
      body.hidden=!isOpen;

      var bulk=document.createElement("div");
      bulk.className="cx-ubulk";
      bulk.innerHTML=
        '<span>Set All Entries</span>' +
        '<select class="cx-bulk-st" aria-label="Set every entry in this section">' +
          '<option value="__none">Choose status…</option>' +
          '<option value="">Not started</option>' +
          '<option value="prog">In progress</option>' +
          '<option value="rev">Done in Class</option>' +
          '<option value="rev2">Reviewed</option>' +
          '<option value="done">Mastered</option>' +
        '</select>' +
        '<button type="button" class="cx-bulk-sk">Skip All in Class</button>';

      bulk.querySelector(".cx-bulk-st").addEventListener("change", function(ev){
        var val=ev.target.value;
        if(val==="__none") return;
        ev.target.value="__none";
        openSecs.add(g.id);
        var prev=[];
        body.querySelectorAll("select.status[data-st]").forEach(function(sel){
          if(sel.value!==val){
            prev.push({sel: sel, val: sel.value});
            sel.value=val;
            sel.dispatchEvent(new Event("change", {bubbles:true}));
          }
        });
        if(prev.length){
          showUndoToast("Updated "+prev.length+(prev.length===1?" entry":" entries")+" in "+g.title, function(){
            prev.forEach(function(item){
              item.sel.value=item.val;
              item.sel.dispatchEvent(new Event("change", {bubbles:true}));
            });
            setTimeout(refreshUnitBars, 20);
          });
        }
        setTimeout(refreshUnitBars, 20);
      });

      bulk.querySelector(".cx-bulk-sk").addEventListener("click", function(){
        openSecs.add(g.id);
        var toggled=[];
        body.querySelectorAll("button.skipbtn[data-sk]").forEach(function(b){
          if(b.getAttribute("aria-pressed")!=="true"){
            toggled.push(b);
            b.click();
          }
        });
        if(toggled.length){
          showUndoToast("Marked "+toggled.length+(toggled.length===1?" entry":" entries")+" skipped in class", function(){
            toggled.forEach(function(b){ b.click(); });
            setTimeout(refreshUnitBars, 20);
          });
        }
        setTimeout(refreshUnitBars, 20);
      });

      head.addEventListener("click", function(){
        var opening=body.hidden;
        body.hidden=!opening;
        head.setAttribute("aria-expanded", opening ? "true" : "false");
        head.querySelector(".cx-utog").textContent=opening ? "Close" : "Open";
        if(opening) openSecs.add(g.id); else openSecs.delete(g.id);
      });

      body.appendChild(bulk);
      g.entries.forEach(function(art){ body.appendChild(art); });

      card.appendChild(head);
      card.appendChild(body);
      frag.appendChild(card);
    });

    list.innerHTML="";
    list.appendChild(frag);
  }

  function refreshUnitBars(){
    if(!isNat) return;
    var saved=readSavedState() || {};
    var st=saved.st || {}, sk=saved.sk || {};
    document.querySelectorAll("#list > .cx-unit").forEach(function(card){
      var entries=card.querySelectorAll("article.entry");
      var c={rev:0, rev2:0, done:0, prog:0, sk:0};
      entries.forEach(function(art){
        var id=(art.id||"").replace(/^e-/,"");
        var s=st[id] || "";
        if(s==="rev") c.rev++;
        else if(s==="rev2") c.rev2++;
        else if(s==="done") c.done++;
        else if(s==="prog") c.prog++;
        if(sk[id]) c.sk++;
      });
      var tot=entries.length || 1;
      var pct=function(n){ return (100*n/tot).toFixed(2)+"%"; };
      var sd=card.querySelector(".cx-seg-done"); if(sd) sd.style.width=pct(c.done);
      var sr2=card.querySelector(".cx-seg-rev2"); if(sr2) sr2.style.width=pct(c.rev2);
      var sr=card.querySelector(".cx-seg-rev"); if(sr) sr.style.width=pct(c.rev);
      var sp=card.querySelector(".cx-seg-prog"); if(sp) sp.style.width=pct(c.prog);
      var meta=card.querySelector(".cx-umeta");
      var ubar=card.querySelector(".cx-ubar");
      if(meta){
        var base=meta.dataset.base || meta.textContent;
        var cntStr=formatSecCounts(c);
        var full=cntStr ? (base+" · "+cntStr) : base;
        meta.textContent=full;
        if(ubar) ubar.setAttribute("aria-label", "Section progress: "+full);
      }
    });
  }

  function runAll(){
    if(busy) return;
    busy=true;
    try{
      transformNatList();
      patchAllSelects();
      patchLabelsAndLegend();
      refreshUnitBars();
    } finally {
      busy=false;
    }
  }

  document.addEventListener("change", function(ev){
    var t=ev.target;
    if(!t || t.tagName!=="SELECT") return;
    if(t.dataset && t.dataset.st){
      var art=t.closest && t.closest(".entry");
      if(art){
        var isR2=(t.value==="rev2");
        art.classList.toggle("s-b-rev2", isR2);
        art.classList.toggle("cx-entry-rev2", isR2);
      }
      setTimeout(runAll, 30);
    }
  }, false);

  document.addEventListener("click", function(ev){
    var b=ev.target && ev.target.closest ? ev.target.closest("button[data-sk]") : null;
    if(b) setTimeout(runAll, 30);
  }, false);

  function init(){
    addCSS();
    runAll();
    if(typeof MutationObserver!=="undefined"){
      var target=document.getElementById("list") || document.getElementById("v-track") || document.querySelector("main") || document.body;
      var moT=null;
      new MutationObserver(function(){
        if(busy || moT) return;
        moT=setTimeout(function(){ moT=null; runAll(); }, 40);
      }).observe(target, {childList:true, subtree:true});
    }
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
