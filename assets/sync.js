/* Cursus sync: keeps the trackers' progress in this repo (data/progress/) when the site
   runs outside claude.ai. See CONTEXT.md, "Progress sync".

   The trackers already save through an account interface (window.claude.use("db")) that
   only exists on claude.ai. When sync is turned on in this browser, this file supplies the
   same interface backed by GitHub:
     - get(): reads the record's file from the repo through the GitHub API (always fresh);
       the trackers merge it with this browser's copy exactly as they do with the account.
     - set(): is kept here, not sent. Each change restarts an idle timer; when it runs out,
       the changes are committed. Nothing runs while nothing changes.
     - pushDevice(): manual device -> GitHub push that reads this browser's saved progress
       directly (Logica + edits + Natural Philosophy), fetches fresh SHAs, and commits at once.
       Also triggered by opening ?sync=push when sync is enabled on that device.
     - leaving: hiding or closing the tab sends waiting changes at once; closing with
       changes still waiting also asks the browser to confirm leaving.
     - returning: coming back after a long time away checks the repo once and reloads the
       page if another device synced in the meantime (and nothing is waiting here).
   The review record (doc "review", written by pages/repetitio.html) is merged item by item with the
   copy in the repo before every commit, so reviews done on two devices never overwrite each other.
   Settings and the token stay in this browser only (localStorage "cursus-sync-v1"). */
(function(){
  "use strict";
  var CFG_KEY="cursus-sync-v1", PEND_KEY="cursus-sync-pending-v1";
  var LOGIC_KEY="hugon-logica-merged-v1", NAT_KEY="hugon-natphil-v1", REV_KEY="cursus-repetitio-v1";
  var REPO="dmic7995/Cursus", BRANCH="main", API="https://api.github.com/repos/"+REPO+"/contents/";
  var FILES={ tracker:{path:"data/progress/logic-tracker.json",wrap:true},
              edits:{path:"data/progress/logic-edits.json",wrap:true},
              natphil:{path:"data/progress/natphil.json",wrap:true},
              review:{path:"data/progress/review.json",wrap:true},
              "tracker-v1":{path:"data/progress/tracker-v1.json",wrap:false} };
  var DELAYS=[[2,"2 minutes"],[5,"5 minutes"],[15,"15 minutes"],[30,"30 minutes"],[60,"1 hour"],[180,"3 hours"]];
  var AWAY_CHECK_MIN=10;

  function loadJSON(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)||"null"); return v==null?d:v; }catch(e){ return d; } }
  function saveJSON(k,v){ try{ if(v==null) localStorage.removeItem(k); else localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  var cfg=loadJSON(CFG_KEY,{}); if(!cfg.delay) cfg.delay=15;
  var pending=loadJSON(PEND_KEY,{});         /* doc -> file text waiting to be committed */
  var shas={}, remote={}, loaded=null, timer=null, dueAt=0, busy=null, last=cfg.last||null, err="", statusMsg="", hiddenAt=0;
  var on=!!cfg.token;

  /* ---------- direct device storage inspection ---------- */
  function countObj(o){ return o&&typeof o==="object"?Object.keys(o).length:0; }
  function hasData(doc,o){
    if(!o||typeof o!=="object") return false;
    if(doc==="tracker"||doc==="natphil") return countObj(o.st)>0||countObj(o.sk)>0||countObj(o.nt)>0||(Array.isArray(o.hx)&&o.hx.length>0);
    if(doc==="edits") return countObj(o.edits)>0||countObj(o.gedits)>0||countObj(o.pe)>0;
    if(doc==="review") return countObj(o.r)>0;
    return false;
  }
  function readDeviceRecords(){
    var out={};
    var lg=loadJSON(LOGIC_KEY,null);
    if(lg&&typeof lg==="object"){
      if(lg.s&&hasData("tracker",lg.s)) out.tracker=lg.s;
      if(lg.e&&hasData("edits",lg.e)) out.edits=lg.e;
    }
    var np=loadJSON(NAT_KEY,null);
    if(np&&hasData("natphil",np)) out.natphil=np;
    var rv=loadJSON(REV_KEY,null);
    if(rv&&hasData("review",rv)) out.review=rv;
    return out;
  }
  /* Same rule as merge() in pages/repetitio.html: for each entry the later answer wins. */
  function mergeReview(a,b){
    a=a||{}; b=b||{}; var out={v:1,r:{},set:{},t:Math.max(a.t||0,b.t||0)}, ar=a.r||{}, br=b.r||{};
    Object.keys(ar).concat(Object.keys(br)).sort().forEach(function(k){ var x=ar[k], y=br[k];
      out.r[k]=!x?y:!y?x:(x.u||0)!==(y.u||0)?((x.u||0)>(y.u||0)?x:y):(x.n||0)>=(y.n||0)?x:y; });
    var as=a.set||{}, bs=b.set||{}; out.set=(as.t||0)>=(bs.t||0)?as:bs;
    return out;
  }
  function parseRemote(doc){
    if(!remote[doc]) return null;
    try{ return JSON.parse(remote[doc]); }catch(e){ return null; }
  }
  function summaryLine(rec){
    if(!rec) return "none";
    var st=countObj(rec.st), hx=Array.isArray(rec.hx)?rec.hx.length:0;
    return st+" entries"+(hx?" ("+hx+" log)":"");
  }
  function deviceAhead(){
    var dev=readDeviceRecords(), ahead=[];
    ["tracker","edits","natphil","review"].forEach(function(doc){
      if(!dev[doc]) return;
      var rem=parseRemote(doc);
      if(doc==="review"){ var both=mergeReview(dev.review,rem), had=mergeReview(rem,null); if(JSON.stringify(both.r)!==JSON.stringify(had.r)) ahead.push(doc); return; }
      var lt=dev[doc].t||0, rt=(rem&&rem.t)||0;
      var lc=countObj(dev[doc].st), rc=rem?countObj(rem.st):0;
      if(!rem||lt>rt||lc>rc) ahead.push(doc);
    });
    return ahead;
  }

  /* ---------- GitHub ---------- */
  function b64(s){ var u=new TextEncoder().encode(s), out="", i; for(i=0;i<u.length;i+=0x8000) out+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000)); return btoa(out); }
  function unb64(s){ var bin=atob(s.replace(/\s/g,"")), u=new Uint8Array(bin.length), i; for(i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return new TextDecoder().decode(u); }
  function gh(path,opt){
    opt=opt||{}; var h={"Accept":"application/vnd.github+json","Authorization":"Bearer "+cfg.token,"X-GitHub-Api-Version":"2022-11-28"};
    if(opt.body) h["Content-Type"]="application/json";
    return fetch(API+path+(opt.method?"":"?ref="+BRANCH),{method:opt.method||"GET",headers:h,body:opt.body,keepalive:!!opt.keepalive,cache:"no-store"})
      .then(function(r){ if(r.status===404&&!opt.method) return null;
        return r.json().catch(function(){ return {}; }).then(function(j){ if(!r.ok){ var e=new Error((j&&j.message)||("GitHub "+r.status)); e.status=r.status; throw e; } return j; }); });
  }
  function fetchAll(){
    return Promise.all(Object.keys(FILES).map(function(doc){
      return gh(FILES[doc].path).then(function(j){ if(!j){ remote[doc]=null; delete shas[doc]; return; } shas[doc]=j.sha; remote[doc]=unb64(j.content); });
    }));
  }

  /* ---------- the account interface the dashboard expects ---------- */
  function snap(doc){
    var t=remote[doc]; if(t==null) return {exists:false,data:function(){ return null; }};
    var o; try{ o=JSON.parse(t); }catch(e){ return {exists:false,data:function(){ return null; }}; }
    var d=FILES[doc].wrap? {json:JSON.stringify(o),t:o.t||0} : o;
    return {exists:true,id:doc,data:function(){ return d; }};
  }
  var db={collection:function(){ return {doc:function(doc){ return {
    get:function(){ if(!FILES[doc]) return Promise.resolve({exists:false,data:function(){ return null; }});
      return loaded.then(function(){ return snap(doc); }); },
    set:function(d){ if(!FILES[doc]) return Promise.reject({code:"invalid_argument",message:"Unknown record "+doc});
      var o=FILES[doc].wrap? JSON.parse(d.json) : d;
      pending[doc]=JSON.stringify(o); saveJSON(PEND_KEY,pending); changed(); return Promise.resolve(); }
  }; }}; }};
  if(on){
    loaded=fetchAll().then(function(){
      err="";
      /* If this browser already holds newer local progress from before sync was enabled,
         queue it automatically so "Sync now" is immediately available. */
      var dev=readDeviceRecords();
      deviceAhead().forEach(function(doc){
        if(!pending[doc]&&dev[doc]){ pending[doc]=JSON.stringify(doc==="review"?mergeReview(dev.review,parseRemote("review")):dev[doc]); }
      });
      if(waiting()){ saveJSON(PEND_KEY,pending); changed(); }
      paint();
    },function(e){ err=e.message||String(e); paint(); throw e; });
    loaded.catch(function(){});
    var user={id:function(){ return Promise.resolve("github"); }};
    var shim={use:function(n){ return Promise.resolve(n==="db"?db:n==="user"?user:null); }};
    if(!window.claude) try{ window.claude=shim; }catch(e){}
  }

  /* ---------- idle timer and commits ---------- */
  function waiting(){ return Object.keys(pending).length>0; }
  function changed(){ clearTimeout(timer); dueAt=Date.now()+cfg.delay*60000; timer=setTimeout(function(){ flush("idle"); },cfg.delay*60000); paint(); }
  function stamp(){ var d=new Date(); return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)+" "+("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2); }
  function flush(why,leaving){
    if(!on||!waiting()) return Promise.resolve();
    if(busy) return busy;
    clearTimeout(timer); timer=null; dueAt=0;
    var docs=Object.keys(pending);
    function put(doc,again){
      var text=pending[doc], send=text;
      if(doc==="review") send=JSON.stringify(mergeReview(JSON.parse(text),parseRemote("review")));
      var body={message:"Sync progress: "+doc+" ("+stamp()+", "+why+")",content:b64(send),branch:BRANCH};
      if(shas[doc]) body.sha=shas[doc];
      var json=JSON.stringify(body);
      return gh(FILES[doc].path,{method:"PUT",body:json,keepalive:!!leaving&&json.length<60000}).then(function(j){
        shas[doc]=j.content&&j.content.sha; remote[doc]=send;
        if(pending[doc]===text){ delete pending[doc]; saveJSON(PEND_KEY,pending); }
      },function(e){
        /* another device saved reviews first: take its copy, merge, and send once more */
        if(doc!=="review"||again||leaving||(e.status!==409&&e.status!==422)) throw e;
        return gh(FILES[doc].path).then(function(j){ if(j){ shas[doc]=j.sha; remote[doc]=unb64(j.content); } else { delete shas[doc]; remote[doc]=null; } return put(doc,true); });
      });
    }
    busy=docs.reduce(function(p,doc){ return p.then(function(){ return put(doc,false); }); },Promise.resolve())
    .then(function(){ err=""; last=Date.now(); cfg.last=last; saveJSON(CFG_KEY,cfg); },
          function(e){ err=(e.status===409||e.status===422)?"Another device synced first (or stale SHA): tap Push this device → GitHub to refresh SHAs and push.":(e.message||String(e)); })
    .then(function(){ busy=null; paint(); if(waiting()&&!err) changed(); });
    paint(); return busy;
  }

  /* Manual push: refreshes SHAs from GitHub first, reads this device's saved progress directly
     from localStorage (never overwriting GitHub with empty records), and commits immediately. */
  function pushDevice(why){
    if(!on){ err="Turn on Sync with a GitHub PAT first."; paint(); return Promise.resolve(false); }
    if(busy) return busy;
    err=""; statusMsg="Reading this device & checking GitHub…"; paint();
    var dev=readDeviceRecords();
    var docs=Object.keys(dev);
    if(!docs.length){
      statusMsg="";
      err="No local Cursus progress found in this browser (open Logica or Natural Philosophy first).";
      paint();
      return Promise.resolve(false);
    }
    var job=fetchAll().then(function(){
      var queued=0;
      docs.forEach(function(doc){
        var o=JSON.parse(JSON.stringify(dev[doc]));
        var rem=parseRemote(doc);
        var rt=(rem&&rem.t)||0;
        if(doc==="review") o=mergeReview(o,rem);
        o.t=Math.max(o.t||0, Date.now(), rt+1);
        pending[doc]=JSON.stringify(o);
        queued++;
      });
      /* Persist bumped timestamps locally so this device stays in step */
      if(dev.tracker||dev.edits){
        var lg=loadJSON(LOGIC_KEY,{});
        if(pending.tracker) lg.s=JSON.parse(pending.tracker);
        if(pending.edits) lg.e=JSON.parse(pending.edits);
        saveJSON(LOGIC_KEY,lg);
      }
      if(pending.natphil) saveJSON(NAT_KEY,JSON.parse(pending.natphil));
      if(pending.review) saveJSON(REV_KEY,JSON.parse(pending.review));
      saveJSON(PEND_KEY,pending);
      statusMsg="Pushing "+queued+" record"+(queued===1?"":"s")+" to GitHub…";
      paint();
      return flush(why||"manual device push",false);
    }).then(function(){
      statusMsg=err?"":"Pushed "+docs.join(", ")+" to GitHub ("+stamp()+").";
      paint();
      return !err;
    },function(e){
      statusMsg="";
      err=e.message||String(e);
      paint();
      return false;
    });
    return job;
  }

  document.addEventListener("visibilitychange",function(){
    if(document.visibilityState==="hidden"){ hiddenAt=Date.now(); if(waiting()) flush("left the page",true); return; }
    if(!on||!hiddenAt||Date.now()-hiddenAt<AWAY_CHECK_MIN*60000||waiting()||busy) return;
    var before=JSON.stringify(shas);
    fetchAll().then(function(){ if(JSON.stringify(shas)!==before&&!waiting()) location.reload(); },function(){});
  });
  window.addEventListener("pagehide",function(){ if(waiting()) flush("closed the page",true); });
  window.addEventListener("beforeunload",function(e){ if(on&&waiting()){ flush("closing",true); e.preventDefault(); e.returnValue=""; return ""; } });
  if(on&&waiting()) changed();   /* changes left from the last visit: start the timer again */

  /* ---------- the small sync control ---------- */
  var el=null, panel=null;
  function ago(t){ if(!t) return "never"; var m=Math.round((Date.now()-t)/60000); return m<1?"just now":m<60?m+" min ago":new Date(t).toLocaleString(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}); }
  function label(){
    if(!on) return "Sync: off";
    if(err) return "Sync: problem";
    if(busy||statusMsg.indexOf("Pushing")===0||statusMsg.indexOf("Reading")===0) return "Syncing…";
    if(waiting()) return "Changes waiting · sync in "+Math.max(1,Math.ceil((dueAt-Date.now())/60000))+" min";
    return "Synced "+ago(last);
  }
  var tick=null;  /* refreshes the countdown text once a minute, only while changes wait */
  function paint(){
    if(waiting()&&on&&!tick) tick=setInterval(paint,60000);
    if((!waiting()||!on)&&tick){ clearInterval(tick); tick=null; }
    if(!el) return; el.querySelector("span").textContent=label(); el.classList.toggle("warn",!!err); if(panel&&!panel.hidden) fillPanel(); }
  function css(){
    var s=document.createElement("style");
    s.textContent=".cx-sync{position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:max(12px,env(safe-area-inset-bottom,0px));z-index:2147483000;font:12px/1.35 system-ui,-apple-system,sans-serif}"+
      ".cx-sync>button{border:1px solid rgba(120,100,70,.35);background:rgba(251,247,237,.92);color:#3a2d1c;border-radius:999px;padding:6px 11px;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.12)}"+
      ".cx-sync.warn>button{border-color:#a33;color:#8a1f1f}"+
      "[data-theme=dark] .cx-sync>button{background:rgba(30,26,22,.92);color:#eadfca;border-color:rgba(234,223,202,.3)}"+
      ".cx-sync .cx-p{position:absolute;left:0;bottom:38px;width:320px;max-width:calc(100vw - 24px);background:#fbf7ed;color:#22190f;border:1px solid rgba(120,100,70,.35);border-radius:10px;padding:12px;box-shadow:0 6px 24px rgba(0,0,0,.18)}"+
      "[data-theme=dark] .cx-sync .cx-p{background:#1e1a16;color:#eadfca}"+
      ".cx-sync .cx-p p{margin:0 0 8px}.cx-sync .cx-p label{display:block;margin:8px 0 3px;font-weight:600}"+
      ".cx-sync .cx-p input,.cx-sync .cx-p select{width:100%;box-sizing:border-box;padding:6px;font:inherit}"+
      ".cx-sync .cx-row{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}.cx-sync .cx-row button{padding:6px 10px;cursor:pointer;font:inherit}"+
      ".cx-sync .cx-stat{font-size:11px;opacity:.85;padding:6px 8px;border-radius:6px;background:rgba(120,100,70,.08);margin-bottom:8px}"+
      "[data-theme=dark] .cx-sync .cx-stat{background:rgba(234,223,202,.08)}"+
      ".cx-sync .cx-ok{color:#1f6f3e}[data-theme=dark] .cx-sync .cx-ok{color:#6be0a0}"+
      ".cx-sync .cx-err{color:#a33}[data-theme=dark] .cx-sync .cx-err{color:#ff7b7b}";
    document.head.appendChild(s);
  }
  function fillPanel(){
    var h="", dev=readDeviceRecords(), remL=parseRemote("tracker"), remN=parseRemote("natphil");
    if(on){
      h+="<p><b>"+esc(label())+"</b></p>";
      h+="<div class='cx-stat'><b>This device:</b> Logica "+esc(summaryLine(dev.tracker))+" · NatPhil "+esc(summaryLine(dev.natphil))+" · Review "+countObj(dev.review&&dev.review.r)+"<br>"+
         "<b>GitHub repo:</b> Logica "+esc(summaryLine(remL))+" · NatPhil "+esc(summaryLine(remN))+" · Review "+countObj((parseRemote("review")||{}).r)+"</div>";
      h+="<p>Progress saves to <code>"+REPO+"/data/progress</code> after "+esc(delayName(cfg.delay))+" without changes, on leaving, or when pushed manually below.</p>";
      if(statusMsg) h+="<p class='cx-ok'>"+esc(statusMsg)+"</p>";
      if(err) h+="<p class='cx-err'>"+esc(err)+"</p>";
      h+="<label for='cx-d'>Sync after no changes for</label><select id='cx-d'>"+DELAYS.map(function(d){ return "<option value='"+d[0]+"'"+(d[0]===cfg.delay?" selected":"")+">"+d[1]+"</option>"; }).join("")+"</select>";
      h+="<div class='cx-row'><button type='button' data-a='push'"+(busy?" disabled":"")+">Push this device → GitHub</button>";
      if(waiting()) h+="<button type='button' data-a='now'"+(busy?" disabled":"")+">Flush queued</button>";
      h+="<button type='button' data-a='off'>Turn off</button><button type='button' data-a='close'>Close</button></div>";
    } else {
      h+="<p><b>Progress sync is off in this browser.</b> Progress is kept on this device only.</p>";
      h+="<div class='cx-stat'><b>This device:</b> Logica "+esc(summaryLine(dev.tracker))+" · NatPhil "+esc(summaryLine(dev.natphil))+"</div>";
      h+="<p>To keep it in the repo, create a GitHub fine-grained token for <code>"+REPO+"</code> only, with <i>Contents: Read and write</i>, and paste it here. It stays in this browser; every site on dmic7995.github.io can read it, so keep it limited to this repo and give it an expiry.</p>";
      h+="<label for='cx-t'>Token</label><input id='cx-t' type='password' autocomplete='off' spellcheck='false'>";
      h+="<label for='cx-d'>Sync after no changes for</label><select id='cx-d'>"+DELAYS.map(function(d){ return "<option value='"+d[0]+"'"+(d[0]===cfg.delay?" selected":"")+">"+d[1]+"</option>"; }).join("")+"</select>";
      h+="<div class='cx-row'><button type='button' data-a='on'>Turn on and reload</button><button type='button' data-a='close'>Close</button></div>";
    }
    panel.innerHTML=h;
  }
  function delayName(m){ for(var i=0;i<DELAYS.length;i++) if(DELAYS[i][0]===m) return DELAYS[i][1]; return m+" minutes"; }
  function esc(s){ return String(s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function openPanel(){ if(!panel||!el) return; panel.hidden=false; el.querySelector("button").setAttribute("aria-expanded","true"); fillPanel(); }
  function mount(){
    css(); el=document.createElement("div"); el.className="cx-sync";
    el.innerHTML="<button type='button' aria-expanded='false' title='Progress sync'><span></span></button><div class='cx-p' hidden></div>";
    panel=el.querySelector(".cx-p"); document.body.appendChild(el);
    var btn=el.querySelector("button");
    btn.addEventListener("click",function(){ panel.hidden=!panel.hidden; btn.setAttribute("aria-expanded",String(!panel.hidden)); if(!panel.hidden) fillPanel(); });
    panel.addEventListener("change",function(e){ if(e.target.id==="cx-d"){ cfg.delay=+e.target.value; saveJSON(CFG_KEY,cfg); if(waiting()) changed(); paint(); } });
    panel.addEventListener("click",function(e){ var a=e.target.getAttribute&&e.target.getAttribute("data-a"); if(!a) return;
      if(a==="close"){ panel.hidden=true; btn.setAttribute("aria-expanded","false"); }
      if(a==="now") flush("Sync now");
      if(a==="push") pushDevice("manual device push");
      if(a==="off"){ flush("turned off").then(function(){ delete cfg.token; saveJSON(CFG_KEY,cfg); location.reload(); }); }
      if(a==="on"){ var t=(panel.querySelector("#cx-t").value||"").trim(); if(!t) return; cfg.token=t; saveJSON(CFG_KEY,cfg); location.reload(); }
    });
    paint();
    var acct=document.getElementById("acct");
    if(acct&&on){ var want="Progress syncs to GitHub ("+REPO+") from this browser: after a pause in your changes, and when you leave the page.";
      var fix=function(){ if(acct.textContent!==want) acct.textContent=want; };
      fix(); new MutationObserver(fix).observe(acct,{childList:true,characterData:true,subtree:true}); }
    /* One-tap manual sync link: opening ?sync=push with sync enabled opens the panel and pushes immediately */
    try{
      var sp=new URLSearchParams(location.search);
      if(sp.get("sync")==="push"){
        sp.delete("sync");
        var clean=location.pathname+(sp.toString()?"?"+sp.toString():"")+location.hash;
        try{ history.replaceState(null,"",clean); }catch(e){}
        openPanel();
        if(on) pushDevice("manual link push");
      }
    }catch(e){}
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",mount); else mount();
  window.__cursusSync={
    flush:function(){ return flush("Sync now"); },
    pushDevice:function(why){ return pushDevice(why||"manual console push"); },
    state:function(){ return {on:on,waiting:Object.keys(pending),last:last,err:err,dueAt:dueAt,ahead:deviceAhead()}; }
  };
})();
