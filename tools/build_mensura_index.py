#!/usr/bin/env python3
"""Write data/mensura/index.json: the outline Mensura counts progress against.

Usage: python3 -I tools/build_mensura_index.py [repo_dir]

The page only needs to know which entries exist and where they sit, not their text, so this keeps
its download small. Run it after adding, removing or moving entries in data/logica/content/U or
data/natural; tools/verify_cursus.py fails if the index is out of date.

  volumes[].parts[].units[] = {id, t: label, n: entry count (Logica) or ids: [entry ids] (Natural Phil.)}
  volumes[].guides[]        = {t: study guide name, n: questions, pre: key prefix in the progress record}
"""
import glob, json, os, re, sys

OUT = "data/mensura/index.json"


def load(root, rel):
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        return json.load(f)


def arrays(root, pattern):
    out = []
    for p in sorted(glob.glob(os.path.join(root, pattern))):
        with open(p, encoding="utf-8") as f:
            out += json.load(f)
    return out


def plain(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s or "")).strip()


def grouped(units):
    parts = []
    for part, u in units:
        if not parts or parts[-1]["t"] != part:
            parts.append({"t": part, "units": []})
        parts[-1]["units"].append(u)
    return parts


def natural_part(ref):
    m = re.match(r"(Biol\. et Psych\., )?Tract\. ([IVX]+)", ref)
    if not m:
        return ref
    return ("Biologia et Psychologia" if m.group(1) else "Cosmologia") + " · Tract. " + m.group(2)


def build(root):
    logica = [(plain(u["part"]), {"id": u["id"], "t": plain(u["title"]), "n": len(u["entries"])})
              for u in arrays(root, "data/logica/content/U/part-*.json")]
    ids = {}
    for e in arrays(root, "data/natural/entries/part-*.json"):
        ids.setdefault(e["sec"], []).append(e["id"])
    natural = [(natural_part(s["ref"]), {"id": s["id"], "t": plain(s["ref"].split("Tract.")[-1].split(", ", 1)[-1] + ": " + s["en"])
                                         if "Tract." in s["ref"] else plain(s["en"]), "ids": ids.get(s["id"], [])})
               for s in load(root, "data/natural/sections.json")]
    bank = load(root, "data/logica/content/BANK.json")["G"]
    guide = load(root, "data/natural/study-guide.json")
    return {"volumes": [
        {"id": "logic", "t": "Logica", "parts": grouped(logica),
         "guides": [{"t": g["title"], "n": len(g["qs"]), "pre": g["id"] + ":"} for g in bank]},
        {"id": "natural", "t": "Philosophia Naturalis", "parts": grouped(natural),
         "guides": [{"t": guide["title"], "n": len(guide["qs"]), "pre": ""}]}]}


def text(root):
    return json.dumps(build(root), ensure_ascii=False, separators=(",", ":")) + "\n"


if __name__ == "__main__":
    root = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    os.makedirs(os.path.join(root, os.path.dirname(OUT)), exist_ok=True)
    with open(os.path.join(root, OUT), "w", encoding="utf-8") as f:
        f.write(text(root))
    for v in build(root)["volumes"]:
        n = sum(u.get("n", len(u.get("ids", []))) for p in v["parts"] for u in p["units"])
        print("%s: %d entries in %d parts, %d questions" % (v["t"], n, len(v["parts"]), sum(g["n"] for g in v["guides"])))
