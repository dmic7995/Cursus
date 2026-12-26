/* Cursus loader. Rebuilds each embedded page from pages/*.html and data/**,
   puts it in window.__CURSUS_TPL[id] exactly as the single-file tracker had it,
   then starts the dashboard. See CONTEXT.md before editing.

   Placeholders (always a JSON string, so every file stays valid JSON/JS):
     "@@CURSUS:raw:<path>@@"               -> the trimmed text of <path>
     "@@CURSUS:arr:<sep base64>:<p1>|<p2>@@" -> "[" + inner(p1) + sep + inner(p2) ... + "]"
   inner() is a file's trimmed text without its outer [ ]. Placeholders inside
   fetched files are resolved too. Paths are relative to index.html. */
(function(){
  "use strict";
  var RE=/"@@CURSUS:(raw|arr):([^"@]*)@@"/g;
  var memo={};

  /* A cut-off download, or a filter's block page sent as "200 OK", is not the file. The ends tell. */
  function whole(rel,t){
    t=t.trim();
    if(/\.json$/.test(rel)) return /^[\[{]/.test(t)&&t.slice(-1)===(t.charAt(0)==="["?"]":"}");
    if(/\.html$/.test(rel)) return /^<(!|html)/i.test(t)?/<\/html>$/i.test(t):t!=="";
    return !/^<(!doctype|html)/i.test(t);
  }
  function text(rel,again){
    return fetch(rel,{cache:again?"reload":"no-cache"}).then(function(r){
      if(!r.ok) throw new Error(rel+": HTTP "+r.status);
      return r.text();
    }).then(function(t){
      if(whole(rel,t)) return t;
      if(!again) return text(rel,true);
      throw new Error(rel+": the file arrived incomplete");
    });
  }
  function get(rel){
    if(!memo[rel]){
      memo[rel]=text(rel).then(resolve);
      memo[rel].catch(function(){ delete memo[rel]; }); /* a failed file can be fetched again */
    }
    return memo[rel];
  }

  function resolve(text){
    var pieces=[], jobs=[], last=0, m;
    var re=new RegExp(RE.source,"g");
    while((m=re.exec(text))){
      pieces.push(text.slice(last,m.index));
      jobs.push({at:pieces.length,p:one(m[1],m[2])});
      pieces.push("");
      last=re.lastIndex;
    }
    if(!jobs.length) return text;
    pieces.push(text.slice(last));
    return Promise.all(jobs.map(function(j){ return j.p; })).then(function(vals){
      jobs.forEach(function(j,i){ pieces[j.at]=vals[i]; });
      return pieces.join("");
    });
  }

  function one(kind,body){
    if(kind==="raw") return get(body).then(function(t){ return t.trim(); });
    var c=body.indexOf(":");
    var sep=atob(body.slice(0,c)), list=body.slice(c+1).split("|");
    return Promise.all(list.map(get)).then(function(ts){
      var inner=ts.map(function(t){ t=t.trim(); return t.slice(1,-1); })
                  .filter(function(t){ return t.trim()!==""; });
      return "["+inner.join(sep)+"]";
    });
  }

  var LOCAL=location.protocol==="file:";
  function notice(msg){
    try{
      var d=document.createElement("div");
      d.setAttribute("role","alert");
      d.style.cssText="position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:99999;padding:10px 14px;border-radius:2px;background:#5a1d1d;color:#fff;font:14px/1.4 system-ui,sans-serif";
      d.textContent=msg+(LOCAL?" Open the site over http(s) (e.g. GitHub Pages), not as a local file.":" Check the connection, then ");
      if(!LOCAL){
        var b=document.createElement("button"); b.type="button"; b.textContent="reload"; b.style.cssText="min-height:32px;padding:0 .8em;border:1px solid #fff;border-radius:4px;background:none;color:#fff;font:inherit;cursor:pointer";
        b.onclick=function(){ location.reload(); }; d.appendChild(b);
      }
      document.body.appendChild(d);
    }catch(e){}
  }

  function boot(){ if(window.__CURSUS_BOOT) window.__CURSUS_BOOT(); }

  /* Progress snapshot (data/progress/, see manifest "progress"). A small script is put
     right after the page's <head>, so it runs before the tracker reads its storage:
       mode "seed":  window.__SEED={s,e}; the tracker's own loadLocal() merges it item by
                     item with what this browser already has (newest change wins).
                     A page may also name "r" (review record) and "x" (corrections).
       mode "newer": writes the snapshot to localStorage[key] when this browser has
                     nothing there, or only an older save (by its t). */
  function js(o){ return JSON.stringify(o).replace(/</g,"\\u003c"); }
  function seedScript(p,S,E,R,X){
    if(p.mode==="seed"){ var o={s:S,e:E||{}}; if(p.r) o.r=R; if(p.x) o.x=X; return 'window.__SEED='+js(o)+';'; }
    return '(function(){try{var K='+js(p.key)+',S='+js(S)+',r=localStorage.getItem(K),o=r?JSON.parse(r):null;'+
           'if(!o||!((o.t||0)>=(S.t||0)))localStorage.setItem(K,JSON.stringify(S));}catch(e){}})();';
  }
  function inject(html,code,idAttr){
    var i=html.indexOf("<head>"); if(i<0) return html;
    i+=6; return html.slice(0,i)+'<script id="'+(idAttr||"cursus-progress-seed")+'">'+code+'</scr'+'ipt>'+html.slice(i);
  }
  function seed(id,p){
    return Promise.all([p.s,p.e,p.r,p.x].map(function(f){ return f?get(f).then(JSON.parse):null; })).then(function(v){
      if(window.__CURSUS_TPL[id]) window.__CURSUS_TPL[id]=inject(window.__CURSUS_TPL[id],seedScript(p,v[0],v[1],v[2],v[3]),"cursus-progress-seed");
    },function(e){ if(window.console) console.warn("[cursus] progress snapshot not loaded for "+id,e); });
  }
  function mountScript(id,code){
    if(!code || document.getElementById(id)) return;
    var s=document.createElement("script");
    s.id=id;
    s.textContent=code;
    (document.head||document.documentElement).appendChild(s);
  }
  function mountTransitions(code){ mountScript("cursus-view-transitions",code); }

  window.__CURSUS_TPL=window.__CURSUS_TPL||{};

  /* Shared scripts injected into the pages (and some mounted in the shell). Small, loaded once. */
  var ASSETS=["transitions","perf-3d","cursus-progress-ui","fab-nav","hairline-cursus","cursus-appearance","cursus-motion-fx","cursus-system","cursus-scholarly"];
  var assetsP=Promise.all(ASSETS.map(function(n){ return get("assets/"+n+".js").catch(function(){ return ""; }); })).then(function(v){
    var A={trans:v[0],perf:v[1],progUi:v[2],fabNav:v[3],hl:v[4],app:v[5],mfx:v[6],sys:v[7],sch:v[8]};
    if(A.trans) mountTransitions(A.trans);
    if(A.app) mountScript("cursus-appearance",A.app);
    if(A.hl) mountScript("cursus-hairline",A.hl);
    if(A.mfx) mountScript("cursus-motion-fx",A.mfx);
    if(A.sch) mountScript("cursus-scholarly",A.sch);  /* the shell owns the scholarly dock, modals and toasts */
    return A;
  });
  var manP=get("assets/manifest.json").then(function(t){ return JSON.parse(t); });

  /* Inject the shared scripts into one page, in the same order as the one-file build
     (tools/cursus_lib.py), so each page's HTML is identical however it was loaded. */
  function finish(id,A){
    var T=window.__CURSUS_TPL;
    function add(code,attr,only){ if(code&&T[id]&&(!only||only.indexOf(id)>=0)) T[id]=inject(T[id],code,attr); }
    add(A.trans,"cursus-view-transitions");
    add(A.app,"cursus-appearance");
    add(A.hl,"cursus-hairline",["logic","natural"]);
    add(A.perf,"cursus-perf-3d",["cosmos","ships"]);
    add(A.progUi,"cursus-progress-ui",["logic","natural"]);
    add(A.fabNav,"cursus-fab-nav");
    add(A.sys,"cursus-system");
    add(A.mfx,"cursus-motion-fx");
    add(A.sch,"cursus-scholarly",["logic","natural"]);
  }

  /* window.__CURSUS_LOAD(id): build one page's template on demand. Resolves to the HTML. */
  var built={};
  function load(id){
    if(window.__CURSUS_TPL[id]&&!built[id]) return Promise.resolve(window.__CURSUS_TPL[id]);
    if(built[id]) return built[id];
    built[id]=Promise.all([manP,assetsP]).then(function(r){
      var man=r[0], A=r[1], file=man.pages[id], p=(man.progress||{})[id];
      if(!file) throw new Error("unknown page: "+id);
      return get(file).then(function(html){
        window.__CURSUS_TPL[id]=html;
        return p?seed(id,p):null;
      }).then(function(){ finish(id,A); return window.__CURSUS_TPL[id]; });
    }).catch(function(e){ delete built[id]; delete window.__CURSUS_TPL[id]; throw e; });
    return built[id];
  }
  window.__CURSUS_LOAD=load;

  /* window.__CURSUS_DATA(name): the text of a data set listed under "shared" in the manifest, fetched
     when a page first asks for it (shell message op "data"). Not kept in memory here. */
  window.__CURSUS_DATA=function(name){
    return manP.then(function(man){
      var fs=(man.shared||{})[name]; if(!fs) throw new Error("unknown data set: "+name);
      return Promise.all(fs.map(function(rel){
        return memo[rel]||text(rel);
      }));
    }).then(function(ts){
      if(ts.length===1) return ts[0];
      return "["+ts.map(function(t){ t=t.trim(); return t.slice(1,-1); }).join(",")+"]";
    });
  };

  /* After the first view, quietly fetch the other pages' files so they open at once. Only for
     browsers without a service worker (sw.js does this itself on install). Responses are not kept
     in memory here. Skipped when the browser asks to save data or the connection is slow. */
  function warmAll(man){
    var c=navigator.connection||{};
    if(c.saveData||/(^|-)2g$/.test(c.effectiveType||"")) return;
    /* sw.js already caches every page and data file when it installs; don't fetch them twice */
    if("serviceWorker" in navigator && location.protocol!=="file:") return;
    var seen={}, queue=[];
    Object.keys(man.pages).forEach(function(id){ if(!built[id]) queue.push(man.pages[id]); });
    Object.keys(man.progress||{}).forEach(function(id){ var p=man.progress[id]; if(!built[id]){ [p.s,p.e,p.r,p.x].forEach(function(f){ if(f) queue.push(f); }); } });
    Object.keys(man.shared||{}).forEach(function(n){ queue.push.apply(queue,man.shared[n]); });
    var idle=window.requestIdleCallback||function(fn){ return setTimeout(function(){ fn({timeRemaining:function(){ return 8; }}); },200); };
    function step(){
      var rel=queue.shift(); if(!rel) return;
      if(seen[rel]||memo[rel]){ return idle(step); }
      seen[rel]=1;
      fetch(rel,{cache:"no-cache"}).then(function(r){ return r.ok?r.text():""; }).then(function(t){
        var re=new RegExp(RE.source,"g"), m;
        while((m=re.exec(t))){
          if(m[1]==="raw") queue.push(m[2]);
          else { var b=m[2], c2=b.indexOf(":"); b.slice(c2+1).split("|").forEach(function(x){ queue.push(x); }); }
        }
      }).catch(function(){}).then(function(){ idle(step); });
    }
    setTimeout(function(){ idle(step); },4000);
  }

  /* First view: the page in the address, or the dashboard (which reads both trackers). */
  manP.then(function(man){
    var h=""; try{ h=decodeURIComponent(location.hash.slice(1)); }catch(e){}
    var first=man.pages[h]?[h]:["logic","natural"].filter(function(id){ return man.pages[id]; });
    var failed=[];
    return Promise.all([assetsP].concat(first.map(function(id){
      return load(id).catch(function(e){ failed.push(id); if(window.console) console.error("[cursus]",e); });
    }))).then(function(){ return {man:man,failed:man.pages[h]?[]:failed}; });   /* a page that fails says so itself, with a way to try again */
  }).then(function(r){
    boot();
    warmAll(r.man);
    if(r.failed.length) notice("Some of the site did not arrive.");
  },function(e){
    if(window.console) console.error("[cursus]",e);
    boot();
    notice("The site’s list of pages did not arrive.");
  });
})();
