#!/usr/bin/env python3
"""Feed every page the worst realistic data and report what breaks.

  python3 tools/checks/break_pages.py [--only page,page] [--case case,case] [--shots DIR]

Needs Playwright with Chromium (or CHROME=/path/to/chrome; ENGINE=webkit runs it in Safari's engine). Serves the repo itself. Exit 1 on any fault.
Nothing here ships with the site. The bad data goes in where real data does: saved records, data files,
the browser's storage. A fault is: an uncaught error, a blank page, "NaN", "undefined" and the like on
screen, a page wider than the window, or a note's HTML being run instead of shown."""
import argparse
import functools
import http.server
import json
import os
import re
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGES = ["", "logic", "natural", "cosmos", "ships", "folio", "mensura", "repetitio"]      # "" is the dashboard
RECORDS = ["hugon-logica-merged-v1", "hugon-natphil-v1", "cursus-repetitio-v1"]
SMALL = ["hugon-logica-ui-v1", "hugon-tracker-v1", "cursus-appearance-v1", "cursus-dash-v1", "cursus-rig-v1", "cursus-studio-aes-v1", "cursus-first-paint-v1",
         "cursus-folia-v1", "folia-layout-v1", "cursus-folia-lens-v7", "cursus-folia-sections-v7", "cursus-folia-hint-v7", "cursus-sync-pending-v1", "arbor-sensitivity", "arbor-orbit-speed", "arbor-cam-fov", "arbor-panel-collapsed"]
WORDS = re.compile(r"\bNaN\b|\bundefined\b|\[object |Invalid Date|\bInfinity\b")
STUCK = re.compile(r"(Loading|Opening)[^\n…]{0,40}…")
HTML = '<img src=x onerror="window.top.__ran=1;window.__ran=1"><b>bold</b> & "quoted" ]]> </script>'
LONG = "Donaudampfschifffahrtsgesellschaftskapitän https://archive.org/details/cursusphilosophiaethomisticae/page/" + "n123-456-" * 24


def launch(p):
    """Chromium, or Safari's engine with ENGINE=webkit. CHROME=/path uses an installed Chrome."""
    if os.environ.get("ENGINE") == "webkit":
        return p.webkit.launch()
    return p.chromium.launch(**({"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}), args=["--no-sandbox"])


def load(name):
    return json.loads((ROOT / "data/progress" / (name + ".json")).read_text())


def worst():
    """Records a real person could have after two years: long notes, other scripts, dates that make no sense, entries that no longer exist."""
    lg, ed, nat = load("logic-tracker"), load("logic-edits"), load("natphil")
    now = 1893456000000                                             # saved by a device whose clock is years ahead
    notes = ["Suppositum rationis. " * 220, LONG, HTML, "מה ההבדל בין פוטנציה לאקט? وما الفرق بين القوة والفعل؟", "👨‍👩‍👧‍👦 🇻🇦 ∀x(Px→Qx) ⊢ ¬∃x", "a", "\n\n\n"]
    for r in (lg, nat):
        ids = list(r["st"])
        for i, n in enumerate(notes):
            r["nt"][ids[i]] = n
        for i, d in enumerate(["2026-13-45", "", None, "9999-12-31", "1970-01-01", 20261014, "yesterday"]):
            r["dt"][ids[i + 10]] = {"s": d}
        r["st"]["no-such-entry-99"] = "rev"
        r["st"][ids[20]] = "no-such-status"
        r["hx"] += [{"t": 0, "id": ids[0], "w": "st"}, {"t": now * 3, "id": "gone", "w": "st", "a": None, "b": "rev"}, {}, {"t": "soon", "id": ids[1]}]
        r["t"] = now
    lg["kd"].append({"id": "kd-long", "date": "2027-02-30", "title": LONG + HTML})
    ed["edits"][list(lg["st"])[3]] = {"la": HTML + LONG, "src": "", "ts": now}
    ed["t"] = now
    rev = {"v": 1, "r": {}, "set": {"k": 1, "r": 1, "c": 1, "t": now}, "t": now}
    for i, k in enumerate(list(lg["st"])[:150]):
        rev["r"]["l:" + k] = {"s": i % 7, "d": ["2020-01-01", "2026-12-21", "bad", None][i % 4], "u": 1, "n": 9999, "x": -1, "f": "2020-01-01", "o": "krqm"[i % 4]}
    rev["r"]["l:gone-1"] = {"s": 99, "d": "2020-01-01", "u": 1, "n": 1, "x": 0, "f": "", "o": "?"}
    return {RECORDS[0]: {"s": lg, "e": ed}, RECORDS[1]: nat, RECORDS[2]: rev}


def finished():
    """Everything covered: the end state no demo data shows."""
    lg, nat = load("logic-tracker"), load("natphil")
    index = json.loads((ROOT / "data/mensura/index.json").read_text())
    for vid, r in (("logic", lg), ("natural", nat)):
        for v in index["volumes"]:
            if v["id"] == vid:
                for part in v["parts"]:
                    for u in part["units"]:
                        for i in u.get("ids", []):
                            r["st"][i] = "rev"
        r["t"] = 1893456000000
    return {RECORDS[0]: {"s": lg, "e": load("logic-edits")}, RECORDS[1]: nat}


def cases():
    out = {"cut off": {k: '{"st":{"a3-10":"re' for k in RECORDS + SMALL}}
    for name, v in {"null": "null", "list": "[]", "number": "7", "text": '"x"'}.items():
        out["wrong kind: " + name] = {k: v for k in RECORDS + SMALL}
    hollow = {"st": None, "sk": None, "nt": None, "dt": None, "hx": None, "cu": None, "cs": None, "un": None, "kd": None, "seeds": None, "qz": None, "t": 1893456000000}
    out["hollow"] = {RECORDS[0]: {"s": hollow, "e": {"edits": None, "gedits": None, "pe": None, "t": 1893456000000}}, RECORDS[1]: hollow, RECORDS[2]: {"v": 1, "r": None, "set": None, "t": 1}}
    out["empty"] = {RECORDS[0]: {"s": {"st": {}, "t": 1893456000000}, "e": {"edits": {}, "t": 1893456000000}}, RECORDS[1]: {"st": {}, "t": 1893456000000}, RECORDS[2]: {"v": 1, "r": {}, "set": {}, "t": 1}}
    out["worst real"] = worst()
    out["all covered"] = finished()
    out["clock ahead"] = worst()
    for extra in ("storage blocked", "storage full", "data files missing", "one data file broken", "narrow, big text"):
        out[extra] = {}
    return out


INIT = {"storage blocked": "for(const s of ['localStorage','sessionStorage'])Object.defineProperty(window,s,{get(){throw new DOMException('The operation is insecure.','SecurityError')}});",
        "storage full": "Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')};"}
STATE = """()=>{const d=document,t=(d.body&&d.body.innerText||'').trim(),w=d.documentElement;
 return {text:t,wide:w.scrollWidth-w.clientWidth,ran:!!window.__ran,shown:!!(d.body&&d.body.getClientRects().length)}}"""


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return "http://127.0.0.1:%d/index.html" % s.server_port


def check(browser, url, case, store, page_id, shots):
    narrow = case == "narrow, big text"
    ctx = browser.new_context(viewport={"width": 320, "height": 720} if narrow else {"width": 1180, "height": 820}, service_workers="block")
    init = INIT.get(case, "")
    if store:
        init += "try{if(!sessionStorage.__fed){sessionStorage.__fed=1;" + "".join("localStorage.setItem(%s,%s);" % (json.dumps(k), json.dumps(v if isinstance(v, str) else json.dumps(v))) for k, v in store.items()) + "}}catch(e){}"
    if narrow:
        init += "addEventListener('DOMContentLoaded',()=>{document.documentElement.style.fontSize='150%'});"
    if init:
        ctx.add_init_script(init)
    page, faults = ctx.new_page(), []
    page.on("pageerror", lambda e: faults.append("uncaught error: " + str(e).split("\n")[0][:170]))
    if case == "data files missing":
        page.route(re.compile(r"/data/.*\.json"), lambda r: r.fulfill(status=503, body="busy"))
    if case == "one data file broken":
        hit = {"n": 0}

        def cut(r):
            hit["n"] += 1
            r.fulfill(status=200, body='{"cut":') if hit["n"] == 2 else r.continue_()
        page.route(re.compile(r"/data/(logica|natural|folio|mensura|study)/.*\.json"), cut)
    page.goto(url + ("#" + page_id if page_id else ""))
    last = -1
    for _ in range(24):                                             # settle: the text stops changing
        page.wait_for_timeout(500)
        n = 0
        for f in page.frames:
            try:
                n += f.evaluate("document.body?document.body.innerText.length:0")
            except Exception:
                pass
        if n == last and n > 60:
            break
        last = n
    total = 0
    for f in page.frames:
        try:
            s = f.evaluate(STATE)
        except Exception:
            continue
        if f != page.main_frame and not s["shown"]:
            continue
        total += len(s["text"])
        where = "shell" if f == page.main_frame else "page"
        for m in WORDS.finditer(s["text"]):
            faults.append("%s shows “%s”" % (where, s["text"][max(0, m.start() - 40):m.end() + 25].replace("\n", " ")))
            break
        if STUCK.search(s["text"]):
            faults.append("%s still says “%s”" % (where, STUCK.search(s["text"]).group(0)))
        if page_id == "mensura" and re.search(r"\b(1970|2[1-9]\d\d)\b", s["text"]):
            faults.append("the forecast believes a date that cannot be true")
        if s["wide"] > 1:
            faults.append("%s is %d px wider than the window" % (where, s["wide"]))
        if s["ran"]:
            faults.append("%s ran the HTML in a note" % where)
    if case == "data files missing" and page_id:
        if page.get_by_role("button", name="Try again").count() != 1:
            faults.append("no way to try again")
        else:                                                       # the files come back: one click must be enough
            page.unroute(re.compile(r"/data/.*\.json"))
            page.get_by_role("button", name="Try again").click()
            page.wait_for_timeout(9000)
            if page.get_by_text("Could not load").count():
                faults.append("still failed after trying again")
    if case == "clock ahead" and page_id in ("logic", "natural"):
        for f in page.frames:
            if f != page.main_frame:
                key = RECORDS[0 if page_id == "logic" else 1]
                was, now = f.evaluate("k=>{const t=()=>{const o=JSON.parse(localStorage.getItem(k));return (o.s||o).t};const a=t();queueSave('s');return [a,t()]}", key)
                if not now > was:
                    faults.append("a new save is stamped earlier than the copy it changes, and would be overwritten")
                break
    if total < 60 and case != "data files missing":
        faults.append("blank (%d characters)" % total)
    if shots:
        page.screenshot(path=str(Path(shots) / (re.sub(r"\W+", "-", case) + "__" + (page_id or "dashboard") + ".png")))
    ctx.close()
    return list(dict.fromkeys(faults))


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--only"), a.add_argument("--case"), a.add_argument("--shots")
    a = a.parse_args()
    pages = [("" if p == "dashboard" else p) for p in a.only.split(",")] if a.only else PAGES
    todo = {k: v for k, v in cases().items() if not a.case or any(c in k for c in a.case.split(","))}
    if a.shots:
        os.makedirs(a.shots, exist_ok=True)
    url, bad = serve(), 0
    with sync_playwright() as p:
        browser = launch(p)
        for case, store in todo.items():
            row = []
            for pid in pages:
                f = check(browser, url, case, store, pid, a.shots)
                bad += len(f)
                row += ["    %s: %s" % (pid or "dashboard", x) for x in f]
            print(("ok   " if not row else "FAIL ") + case, *row, sep="\n" if row else " ", flush=True)
        browser.close()
    print("ALL PAGES HELD" if not bad else "%d faults" % bad)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
