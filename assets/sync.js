/* Cursus sync: keeps the trackers' progress in this repo (data/progress/) when the site
   runs outside claude.ai. See CONTEXT.md, "Progress sync".

   The trackers already save through an account interface (window.claude.use("db")) that
   only exists on claude.ai. When sync is turned on in this browser, this file supplies the
   same interface backed by GitHub:
     - get(): reads the record's file from the repo through the GitHub API (always fresh);
       the trackers merge it with this browser's copy exactly as they do with the account.
     - set(): is kept here, not sent. Each change restarts an idle timer; when it runs out,
       the changes are committed. Nothing runs while nothing changes.
     - leaving: hiding or closing the tab sends waiting changes at once; closing with
       changes still waiting also asks the browser to confirm leaving.
     - returning: coming back after a long time away checks the repo once and reloads the
       page if another device synced in the meantime (and nothing is waiting here).
   Settings and the token stay in this browser only (localStorage "cursus-sync-v1"). */
(function(){
  "use strict";
  var CFG_KEY="cursus-sync-v1", PEND_KEY="cursus-sync-pending-v1";
  var REPO="dmic7995/Cursus", BRANCH="main", API="https://api.github.com/repos/"+REPO+"/contents/";
  var FILES={ tracker:{path:"data/progress/logic-tracker.json",wrap:true},
              edits:{path:"data/progress/logic-edits.json",wrap:true},
              natphil:{path:"data/progress/natphil.json",wrap:true},
              "tracker-v1":{path:"data/progress/tracker-v1.json",wrap:false} };
  var DELAYS=[[2,"2 minutes"],[5,"5 minutes"],[15,"15 minutes"],[30,"30 minutes"],[60,"1 hour"],[180,"3 hours"]];
  var AWAY_CHECK_MIN=10;

  function loadJSON(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)||"null"); return v==null?d:v; }catch(e){ return d; } }
  function saveJSON(k,v){ try{ if(v==null) localStorage.removeItem(k); else localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  var cfg=loadJSON(CFG_KEY,{}); if(!cfg.delay) cfg.delay=15;
  var pending=loadJSON(PEND_KEY,{});         /* doc -> file text waiting to be committed */
  var shas={}, remote={}, loaded=null, timer=null, dueAt=0, busy=null, last=cfg.last||null, err="", hiddenAt=0;
  var on=!!cfg.token;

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
    loaded=fetchAll().then(function(){ err=""; paint(); },function(e){ err=e.message||String(e); paint(); throw e; });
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
    busy=docs.reduce(function(p,doc){ return p.then(function(){
      var text=pending[doc], body={message:"Sync progress: "+doc+" ("+stamp()+", "+why+")",content:b64(text),branch:BRANCH};
      if(shas[doc]) body.sha=shas[doc];
      var json=JSON.stringify(body);
      return gh(FILES[doc].path,{method:"PUT",body:json,keepalive:!!leaving&&json.length<60000}).then(function(j){
        shas[doc]=j.content&&j.content.sha; remote[doc]=text;
        if(pending[doc]===text){ delete pending[doc]; saveJSON(PEND_KEY,pending); }
      }); }); },Promise.resolve())
    .then(function(){ err=""; last=Date.now(); cfg.last=last; saveJSON(CFG_KEY,cfg); },
          function(e){ err=(e.status===409||e.status===422)?"Another device synced first: reload this page to merge, then it syncs again.":(e.message||String(e)); })
    .then(function(){ busy=null; paint(); if(waiting()&&!err) changed(); });
    paint(); return busy;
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
    if(busy) return "Syncing…";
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
    s.textContent=".cx-sync{position:fixed;left:12px;bottom:12px;z-index:2147483000;font:12px/1.3 system-ui,-apple-system,sans-serif}"+
      ".cx-sync>button{border:1px solid rgba(120,100,70,.35);background:rgba(251,247,237,.92);color:#3a2d1c;border-radius:999px;padding:5px 10px;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.12)}"+
      ".cx-sync.warn>button{border-color:#a33;color:#8a1f1f}"+
      "[data-theme=dark] .cx-sync>button{background:rgba(30,26,22,.92);color:#eadfca;border-color:rgba(234,223,202,.3)}"+
      ".cx-sync .cx-p{position:absolute;left:0;bottom:34px;width:300px;max-width:calc(100vw - 24px);background:#fbf7ed;color:#22190f;border:1px solid rgba(120,100,70,.35);border-radius:10px;padding:12px;box-shadow:0 6px 24px rgba(0,0,0,.18)}"+
      "[data-theme=dark] .cx-sync .cx-p{background:#1e1a16;color:#eadfca}"+
      ".cx-sync .cx-p p{margin:0 0 8px}.cx-sync .cx-p label{display:block;margin:8px 0 3px;font-weight:600}"+
      ".cx-sync .cx-p input,.cx-sync .cx-p select{width:100%;box-sizing:border-box;padding:5px;font:inherit}"+
      ".cx-sync .cx-row{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}.cx-sync .cx-row button{padding:5px 9px;cursor:pointer;font:inherit}"+
      ".cx-sync .cx-err{color:#a33}";
    document.head.appendChild(s);
  }
  function fillPanel(){
    var h="";
    if(on){
      h+="<p><b>"+esc(label())+"</b></p>";
      h+="<p>Progress is saved to <code>"+REPO+"/data/progress</code> after "+esc(delayName(cfg.delay))+" without changes, and when you leave or close this page.</p>";
      if(err) h+="<p class='cx-err'>"+esc(err)+"</p>";
      h+="<label for='cx-d'>Sync after no changes for</label><select id='cx-d'>"+DELAYS.map(function(d){ return "<option value='"+d[0]+"'"+(d[0]===cfg.delay?" selected":"")+">"+d[1]+"</option>"; }).join("")+"</select>";
      h+="<div class='cx-row'><button type='button' data-a='now'"+(waiting()?"":" disabled")+">Sync now</button><button type='button' data-a='off'>Turn off on this device</button><button type='button' data-a='close'>Close</button></div>";
    } else {
      h+="<p><b>Progress sync is off in this browser.</b> Progress is kept on this device only.</p>";
      h+="<p>To keep it in the repo, create a GitHub fine-grained token for <code>"+REPO+"</code> only, with <i>Contents: Read and write</i>, and paste it here. It stays in this browser; every site on dmic7995.github.io can read it, so keep it limited to this repo and give it an expiry.</p>";
      h+="<label for='cx-t'>Token</label><input id='cx-t' type='password' autocomplete='off' spellcheck='false'>";
      h+="<label for='cx-d'>Sync after no changes for</label><select id='cx-d'>"+DELAYS.map(function(d){ return "<option value='"+d[0]+"'"+(d[0]===cfg.delay?" selected":"")+">"+d[1]+"</option>"; }).join("")+"</select>";
      h+="<div class='cx-row'><button type='button' data-a='on'>Turn on and reload</button><button type='button' data-a='close'>Close</button></div>";
    }
    panel.innerHTML=h;
  }
  function delayName(m){ for(var i=0;i<DELAYS.length;i++) if(DELAYS[i][0]===m) return DELAYS[i][1]; return m+" minutes"; }
  function esc(s){ return String(s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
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
      if(a==="off"){ flush("turned off").then(function(){ delete cfg.token; saveJSON(CFG_KEY,cfg); location.reload(); }); }
      if(a==="on"){ var t=(panel.querySelector("#cx-t").value||"").trim(); if(!t) return; cfg.token=t; saveJSON(CFG_KEY,cfg); location.reload(); }
    });
    paint();
    var acct=document.getElementById("acct");
    if(acct&&on){ var want="Progress syncs to GitHub ("+REPO+") from this browser: after a pause in your changes, and when you leave the page.";
      var fix=function(){ if(acct.textContent!==want) acct.textContent=want; };
      fix(); new MutationObserver(fix).observe(acct,{childList:true,characterData:true,subtree:true}); }
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",mount); else mount();
  window.__cursusSync={flush:function(){ return flush("Sync now"); },state:function(){ return {on:on,waiting:Object.keys(pending),last:last,err:err,dueAt:dueAt}; }};
})();
