#!/usr/bin/env python3
"""Find the printed page and lines of every Latin passage in the trackers.

    python3 tools/build_citations.py --src ~/hugon-scans          # writes data/study/cites.json
    python3 tools/build_citations.py --src ~/hugon-scans --report # prints what was and was not placed

You only need this after the Latin of an entry changes. The scans (about 50 MB of machine-read text from
archive.org) are downloaded into --src once and are never committed.

How a line number is earned
  Each volume is read from two or three separate machine readings. In each one, on its own, the passage is
  found by fuzzy matching, and its first and last printed lines are counted. A line number is kept only
  when the readings agree AND a second, simpler method (sliding the passage's first and last 40 letters along
  the printed lines) puts both ends on the same lines; otherwise the entry keeps its page alone, or nothing.
    vol. 1  Logica: the first printing (two readings of one scan) AND the 1927 edition (another scan).
            The 1927 edition repeats the first printing page for page and line for line, so the reading
            of 1927 must agree with a reading of the first printing. One citation then fits both.
    vol. 2, 3  Philosophia Naturalis: two readings of one scan of the first printing.
  Line 1 is the first printed line under the running head. On a page that opens an article (no running
  head) the heading lines count. Footnote lines are counted on after the text.

Output: {"about": …, "vols": {…}, "e": {"<tracker>:<entry id>": [vol, page, line, last page, last line]}}
  with shorter forms [vol, page, last page] when only the pages are certain.
"""
import argparse, collections, html, json, os, re, subprocess, sys, unicodedata, zlib
try:
    from rapidfuzz import fuzz                                # pip install rapidfuzz (only to rebuild; verify_cursus.py does not need it)
    from rapidfuzz.distance import Levenshtein
except ImportError:
    fuzz = Levenshtein = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IA = "https://archive.org/download/"
MIX = "cursus-philosophiae-thomisticae-hugon/"
V1927 = "cursus-philosophiae-thomisticae-i-000001021_202302"
# key: (volume, url, printed pages per image, offset: index of page 0, edition)
READINGS = {
    "l1903": (1, IA + "HugonILogica/Hugon%2C%20I%20Logica_djvu.xml", 2, 6, "first"),
    "l1b": (1, IA + MIX + "hugon-i-logica_djvu.xml", 2, 6, "first"),
    "l27": (1, IA + V1927 + "/Cursus_Philosophiae_Thomisticae_I_000001021_djvu.xml", 1, 11, "1927"),
    "cosmo2": (2, IA + "HugonIIPhilosophiaNaturalisCosmologa/Hugon%2C%20II%20Philosophia%20Naturalis%20-%20Cosmologa_djvu.xml", 2, 4, "first"),
    "cosmo": (2, IA + MIX + "hugon-ii-philosophia-naturalis-cosmologa_djvu.xml", 2, 4, "first"),
    "bio2": (3, IA + "HugonIIIPhilosophiaNaturalisBiologiaEtPsychologia/Hugon%2C%20III%20Philosophia%20Naturalis%20-%20Biologia%20et%20Psychologia_djvu.xml", 2, 2, "first"),
    "bio": (3, IA + MIX + "hugon-iii-philosophia-naturalis-biologia-et-psychologia_djvu.xml", 2, 2, "first"),
}
OPENING = re.compile(r"^\W*(ARTIC\w*\s+[A-Z]|QU.{0,3}STI\w*\s+[A-Z]|TRACTATUS|PHILOSOPHI\w*\W+PRO\w+\s*$)")


def running_head(line, n):
    """Is this (first) line a running head, or a broken piece of one?"""
    a = re.sub(r"[^A-Za-z]", "", line)
    if len(a) < 3 or re.search(r"(?<!\d)%d(?!\d)" % n, line[:8] + " | " + line[-8:]): return True
    return sum(c.isupper() for c in a) / len(a) > .55


def letters(s):
    """Latin letters only, spelling differences flattened: ae/oe/æ/œ -> e, j -> i, v -> u."""
    s = s.replace("æ", "e").replace("Æ", "e").replace("œ", "e").replace("Œ", "e")
    s = "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z]", "", s.replace("ae", "e").replace("oe", "e").replace("j", "i").replace("v", "u"))


def fetch(src, key):
    p = os.path.join(src, key + ".xml")
    if not os.path.exists(p) or os.path.getsize(p) < 1_000_000:
        os.makedirs(src, exist_ok=True)
        subprocess.run(["curl", "-sSfL", "--retry", "4", "-m", "600", "-o", p, READINGS[key][1]], check=True)
    return p


def page_lines(path, per_image, offset):
    """{printed page: [text of line 1, line 2, …]} — running heads removed."""
    t = open(path, encoding="utf-8", errors="replace").read()
    pages, idx = {}, 0
    for o in re.findall(r"<OBJECT\b.*?</OBJECT>", t, re.S):
        W = int(re.search(r'width="(\d+)"', o).group(1)); H = int(re.search(r'height="(\d+)"', o).group(1))
        frags = []
        for li, L in enumerate(re.findall(r"<LINE>(.*?)</LINE>", o, re.S)):
            for c, w in re.findall(r'<WORD coords="([\d,]+)"[^>]*>(.*?)</WORD>', L, re.S):
                c = [int(x) for x in c.split(",")][:4]
                frags.append((c[0], min(c[1], c[3]), c[2], max(c[1], c[3]), html.unescape(w), li))
        g = W + 1
        if per_image == 2:                                    # the gutter: widest empty band near the middle
            occ = [0] * (W + 2)
            for x0, y0, x1, y1, w, li in frags:
                if H * .08 < y0 < H * .95:
                    for x in range(max(0, x0), min(W, x1)): occ[x] += 1
            best, run = (0, W // 2), 0
            for x in range(int(W * .38), int(W * .62)):
                run = run + 1 if occ[x] <= 1 else 0
                best = max(best, (run, x - run // 2))
            g = best[1]
        for side in range(per_image):
            by = collections.defaultdict(list)
            for f in frags:
                if ((f[0] + f[2]) / 2 >= g) == bool(side): by[f[5]].append(f)
            L = []
            for ws in by.values():
                ws.sort()
                L.append([sum((w[1] + w[3]) / 2 for w in ws) / len(ws), ws[0][0], ws[-1][2], " ".join(w[4] for w in ws),
                          sorted(w[3] - w[1] for w in ws)[len(ws) // 2]])
            L.sort()
            out = []
            for y, x0, x1, s, h in L:                         # pieces of one printed line are joined again
                if out and abs(y - out[-1][0]) < .55 * max(h, 8) and (x0 >= out[-1][2] - 6 or x1 <= out[-1][1] + 6):
                    p = out[-1]; p[3] = p[3] + " " + s if x0 >= p[2] - 6 else s + " " + p[3]
                    p[1], p[2] = min(p[1], x0), max(p[2], x1)
                else: out.append([y, x0, x1, s, h])
            text = [l[3] for l in out if len(re.sub(r"\W", "", l[3])) >= 2]
            n = idx - offset; idx += 1
            if text and not OPENING.match(text[0]):           # a reading may break the head into two or three lines
                for _ in range(3):
                    if len(text) > 1 and running_head(text[0], n) and not OPENING.match(text[0]): text = text[1:]
                    else: break
            pages[n] = text
    return pages


class Reading:
    def __init__(self, pages):
        self.s, self.at, self.start = "", [], {}
        for n in sorted(pages):
            self.start[n] = len(self.s)
            for i, l in enumerate(pages[n], 1):
                a = letters(l); self.s += a; self.at += [(n, i)] * len(a)

    def window(self, a, b):
        ks = sorted(self.start)
        lo = self.start.get(max(a, ks[0]), 0); hi = self.start.get(b + 1, len(self.s))
        return lo, hi

    def place(self, q, lo, hi, end=False):
        """Printed (page, line) of the first (or last) letters of q inside [lo, hi)."""
        q = q[-70:] if end else q[:70]
        if len(q) < 12: return None, 0
        al = fuzz.partial_ratio_alignment(q, self.s[lo:hi])
        if al is None or al.score < 78: return None, al.score if al else 0
        d0 = lo + max(0, al.dest_start - 6); piece = self.s[d0:lo + al.dest_end + 6]
        runs = [(o.src_start, d0 + o.dest_start, o.src_end - o.src_start)          # letter-by-letter map of q onto the page
                for o in Levenshtein.opcodes(q, piece) if o.tag == "equal"]
        # A run of 4 letters or more must anchor the end: one stray letter can sit on the line before or after.
        runs = [r for r in runs if r[2] >= 4 and (r[0] + r[2] >= len(q) - 8 if end else r[0] <= 8)]
        if not runs: return None, al.score
        r = runs[-1] if end else runs[0]
        at = r[1] + r[2] - 1 + (len(q) - r[0] - r[2]) if end else r[1] - r[0]        # step over the few unread letters
        at = min(max(at, 0), len(self.at) - 1)
        if self.at[at] != self.at[r[1] + r[2] - 1 if end else r[1]]:                 # they would cross a line: too close to call
            return None, al.score
        h = (0, at)
        return self.at[h[1]] + (h[1],), al.score


def passage(rd, q, a, b):
    """((page, line), (page, line), score) for a passage; '…' marks a cut, so only its two ends are placed."""
    parts = [letters(p) for p in re.split(r"…|\.\.\.", q)]; parts = [p for p in parts if len(p) >= 4]
    if not parts: return None
    whole = "".join(parts); lo, hi = rd.window(a, b)
    first = parts[0] if len(parts[0]) >= 12 else whole
    last = parts[-1] if len(parts[-1]) >= 12 else whole
    s, sc1 = rd.place(first, lo, hi)
    if not s: return None
    e, sc2 = rd.place(last, max(lo, s[2] - 2), hi, end=True)
    if not e or e[2] < s[2] or e[0] - s[0] > 6: return None
    return s[:2], e[:2], min(sc1, sc2)


def confirm(pages, q, got):
    """The second method. pages: one reading {page: lines}; got: ((page, line), (page, line)). True when both ends fit."""
    parts = [letters(p) for p in re.split(r"…|\.\.\.", q)]; parts = [p for p in parts if len(p) >= 4]; whole = "".join(parts)
    for end, part, want in ((False, parts[0], got[0]), (True, parts[-1], got[1])):
        w = part if len(part) >= 12 else whole; n = min(40, len(w)); w = w[-n:] if end else w[:n]
        text = [((p, i), c) for p in (want[0] - 1, want[0], want[0] + 1) for i, l in enumerate(pages.get(p, []), 1) for c in letters(l)]
        s = "".join(c for _, c in text); best, at = 82, None
        for i in range(len(s) - n + 1):
            if s[i] != w[0] and s[i + n - 1] != w[-1]: continue
            r = fuzz.ratio(s[i:i + n], w)
            if r > best: best, at = r, text[i + n - 1][0] if end else text[i][0]
        if at != tuple(want): return False
    return True


def rng(s):
    n = [int(x) for x in re.findall(r"\d+", s)]
    if len(n) > 1 and n[-1] < n[0]: n[-1] = int(str(n[0])[:-len(str(n[-1]))] + str(n[-1]))
    return n[0], n[-1]


def entries(root=ROOT):
    for p in ("01", "02"):
        for u in json.load(open(f"{root}/data/logica/content/U/part-{p}.json", encoding="utf-8")):
            a, b = rng(u["pages"])
            for i, e in enumerate(u["entries"]): yield f"l:{u['id']}-{i}", 1, e.get("la") or "", a, b
    vol = {s["id"]: 3 if s["vol"] == "psych" else 2 for s in json.load(open(f"{root}/data/natural/sections.json", encoding="utf-8"))}
    for p in ("01", "02", "03"):
        for e in json.load(open(f"{root}/data/natural/entries/part-{p}.json", encoding="utf-8")):
            a, b = rng(e["pg"]); yield "n:" + e["id"], vol[e["sec"]], e.get("q") or "", a, b


def fingerprint(root=ROOT):
    """Changes when any passage's Latin changes; verify_cursus.py uses it to say the citations need rebuilding."""
    return "%08x" % zlib.crc32("\n".join(k + letters(q) for k, _, q, _, _ in entries(root)).encode())


def agree(vol, got):
    """Page and line when two separate readings agree on both ends, else the page only, else nothing.
    Vol. 1 also needs the 1927 reading to give the same pages, so that one citation fits both editions."""
    g = [(k, v) for k, v in got.items() if v]
    if vol == 1 and not got.get("l27"): return None
    same = lambda f: next((a for i, (k, a) in enumerate(g) for _, b in g[i + 1:] if f(a) == f(b)), None)
    pages = lambda v: (v[0][0], v[1][0])
    line = same(lambda v: v[:2])
    if line and (vol != 1 or pages(line) == pages(got["l27"])): return "line", line
    page = same(pages)
    if page and (vol != 1 or pages(page) == pages(got["l27"])): return "page", page
    return None


ORD = {"PRIMUS": "I", "SECUNDUS": "II", "TERTIUS": "III", "QUARTUS": "IV", "QUINTUS": "V", "SEXTUS": "VI", "SEPTIMUS": "VII",
       "OCTAVUS": "VIII", "NONUS": "IX", "UNICUS": "unicus", "PRIMA": "I", "SECUNDA": "II", "TERTIA": "III", "QUARTA": "IV", "UNICA": "unica"}


def ordinal(word):
    w = re.sub(r"[^A-Z]", "", word.upper()); best = max(ORD, key=lambda o: fuzz.ratio(w, o))
    if fuzz.ratio(w, best) < 70: raise SystemExit("unreadable ordinal: " + word)
    return ORD[best]


ART = r"\W*ARTIC\w*\W+[A-Z]{4}"


def articles(pages, second):
    """Logica's articles from its printed headings: [part, tract, question, article, first page, last page]."""
    out, opens, tract, q, tracts = [], [], None, None, 0
    for n in sorted(k for k in pages if 0 < k < 484 and pages[k]):
        lines = pages[n][:18]; here = False
        if not any(re.match(ART, l) for l in lines) and any(re.match(ART, l) for l in second.get(n, [])[:18]) and (OPENING.match(lines[0]) or re.match(ART, second[n][0])): lines = second[n][:18]
        for l in lines:
            m = re.match(r"\W*(TRACTATUS|QU.{0,3}STIO|ARTICULUS)\W+(\w+)", l)
            if not m or not l[:12].isupper(): continue
            o = ordinal(m.group(2)); here = True
            if m.group(1) == "TRACTATUS": tracts += 1; tract, q = o, None
            elif m.group(1).startswith("QU"): q = o
            else: out.append(["Logica Major" if tracts > 3 else "Logica Minor" if tracts else "Prolegomena", tract, q, o, n, 0])
        if here: opens.append(n)
    for a in out: a[5] = next((o - 1 for o in opens if o > a[4]), 483)
    out[1][5] = 16                                            # the Apparatus opens on p. 17 without an article number
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--src", required=True); ap.add_argument("--report", action="store_true")
    a = ap.parse_args(); src = os.path.expanduser(a.src)
    PG = {k: page_lines(fetch(src, k), v[2], v[3]) for k, v in READINGS.items()}
    RD = {k: Reading(v) for k, v in PG.items()}
    units = [u for p in ("01", "02") for u in json.load(open(f"{ROOT}/data/logica/content/U/part-{p}.json", encoding="utf-8"))]
    arts, byart = articles(PG["l27"], PG["l1903"]), [u for u in units if not u["id"].startswith("app") and u["id"] != "lm0"]
    if len(arts) != len(byart): raise SystemExit("%d printed articles, %d in the tracker" % (len(arts), len(byart)))
    U = {}
    for u, x in zip(byart, arts):                             # the tracker's own numbers must agree with the print
        m = re.match(r"(?:Q\. (\w+), )?Art\. (\w+)", u["title"]); t = re.search(r"Tract\. (\w+)", u["part"])
        if m.group(2) != x[3] or (m.group(1) and m.group(1) != x[2]) or (t and t.group(1) != x[1]) or not u["part"].startswith(x[0]):
            raise SystemExit("division mismatch: %s %s %s" % (u["id"], u["title"], x))
        U[u["id"]] = x
    out, tally, notes = {}, collections.Counter(), []
    for key, vol, q, pa, pb in entries():
        got = {k: passage(RD[k], q, pa - 4, pb + 4) for k, v in READINGS.items() if v[0] == vol} if q else {}
        r = agree(vol, got) if got else None
        if r and r[0] == "line" and not any(confirm(PG[k], q, r[1][:2]) for k, v in READINGS.items() if v[0] == vol): r = ("page", r[1])
        if r and r[0] == "line": (p1, l1), (p2, l2) = r[1][:2]; out[key] = [vol, p1, l1, p2, l2]
        elif r: out[key] = [vol, r[1][0][0], r[1][1][0]]
        tally[(vol, r[0] if r else "none")] += 1
        if not r or r[0] != "line" or not (pa <= out[key][1] and out[key][-2 if len(out[key]) == 5 else -1] <= pb):
            notes.append((key, (pa, pb), out.get(key), {k: g and (g[0], g[1], round(g[2])) for k, g in got.items()}))
    if a.report:
        for n in notes: print(*n)
        for k in sorted(tally): print(k, tally[k])
        return
    doc = {"about": "Printed page and lines of each Latin passage, made by tools/build_citations.py. "
                    "[volume, page, line, last page, last line], or [volume, page, last page] when only the pages are certain. "
                    "Line 1 is the first printed line under the running head. "
                    "u: Logica's articles as printed: [part, tract, question, article, first page, last page].", "text": fingerprint(), "u": U, "e": out}
    os.makedirs(f"{ROOT}/data/study", exist_ok=True)
    with open(f"{ROOT}/data/study/cites.json", "w", encoding="utf-8") as f:
        f.write(json.dumps(doc, ensure_ascii=False, separators=(",", ":")).replace('],"', '],\n"').replace('"e":{', '\n"e":{') + "\n")
    print("cites.json:", dict(tally))


if __name__ == "__main__": main()
