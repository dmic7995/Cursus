"""The two coring rigs and the core barrel as solid models, true to size (millimetres, from feet).

    node tools/rig/geometry.mjs tools/rig/cad/geometry.json      the shapes, worked out from spec.json
    cad run tools/rig/cad/rigs.py                                build123d, through the text-to-cad skill
    cad run tools/rig/cad/check.py                               measure them and look for collisions

geometry.json is written each time and stays out of Git. The drawing starts from the same shapes.
Axes: X points right in the figure, Y away from the reader, Z up."""
import json
import math
from pathlib import Path

import build123d as bd
from cad import model

FT, IN = 304.8, 25.4
DATA = Path(__file__).with_name("geometry.json")
TONE = {"legs": "#8b8f94", "string": "#2f6f8f", "swivel": "#b08a3c", "hook": "#b08a3c", "block": "#b08a3c", "top-drive": "#b08a3c", "bop": "#a63a2e", "hose": "#33363a", "lines": "#33363a", "drawworks": "#5f7d62", "pumps": "#5f7d62"}


def CORE():
    return json.loads(DATA.read_text())[0]["both"]["core"]


def at(p, side):
    return bd.Vector(side * p[0] * FT, -p[1] * FT, p[2] * FT)


def solid(s, side):
    if s["k"] == "box":
        (u, v, z), (du, dv, dz) = s["p"], s["s"]
        return bd.Pos(at((u + du / 2, v + dv / 2, z + dz / 2), side)) * bd.Box(du * FT, dv * FT, dz * FT)
    if s["k"] == "bar":
        a, b = at(s["a"], side), at(s["b"], side)
        return bd.Plane(origin=(a + b) / 2, z_dir=b - a) * bd.Box(s["w"] * FT, s["w"] * FT, (b - a).length)
    if s["k"] == "cyl":
        e = {"x": (1, 0, 0), "y": (0, 1, 0), "z": (0, 0, 1)}[s["axis"]]
        a = at(s["p"], side)
        b = at([c + s["h"] * d for c, d in zip(s["p"], e)], side)
        return bd.Plane(origin=(a + b) / 2, z_dir=b - a) * bd.Cylinder(s["r"] * FT, (b - a).length)
    if s["k"] == "ball":
        return bd.Pos(at(s["p"], side)) * bd.Sphere(s["r"] * FT)
    pts = [at(p, side) for p in s["pts"]]                       # a pipe: straight runs with a ball at each bend
    runs = [bd.Plane(origin=(a + b) / 2, z_dir=b - a) * bd.Cylinder(s["r"] * FT, (b - a).length) for a, b in zip(pts, pts[1:])]
    return bd.Compound(children=runs + [bd.Pos(p) * bd.Sphere(s["r"] * FT) for p in pts[1:-1]])


def rig(i):
    data, side, groups = json.loads(DATA.read_text())[i], (-1, 1)[i], {}
    for s in data["parts"]:
        body = solid(s, side)
        body.label = s["name"]
        body.color = TONE.get(s["group"], "#b9bcc0")
        groups.setdefault(s["group"], []).append(body)
    out = []
    for name, bodies in groups.items():
        g = bd.Compound(children=bodies)
        g.label = name
        out.append(g)
    return bd.Compound(label=data["spec"]["volume"], children=out)


def turned(points):
    """A body of revolution from half-section points (radius, height), in inches."""
    line = bd.Polyline(*[(r * IN, 0, z * IN) for r, z in points], close=True)
    return bd.revolve(bd.make_face(line), bd.Axis.Z)


def barrel_parts(core, length=60 * 12):
    """The 6 3/4 x 4 in core barrel with its core head, cutting face down at z = 0."""
    rc, ro, rb = core["dia"] / 2, core["barrelOd"] / 2, core["bitOd"] / 2
    ri, a, b, h = core["outerId"] / 2, core["innerOd"] / 2, core["innerId"] / 2, core["crown"]
    nose = [(rc + 0.02 + (rb - rc - 0.02) * (1 - math.cos(t)) / 2, 1.1 * (1 - math.sin(t))) for t in [math.pi * j / 14 for j in range(15)]]
    head = turned(nose + [(rb, h - 0.6), (ro, h), (ro, h + 5), (ri, h + 5), (ri, h - 0.3), (rc + 0.02, h - 0.3)])
    n = int(core["slots"])
    for j in range(n):                                          # junk slots down the gauge, feeders over the nose
        turn = bd.Rot(0, 0, 360 * j / n)
        head -= turn * bd.Pos(rb * IN, 0, (h / 2 - 0.4) * IN) * bd.Box(0.9 * IN, 0.62 * IN, (h + 0.8) * IN)
        head -= turn * bd.Pos((rc + rb) / 2 * IN, 0, 0) * bd.Box((rb - rc) * 1.4 * IN, 0.2 * IN, 0.5 * IN)
    z0, z1 = h + 5, h + 5 + length
    catcher = turned([(rc + 0.03, h + 0.4), (rc + 0.03, h + 4), (b, h + 4.6), (a, h + 4.6), (a, h + 0.4)])
    parts = {
        "core head": head,
        "outer barrel": turned([(ri, z0), (ro, z0), (ro, z1), (ri, z1)]),
        "core catcher": catcher,
        "inner barrel": turned([(b, h + 4.6), (a, h + 4.6), (a, z1 - 24), (b, z1 - 24)]),
        "core": bd.Pos(0, 0, (z1 - 60) / 2 * IN) * bd.Cylinder(rc * IN, (z1 - 60) * IN),
    }
    colour = {"core head": "#a63a2e", "core": "#2f6f8f", "core catcher": "#b08a3c"}
    for name, body in parts.items():
        body.label, body.color = name, colour.get(name, "#b9bcc0")
    return parts


@model
def logica():
    return rig(0)


@model
def philosophia_naturalis():
    return rig(1)


@model
def core_barrel():
    return bd.Compound(label="core barrel", children=list(barrel_parts(CORE()).values()))


if __name__ == "__main__":
    logica()
    philosophia_naturalis()
    core_barrel()
