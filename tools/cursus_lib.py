"""Shared helpers for the Cursus build and checks (see CONTEXT.md)."""
import base64, json, os, re

RE = re.compile(r'"@@CURSUS:(raw|arr):([^"@]*)@@"')
LOADER_TAG = '<script src="assets/loader.js"></script>'
SYNC_TAG = '<script src="assets/sync.js"></script>'
BOOT_TAG = "<script>if(window.__CURSUS_BOOT) window.__CURSUS_BOOT();</script>"


def read(root, rel):
    with open(os.path.join(root, rel), encoding="utf-8", newline="") as f:
        return f.read()


def resolve(root, text, missing=None):
    """Apply the loader's placeholder rules (assets/loader.js) to text."""
    def sub(m):
        kind, body = m.group(1), m.group(2)
        if kind == "raw":
            return part(body).strip()
        sep64, lst = body.split(":", 1)
        sep = base64.b64decode(sep64).decode()
        inner = [part(r).strip()[1:-1] for r in lst.split("|")]
        return "[" + sep.join(x for x in inner if x.strip()) + "]"

    def part(rel):
        if not os.path.isfile(os.path.join(root, rel)):
            if missing is not None:
                missing.append(rel)
                return ""
            raise FileNotFoundError(rel)
        return resolve(root, read(root, rel), missing)
    return RE.sub(sub, text)


def manifest(root):
    return json.loads(read(root, "assets/manifest.json"))


def js(o):
    return json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def seed_script(p, S, E, extra=None):
    if p["mode"] == "seed":
        return "window.__SEED=" + js(dict({"s": S, "e": E or {}}, **(extra or {}))) + ";"
    return ("(function(){try{var K=" + js(p["key"]) + ",S=" + js(S) +
            ",r=localStorage.getItem(K),o=r?JSON.parse(r):null;"
            "if(!o||!((o.t||0)>=(S.t||0)))localStorage.setItem(K,JSON.stringify(S));}catch(e){}})();")


def inject(html, code, id_attr="cursus-progress-seed"):
    i = html.find("<head>")
    if i < 0:
        return html
    i += 6
    return html[:i] + '<script id="' + id_attr + '">' + code + "</script>" + html[i:]


def pages(root, with_progress=True):
    """{id: page html} exactly as the loader builds them."""
    man = manifest(root)
    out = {pid: resolve(root, read(root, rel)) for pid, rel in man["pages"].items()}
    if with_progress:
        for pid, p in man.get("progress", {}).items():
            if pid in out:
                S = json.loads(read(root, p["s"]))
                E = json.loads(read(root, p["e"])) if p.get("e") else None
                extra = {k: json.loads(read(root, p[k])) for k in ("r", "x") if p.get(k)}
                out[pid] = inject(out[pid], seed_script(p, S, E, extra), "cursus-progress-seed")
        trans_path = os.path.join(root, "assets/transitions.js")
        if os.path.isfile(trans_path):
            trans = read(root, "assets/transitions.js")
            assert "</script" not in trans.lower()
            for pid in out:
                out[pid] = inject(out[pid], trans, "cursus-view-transitions")
        app_path = os.path.join(root, "assets/cursus-appearance.js")
        if os.path.isfile(app_path):
            app = read(root, "assets/cursus-appearance.js")
            assert "</script" not in app.lower()
            for pid in out:
                out[pid] = inject(out[pid], app, "cursus-appearance")
        hl_path = os.path.join(root, "assets/hairline-cursus.js")
        if os.path.isfile(hl_path):
            hl = read(root, "assets/hairline-cursus.js")
            assert "</script" not in hl.lower()
            for pid in ("logic", "natural"):
                if pid in out:
                    out[pid] = inject(out[pid], hl, "cursus-hairline")
        perf_path = os.path.join(root, "assets/perf-3d.js")
        if os.path.isfile(perf_path):
            perf = read(root, "assets/perf-3d.js")
            assert "</script" not in perf.lower()
            for pid in ("cosmos", "ships"):
                if pid in out:
                    out[pid] = inject(out[pid], perf, "cursus-perf-3d")
        pui_path = os.path.join(root, "assets/cursus-progress-ui.js")
        if os.path.isfile(pui_path):
            pui = read(root, "assets/cursus-progress-ui.js")
            assert "</script" not in pui.lower()
            for pid in ("logic", "natural"):
                if pid in out:
                    out[pid] = inject(out[pid], pui, "cursus-progress-ui")
        fab_path = os.path.join(root, "assets/fab-nav.js")
        if os.path.isfile(fab_path):
            fab = read(root, "assets/fab-nav.js")
            assert "</script" not in fab.lower()
            for pid in out:
                out[pid] = inject(out[pid], fab, "cursus-fab-nav")
        sys_path = os.path.join(root, "assets/cursus-system.js")
        if os.path.isfile(sys_path):
            sysc = read(root, "assets/cursus-system.js")
            assert "</script" not in sysc.lower()
            for pid in out:
                out[pid] = inject(out[pid], sysc, "cursus-system")
        mfx_path = os.path.join(root, "assets/cursus-motion-fx.js")
        if os.path.isfile(mfx_path):
            mfx = read(root, "assets/cursus-motion-fx.js")
            assert "</script" not in mfx.lower()
            for pid in out:
                out[pid] = inject(out[pid], mfx, "cursus-motion-fx")
        sch_path = os.path.join(root, "assets/cursus-scholarly.js")
        if os.path.isfile(sch_path):
            sch = read(root, "assets/cursus-scholarly.js")
            assert "</script" not in sch.lower()
            for pid in ("logic", "natural"):
                if pid in out:
                    out[pid] = inject(out[pid], sch, "cursus-scholarly")
    return out


def tpl_literal(html):
    """Encode a page as the single-file tracker stores it in window.__CURSUS_TPL."""
    t = json.dumps(html, ensure_ascii=False)
    return (t.replace("</", "<\\/").replace("<!--", "<\\!--")
             .replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"))


def single_file(root, with_progress=True):
    """The one-file tracker (Hugon_s_Cursus_Tracker.html) built from index.html + pages + data."""
    idx = read(root, "index.html")
    assert idx.count(LOADER_TAG) == 1, "loader tag not found in index.html"
    pg = pages(root, with_progress)
    tags = "".join('<script>window.__CURSUS_TPL["%s"]=%s;</script>\n' % (pid, tpl_literal(h)) for pid, h in pg.items())
    trans_tag = ""
    trans_path = os.path.join(root, "assets/transitions.js")
    if with_progress and os.path.isfile(trans_path):
        trans = read(root, "assets/transitions.js")
        assert "</script" not in trans.lower()
        trans_tag = '<script id="cursus-view-transitions">' + trans + "</script>\n"
    app_tag = ""
    app_path = os.path.join(root, "assets/cursus-appearance.js")
    if with_progress and os.path.isfile(app_path):
        app = read(root, "assets/cursus-appearance.js")
        assert "</script" not in app.lower()
        app_tag = '<script id="cursus-appearance">' + app + "</script>\n"
    hl_tag = ""
    hl_path = os.path.join(root, "assets/hairline-cursus.js")
    if with_progress and os.path.isfile(hl_path):
        hl = read(root, "assets/hairline-cursus.js")
        assert "</script" not in hl.lower()
        hl_tag = '<script id="cursus-hairline">' + hl + "</script>\n"
    mfx_tag = ""
    mfx_path = os.path.join(root, "assets/cursus-motion-fx.js")
    if with_progress and os.path.isfile(mfx_path):
        mfx = read(root, "assets/cursus-motion-fx.js")
        assert "</script" not in mfx.lower()
        mfx_tag = '<script id="cursus-motion-fx">' + mfx + "</script>\n"
    sch_tag = ""
    sch_path = os.path.join(root, "assets/cursus-scholarly.js")
    if with_progress and os.path.isfile(sch_path):
        sch = read(root, "assets/cursus-scholarly.js")
        assert "</script" not in sch.lower()
        sch_tag = '<script id="cursus-scholarly">' + sch + "</script>\n"
    # the blank lines before the loader tag are where the page tags stood in the single file
    out = re.sub(r"\n+" + re.escape(LOADER_TAG), lambda m: "\n" + tags + trans_tag + app_tag + hl_tag + mfx_tag + sch_tag + BOOT_TAG, idx, count=1)
    if SYNC_TAG in out:
        code = read(root, "assets/sync.js")
        assert "</script" not in code.lower()
        out = out.replace(SYNC_TAG, "<script>" + code + "</script>" if with_progress else "", 1)
    return out
