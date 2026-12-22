#!/usr/bin/env python3
"""Walk every page with the Tab key and report what a keyboard user would trip on.

  python3 tools/checks/keyboard_pages.py [--only page,page] [--stops 60] [--list]

A fault is: a stop with no visible sign of focus, a stop with no name, focus on something off the screen or
hidden, focus that stops moving, or the progress strip taking more than one stop. Exit 1 on a fault."""
import argparse
import os
import sys

from playwright.sync_api import sync_playwright

import break_pages as B

HERE = r"""()=>{ let e=document.activeElement; while(e&&e.shadowRoot&&e.shadowRoot.activeElement) e=e.shadowRoot.activeElement;
 if(!e||e===document.body||e===document.documentElement||e.tagName==='IFRAME') return null;
 const mark=x=>{const o=[]; for(let p=x,i=0;p&&i<3;p=p.parentElement,i++){const c=getComputedStyle(p); o.push(c.outlineStyle==='none'||parseFloat(c.outlineWidth)===0?'':c.outlineWidth+c.outlineColor,c.boxShadow,c.borderColor,c.backgroundColor,c.textDecorationLine,c.color)}
   for(const k of x.children){const c=getComputedStyle(k); o.push(c.stroke,c.strokeWidth,c.outlineStyle,c.borderColor)} return o.join('|')};
 const r=e.getBoundingClientRect(), name=(e.getAttribute('aria-label')||e.getAttribute('title')||(e.labels&&e.labels[0]&&e.labels[0].textContent)||e.textContent||e.placeholder||e.value||'').trim().replace(/\s+/g,' ').slice(0,50);
 const label=e.getAttribute('aria-labelledby'); const on=mark(e), same=window.__e===e; window.__e=e;
 return {t:e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/)[0]:''),name:name||(label&&(document.getElementById(label)||{}).textContent)||'',x:r.left,y:r.top,w:r.width,h:r.height,vw:innerWidth,vh:innerHeight,strip:!!e.closest('#log'),shown:e.checkVisibility?e.checkVisibility({opacityProperty:true,visibilityProperty:true}):true,same:same,on:on,clip:getComputedStyle(e).clipPath}}"""
OFF = r"""()=>{const e=window.__e; if(!e) return ''; const st=document.createElement('style'); st.textContent='*{transition:none!important}'; document.head.appendChild(st);
 const mark=x=>{const o=[]; for(let p=x,i=0;p&&i<3;p=p.parentElement,i++){const c=getComputedStyle(p); o.push(c.outlineStyle==='none'||parseFloat(c.outlineWidth)===0?'':c.outlineWidth+c.outlineColor,c.boxShadow,c.borderColor,c.backgroundColor,c.textDecorationLine,c.color)}
   for(const k of x.children){const c=getComputedStyle(k); o.push(c.stroke,c.strokeWidth,c.outlineStyle,c.borderColor)} return o.join('|')};
 e.blur(); const s=mark(e); e.focus({preventScroll:true}); st.remove(); return s}"""


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--only"), a.add_argument("--stops", type=int, default=60), a.add_argument("--list", action="store_true")
    a = a.parse_args()
    pages = [("" if p == "dashboard" else p) for p in a.only.split(",")] if a.only else B.PAGES
    url, bad = B.serve(), 0
    with sync_playwright() as p:
        browser = p.chromium.launch(**({"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}), args=["--no-sandbox"])
        for pid in pages:
            ctx = browser.new_context(viewport={"width": 1280, "height": 860}, service_workers="block", reduced_motion="reduce")
            page = ctx.new_page()
            page.goto(url + ("#" + pid if pid else ""))
            page.wait_for_timeout(5500)
            faults, seen, strip, still = [], [], 0, 0
            for _ in range(a.stops):
                page.keyboard.press("Tab")
                page.wait_for_timeout(60)
                hit = None
                for f in page.frames:
                    try:
                        h = f.evaluate(HERE)
                    except Exception:
                        h = None
                    if h:
                        hit = (f, h)
                if not hit:
                    continue
                f, h = hit
                off = lambda h: h["y"] + h["h"] < 0 or h["y"] > h["vh"] or h["x"] > h["vw"] or h["x"] + h["w"] < 0
                for _ in range(8):                      # the page scrolls to it smoothly
                    if not off(h):
                        break
                    page.wait_for_timeout(150)
                    h = f.evaluate(HERE) or h
                    h["same"] = False
                still = still + 1 if h["same"] else 0
                seen.append(h["t"] + "  “" + h["name"] + "”")
                strip += h["strip"]
                if still > 2:
                    faults.append("focus will not move on from " + seen[-1])
                    break
                hiddenbox = "inset(50%" in h["clip"] or h["w"] <= 2
                if not h["name"]:
                    faults.append("no name: " + h["t"])
                if not h["shown"]:
                    faults.append("focus on something hidden: " + seen[-1])
                if not hiddenbox and off(h):
                    faults.append("focus off the screen: %s at %d, %d" % (seen[-1], h["x"], h["y"]))
                if f.evaluate(OFF) == h["on"]:
                    faults.append("no sign of focus: " + seen[-1])
            if strip > 1:
                faults.append("the progress strip takes %d stops" % strip)
            faults = list(dict.fromkeys(faults))
            bad += len(faults)
            print(("FAIL " if faults else "ok   ") + "%s: %d stops" % (pid or "dashboard", len(seen)), flush=True)
            for x in faults[:14]:
                print("    " + x)
            if a.list:
                print("      " + "\n      ".join(seen))
            ctx.close()
        browser.close()
    print("KEYBOARD PATH CLEAR" if not bad else "%d faults" % bad)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
