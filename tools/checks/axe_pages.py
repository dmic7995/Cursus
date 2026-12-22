#!/usr/bin/env python3
"""Run axe-core on every page, in both themes, at a desktop and a phone width.

  npm install --no-save axe-core && python3 tools/checks/axe_pages.py [--axe node_modules/axe-core/axe.min.js] [--only page,page] [--inside] [--all]

WCAG 2.0 to 2.2, levels A and AA. Exit 1 on any violation. --all also lists axe's best-practice advice,
which does not fail the run. --inside also opens every tab, sheet and menu, on the desktop only. Uses the same browser settings as break_pages.py.

The artwork is switched off here: with it on, text sits on see-through panels over a painting in another frame,
and axe assumes white behind them. contrast_pages.py measures that case from the pixels instead.

One exception, on purpose: the cells of the progress strips (#log) are smaller than 24 px. WCAG 2.5.8 allows
that where the same thing can be reached another way on the page, and every entry can: from the list, the search
and the section tiles. By keyboard the strip is one stop (assets/cursus-system.js, 8)."""
import argparse
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

import break_pages as B

RUN = r"""async(tags)=>{document.querySelectorAll('#log button').forEach(b=>b.setAttribute('data-strip',''));
 axe.configure({rules:[{id:'target-size',excludeHidden:true,selector:'*:not([data-strip])'}]});
 const r=await axe.run(document,{runOnly:{type:'tag',values:tags},resultTypes:['violations'],iframes:false});
 const flat=s=>(s||'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 r.violations.forEach(v=>{ if(v.id==='label-content-name-mismatch') v.nodes=v.nodes.filter(n=>{ const e=document.querySelector(n.target[0]); return !e||!flat(e.getAttribute('aria-label')).includes(flat(e.textContent)); }); });
 return r.violations.filter(v=>v.nodes.length).map(v=>({id:v.id,impact:v.impact,help:v.help,best:v.tags.includes('best-practice'),n:v.nodes.length,
  where:v.nodes.slice(0,4).map(n=>n.target.join(' ')+'  '+n.html.slice(0,110)+'  '+((n.any[0]||n.all[0]||n.none[0]||{}).message||'').slice(0,150))}))}"""


# Places inside a page that are not on screen when it opens: (name, what to do in the shell, what to do in the page)
TAB = "document.querySelector('[role=tab][data-v=%s]').click()"
OPEN = "(document.querySelectorAll('.cx-tile')[4]||document.body).click()"
INSIDE = {
    "": [("page menu", "document.getElementById('desk-fab-menu').click()", ""), ("library tab", "document.getElementById('t-refs').click()", "")],
    "logic": [("an entry open", "", OPEN), ("section menu", "document.getElementById('desk-fab-section').click()", "")]
             + [(v, "", TAB % v) for v in ("dates", "read", "tri", "life", "dep", "qm", "vg", "terms", "src")],
    "natural": [("an entry open", "", OPEN)] + [(v, "", TAB % v) for v in ("sg", "dates", "rec", "lake", "dep", "who", "src")],
    "cosmos": [("exam filter", "", "document.getElementById('btn-trimester1').click()")],
    "ships": [("workbench", "", "document.querySelector('[data-card-inspect]').click()")],
    "folio": [(v, "", "document.getElementById('%s').click()" % b) for v, b in (("compose", "btnCompose"), ("loom", "btnLoom"), ("appearance", "btnAppearance"), ("keys", "btnKeyHelp"), ("split", "btnDeskSplit"), ("rota", "btnDeskRota"))]
             + [(v, "", "document.querySelector('[data-scene=%s]').click()" % v) for v in ("bibliotheca", "compositio")],
    "repetitio": [("notes", "", "document.getElementById('t-notes').click()")],
}


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--axe", default=str(B.ROOT / "node_modules/axe-core/axe.min.js")), a.add_argument("--only"), a.add_argument("--all", action="store_true"), a.add_argument("--inside", action="store_true")
    a = a.parse_args()
    axe = Path(a.axe).read_text()
    tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] + (["best-practice"] if a.all else [])
    pages = [("" if p == "dashboard" else p) for p in a.only.split(",")] if a.only else B.PAGES
    url, bad = B.serve(), 0
    with sync_playwright() as p:
        browser = p.chromium.launch(**({"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}), args=["--no-sandbox"])
        for pid in pages:
            for theme in ("light", "dark"):
                for w, h in ((1280, 860), (390, 844)):
                    ctx = browser.new_context(viewport={"width": w, "height": h}, service_workers="block", reduced_motion="reduce")
                    ctx.add_init_script("try{localStorage.setItem('cursus-theme','%s');localStorage.setItem('cursus-appearance-v1',JSON.stringify({art:'off'}))}catch(e){}" % theme)
                    page = ctx.new_page()
                    page.goto(url + ("#" + pid if pid else ""))
                    page.wait_for_timeout(5500)
                    for name, shell, inner in [("", "", "")] + (INSIDE.get(pid, []) if a.inside and w > 1000 else []):
                        note = ""
                        try:
                            if shell:
                                page.evaluate(shell)
                            if inner:
                                next(f for f in page.frames if f != page.main_frame and f.evaluate("!!document.body&&document.body.getClientRects().length>0")).evaluate(inner)
                        except Exception as e:
                            note = "could not open: " + str(e).split("\n")[0][:120]
                        page.wait_for_timeout(0 if not name else 3200 if name == "an entry open" else 1400)
                        found = {"could not open": {"impact": "critical", "help": note, "n": 1, "where": [], "best": False}} if note else {}
                        for f in page.frames:
                            try:
                                if not f.evaluate("!!(document.body&&document.body.getClientRects().length&&document.body.innerText.length>40)"):
                                    continue
                                f.evaluate("s=>{const e=document.createElement('script');e.textContent=s;document.head.appendChild(e)}", axe)
                                for v in f.evaluate(RUN, tags):
                                    found.setdefault(v["id"] + ("" if f != page.main_frame else " (shell)"), v)
                            except Exception as e:
                                found["could not run"] = {"impact": "critical", "help": str(e)[:120], "n": 1, "where": [], "best": False}
                        real = {k: v for k, v in found.items() if not v["best"]}
                        bad += len(real)
                        print(("ok   " if not real else "FAIL ") + "%s%s, %s, %d px" % (pid or "dashboard", " / " + name if name else "", theme, w), flush=True)
                        for k, v in found.items():
                            print("    %s%s: %s (%d)" % ("advice: " if v["best"] else "", k, v["help"], v["n"]))
                            for x in v["where"]:
                                print("        " + x.replace("\n", " "))
                    ctx.close()
        browser.close()
    print("NO WCAG VIOLATIONS" if not bad else "%d violations" % bad)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
