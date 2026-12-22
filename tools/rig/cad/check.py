"""Measures the solid rigs against spec.json and looks for parts that pass through each other.
Run after rigs.py:  cad run tools/rig/cad/check.py   (exit 1 on any failure; --plant adds a fault, to prove the check)"""
import json
import sys
from pathlib import Path

import build123d as bd
from cad.build123d import leaves

import rigs

HERE = Path(__file__).parent
SPEC = json.loads((HERE.parent / "spec.json").read_text())
FT, IN = 304.8, 25.4
bad = []


def near(name, got, want, tol=0.02):
    ok = abs(got - want) <= tol
    print(f"  {'ok ' if ok else 'BAD'} {name}: {got:.3f} (specification {want:.3f})")
    if not ok:
        bad.append(name)


def box(shape):
    return shape.bounding_box(optimal=False) if shape.volume > 0 else shape.bounding_box()


# groups whose parts are made to meet: bolted or welded to one another, or running in one another
MEET = {frozenset(p) for p in [
    ("legs", "face-door"), ("legs", "face-works"), ("legs", "face-back"), ("legs", "face-front"), ("face-door", "face-back"), ("face-door", "face-front"),
    ("face-works", "face-back"), ("face-works", "face-front"), ("legs", "feet"), ("feet", "floor"), ("legs", "floor"), ("legs", "crown"), ("crown", "crown-deck"), ("crown", "gin"),
    ("lines", "crown-sheaves"), ("lines", "block"), ("lines", "drawworks"), ("lines", "anchor"), ("hook", "swivel"), ("hook", "block"), ("hook", "top-drive"), ("string", "swivel"), ("string", "top-drive"),
    ("string", "table"), ("string", "bop"), ("string", "floor"), ("table", "floor"), ("hose", "standpipe"), ("hose", "swivel"), ("hose", "top-drive"), ("standpipe", "mud-line"), ("mud-line", "pumps"),
    ("flow-line", "bop"), ("flow-line", "pits"), ("sub", "floor"), ("sub", "doghouse"), ("crown", "face-door"), ("crown", "face-works"), ("crown", "face-back"), ("crown", "face-front"), ("guide", "top-drive"), ("face-door", "feet"), ("face-works", "feet"), ("face-back", "feet"), ("face-front", "feet"),
    ("face-door", "floor"), ("face-works", "floor"), ("face-back", "floor"), ("face-front", "floor")]}

for i, r in enumerate(SPEC["rigs"]):
    parts = [(p[1], leaf) for p, leaf in leaves(rigs.logica().shape if i == 0 else rigs.philosophia_naturalis().shape, paths=True)]
    if "--plant" in sys.argv and i == 0:
        post = bd.Pos(0, 0, 60 * FT) * bd.Box(9000, 300, 3000)
        parts.append(("planted", post))
    got = {}
    for g, leaf in parts:
        got.setdefault(g, []).append(leaf)
    d, F = {k: v[0] for k, v in r["derrick"].items()}, r["sub"]["height"][0]
    print(f"{r['volume']} (after {r['after']}, API size {r['derrickSize']}): {len(parts)} solids")
    B = [box(x) for x in got["legs"]]
    near("floor above ground, ft", max(box(x).max.Z for x in got["floor"]) / FT, F)
    beam = [box(x) for x in got["crown"]]
    near("A, floor to crown beam, ft", min(b.min.Z for b in beam) / FT - F, d["A"])
    low = [v for x in got["legs"] for v in x.vertices() if v.Z < (F + 1) * FT]
    near("B, heel to heel, ft", (max(v.X for v in low) - min(v.X for v in low)) / FT, d["B"], 0.05)
    high = [[v.X for v in x.vertices() if v.Z > (F + d["A"] - 1) * FT] for x in got["legs"]]
    near("D, clear between legs at the crown, ft", (min(min(h) for h in high if min(h) > 0) - max(max(h) for h in high if max(h) < 0)) / FT, d["D"], 0.05)
    rotary = min(box(x).min.Z for x in got["sub"] if box(x).min.Z > 5 * FT and (box(x).max.Y - box(x).min.Y) > 20 * FT and (box(x).max.X - box(x).min.X) < FT * 0.9) / FT
    near("clear height under the rotary beams, ft", rotary, r["sub"]["clear"][0])
    near("top of the preventers' bell nipple, ft", max(box(x).max.Z for x in got["bop"]) / FT, r["sub"]["clear"][0])
    near("monkeyboard above the floor, ft", max(box(x).max.Z for x in got["monkeyboard"]) / FT - F, SPEC["both"]["board"]["height"][0])
    near("gin pole header above the crown beams, ft", min(box(x).min.Z for x in got["gin"] if box(x).max.Z - box(x).min.Z < FT) / FT - max(b.max.Z for b in beam) / FT, d["E"])
    sheave = [box(x) for x in got["crown-sheaves"] if box(x).max.Y - box(x).min.Y < 0.3 * FT]
    near("crown sheaves", len(sheave), SPEC["both"]["crown"]["sheaves"][0])
    near("sheave diameter, in", max(b.max.Z - b.min.Z for b in sheave) / IN, 1.125 * 41, 0.2)
    near("lines strung, with the fast line and dead line", len(got["lines"]), SPEC["both"]["line"]["strung"][0] + 2)
    B2 = SPEC["both"]["bop"]
    ram = max((box(x) for x in got["bop"]), key=lambda b: b.max.X - b.min.X)
    near("double ram height, in", (ram.max.Z - ram.min.Z) / IN, B2["ram"][0] * 12)
    near("double ram length, in", (ram.max.X - ram.min.X) / IN, B2["ramLong"][0] * 12)
    m = SPEC["both"]["pump"]
    near("pump length, in", max(box(x).max.X - box(x).min.X for x in got["pumps"]) / IN, m["length"][0] * 12)
    near("pump dampener top, in", max(box(x).max.Z for x in got["pumps"]) / IN, m["damperTop"][0] * 12, 0.2)
    if r["drive"] == "top":
        t = r["topDrive"]
        front = [box(x) for x in got["top-drive"]]
        near("top drive before the well, in", -min(b.min.Y for b in front) / IN, t["before"][0] * 12, 0.1)
        near("guide behind the well, in", min(box(x).min.Y for x in got["guide"]) / IN, t["behind"][0] * 12, 0.5)
        near("top drive width, in", max(b.max.X - b.min.X for b in front if b.max.Z - b.min.Z > 9 * FT and b.max.Y - b.min.Y > 2.9 * FT) / IN, t["width"][0] * 12, 0.1)
    if r["drive"] == "kelly":
        k = max(got["string"], key=lambda x: x.volume)
        near("kelly length, ft", (box(k).max.Z - box(k).min.Z) / FT, r["kelly"]["length"][0])
    hose = sum((x.volume for x in got["hose"] if len(x.faces()) == 3)) / (3.141592653589793 * (0.23 * FT) ** 2) / FT
    near("rotary hose along its curve, ft", hose, SPEC["both"]["hose"]["length"][0], 0.1)
    # collisions: exact shared volume between parts of groups that should not meet
    hits, tried = {}, 0
    bx = [(g, leaf, box(leaf)) for g, leaf in parts]
    for a in range(len(bx)):
        ga, sa, ba = bx[a]
        for b in range(a + 1, len(bx)):
            gb, sb, bb = bx[b]
            if ga == gb or frozenset((ga, gb)) in MEET:
                continue
            if any(getattr(ba.min, c) > getattr(bb.max, c) or getattr(bb.min, c) > getattr(ba.max, c) for c in "XYZ"):
                continue
            tried += 1
            s = sa & sb
            v = 0 if s is None else sum(x.volume for x in s) if isinstance(s, (list, bd.ShapeList)) else s.volume
            if v > 1000:
                hits[(ga, gb)] = max(hits.get((ga, gb), 0), v / FT**3)
    print(f"  {tried} close pairs measured; passing through each other: {hits or 'none'}")
    bad += [f"{a} x {b}" for a, b in hits]

p = {leaf.label: leaf for leaf in leaves(rigs.core_barrel().shape)}
c = {k: v[0] for k, v in SPEC["both"]["core"].items()}
print("core barrel")
size = lambda n: bd.Vector(p[n].bounding_box().size) / IN
near("core diameter, in", size("core").X, c["dia"])
near("outer barrel, in", size("outer barrel").X, c["barrelOd"])
near("outer barrel length, ft", size("outer barrel").Z / 12, c["barrelLength"])
near("core head gauge, in", 2 * max(abs(bd.Vector(v.X, v.Y, 0).length) for v in p["core head"].vertices()) / IN, c["bitOd"])
near("core head over the core, face at 0, in", p["core head"].bounding_box().min.Z / IN, 0, 0.3)
for a, b in [("core", "inner barrel"), ("core", "core head"), ("core", "core catcher"), ("inner barrel", "outer barrel"), ("core catcher", "outer barrel")]:
    gap = p[a].distance_to(p[b]) / IN
    print(f"  {'ok ' if gap > 0 else 'BAD'} clearance {a} to {b}: {gap:.3f} in")
    if gap <= 0:
        bad.append(f"{a} touches {b}")
print("FAILED: " + ", ".join(bad) if bad else "ALL RIG CHECKS PASSED")
sys.exit(1 if bad else 0)
