#!/usr/bin/env python3
"""After one good visit, open Logica again with the network gone, and with the server answering badly.

  python3 tools/checks/offline_pages.py

Checks sw.js: the kept copy must serve the tracker when there is no network, and when the server sends an error
or a web page in place of a script or a data file. No bad answer may replace a good copy. Exit 1 on a fault."""
import functools
import http.server
import os
import re
import sys
import threading

from playwright.sync_api import sync_playwright

import break_pages as B

STATE = {"mode": "good", "sent": 0}
BAD = {"error": (503, "text/plain", b"busy"), "page": (200, "text/html", b"<!doctype html><title>Blocked</title><p>This page is filtered</p>")}
KEPT = """async()=>{const out=[];for(const k of await caches.keys()){const c=await caches.open(k);for(const r of await c.keys()){
 const t=(await (await c.match(r)).text()).slice(0,200);if(/^busy$|page is filtered/.test(t))out.push(r.url.split('/').pop())}}return out}"""


class Server(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        if STATE["mode"] == "no network":           # hang up without a word, on every request
            self.close_connection = True
            self.connection.close()
        elif STATE["mode"] in BAD and re.search(r"/data/logica/|/assets/(manifest\.json|fab-nav\.js|cursus-system\.js)", self.path):
            code, kind, body = BAD[STATE["mode"]]
            STATE["sent"] += 1
            self.send_response(code)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            super().do_GET()


def entries(page):
    for f in page.frames:
        try:
            n = f != page.main_frame and f.evaluate("document.querySelectorAll('#log button').length")
        except Exception:
            n = 0
        if n:
            return n
    return 0


def main():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Server, directory=str(B.ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url, bad = "http://localhost:%d/index.html#logic" % srv.server_port, 0
    with sync_playwright() as p:
        browser = B.launch(p)
        for name in ("no network", "error", "page"):
            STATE.update(mode="good", sent=0)
            ctx = browser.new_context(viewport={"width": 1200, "height": 800})
            page = ctx.new_page()
            page.goto(url)
            page.wait_for_timeout(7000)
            page.reload()
            page.wait_for_timeout(4000)
            full = entries(page)
            STATE["mode"] = name
            if name == "no network" and os.environ.get("ENGINE") != "webkit":      # WebKit's own switch cannot open a page from a worker
                ctx.set_offline(True)
            page.goto("about:blank")
            page.goto(url)
            page.wait_for_timeout(6500)
            now = entries(page)
            faults = ([] if full else ["the first visit did not open the tracker"]) + ([] if now == full else ["%d of %d entries showing" % (now, full)])
            if name in BAD:
                faults += [] if STATE["sent"] else ["the bad answer was never asked for, so nothing was tested"]
                kept = page.evaluate(KEPT)
                faults += ["a bad copy was kept: " + ", ".join(kept)] if kept else []
            bad += len(faults)
            print(("FAIL " if faults else "ok   ") + {"no network": "no network", "error": "server error", "page": "a web page sent instead of the files"}[name], *faults, sep="\n    " if faults else "")
            ctx.close()
        browser.close()
    print("OFFLINE COPY HELD" if not bad else "%d faults" % bad)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
