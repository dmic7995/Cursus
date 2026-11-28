#!/usr/bin/env python3
"""Split Hugon_s_Cursus_Tracker.html into a modular GitHub Pages site.

Usage: python3 -I split_cursus.py <original.html> <out_dir>

Every output file stays under BUDGET bytes. Large JSON literals are moved
into data files and replaced by a JSON-string placeholder:

    "@@CURSUS:raw:<path>@@"          -> trimmed text of <path>
    "@@CURSUS:arr:<sep64>:<p1>|<p2>@@" -> "[" + join(sep, inner(p_i)) + "]"
                                        where inner() strips the outer [ ]
                                        and sep64 is the base64 of the separator

assets/loader.js resolves placeholders recursively, so each page is rebuilt
byte-for-byte identical to the original embedded template.
"""
import base64, json, os, re, sys

BUDGET = 400_000          # target per file; hard limit checked elsewhere is 500 KB
INLINE_MAX = 20_000       # object values smaller than this stay in their parent
DEC = json.JSONDecoder()
WS = " \t\r\n"


def nbytes(s):
    return len(s.encode("utf-8"))


def skip_ws(s, i):
    while i < len(s) and s[i] in WS:
        i += 1
    return i


def value_end(s, i):
    return DEC.raw_decode(s, i)[1]


def ph(kind, body):
    return '"@@CURSUS:%s:%s@@"' % (kind, body)


class Splitter:
    def __init__(self, out):
        self.out = out
        self.files = {}

    def write(self, rel, text):
        assert rel not in self.files, rel
        self.files[rel] = text
        p = os.path.join(self.out, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8", newline="") as f:
            f.write(text)

    def externalize(self, raw, base):
        """Return placeholder text standing for the JSON literal `raw`.
        `base` is the path stem (no extension) for the file(s) written."""
        if nbytes(raw) <= BUDGET:
            rel = base + ".json"
            self.write(rel, raw)
            return ph("raw", rel)
        c = raw[0]
        if c == "[":
            return self.split_array(raw, base)
        if c == "{":
            skel = self.split_object(raw, base)
            return self.externalize_skeleton(skel, base)
        raise ValueError("cannot split scalar of %d bytes at %s" % (nbytes(raw), base))

    def externalize_skeleton(self, skel, base):
        rel = base + "/_index.json"
        assert nbytes(skel) <= BUDGET, (rel, nbytes(skel))
        self.write(rel, skel)
        return ph("raw", rel)

    def split_object(self, raw, base):
        """Keep keys in place; move large values out. Returns new raw text."""
        out, i = [], 1
        out.append(raw[0])
        last = 1
        i = skip_ws(raw, 1)
        if raw[i] == "}":
            return raw
        while True:
            k, j = DEC.raw_decode(raw, i)
            j = skip_ws(raw, j)
            assert raw[j] == ":"
            vs = skip_ws(raw, j + 1)
            ve = value_end(raw, vs)
            val = raw[vs:ve]
            if nbytes(val) > INLINE_MAX and val[0] in "[{":
                out.append(raw[last:vs])
                out.append(self.externalize(val, base + "/" + safe(k)))
                last = ve
            i = skip_ws(raw, ve)
            if raw[i] == "}":
                break
            assert raw[i] == ","
            i = skip_ws(raw, i + 1)
        out.append(raw[last:])
        return "".join(out)

    def split_array(self, raw, base):
        elems, seps = [], []
        i = skip_ws(raw, 1)
        lead = raw[1:i]
        if raw[i] == "]":
            raise ValueError("empty array over budget?")
        while True:
            e = value_end(raw, i)
            elems.append(raw[i:e])
            j = skip_ws(raw, e)
            if raw[j] == "]":
                trail = raw[e:j]
                assert j == len(raw) - 1
                break
            assert raw[j] == ","
            k = skip_ws(raw, j + 1)
            seps.append(raw[e:k])
            i = k
        assert not lead and not trail, "array padding not supported"
        sep = seps[0] if seps else ", "
        assert all(s == sep for s in seps), "mixed separators"
        chunks, cur = [], []
        for e in elems:
            cand = cur + [e]
            if cur and nbytes("[" + sep.join(cand) + "]") > BUDGET:
                chunks.append(cur)
                cur = [e]
            else:
                cur = cand
        chunks.append(cur)
        rels = []
        for n, ch in enumerate(chunks, 1):
            text = "[" + sep.join(ch) + "]"
            assert nbytes(text) <= BUDGET or len(ch) == 1, base
            if nbytes(text) > BUDGET:
                raise ValueError("single element over budget at %s" % base)
            rel = "%s/part-%02d.json" % (base, n)
            self.write(rel, text)
            rels.append(rel)
        sep64 = base64.b64encode(sep.encode()).decode()
        return ph("arr", sep64 + ":" + "|".join(rels))


def safe(k):
    return re.sub(r"[^A-Za-z0-9_-]+", "_", str(k))


def extract_templates(src):
    """Return (shell_html_with_markers, {id: template_html})."""
    pat = re.compile(r'<script>window\.__CURSUS_TPL\["(\w+)"\]=(".*?");?</script>', re.S)
    tpls, order = {}, []
    for m in pat.finditer(src):
        tpls[m.group(1)] = json.loads(m.group(2))
        order.append(m)
    return order, tpls


def element_span(html, eid):
    """Span of the whole element carrying id=eid, opening tag to closing tag."""
    m = re.search(r'<(\w+)\b[^>]*\bid="%s"[^>]*>' % re.escape(eid), html)
    assert m and len(re.findall(r'\bid="%s"' % re.escape(eid), html)) == 1, eid
    tag, depth = m.group(1), 0
    for t in re.finditer(r'<(/?)%s\b[^>]*>' % tag, html[m.start():]):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            return m.start(), m.start() + t.end()
    raise ValueError("unclosed element " + eid)


def literal_after(html, marker):
    i = html.index(marker) + len(marker)
    assert html.count(marker) == 1, marker
    return i, value_end(html, i)


def main(orig, out):
    src = open(orig, encoding="utf-8", newline="").read()
    sp = Splitter(out)
    order, tpls = extract_templates(src)
    assert sorted(tpls) == ["cosmos", "logic", "natural", "ships"], sorted(tpls)

    # Which literals to move out of each page: (marker, data path stem)
    plan = {
        "logic": [
            ('<script type="application/json" id="content">', "data/logica/content"),
            ("\nconst LIB=", "data/logica/lib"),
        ],
        "natural": [
            ("\nconst SECTIONS=", "data/natural/sections"),
            ("\nconst ENTRIES=", "data/natural/entries"),
            ("\nconst AUTH=", "data/natural/authorities"),
            ("\nconst SG=", "data/natural/study-guide"),
            ("\nconst LAKE=", "data/natural/lake"),
            ("\nconst REC=", "data/natural/recovery"),
            ("\nconst LIB=", "data/natural/lib"),
        ],
        "cosmos": [
            ("const ALL_STUDY_GUIDES = ", "data/cosmos/all-study-guides"),
            ("const STUDY_GUIDE_Q = ", "data/cosmos/study-guide-q"),
        ],
        "ships": [],
    }
    # Whole HTML elements moved into page partials: (page, element id, path)
    elements = {
        "logic": [
            ("tri-root", "pages/logic/triplex.html"),
            ("life-root", "pages/logic/field-life.html"),
        ],
    }
    manifest = {"version": 1, "pages": {}}
    for pid, html in tpls.items():
        assert "@@CURSUS" not in html
        spans = []
        for marker, stem in plan[pid]:
            s, e = literal_after(html, marker)
            raw = html[s:e]
            # whole content literal is always moved out, even when small
            if nbytes(raw) <= BUDGET:
                sp.write(stem + ".json", raw)
                rep = ph("raw", stem + ".json")
            elif raw[0] == "{":
                rep = sp.externalize_skeleton(sp.split_object(raw, stem), stem)
            else:
                rep = sp.externalize(raw, stem)
            spans.append((s, e, rep))
        for eid, rel_el in elements.get(pid, []):
            s, e = element_span(html, eid)
            sp.write(rel_el, html[s:e])
            spans.append((s, e, ph("raw", rel_el)))
        for s, e, rep in sorted(spans, reverse=True):
            html = html[:s] + rep + html[e:]
        rel = "pages/%s.html" % pid
        sp.write(rel, html)
        manifest["pages"][pid] = rel

    sp.write("assets/manifest.json", json.dumps(manifest, indent=2) + "\n")

    # Shell: drop embedded templates, swap the final boot call for the loader.
    shell = src
    for m in sorted(order, key=lambda m: m.start(), reverse=True):
        shell = shell[:m.start()] + shell[m.end():]
    boot = "<script>if(window.__CURSUS_BOOT) window.__CURSUS_BOOT();</script>"
    assert shell.count(boot) == 1
    shell = shell.replace(boot, '<script src="assets/loader.js"></script>')
    sp.write("index.html", shell)
    for rel in sorted(sp.files):
        print("%9d  %s" % (nbytes(sp.files[rel]), rel))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
