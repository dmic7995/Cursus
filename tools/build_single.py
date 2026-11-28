#!/usr/bin/env python3
"""Rebuild the one-file backup, Hugon_s_Cursus_Tracker.html, from the modular site.

Usage: python3 -I tools/build_single.py [repo_dir] [--no-progress]

It is index.html with every page (pages/ + data/) embedded again as
window.__CURSUS_TPL[...], exactly as the original single file stored them, plus
the progress snapshot in data/progress/ (left out with --no-progress, which
reproduces the original upload byte for byte while nothing else has changed).
Run it after every edit, then tools/verify_cursus.py.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cursus_lib as L

args = [a for a in sys.argv[1:] if not a.startswith("--")]
root = args[0] if args else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
out = L.single_file(root, with_progress="--no-progress" not in sys.argv)
path = os.path.join(root, "Hugon_s_Cursus_Tracker.html")
with open(path, "w", encoding="utf-8", newline="") as f:
    f.write(out)
print("wrote %s (%d bytes)" % (os.path.relpath(path), len(out.encode("utf-8"))))
