/* Cursus: how far each volume has got. The one place these figures are worked out: Mensura
   (pages/mensura.html) shows them in full and the coring rig (tools/rig) draws them, so the two always
   agree. Pure functions of a tracker's own record and data/mensura/index.json; nothing is stored here. */
(function(root){
"use strict";
var DAY=864e5, KEYS={logic:"hugon-logica-merged-v1",natural:"hugon-natphil-v1"};
/* ---------- dates: whole local days, held as day numbers ---------- */
function dayNo(iso){ var p=/^(\d{4})-(\d\d)-(\d\d)$/.exec(iso||""); return p?Math.round(Date.UTC(+p[1],p[2]-1,+p[3])/DAY):null; }
/* A device whose clock was reset writes 1970 or 2001. One such date would stretch the averages over decades,
   so a day before 2020 counts as unknown. */
var FLOOR=dayNo("2020-01-01");
function real(n){ return n!=null&&n>=FLOOR&&isFinite(n)?n:null; }
function dayOf(ms){ var d=new Date(ms); return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY); }

/* ---------- progress records ---------- */
function record(id,seed){
  seed=seed||root.__SEED||{}; var snap=(id==="logic"?seed.s:seed.e)||null, own=null;
  try{ var r=JSON.parse(localStorage.getItem(KEYS[id])||"null"); own=id==="logic"?(r&&r.s):r; }catch(e){}
  if(!own||!own.st) return {r:snap,from:"snapshot"};
  if(snap&&(snap.t||0)>(own.t||0)) return {r:snap,from:"snapshot"};
  return {r:own,from:"browser"};
}

/* The day an entry was first covered. The change log keeps the first review even if the entry is later
   marked mastered; a date corrected by hand replaces it. The log is trimmed at 800 changes, so the
   stored status date is used when the log has nothing. */
/* "rev" is Done in Class, "rev2" Reviewed, "done" Mastered */
function covers(s){ return s==="rev"||s==="rev2"||s==="done"; }
function firstRead(rec){
  var cur={};
  (rec.hx||[]).forEach(function(h){
    if(h.w==="s"){ if(covers(h.b)){ if(cur[h.id]==null&&real(dayOf(h.t))!=null) cur[h.id]=dayOf(h.t); } else delete cur[h.id]; }
    else if(h.w==="ds"&&real(dayNo(h.b))!=null) cur[h.id]=dayNo(h.b);
  });
  return cur;
}

function analyse(vol,rec,today){
  rec=rec||{}; var st=rec.st||{}, sk=rec.sk||{}, dates=rec.dt||{}, first=firstRead(rec);
  var out={id:vol.id,t:vol.t,total:0,read:0,mastered:0,prog:0,skip:0,undated:0,parts:[],missed:[],dated:[]};
  vol.parts.forEach(function(p){
    var P={t:p.t,n:0,read:0,prog:0,skip:0};
    p.units.forEach(function(u){
      var ids=u.ids?u.ids.slice():[]; if(!u.ids) for(var i=0;i<u.n;i++) ids.push(u.id+"-"+i);
      (rec.cu||[]).forEach(function(c){ if(c.sec===u.id) ids.push(c.id); });
      var miss=[];
      ids.forEach(function(id){
        var s=st[id], read=covers(s), skipped=!!sk[id], d=dates[id]||{};
        P.n++;
        if(s==="done") out.mastered++;
        if(read) P.read++; else if(skipped){ P.skip++; miss.push(real(dayNo(d.k))); } else if(s==="prog") P.prog++;
        if(!read&&!skipped) return;
        var a=read?(first[id]!=null?first[id]:real(dayNo(d.s))):null, b=skipped?real(dayNo(d.k)):null;
        var day=a==null?b:b==null?a:Math.min(a,b);
        if(day==null||day>today) out.undated++;
        else out.dated.push({day:day,skip:b!=null&&(a==null||b<a)});
      });
      if(miss.length) out.missed.push({t:u.t,p:p.t,n:miss.length,day:miss.reduce(function(m,x){ return x!=null&&(m==null||x>m)?x:m; },null)});
    });
    out.total+=P.n; out.read+=P.read; out.prog+=P.prog; out.skip+=P.skip; out.parts.push(P);
  });
  out.covered=out.read+out.skip; out.left=out.total-out.covered;
  out.dated.sort(function(x,y){ return x.day-y.day; });

  /* seven-day blocks counted back from today, so no block is ever half finished */
  out.weeks=[]; out.today=today; out.start=out.dated.length?out.dated[0].day:null;
  if(out.start!=null){
    var n=Math.floor((today-out.start)/7)+1;
    for(var w=0;w<n;w++) out.weeks.push({end:today-7*(n-1-w),read:0,skip:0});
    out.dated.forEach(function(x){ out.weeks[n-1-Math.floor((today-x.day)/7)][x.skip?"skip":"read"]++; });
    out.weeks.forEach(function(x){ x.n=x.read+x.skip; });
  }
  out.fc=forecast(out); out.checks=checks(out.weeks);

  /* days with anything dated: entries, skips and study-guide questions */
  out.days={}; function mark(n,k){ if(n==null||n>today) return; var o=out.days[n]=out.days[n]||{e:0,q:0}; o[k]++; }
  out.dated.forEach(function(x){ mark(x.day,"e"); });
  var qz=rec.qz||{}, qs=vol.id==="logic"?(qz.bank||{}):qz, qst=qs.st||{}, qdt=qs.dt||{};
  Object.keys(qdt).forEach(function(k){ var v=qdt[k]; mark(real(dayNo(typeof v==="string"?v:v&&v.s)),"q"); });
  out.guides=vol.guides.map(function(g){
    var o={t:g.t,n:g.n,conf:0,can:0,study:0};
    Object.keys(qst).forEach(function(k){ if((g.pre?k.indexOf(g.pre)===0:true)&&o[qst[k]]!=null&&qst[k].length>1) o[qst[k]]++; });
    o.none=Math.max(0,g.n-o.conf-o.can-o.study); return o;
  });
  return out;
}

function sum(a){ return a.reduce(function(s,x){ return s+x; },0); }
/* Forecast: the entries left, at the average weekly pace since the start and at the slowest and fastest
   stretch of up to eight weeks so far. These are scenarios, not odds: a bootstrap "80%" range was tried
   on past weeks and held in fewer than half of them (docs/ROADMAP.md, Stage 2). */
function forecast(o){
  var w=o.weeks.map(function(x){ return x.n; }), n=w.length;
  if(!o.left||n<4||sum(w)<10) return null;
  var k=Math.min(8,Math.max(2,Math.floor(n*.6))), runs=[];
  for(var i=0;i+k<=n;i++) runs.push(sum(w.slice(i,i+k))/k);
  function at(rate){ return rate>0?{rate:rate,day:o.today+Math.ceil(o.left/rate*7)}:{rate:0,day:null}; }
  return {k:k,avg:at(sum(w)/n),slow:at(Math.min.apply(null,runs)),fast:at(Math.max.apply(null,runs))};
}
/* What the average-pace forecast would have said at each earlier week, against the four weeks that followed. */
function checks(weeks){
  var w=weeks.map(function(x){ return x.n; }), out=[];
  for(var i=4;i+4<=w.length;i++) out.push({end:weeks[i-1].end,f:Math.round(sum(w.slice(0,i))/i*4),a:sum(w.slice(i,i+4))});
  return out;
}

/* One code for each entry in book order, for drawing: 0 not started, 1 in progress, 2 skipped in class and
   not read, 3 covered. Counted by the same rules as analyse(), so the totals agree. */
function column(vol,rec){
  rec=rec||{}; var st=rec.st||{}, sk=rec.sk||{};
  return vol.parts.map(function(p){
    var ids=[];
    p.units.forEach(function(u){
      if(u.ids) ids=ids.concat(u.ids); else for(var i=0;i<u.n;i++) ids.push(u.id+"-"+i);
      (rec.cu||[]).forEach(function(c){ if(c.sec===u.id) ids.push(c.id); });
    });
    return {t:p.t,ids:ids,s:ids.map(function(id){ var s=st[id]; return covers(s)?3:sk[id]?2:s==="prog"?1:0; })};
  });
}

root.__MENSURA_MODEL={KEYS:KEYS,DAY:DAY,dayNo:dayNo,dayOf:dayOf,record:record,covers:covers,analyse:analyse,forecast:forecast,checks:checks,sum:sum,column:column};
})(window);
