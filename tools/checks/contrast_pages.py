#!/usr/bin/env python3
"""Measure text contrast from the pixels, with the artwork on.

  pip install pillow numpy playwright && python3 tools/checks/contrast_pages.py [--only page,page] [--inside] [--paintings] [--shots DIR]

Text on the site sits on see-through panels over a painting, so a rule that reads colours from the style
sheet cannot know what is behind it. This takes the page's picture twice, with the text and without it,
and compares each run of text with the pixels that were behind it. A run fails when a tenth of the ground
behind it gives less than 4.5:1 (3:1 for large text). Exit 1 on any failure. The painting is held still.
--inside also opens every tab, sheet and menu, on the desktop only.
--paintings steps through every painting of the slideshow, first screen only (they come from Wikimedia, so it needs the internet)."""
import argparse
import io
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

import break_pages as B
from axe_pages import INSIDE

FIND = r"""()=>{
 const rgb=s=>{const m=s.match(/[\d.]+/g)||[0,0,0]; let v=m.map(Number); if(/^color\(srgb/.test(s)) v=[v[0]*255,v[1]*255,v[2]*255,v[3]===undefined?1:v[3]]; return [v[0],v[1],v[2],v[3]===undefined?1:v[3]]};
 // text half under one of the site's floating buttons, or in its shadow, is passing behind it, not faint: the shell above the page's own frame counts too
 const f=window.frameElement, T=f&&parent.document, R=f&&f.getBoundingClientRect(), inTop=(q,x,y)=>{ if(!f) return false; return [[0,0],[16,0],[-16,0],[0,16],[0,-16]].some(([a,b])=>{const h=T.elementFromPoint(x+a+R.left,y+b+R.top); return h?h!==f:!a&&!b}) };   // nothing there at all: below the window, where a tall frame runs on
 const out=[],w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n;
 while(n=w.nextNode()){ const s=n.nodeValue.trim(); if(s.length<2) continue; const e=n.parentElement; if(!e||e.closest('script,style,noscript,[aria-hidden=true],:disabled,option')) continue;
  const c=getComputedStyle(e); if(c.visibility!=='visible'||(e.checkVisibility&&!e.checkVisibility())) continue; let o=1; for(let p=e;p;p=p.parentElement){o*=+getComputedStyle(p).opacity} if(o<.05) continue;
  const col=rgb(e instanceof SVGElement?c.fill:c.color); if(col[3]<.05) continue; const r=document.createRange(); r.selectNodeContents(n);
  for(const q of r.getClientRects()){ if(q.width<6||q.height<6||q.top<0||q.left<0||q.bottom>innerHeight||q.right>innerWidth) continue;
   const sees=(x,y)=>{const h=document.elementFromPoint(x,y); return h&&(h===e||e.contains(h)||h.contains(e))&&!inTop(q,x,y)};
   if(![[.5,.5],[.04,.5],[.96,.5],[.5,.1],[.5,.9]].every(([a,b])=>sees(q.left+q.width*a,q.top+q.height*b))) continue;
   let cut=false; for(let p=e;p&&p!==document.body&&!cut;p=p.parentElement){const o=getComputedStyle(p); if(o.overflowX!=='visible'||o.overflowY!=='visible'){const b=p.getBoundingClientRect(); cut=q.left<b.left-1||q.right>b.right+1||q.top<b.top-1||q.bottom>b.bottom+1}} if(cut) continue;   /* scrolled out of its own box */
   const rail=e.closest('.cx-rail-wrap'), W=rail&&rail.getBoundingClientRect(); if(W&&(q.left<W.left+16||q.right>W.right-16)) continue;   /* the rail fades its own ends */
   const px=parseFloat(c.fontSize); out.push({s:s.slice(0,60),x:q.left,y:q.top,w:q.width,h:q.height,c:col.slice(0,3),a:col[3]*o,big:px>=24||(px>=18.66&&+c.fontWeight>=700),px:px,k:(e.className&&e.className.baseVal===undefined?String(e.className):e.tagName).slice(0,40)}); break; } }
 return out}"""
PAINTINGS = {"": 12, "logic": 8, "natural": 8}
NEXT = "document.querySelector('#cx-art-pill [data-art-act=next]').click()"
HIDE = "*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;transition:none!important;animation-play-state:paused!important}svg text,svg tspan{fill:transparent!important}"


def lum(a):
    a = a / 255.0
    a = np.where(a <= .03928, a / 12.92, ((a + .055) / 1.055) ** 2.4)
    return a @ np.array([.2126, .7152, .0722])


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--only"), a.add_argument("--shots"), a.add_argument("--inside", action="store_true"), a.add_argument("--paintings", action="store_true")
    a = a.parse_args()
    pages = [("" if p == "dashboard" else p) for p in a.only.split(",")] if a.only else B.PAGES
    url, bad = B.serve(), 0
    with sync_playwright() as p:
        browser = B.launch(p)
        for pid in pages:
            for theme in ("light", "dark"):
                for w, h, touch in ((1280, 860, False), (390, 844, True), (1024, 1366, True))[:2 if a.inside or a.paintings else 3]:
                    ctx = browser.new_context(viewport={"width": w, "height": h}, has_touch=touch, is_mobile=touch, service_workers="block", reduced_motion="reduce")
                    ctx.add_init_script("try{localStorage.setItem('cursus-theme','%s');localStorage.setItem('cursus-appearance-v1',JSON.stringify({art:'static'}))}catch(e){}" % theme)
                    page = ctx.new_page()
                    page.goto(url + ("#" + pid if pid else ""))
                    page.wait_for_timeout(6000)
                    for name, shell, inner in [("", "", "")] + (INSIDE.get(pid, []) if a.inside and w > 1000 else [])\
                            + ([("painting %d" % (n + 2), NEXT, "") for n in range(PAINTINGS.get(pid, 1) - 1)] if a.paintings else []):
                        if shell:
                            page.evaluate(shell)
                        if inner:
                            next(f for f in page.frames if f != page.main_frame and f.evaluate("!!document.body&&document.body.getClientRects().length>0")).evaluate(inner)
                        if name:
                            page.wait_for_timeout(3200 if name == "an entry open" else 2600 if name.startswith("painting") else 1200)
                            for f in page.frames:
                                f.evaluate("()=>{scrollTo({top:0,behavior:'instant'})}") if name != "an entry open" else None
                        worst, runs = {}, 0
                        for part in range(1 if a.paintings else 4):
                            shown = []
                            for f in page.frames:
                                try:
                                    if f.evaluate("!!(document.body&&document.body.getClientRects().length&&innerWidth>0)"):
                                        box = {"x": 0, "y": 0} if f == page.main_frame else f.frame_element().bounding_box()
                                        if box:
                                            shown.append((f, box))
                                except Exception:
                                    pass
                            found = [(f, box, f.evaluate(FIND)) for f, box in shown]
                            styles = [f.add_style_tag(content=HIDE) for f, _ in shown]
                            page.wait_for_timeout(120)
                            im = np.asarray(Image.open(io.BytesIO(page.screenshot())).convert("RGB")).astype(float)
                            for s in styles:
                                s.evaluate("e=>e.remove()")
                            for f, box, texts in found:
                                for t in texts:
                                    x0, y0 = int(t["x"] + box["x"]), int(t["y"] + box["y"])
                                    g = im[max(y0, 0):int(y0 + t["h"]), max(x0, 0):int(x0 + t["w"])].reshape(-1, 3)
                                    if len(g) < 20:
                                        continue
                                    runs += 1
                                    ink = np.array(t["c"]) * t["a"] + g * (1 - t["a"])
                                    l1, l2 = lum(ink), lum(g)
                                    r = float(np.percentile((np.maximum(l1, l2) + .05) / (np.minimum(l1, l2) + .05), 10))
                                    if r < (3 if t["big"] else 4.5) - .02 and r < worst.get(t["k"], (99,))[0]:
                                        worst[t["k"]] = (r, t["s"], t["px"])
                            if a.paintings:
                                break
                            moved = [f.evaluate("()=>{const y=scrollY;scrollBy({top:innerHeight*.9,behavior:'instant'});return scrollY-y}") for f, _ in shown]
                            if not any(moved):
                                break
                            page.wait_for_timeout(900)
                        bad += len(worst)
                        print(("FAIL " if worst else "ok   ") + "%s%s, %s, %d px: %d runs of text" % (pid or "dashboard", " / " + name if name else "", theme, w, runs), flush=True)
                        for k, (r, s, px) in sorted(worst.items(), key=lambda x: x[1][0])[:14]:
                            print("    %.2f:1  %.1f px  .%s  “%s”" % (r, px, k, s))
                        if a.shots and worst:
                            page.screenshot(path=str(Path(a.shots) / ("contrast-%s%s-%s-%d.png" % (pid or "dashboard", "-" + name.replace(" ", "-") if name else "", theme, w))))
                    ctx.close()
        browser.close()
    print("ALL TEXT READS" if not bad else "%d kinds of text too faint" % bad)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
