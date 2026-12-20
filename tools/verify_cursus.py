#!/usr/bin/env python3
"""Check the Cursus repo after any edit.

Usage: python3 -I tools/verify_cursus.py [repo_dir] [--against ORIGINAL.html]
  1. no file except the one-file backup is 500 KB or larger
  2. every placeholder, manifest page, progress file and local script path resolves
  3. every data/**/*.json file is valid JSON
  4. the backup Hugon_s_Cursus_Tracker.html equals what tools/build_single.py builds
     (so it carries the current modules, library references and progress)
  --against: also check that the build without progress equals ORIGINAL.html
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cursus_lib as L

LIMIT = 500 * 1024
BACKUP = "Hugon_s_Cursus_Tracker.html"


def main(root, against=None):
    ok = True

    def fail(msg):
        nonlocal ok
        ok = False
        print("FAIL:", msg)

    files = []
    for d, dirs, fs in os.walk(root):
        dirs[:] = [x for x in dirs if x != ".git"]
        for f in fs:
            p = os.path.relpath(os.path.join(d, f), root)
            files.append((os.path.getsize(os.path.join(root, p)), p))
    for size, p in files:
        if p != BACKUP and size >= LIMIT:
            fail("%s is %d bytes" % (p, size))
    print("size check: %d files, largest non-backup %d bytes" % (
        len(files), max(s for s, p in files if p != BACKUP)))

    for size, p in files:
        if p.startswith("data" + os.sep) and p.endswith(".json"):
            try:
                json.loads(L.read(root, p))
            except ValueError as e:
                fail("%s is not valid JSON: %s" % (p, e))

    man = L.manifest(root)
    missing = []
    for pid, rel in man["pages"].items():
        if not os.path.isfile(os.path.join(root, rel)):
            missing.append(rel)
        else:
            L.resolve(root, L.read(root, rel), missing)
    for pid, p in man.get("progress", {}).items():
        if pid not in man["pages"]:
            fail("progress for unknown page " + pid)
        for k in ("s", "e"):
            if p.get(k) and not os.path.isfile(os.path.join(root, p[k])):
                missing.append(p[k])
    for m in missing:
        fail("missing file " + m)

    idx = L.read(root, "index.html")
    for s in re.findall(r'<script[^>]+src="([^"]+)"', idx):
        if not re.match(r"https?:", s) and not os.path.isfile(os.path.join(root, s)):
            fail("index.html script src missing: " + s)
    for s in re.findall(r'(?:src|href)="(/[^"/][^"]*)"', idx):
        fail("absolute root path in index.html would break on /Cursus/: " + s)

    # Regression guard for the module open/close fixes (17-18 Dec 2026). An edit
    # made from an older copy of this file silently removed them once; if any
    # marker below disappears, the modules stop closing or the page churns.
    ui_path = os.path.join(root, "assets", "cursus-progress-ui.js")
    if os.path.isfile(ui_path):
        ui = L.read(root, "assets/cursus-progress-ui.js")
        guards = [
            ("var nativeToggling=false", "title close swallows the script's own click"),
            ("if(nativeToggling) return;", "title close swallows the script's own click"),
            ("setTimeout(handleClose, 0)", "touch title-close is ignored"),
            ("artEl && artEl.isConnected", "Next/Prev click a detached article"),
            ("isLogicaGroup && !unitOpenAttr", "Logica sub-tiles open nothing"),
            ("listObserver.takeRecords()", "runAll retriggers itself in an endless loop"),
            ("listObserver.observe(", "observer handle is lost, loop guard does nothing"),
            ('prev.__cxDir==="up"', "a second Close tap toggles the module twice"),
        ]
        for marker, why in guards:
            if marker not in ui:
                fail("cursus-progress-ui.js lost a module fix (%s): %r missing" % (why, marker))

    # Folia graph: ids unique, every link and prerequisite points at a real entry
    fg = os.path.join(root, "data", "folio")
    if os.path.isdir(fg):
        try:
            ents = []
            for rel in ("data/folio/entries/part-01.json", "data/folio/entries/part-02.json"):
                ents += json.loads(L.read(root, rel))
            g2 = json.loads(L.read(root, "data/folio/graph-02.json"))
            ents += g2.get("entries", [])
            ids = [e["id"] for e in ents]
            if len(ids) != len(set(ids)):
                fail("data/folio: duplicate entry ids")
            idset = set(ids)
            bad = [l.get("id") for l in g2.get("links", [])
                   if l["from"]["id"] not in idset or l["to"]["id"] not in idset]
            if bad:
                fail("data/folio: %d links point at unknown entries, e.g. %s" % (len(bad), bad[:3]))
            print("folia graph: %d entries, %d links" % (len(ids), len(g2.get("links", []))))
        except (OSError, ValueError, KeyError) as e:
            fail("data/folio unreadable: %s" % e)

    if not missing:
        built = L.single_file(root)
        have = L.read(root, BACKUP) if os.path.isfile(os.path.join(root, BACKUP)) else None
        print("backup in sync with modules + progress:", built == have)
        if built != have:
            fail("backup out of date: run python3 -I tools/build_single.py")
        if against:
            o = open(against, encoding="utf-8", newline="").read()
            same = L.single_file(root, with_progress=False) == o
            print("build without progress equals %s: %s" % (against, same))
            if not same:
                fail("build without progress differs from " + against)

    print("ALL CHECKS PASSED" if ok else "CHECKS FAILED")
    return 0 if ok else 1


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    against = None
    if "--against" in sys.argv:
        against = sys.argv[sys.argv.index("--against") + 1]
        args = [a for a in args if a != against]
    root = args[0] if args else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    sys.exit(main(root, against))
