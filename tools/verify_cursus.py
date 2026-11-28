#!/usr/bin/env python3
"""Check the modular Cursus site against the single-file original.

Usage: python3 -I tools/verify_cursus.py [repo_dir] [--identical]
  Always:
  1. no file other than the backup is 500 KB or larger
  2. every placeholder, manifest page and local script path resolves
  3. every data/**/*.json file is valid JSON
  With --identical (only meaningful before any edits, needs the backup):
  4. each rebuilt page equals the original embedded template, byte for byte
  5. index.html equals the original shell with only the template blocks
     removed and the boot call swapped for the loader
"""
import base64, json, os, re, sys

LIMIT = 500 * 1024
BACKUP = "Hugon_s_Cursus_Tracker.html"
RE = re.compile(r'"@@CURSUS:(raw|arr):([^"@]*)@@"')


def main(root, identical=False):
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

    def read(rel):
        path = os.path.join(root, rel)
        if not os.path.isfile(path):
            fail("missing " + rel)
            return ""
        return open(path, encoding="utf-8", newline="").read()

    def resolve(text):
        def sub(m):
            kind, body = m.group(1), m.group(2)
            if kind == "raw":
                return resolve(read(body)).strip()
            sep64, lst = body.split(":", 1)
            sep = base64.b64decode(sep64).decode()
            inner = [resolve(read(r)).strip()[1:-1] for r in lst.split("|")]
            return "[" + sep.join(x for x in inner if x.strip()) + "]"
        return RE.sub(sub, text)

    for size, p in files:
        if p.startswith("data" + os.sep) and p.endswith(".json"):
            try:
                json.loads(read(p))
            except ValueError as e:
                fail("%s is not valid JSON: %s" % (p, e))
    man = json.loads(read("assets/manifest.json"))
    built = {pid: resolve(read(rel)) for pid, rel in man["pages"].items()}
    print("resolved pages:", ", ".join("%s %d bytes" % (k, len(v.encode())) for k, v in built.items()))
    idx = read("index.html")
    for s in re.findall(r'<script[^>]+src="([^"]+)"', idx):
        if not re.match(r"https?:", s) and not os.path.isfile(os.path.join(root, s)):
            fail("index.html script src missing: " + s)
    for s in re.findall(r'(?:src|href)="(/[^"/][^"]*)"', idx):
        fail("absolute root path in index.html would break on /Cursus/: " + s)
    if not identical:
        print("ALL CHECKS PASSED" if ok else "CHECKS FAILED")
        return 0 if ok else 1

    src = open(os.path.join(root, BACKUP), encoding="utf-8", newline="").read()
    orig = {m.group(1): json.loads(m.group(2)) for m in re.finditer(
        r'<script>window\.__CURSUS_TPL\["(\w+)"\]=(".*?");?</script>', src, re.S)}
    if sorted(man["pages"]) != sorted(orig):
        fail("manifest pages %s != original %s" % (sorted(man["pages"]), sorted(orig)))
    for pid in man["pages"]:
        if built[pid] == orig.get(pid):
            print("page %-8s rebuilt byte-identical (%d bytes)" % (pid, len(built[pid].encode())))
        else:
            fail("page %s differs from original" % pid)

    shell = src
    for m in sorted(re.finditer(r'<script>window\.__CURSUS_TPL\["\w+"\]=".*?";?</script>', src, re.S),
                    key=lambda m: m.start(), reverse=True):
        shell = shell[:m.start()] + shell[m.end():]
    shell = shell.replace("<script>if(window.__CURSUS_BOOT) window.__CURSUS_BOOT();</script>",
                          '<script src="assets/loader.js"></script>')
    print("index.html matches original shell:", idx == shell)
    if idx != shell:
        fail("index.html differs from original shell")
    print("ALL CHECKS PASSED" if ok else "CHECKS FAILED")
    return 0 if ok else 1


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    root = args[0] if args else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    sys.exit(main(root, "--identical" in sys.argv))
