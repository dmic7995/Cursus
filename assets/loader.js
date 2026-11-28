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

  window.__CURSUS_TPL=window.__CURSUS_TPL||{};
  get("assets/manifest.json").then(function(t){
    var pages=JSON.parse(t).pages, failed=[];
    return Promise.all(Object.keys(pages).map(function(id){
      return get(pages[id]).then(function(html){ window.__CURSUS_TPL[id]=html; },
        function(e){ failed.push(id); if(window.console) console.error("[cursus]",e); });
    })).then(function(){ return failed; });
  }).then(function(failed){
    boot();
    if(failed.length) notice("Could not load: "+failed.join(", ")+". Open the site over http(s) (e.g. GitHub Pages), not as a local file.");
  },function(e){
    if(window.console) console.error("[cursus]",e);
    boot();
    notice("Could not load the page list (assets/manifest.json). Open the site over http(s), not as a local file.");
  });
})();
