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

  function get(rel){
    if(!memo[rel]){
      memo[rel]=fetch(rel,{cache:"no-cache"}).then(function(r){
        if(!r.ok) throw new Error(rel+": HTTP "+r.status);
        return r.text();
      }).then(resolve);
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

  function notice(msg){
    try{
      var d=document.createElement("div");
      d.setAttribute("role","alert");
      d.style.cssText="position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;padding:10px 14px;border-radius:8px;background:#5a1d1d;color:#fff;font:14px/1.4 system-ui,sans-serif";
      d.textContent=msg;
      document.body.appendChild(d);
    }catch(e){}
  }

  function boot(){ if(window.__CURSUS_BOOT) window.__CURSUS_BOOT(); }

  /* Progress snapshot (data/progress/, see manifest "progress"). A small script is put
     right after the page's <head>, so it runs before the tracker reads its storage:
       mode "seed":  window.__SEED={s,e}; the tracker's own loadLocal() merges it item by
                     item with what this browser already has (newest change wins).
       mode "newer": writes the snapshot to localStorage[key] when this browser has
                     nothing there, or only an older save (by its t). */
  function js(o){ return JSON.stringify(o).replace(/</g,"\\u003c"); }
  function seedScript(p,S,E){
    if(p.mode==="seed") return 'window.__SEED='+js({s:S,e:E||{}})+';';
    return '(function(){try{var K='+js(p.key)+',S='+js(S)+',r=localStorage.getItem(K),o=r?JSON.parse(r):null;'+
           'if(!o||!((o.t||0)>=(S.t||0)))localStorage.setItem(K,JSON.stringify(S));}catch(e){}})();';
  }
  function inject(html,code,idAttr){
    var i=html.indexOf("<head>"); if(i<0) return html;
    i+=6; return html.slice(0,i)+'<script id="'+(idAttr||"cursus-progress-seed")+'">'+code+'</scr'+'ipt>'+html.slice(i);
  }
  function seed(id,p){
    var jobs=[get(p.s)]; if(p.e) jobs.push(get(p.e));
    return Promise.all(jobs).then(function(ts){
      var S=JSON.parse(ts[0]), E=ts[1]?JSON.parse(ts[1]):null;
      if(window.__CURSUS_TPL[id]) window.__CURSUS_TPL[id]=inject(window.__CURSUS_TPL[id],seedScript(p,S,E),"cursus-progress-seed");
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
  var transP=get("assets/transitions.js").catch(function(){ return ""; });
  var perfP=get("assets/perf-3d.js").catch(function(){ return ""; });
  var progUiP=get("assets/cursus-progress-ui.js").catch(function(){ return ""; });
  var fabNavP=get("assets/fab-nav.js").catch(function(){ return ""; });
  var hlP=get("assets/hairline-cursus.js").catch(function(){ return ""; });
  var appP=get("assets/cursus-appearance.js").catch(function(){ return ""; });
  var mfxP=get("assets/cursus-motion-fx.js").catch(function(){ return ""; });
  var sysP=get("assets/cursus-system.js").catch(function(){ return ""; });
  var schP=get("assets/cursus-scholarly.js").catch(function(){ return ""; });
  get("assets/manifest.json").then(function(t){
    var man=JSON.parse(t), pages=man.pages, prog=man.progress||{}, failed=[];
    return Promise.all([transP,perfP,progUiP,fabNavP,hlP,appP,mfxP,sysP,schP].concat(Object.keys(pages).map(function(id){
      return get(pages[id]).then(function(html){ window.__CURSUS_TPL[id]=html; return prog[id]?seed(id,prog[id]):null; },
        function(e){ failed.push(id); if(window.console) console.error("[cursus]",e); });
    }))).then(function(res){
      var trans=res[0], perf=res[1], progUi=res[2], fabNav=res[3], hlCode=res[4], appCode=res[5], mfxCode=res[6], sysCode=res[7], schCode=res[8];
      if(trans){
        mountTransitions(trans);
        Object.keys(pages).forEach(function(id){
          if(window.__CURSUS_TPL[id]) window.__CURSUS_TPL[id]=inject(window.__CURSUS_TPL[id],trans,"cursus-view-transitions");
        });
      }
      if(appCode){
        mountScript("cursus-appearance",appCode);
        Object.keys(pages).forEach(function(id){
          if(window.__CURSUS_TPL[id]) window.__CURSUS_TPL[id]=inject(window.__CURSUS_TPL[id],appCode,"cursus-appearance");
        });
      }
      if(hlCode){
        mountScript("cursus-hairline",hlCode);
        ["logic","natural"].forEach(function(id){
          if(window.__CURSUS_TPL[id]) window.__CURSUS_TPL[id]=inject(window.__CURSUS_TPL[id],hlCode,"cursus-hairline");
        });
      }
      if(perf){
        ["cosmos","ships"].forEach(function(id){
          if(window.__CURSUS_TPL[id]) window.__CURSUS_TPL[id]=inject(window.__CURSUS_TPL[id],perf,"cursus-perf-3d");
        });
      }
      if(progUi){
        ["logic","natural"].forEach(function(id){
          if(window.__CURSUS_TPL[id]) window.__CURSUS_TPL[id]=inject(window.__CURSUS_TPL[id],progUi,"cursus-progress-ui");
        });
      }
      if(fabNav){
        Object.keys(pages).forEach(function(id){
          if(window.__CURSUS_TPL[id]) window.__CURSUS_TPL[id]=inject(window.__CURSUS_TPL[id],fabNav,"cursus-fab-nav");
        });
      }
      if(sysCode){
        Object.keys(pages).forEach(function(id){
          if(window.__CURSUS_TPL[id]) window.__CURSUS_TPL[id]=inject(window.__CURSUS_TPL[id],sysCode,"cursus-system");
        });
      }
      if(mfxCode){
        mountScript("cursus-motion-fx",mfxCode);
        Object.keys(pages).forEach(function(id){
          if(window.__CURSUS_TPL[id]) window.__CURSUS_TPL[id]=inject(window.__CURSUS_TPL[id],mfxCode,"cursus-motion-fx");
        });
      }
      if(schCode){
        mountScript("cursus-scholarly",schCode);
        ["logic","natural"].forEach(function(id){
          if(window.__CURSUS_TPL[id]) window.__CURSUS_TPL[id]=inject(window.__CURSUS_TPL[id],schCode,"cursus-scholarly");
        });
      }
      return failed;
    });
  }).then(function(failed){
    boot();
    if(failed.length) notice("Could not load: "+failed.join(", ")+". Open the site over http(s) (e.g. GitHub Pages), not as a local file.");
  },function(e){
    if(window.console) console.error("[cursus]",e);
    boot();
    notice("Could not load the page list (assets/manifest.json). Open the site over http(s) (e.g. GitHub Pages), not as a local file.");
  });
})();
