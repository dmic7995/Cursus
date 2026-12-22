/* Builds assets/coring-rig.js: the two-well coring rig (DESIGN.md section 5), drawn with the Anatomy kit.
     node tools/rig/build.mjs --kit <path to the anatomy skill's kit folder>
   The kit (MIT licence; see the skill's own LICENSE) is used only here, to compute the still paths;
   nothing of it ships. What moves or depends on progress is drawn by tools/rig/live.js, which is copied
   into the result. Entry counts come from data/mensura/index.json: rebuild after changing that file.

   The world: x along the block, y towards the reader, z up; the ground is z = 0. One ground block is
   split at x = 0. Logica's tracts are the strata on the left, Philosophia Naturalis's on the right, at
   one scale, so a deeper stack is a longer volume. Each well stands in a trench cut in from the front.
   Above ground one unit is one foot: the rigs come from geometry.mjs, which works them out from the sourced
   dimensions in spec.json. A corner of each floor is cut away so that the preventers can be seen. */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { rig, spec } from "./geometry.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "../..");
const kitArg = process.argv[process.argv.indexOf("--kit") + 1];
if (!process.argv.includes("--kit")) { console.error("usage: node tools/rig/build.mjs --kit <anatomy kit folder>"); process.exit(2); }
const k = await import(pathToFileURL(join(resolve(kitArg), "iso-kit.mjs")).href);

const index = JSON.parse(readFileSync(join(ROOT, "data/mensura/index.json"), "utf8"));
const VOLS = ["logic", "natural"].map((id) => index.volumes.find((v) => v.id === id));
const counts = VOLS.map((v) => v.parts.map((p) => p.units.reduce((n, u) => n + (u.ids ? u.ids.length : u.n), 0)));
const totals = counts.map((c) => c.reduce((a, b) => a + b, 0));

const W = 640, H = 606;
const BX = 170, YF = 44, YB = -44, DEEP = 150, BOT = -157;       // the block; DEEP is the longer volume's last entry
const U = DEEP / Math.max(...totals);                            // depth of one entry
const WELL = [-104, 104], CY = 24, CR = 4.6;                     // core axis and radius: the 4 in core, widened
const TR = WELL.map((x) => [x - 12, x + 24]), TB = 13, TF = -153; // trench: x range, back wall, floor
const BASE = { x: -184, y: -60, w: 368, d: 122, r: 10 };
const BOARD = { x: -50, y: -14, w: 100, d: 8, r: 2 }, BZ = [7, 62];
const FACE = BOARD.y + BOARD.d;                                  // the gauge board's front
const DIAL = [-24, 24], DZ = 41, DR = 16;
const RIG = [rig(0), rig(1)], AZ = 61, EL = 27;

const P = k.fitProjection(
  [...k.boxCorners(BASE, -174, -157), ...RIG.map((g, i) => [WELL[i], CY, g.T + g.R.derrick.E + 2]), [BX, YB, 0]],
  W, H, { pad: 14, azimuth: AZ, elevation: EL });
const f = (n) => +n.toFixed(2);
const pt = (x, y, z) => { const [a, b] = k.iso([x, y, z], P); return `${f(a)} ${f(b)}`; };
const poly = (...p) => "M" + p.map((q) => pt(...q)).join("L") + "Z";
const line = (...p) => "M" + p.map((q) => pt(...q)).join("L");
const S = (paths, style = { tone: "mid" }) => k.solidSvg(paths, style);
const L = (d, tone = "lo") => k.lineSvg(d, { tone });
const D = (points, size = 0.5, tone = "mid") => k.dotsSvg(points.map((q) => k.iso(q, P)), { size, tone });
const box = (x, y, w, d, z, h, r = 0.8, bevel = 0.4, tone = "mid") => S(k.slabOf({ x, y, w, d, r }, z, h, P, 3, bevel), { tone });
const post = (x, y, r, z, h, tone = "mid", steps = 20) => S(k.cylinder(x, y, r, z, h, P, steps), { tone });

/* a square bar between two points, drawn as a solid strip with its own shade */
function strut(a, b, w, shade = 2, tone = "mid") {
  const [x0, y0] = k.iso(a, P), [x1, y1] = k.iso(b, P), n = Math.hypot(x1 - x0, y1 - y0) || 1, h = (w * P.scale) / 2;
  const nx = (-(y1 - y0) / n) * h, ny = ((x1 - x0) / n) * h;
  return `<path class="rs r-s${shade}" data-tone="${tone}" d="M${f(x0 + nx)} ${f(y0 + ny)}L${f(x1 + nx)} ${f(y1 + ny)}L${f(x1 - nx)} ${f(y1 - ny)}L${f(x0 - nx)} ${f(y0 - ny)}Z"/>`;
}

/* ---------- the ground ---------- */
const cuts = counts.map((c) => { let n = 0; return [...c.map((x) => { const a = n; n += x; return [-a * U, -n * U]; }), [-n * U, BOT]]; });
const TEX = ["dots", "", "brick", "dash"];
function band(side, i, where) {
  const [z0, z1] = cuts[side][i], last = i === counts[side].length, [a, b] = TR[side], xl = side ? 0 : -BX, xr = side ? BX : 0;
  const cls = last ? "r-base" : "r-r" + ((i + side) % 4), tex = last ? "" : TEX[(i + side * 2) % 4], out = [];
  const add = (d, wall) => { out.push(`<path class="rk ${cls}" d="${d}"/>`); if (wall) out.push(`<path class="rw${wall}" d="${d}"/>`); else if (tex) out.push(`<path class="rt" fill="url(#rig-${tex})" d="${d}"/>`); };
  if (where === "in") {
    const lo = Math.max(z1, TF); if (lo >= z0) return "";
    add(poly([a, TB, z0], [b, TB, z0], [b, TB, lo], [a, TB, lo]), 1);
    add(poly([a, YF, z0], [a, TB, z0], [a, TB, lo], [a, YF, lo]), 2);
  } else {
    const face = (x0, x1, t, u) => poly([x0, YF, t], [x1, YF, t], [x1, YF, u], [x0, YF, u]);
    if (z1 < TF) {                       // reaches under the trench floor: one piece round it
      if (z0 > TF) add("M" + [[xl, YF, z0], [a, YF, z0], [a, YF, TF], [b, YF, TF], [b, YF, z0], [xr, YF, z0], [xr, YF, z1], [xl, YF, z1]].map((q) => pt(...q)).join("L") + "Z");
      else add(face(xl, xr, z0, z1));
    } else { add(face(xl, a, z0, z1)); add(face(b, xr, z0, z1)); }
    if (side) add(poly([BX, YF, z0], [BX, YB, z0], [BX, YB, z1], [BX, YF, z1]), 3);
  }
  return `<g class="rb${last ? " base" : ""}"${last ? "" : ` data-p="${side}:${i}"`}>${out.join("")}</g>`;
}
const trench = (side) => {
  const [a, b] = TR[side];
  return cuts[side].map((_, i) => band(side, i, "in")).join("") + `<path class="rk r-base" d="${poly([a, TB, TF], [b, TB, TF], [b, YF, TF], [a, YF, TF])}"/>`
    + L(line([a, TB, 0], [a, TB, TF]), "lo");
};
const topFace = () => {
  const n = [];
  TR.forEach(([a, b]) => n.push([a, YF, 0], [a, TB, 0], [b, TB, 0], [b, YF, 0]));
  return `<path class="r-top" d="${poly([-BX, YF, 0], ...n, [BX, YF, 0], [BX, YB, 0], [-BX, YB, 0])}"/>`
    + L(line([-BX, YF, 0], ...n, [BX, YF, 0], [BX, YB, 0]), "hi") + mat();
};
/* a timber mat under the gauge board */
function mat() {
  const m = { x: -66, y: -30, w: 132, d: 34, r: 0.6 }, planks = [];
  for (let x = m.x + 11; x < m.x + m.w - 4; x += 11) planks.push(line([x, m.y, 1.4], [x, m.y + m.d, 1.4]));
  return S(k.slabOf(m, 0, 1.4, P, 2, 0.3), { tone: "mid" }) + L(planks.join(""), "faint") + D([[-60.5, -27, 1.4], [-60.5, 1, 1.4], [60.5, -27, 1.4], [60.5, 1, 1.4]], 0.45);
}
const outline = () => L(line([-BX, YF, 0], [-BX, YF, BOT], [BX, YF, BOT], [BX, YB, BOT], [BX, YB, 0]), "hi") + L(line([BX, YF, 0], [BX, YF, BOT]), "hi")
  + TR.map(([a, b]) => L(line([a, YF, 0], [a, YF, TF], [b, YF, TF], [b, YF, 0]), "mid")).join("");

/* the depth scale on the fault: 20 entries a tick, 100 a long tick */
function scale() {
  const plan = { x: -8, y: YF, w: 16, d: 2.4, r: 0.6 }, y = YF + 2.4, y0 = y, minor = [], major = [];
  for (let n = 20; n * U < DEEP - 3; n += 20) {
    const z = -n * U;
    if (n % 100 === 0) major.push(line([-8, y, z], [7.6, y, z])); else minor.push(line([-8, y, z], [-4.2, y, z]), line([7.6, y, z], [4.2, y, z]));
  }
  const rules = L(line([-4.2, y0, 0.5 - 2], [-4.2, y0, -DEEP - 2]) + line([4.2, y0, 0.5 - 2], [4.2, y0, -DEEP - 2]), "faint") + L(line([7.6, y0, -1.5], [7.6, y0, -DEEP - 2]), "lo");
  return S(k.slabOf(plan, -DEEP - 2, DEEP + 0.5, P, 2, 0.4), { tone: "mid" }) + rules + L(minor.join(""), "lo") + L(major.join(""), "mid")
    + D([[0, y, -4], [0, y, -DEEP * 0.5], [0, y, -DEEP + 1]], 0.6);
}

function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, -174, 14, P)}"/>`];
  const feet = [...k.corners(BASE, 20)].sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
  for (const [x, y] of feet) out.push(post(x, y, 9, -178, 2, "lo", 28), post(x, y, 7, -176, 5, "mid", 28));
  out.push(S(k.slabOf(BASE, -171, 14, P, 8, 1.4), { tone: "mid" }), L(k.planOutline(k.insetPlan(BASE, 5), -157, P), "lo"));
  const sc = k.corners(BASE, 10);
  out.push(L(sc.map(([x, y]) => k.ring(x, y, 2.4, -157, P, 16)).join(""), "lo"), D(sc.map(([x, y]) => [x, y, -157]), 0.5));
  return out.join("");
}

/* ---------- shapes the kit has no builder for ---------- */
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q) => { const h = []; for (const c of q) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (c[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (c[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(c); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
const circ = (cx, y, cz, r, n = 56) => Array.from({ length: n }, (_, i) => [cx + r * Math.sin((i / n) * 2 * Math.PI), y, cz + r * Math.cos((i / n) * 2 * Math.PI)]);
const screen = (pts, cls, tone = "mid") => `<path class="rs ${cls}" data-tone="${tone}" d="M${hull(pts.map((q) => k.iso(q, P))).map(([a, b]) => `${f(a)} ${f(b)}`).join("L")}Z"/>`;
const face = (pts, cls, tone = "mid") => `<path class="rs ${cls}" data-tone="${tone}" d="${poly(...pts)}"/>`;
const circX = (x, cy, cz, r, n = 28) => Array.from({ length: n }, (_, i) => [x, cy + r * Math.sin((i / n) * 2 * Math.PI), cz + r * Math.cos((i / n) * 2 * Math.PI)]);
/* a drum on a level axis, with its near end */
const drumY = (x, y0, y1, z, r, tone = "mid", n = 28) => screen([...circ(x, y0, z, r, n), ...circ(x, y1, z, r, n)], "r-s1", tone) + face(circ(x, y1, z, r, n), "r-s3", tone);
const drumX = (x0, x1, y, z, r, tone = "mid", n = 24) => screen([...circX(x0, y, z, r, n), ...circX(x1, y, z, r, n)], "r-s2", tone) + face(circX(x1, y, z, r, n), "r-s1", tone);
/* a side view (x, z) given depth from y0 to y1; the outline must be convex */
const prismY = (prof, y0, y1, tone = "mid") => screen([...prof.map(([x, z]) => [x, y0, z]), ...prof.map(([x, z]) => [x, y1, z])], "r-s1", tone) + face(prof.map(([x, z]) => [x, y1, z]), "r-s3", tone);
/* a pipe or hose: a dark run with a light one on it */
const pipe = (pts, px, cls = "") => `<path class="r-p0 ${cls}" stroke-width="${f(px)}" d="${line(...pts)}"/>` + (px > 1.6 ? `<path class="r-p1 ${cls}" stroke-width="${f(px - 1.1)}" d="${line(...pts)}"/>` : "");

/* ---------- one rig: back to front ---------- */
function rigArt(i) {
  const g = RIG[i], s = i ? 1 : -1, cx = WELL[i], F = g.F, out = [], put = (...a) => out.push(...a);
  const w = ([u, v, z]) => [cx + s * u, CY + v, z], X = (u) => cx + s * u, Y = (v) => CY + v;
  const get = (group, name) => g.parts.filter((p) => p.group === group && (!name || p.name === name));
  const wb = (p) => ({ x: s > 0 ? cx + p.p[0] : cx - p.p[0] - p.s[0], y: CY + p.p[1], z: p.p[2], w: p.s[0], d: p.s[1], h: p.s[2] });
  const bx = (p, tone = "mid", bevel = 0, r = 0.2) => { const b = wb(p); return box(b.x, b.y, b.w, b.d, b.z, b.h, r, bevel, tone); };
  const byX = (list) => [...list].sort((a, b) => wb(a).x - wb(b).x);
  const segs = (list) => list.map((p) => line(w(p.a), w(p.b))).join("");
  const front = (b, x0, x1, z0, z1) => poly([x0, b.y + b.d, z0], [x1, b.y + b.d, z0], [x1, b.y + b.d, z1], [x0, b.y + b.d, z1]);
  const right = (b, y0, y1, z0, z1) => poly([b.x + b.w, y0, z0], [b.x + b.w, y1, z0], [b.x + b.w, y1, z1], [b.x + b.w, y0, z1]);

  /* water tank */
  { const t = get("water")[0], [x, y] = w(t.p), r = t.r, h = t.h, A = Math.PI * 0.36, on = (a, z) => [x + r * Math.cos(a), y + r * Math.sin(a), z];
    put(post(x, y, r, 0, h, "mid", 56), L([h / 3, (2 * h) / 3].map((z) => k.sideArc(x, y, r, z, P, 30)).join(""), "lo"), L(k.ring(x, y, r - 0.9, h, P, 44), "faint"));
    const rungs = []; for (let z = 1.2; z < h - 0.3; z += 1.2) rungs.push(line(on(A, z), on(A + 0.17, z)));
    put(L(line(on(A, 0), on(A, h)) + line(on(A + 0.17, 0), on(A + 0.17, h)), "mid"), L(rungs.join(""), "lo"), L(k.ring(x - 2, y - 1, 1.5, h, P, 20), "mid"), D([[x - 2, y - 1, h]], 0.5)); }

  /* mud pits: open tanks, an agitator on each, the shaker on the near one */
  get("pits", "tank").reverse().forEach((p, j) => {
    const b = wb(p), t = b.z + b.h, m = 0.7, e = [b.x + m, b.y + m, b.x + b.w - m, b.y + b.d - m];
    put(bx(p, "mid"), face([[e[0], e[1], t], [e[2], e[1], t], [e[2], e[3], t], [e[0], e[3], t]], "r-dark", "lo"));
    put(L([1, 2].map((n) => { const x = b.x + (b.w * n) / 3; return line([x, e[1], t], [x, e[3], t]); }).join(""), "mid"), L([1, 2, 3, 4, 5, 6, 7].map((n) => line([b.x + (b.w * n) / 8, b.y + b.d, 0], [b.x + (b.w * n) / 8, b.y + b.d, t])).join(""), "faint"));
    const ax = b.x + b.w * (j ? 0.17 : 0.83), ay = b.y + b.d / 2; put(box(ax - 0.8, b.y, 1.6, b.d, t, 0.4, 0.1, 0), post(ax, ay, 0.9, t + 0.4, 1.8, "mid", 14), D([[ax, ay, t + 2.2]], 0.4));
  });
  byX(get("shakers")).concat(get("pits", "header box")).forEach((p) => {
    const b = wb(p), z = b.z + b.h; if (p.name === "header box") { put(bx(p, "mid", 0.15)); return; }
    const lo = b.z + b.h * 0.46, d0 = b.y + 0.35, d1 = b.y + b.d - 0.35;                          // skid and basket, a sloping screen deck, two motors
    put(box(b.x, b.y, b.w, b.d, b.z, b.h * 0.46, 0.2, 0.1), face([[b.x + 0.4, d1, lo], [b.x + b.w - 0.4, d1, lo], [b.x + b.w - 0.4, d1, z - 1.1], [b.x + 0.4, d1, z - 0.7]], "r-s3"), face([[b.x + b.w - 0.4, d0, lo], [b.x + b.w - 0.4, d1, lo], [b.x + b.w - 0.4, d1, z - 1.1], [b.x + b.w - 0.4, d0, z - 1.1]], "r-s1"));
    const dk = (q, y) => [b.x + 0.4 + (b.w - 0.8) * q, y, z - 0.7 - 0.4 * q]; put(face([dk(0, d0), dk(1, d0), dk(1, d1), dk(0, d1)], "r-top2"), L([1, 2, 3].map((n) => line(dk(n / 4, d0), dk(n / 4, d1))).join(""), "mid"), L([1, 2, 3].map((n) => line(dk(0, d0 + ((d1 - d0) * n) / 4), dk(1, d0 + ((d1 - d0) * n) / 4))).join(""), "faint"));
    for (const q of [0.3, 0.7]) put(drumX(b.x + b.w * 0.5 - 0.9, b.x + b.w * 0.5 + 0.9, b.y + b.d * q, z - 0.42, 0.42));
  });

  /* triplex pumps, far one first */
  for (let n = 1; n >= 0; n--) {
    const g1 = (name) => get("pumps", name)[n], run = get("pumps", "skid runner").slice(n * 2, n * 2 + 2), pe = g1("power end"), fr = wb(g1("frame")), fe = wb(g1("fluid end")), su = g1("suction"), di = g1("discharge"), ri = g1("riser"), ba = g1("dampener"), cap = g1("dampener cap");
    const runner = (q) => { const x = X(q.p[0]), x2 = X(q.p[0] + q.h); return drumX(Math.min(x, x2), Math.max(x, x2), Y(q.p[1]), q.p[2], q.r); };
    const [px, py, pz] = w(pe.p), r0 = pe.r, fx = s > 0 ? fr.x + fr.w : fr.x, back = Array.from({ length: 13 }, (_, j) => { const a = -Math.PI + (j / 12) * Math.PI; return [px + s * r0 * Math.sin(a), pz + r0 * Math.cos(a)]; });
    const power = () => prismY([...back, [fx, fr.z + fr.h], [fx, fr.z]], py, py + pe.h) + L(k.sideRing([px, py + pe.h, pz], r0 * 0.62, "y", P), "mid") + L(k.sideRing([X(24 + 5.583), py + pe.h, 4.81], 0.4, "y", P), "mid") + D([[px, py + pe.h, pz], [X(24 + 5.583), py + pe.h, 4.81]], 0.4);
    const fluid = () => pipe([w(su.p), [X(su.p[0]), Y(su.p[1] + su.h), su.p[2]]], 1.5) + bx(g1("fluid end")) + [0.2, 0.5, 0.8].map((q) => post(fe.x + fe.w / 2, fe.y + fe.d * q, 0.4, fe.z + fe.h, 0.45, "mid", 10)).join("") + pipe([w(di.p), [X(di.p[0]), Y(di.p[1] + di.h), di.p[2]]], 1.3);
    put(runner(run[0]), bx(g1("skid deck")), runner(run[1]), ...(s > 0 ? [power(), fluid()] : [fluid(), power()]));
    { const [x, y, z] = w(ba.p), c = k.iso([x, y, z], P), rr = f(ba.r * P.scale); put(pipe([w(ri.p), [x, y, z - ba.r]], 1.3), `<circle class="rs r-s2" data-tone="mid" cx="${f(c[0])}" cy="${f(c[1])}" r="${rr}"/>`, post(x, y, cap.r, cap.p[2], cap.h, "mid", 10)); }
  }
  const mud = get("mud-line")[0].pts.map(w); put(pipe(mud.slice(0, 6), 1.5), D([mud[0]], 0.6));
  put(pipe(get("flow-line")[0].pts.map(w), 1.6), D([w(get("flow-line")[0].pts[1])], 0.7));

  /* doghouse */
  byX(get("doghouse", "post")).forEach((p) => put(bx(p))); put(bx(get("doghouse", "frame")[0]));
  { const p = get("doghouse", "house")[0], b = wb(p), z = b.z; put(bx(p, "mid", 0.3), L(front(b, b.x + 2, b.x + 4.6, z, z + 6.6), "mid"), L(front(b, b.x + 7, b.x + 11.6, z + 3.4, z + 6.2) + line([b.x + 9.3, b.y + b.d, z + 3.4], [b.x + 9.3, b.y + b.d, z + 6.2]) + right(b, b.y + 2, b.y + 6.4, z + 3.4, z + 6.2), "lo"), D([[b.x + 4.1, b.y + b.d, z + 3.3]], 0.4)); }

  /* stair down from the floor on the drawworks side */
  const stair = () => {
    const b = wb(get("stair")[0]), hi = s > 0 ? b.x + b.w : b.x, lo = s > 0 ? b.x : b.x + b.w, at = (t, y, dz = 0) => [hi + (lo - hi) * t, y, F * (1 - t) + dz], o = [], n = 14;
    o.push(face([at(0, b.y), at(1, b.y), at(1, b.y, 0), at(0, b.y, -1.1)], "r-s1"));
    for (let j = 1; j < n; j++) { const t = j / n, d = 0.028; o.push(face([at(t - d, b.y, -F * d), at(t + d, b.y, F * d), at(t + d, b.y + b.d, F * d), at(t - d, b.y + b.d, -F * d)], "r-top2", "lo")); }
    o.push(face([at(0, b.y + b.d), at(1, b.y + b.d), at(1 - 0.07, b.y + b.d, -F * 0.07), at(0, b.y + b.d, -1.1)], "r-s3"));
    for (const y of [b.y, b.y + b.d]) o.push(L(line(at(0, y, 3.4), at(0.97, y, 3.4), at(0.97, y)) + [0.02, 0.35, 0.66].map((t) => line(at(t, y), at(t, y, 3.4))).join(""), y === b.y ? "lo" : "mid"));
    return o.join("");
  };
  /* ramp, catwalk and pipe racks on the door side */
  const yard = () => {
    const rp = wb(get("ramp", "ramp")[0]), cw = wb(get("ramp", "catwalk")[0]), o = [], hi = X(g.f), lo = X(g.r1), h = cw.h, at = (t, y, dz = 0) => [hi + (lo - hi) * t, y, F + (h - F) * t + dz];
    const rack = (v, group) => {
      byX(get("racks").filter((p) => p.p[1] === v)).forEach((p) => o.push(bx(p)));
      const c = get(group), r = c[0].r, zt = 2.6 + 2 * r, x0 = Math.min(X(c[0].p[0]), X(c[0].p[0] + c[0].h)), x1 = x0 + c[0].h, y0 = Y(c[0].p[1]) - r, y1 = Y(c.at(-1).p[1]) + r;
      o.push(face([[x0, y1, 2.6], [x1, y1, 2.6], [x1, y1, zt], [x0, y1, zt]], "r-s3"), face([[x1, y0, 2.6], [x1, y1, 2.6], [x1, y1, zt], [x1, y0, zt]], "r-s1"), face([[x0, y0, zt], [x1, y0, zt], [x1, y1, zt], [x0, y1, zt]], "r-top2"));
      o.push(`<path class="iso-line r-thin" data-tone="mid" d="${c.slice(1).map((p) => line([x0, Y(p.p[1]) - r, zt], [x1, Y(p.p[1]) - r, zt], [x1, Y(p.p[1]) - r, 2.6])).join("")}"/>`);
      if (group === "pipe") o.push(L(line([x0 + 1, y0, zt], [x0 + 1, y1, zt], [x0 + 1, y1, 2.6]) + line([x1 - 1.4, y0, zt], [x1 - 1.4, y1, zt], [x1 - 1.4, y1, 2.6]), "mid"));
    };
    rack(-14, "pipe");
    const walk = () => o.push(bx(get("ramp", "catwalk")[0]), L([1, 2, 3, 4, 5, 6].map((n) => { const x = cw.x + (cw.w * n) / 7; return line([x, cw.y, h], [x, cw.y + cw.d, h], [x, cw.y + cw.d, 0]); }).join(""), "faint"), L([1.2, 4.8].map((q) => line([cw.x, cw.y + q, h], [cw.x + cw.w, cw.y + q, h])).join(""), "lo"));
    const ramp = () => { const y0 = rp.y, y1 = rp.y + rp.d;
      o.push(L(line([hi + (lo - hi) * 0.45, y0 + 0.6, 0], at(0.45, y0 + 0.6)) , "lo"), face([at(0, y0), at(1, y0), at(1, y1), at(0, y1)], s > 0 ? "r-top2" : "r-s3"), face([at(0, y1), at(1, y1), at(1, y1, -0.9), at(0, y1, -0.9)], "r-s2"));
      o.push(L([1, 2, 3, 4, 5, 6, 7].map((n) => line(at(n / 8, y0), at(n / 8, y1))).join(""), "faint"), face([[hi + (lo - hi) * 0.45 - 0.35, y1 - 0.6, 0], [hi + (lo - hi) * 0.45 + 0.35, y1 - 0.6, 0], at(0.45 + (s > 0 ? 0.022 : -0.022), y1 - 0.6, -0.9), at(0.45 - (s > 0 ? 0.022 : -0.022), y1 - 0.6, -0.9)], "r-s2")); };
    if (s > 0) { ramp(); walk(); } else { walk(); ramp(); }
    rack(5, "collars");
    return o.join("");
  };
  if (s > 0) put(stair()); else put(yard());

  /* substructure: the back frame, the preventers, the front frame */
  const frame = (v) => { put(bx(get("sub", "skid").find((p) => p.p[1] === v - 0.75))); byX(get("sub", "post").filter((p) => p.p[1] === v - 0.6)).forEach((p) => put(bx(p))); get("sub", "knee").filter((p) => p.a[1] === v).forEach((p) => put(strut(w(p.a), w(p.b), 0.8, 2))); };
  const side = (e) => get("sub", "brace").filter((p) => Math.sign(p.a[0]) * s === e).forEach((p) => put(strut(w(p.a), w(p.b), 0.8, 1, e > 0 ? "mid" : "lo")));
  frame(-15); side(-1);
  { const [head, fl] = [get("bop", "casing head")[0], get("bop", "flange")[0]], ram = wb(get("bop", "double ram")[0]), an = get("bop", "annular")[0], be = get("bop", "bell nipple")[0], y = CY, z = ram.z, tiers = [0.34, 0.67].map((q) => z + ram.h * q);
    put(post(cx, y, 8.7, 0, 0.5, "mid", 48), L(k.ring(cx, y, 7.4, 0.5, P, 40), "faint"), D([0, 1, 2, 3, 4, 5, 6, 7].map((n) => [cx + 8 * Math.cos(n * 0.785 + 0.2), y + 8 * Math.sin(n * 0.785 + 0.2), 0.5]), 0.4));
    put(post(cx, y, head.r, 0.5, head.h - 0.5, "mid", 18), post(cx, y, fl.r, fl.p[2], fl.h, "mid", 20));
    /* a double U: a bonnet each side of the body at both levels, with its operating cylinders and locking screw */
    const bonnet = (e, zz) => { const a = cx + e * 1.05, b1 = cx + e * 1.75, c1 = cx + e * 3.3, d1 = cx + e * (ram.w / 2), o = [], lohi = (p, q) => [Math.min(p, q), Math.max(p, q)];
      const cyls = () => [-0.55, 0.55].map((v) => { const [p, q] = lohi(b1, c1); return drumX(p, q, y + v, zz, 0.27); }).join(""), plate = () => { const [p, q] = lohi(a, b1); return box(p, ram.y, q - p, ram.d, zz - 0.58, 1.16, 0.12, 0); }, screw = () => { const [p, q] = lohi(c1, d1); return drumX(p, q, y, zz, 0.13); };
      if (e > 0) o.push(plate(), cyls(), screw()); else o.push(screw(), cyls(), plate()); return o.join(""); };
    for (const zz of tiers) put(bonnet(-1, zz));
    put(post(cx, y, 0.95, z, 0.3, "mid", 20), box(cx - 1.05, ram.y, 2.1, ram.d, z + 0.3, ram.h - 0.6, 0.2, 0), L(tiers.map((zz) => k.sideRing([cx, ram.y + ram.d, zz], 0.3, "y", P)).join(""), "mid"), D(tiers.map((zz) => [cx, ram.y + ram.d, zz]), 0.35));
    for (const zz of tiers) put(bonnet(1, zz));
    put(post(cx, y, 0.95, z + ram.h - 0.3, 0.3, "mid", 20), S(k.cylinder(cx, y, an.r, an.p[2], an.h, P, 28, 0.35), { tone: "mid" }), L(k.sideArc(cx, y, an.r, an.p[2] + an.h * 0.45, P, 18), "lo"), L(k.ring(cx, y, an.r * 0.62, an.p[2] + an.h, P, 20), "lo"), post(cx, y, be.r, be.p[2], be.h, "mid", 14)); }
  side(1); frame(15);

  /* the floor, with the corner over the preventers cut away */
  const f0 = X(0) - g.f, f1 = X(0) + g.f, y0 = Y(-g.f), y1 = Y(g.f), zb = g.clear, C = [cx - 3.2, Y(2.5), cx + 7.6, Y(6.6), cx + 12.2];
  const notch = [[C[4], y1], [C[4], C[3]], [C[2], C[3]], [C[2], C[1]], [C[0], C[1]], [C[0], y1]];
  put(face([[f0, y1, zb], [C[0], y1, zb], [C[0], y1, F], [f0, y1, F]], "r-s3"), face([[C[4], y1, zb], [f1, y1, zb], [f1, y1, F], [C[4], y1, F]], "r-s3"), face([[f1, y0, zb], [f1, y1, zb], [f1, y1, F], [f1, y0, F]], "r-s1"));
  const cut = (pts) => face(pts, "r-s2") + `<path class="r-cut" d="${poly(...pts)}"/>`;
  put(cut([[C[0], C[1], zb], [C[2], C[1], zb], [C[2], C[1], F], [C[0], C[1], F]]), cut([[C[2], C[3], zb], [C[4], C[3], zb], [C[4], C[3], F], [C[2], C[3], F]]), cut([[C[0], C[1], zb], [C[0], y1, zb], [C[0], y1, F], [C[0], C[1], F]]));
  put(face([[f0, y0, F], [f1, y0, F], [f1, y1, F], ...notch.map(([a, b]) => [a, b, F]), [f0, y1, F]], "r-top", "hi"));
  put(L(line([f0, y1, F - 0.5], [C[0], y1, F - 0.5]) + line([C[4], y1, F - 0.5], [f1, y1, F - 0.5], [f1, y0, F - 0.5]), "lo"), L(line([f0, Y(-6), F], [f1, Y(-6), F]) + line([cx - 9, y0, F], [cx - 9, y1, F]) + line([cx + 9, y0, F], [cx + 9, C[3], F]) + line([f0, Y(6), F], [C[0], Y(6), F]) + line([C[4], Y(8.5), F], [f1, Y(8.5), F]), "faint"));
  if (s < 0) put(stair());
  put(pipe(mud.slice(s > 0 ? 5 : 4), 1.4));
  const rail = (pts, tone) => { const o = []; for (let n = 1; n < pts.length; n++) { const [a, b] = [pts[n - 1], pts[n]], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let q = 0; q <= m; q++) { const x = a[0] + ((b[0] - a[0]) * q) / m, y = a[1] + ((b[1] - a[1]) * q) / m; o.push(line([x, y, F], [x, y, F + 3.6])); } }
    return L(o.join(""), tone) + L([1.8, 3.6].map((h) => line(...pts.map(([x, y]) => [x, y, F + h]))).join(""), tone); };
  const eb = 0.4, dg = wb(get("doghouse", "house")[0]), farX = f0 + eb, nearX = f1 - eb, bk = y0 + eb, fr = y1 - eb, gap = (n) => [Y(n - 0.2), Y(n === -11 ? -7.8 : 4.2)];
  const gx = s > 0 ? { far: gap(-11), near: gap(-4) } : { far: gap(-4), near: gap(-11) };
  put(rail([[dg.x - 0.4, bk], [farX, bk], [farX, gx.far[0]]], "lo"), rail([[farX, gx.far[1]], [farX, fr]], "lo"), rail([[dg.x + dg.w + 0.4, bk], [nearX, bk]], "lo"));
  get("feet").forEach((p) => { const b = wb(p); put(face([[b.x, b.y, F], [b.x + b.w, b.y, F], [b.x + b.w, b.y + b.d, F], [b.x, b.y + b.d, F]], "r-s3"), D([[b.x + 0.35, b.y + 0.35, F], [b.x + b.w - 0.35, b.y + b.d - 0.35, F]], 0.35)); });

  /* derrick faces and legs */
  const lattice = (name, tone) => { const G = `face-${name}`; return L(segs([...get(G, "brace"), ...get(G, "rung")]), tone) + L(segs(get(G, "girt")), "mid") + get(G, "vee").map((p) => strut(w(p.a), w(p.b), 0.5, 2, "mid")).join(""); };
  const leg = (sx, sv, shade, tone = "mid") => { const p = get("legs", `leg${sx * s}${sv}`)[0]; return strut(w(p.a), w(p.b), 0.95, shade, tone); };
  const deck = () => { const p = get("monkeyboard", "deck")[0], b = wb(p), t = b.z + b.h, o = [bx(p), L([1, 2, 3, 4].map((n) => line([b.x + (b.w * n) / 5, b.y, t], [b.x + (b.w * n) / 5, b.y + b.d, t])).join(""), "faint")], out1 = s > 0 ? b.x + b.w - 0.2 : b.x + 0.2, in1 = s > 0 ? b.x : b.x + b.w, pts = [[in1, b.y + 0.2], [out1, b.y + 0.2], [out1, b.y + b.d - 0.2], [in1, b.y + b.d - 0.2]];
    const legw = [...pts, [out1, b.y + b.d / 2]].map(([x, y]) => line([x, y, t], [x, y, t + 3.6])).join(""); o.push(L(legw + [1.8, 3.6].map((h) => line(...pts.map(([x, y]) => [x, y, t + h]))).join(""), "mid"));
    const lz = g.zm - 5, lh = g.half(lz); o.push(L([[b.y + 0.4, -1], [b.y + b.d - 0.4, 1]].map(([y, e]) => line([out1, y, b.z], [X(lh), Y(e * lh), F + lz])).join(""), "mid")); /* stays back to the two legs */ return o.join(""); };
  const inner = () => bx(get("monkeyboard", "gangway")[0]) + pipe([w(get("monkeyboard", "finger")[0].a), w(get("monkeyboard", "finger")[0].b)], 1);
  const works = () => {
    const o = [bx(get("drawworks", "skid")[0])], dr = get("drawworks", "drum")[0], sh = get("drawworks", "shaft")[0], [x, y, z] = w(dr.p), st = [...get("drawworks", "stand")].sort((a, b) => a.p[1] - b.p[1]);
    o.push(bx(st[0], "mid", 0.3), pipe([w(sh.p), [x, y, z]], 1.4), bx(st[1]), drumY(x, y, y + dr.h, z, dr.r, "hi"));
    o.push(L([1, 2, 3, 4, 5, 6, 7, 8].map((n) => { const yy = y + (dr.h * n) / 9; return line(...Array.from({ length: 9 }, (_, q) => { const a = -0.62 + (q / 8) * 2.1; return [x + dr.r * Math.sin(a), yy, z + dr.r * Math.cos(a)]; })); }).join(""), "lo"));
    o.push(bx(st[2]), pipe([[x, Y(st[2].p[1] + 0.6), z], [x, Y(st[3].p[1]), z]], 1.4), bx(st[3], "mid", 0.3)); const b = wb(st[3]); o.push(L(front(b, b.x + 0.5, b.x + b.w - 0.5, b.z + 0.6, b.z + b.h - 0.9), "lo"), L(k.sideRing([x, b.y + b.d, z], 0.7, "y", P), "mid"), D([[x, b.y + b.d, z]], 0.45)); return o.join("");
  };
  const all = get("lines", "line"), fast = get("lines", "fast line")[0], dead = get("lines", "dead line")[0], thin = (list, tone = "mid") => `<path class="iso-line r-thin" data-tone="${tone}" d="${segs(list)}"/>`;

  if (s < 0) put(deck());
  put(lattice("back", "lo"), lattice(s > 0 ? "works" : "door", "lo"), leg(-1, -1, 0), leg(1, -1, 1), leg(-1, 1, 1));
  if (s < 0) put(inner());
  put(`<path class="iso-line r-stand" data-tone="mid" d="${get("stands").map((p) => line(...p.pts.map(w))).join("")}"/>`);
  if (get("guide").length) put(bx(get("guide")[0], "lo"));
  put(pipe(get("standpipe")[0].pts.map(w), 1.7), pipe(get("hose")[0].pts.map(w), 1.7, "hose"), D([w(g.sp)], 0.8));
  if (s > 0) put(works(), thin([fast]));
  { const c = get("table", "case")[0], t = get("table", "table")[0]; put(bx(c), post(cx, CY, t.r, t.p[2], t.h, "mid", 30), L(k.ring(cx, CY, g.R.table.opening / 2 + 0.25, t.p[2] + t.h, P, 20), "mid")); }

  /* the string and what carries it */
  put(thin(all));
  if (g.R.drive === "kelly") {
    const z0 = F + g.R.kelly.above, K = get("table", "kelly bushing")[0], sw = get("swivel", "body")[0], b = sw.p[2] + sw.h;
    put(strut([cx, CY, F + 0.6], [cx, CY, z0], 0.85, 3, "hi"), post(cx, CY, K.r, K.p[2], K.h * 0.55, "hi", 18), post(cx, CY, 0.78, K.p[2] + K.h * 0.55, K.h * 0.45, "hi", 14), post(cx, CY, 0.62, z0, 1.5, "hi", 12));
    put(pipe(get("swivel", "gooseneck")[0].pts.map(w), 1.6), S(k.cylinder(cx, CY, sw.r, sw.p[2], sw.h, P, 22, 0.35), { tone: "hi" }), L([0.9, 1.5].map((q) => k.sideArc(cx, CY, sw.r, sw.p[2] + q, P, 14)).join(""), "mid"), pipe(get("swivel", "bail")[0].pts.map(w), 1.3));
  } else {
    /* back to front: carriage on the guide, gear case, hose neck, links, shaft and pipe, then the motor housing before them */
    const td = (name) => get("top-drive", name)[0], Hs = td("housing"), b = wb(Hs), gr = td("grabber"), sh = td("shaft"), sv = td("saver"), el = td("elevator"), ln = get("top-drive", "link").sort((p, q) => s * (p.a[0] - q.a[0]));
    put(bx(td("carriage")), bx(td("gear case"), "hi"), pipe(td("gooseneck").pts.map(w), 1.6, "hose"), strut([cx, CY, F + 0.55], [cx, CY, el.p[2]], 0.75, 3, "hi"), post(cx, CY, 0.85, F + 0.55, 0.6, "hi", 14));
    put(strut(w(ln[0].a), w(ln[0].b), 0.4, 2), post(cx, CY, el.r, el.p[2], el.h, "hi", 16), post(cx, CY, sv.r, sv.p[2], sv.h, "hi", 10), bx(gr, "hi"), post(cx, CY, 0.45, sh.p[2] + 1.7, sh.h - 1.7, "hi", 12), strut(w(ln[1].a), w(ln[1].b), 0.4, 2));
    put(bx(Hs, "hi", 0.35), L([0.33, 0.66].map((q) => line([b.x, b.y + b.d, b.z + b.h * q], [b.x + b.w, b.y + b.d, b.z + b.h * q], [b.x + b.w, b.y, b.z + b.h * q])).join(""), "mid"));
    for (const q of [0.05, 0.38, 0.71]) { const z0 = b.z + b.h * q + 0.2, z1 = z0 + b.h * 0.22; put(L(front(b, b.x + 0.5, b.x + b.w - 0.5, z0, z1), "lo"), L([1, 2, 3].map((n) => line([b.x + 0.5, b.y + b.d, z0 + ((z1 - z0) * n) / 4], [b.x + b.w - 0.5, b.y + b.d, z0 + ((z1 - z0) * n) / 4])).join(""), "faint")); }
    put(pipe(td("adapter").pts.map(w), 1.5));
  }
  { const sk = get("hook", "shank")[0]; put(pipe(get("hook", "bowl")[0].pts.map(w), 1.7), post(cx, CY, 0.62, sk.p[2], sk.h, "hi", 12));
    const y = CY + g.S.block.depth / 2, yb = CY - g.S.block.depth / 2, rr = g.rs + 0.18, prof = (yy) => [...Array.from({ length: 21 }, (_, n) => { const a = -Math.PI * 0.62 + (n / 20) * Math.PI * 1.24; return [cx + rr * Math.sin(a), yy, g.axis + rr * Math.cos(a)]; }), [cx + 0.8, yy, g.zb], [cx - 0.8, yy, g.zb]];
    put(screen([...prof(yb), ...prof(y)], "r-s1", "hi"), face(prof(y), "r-s3", "hi"), L(k.sideRing([cx, y, g.axis], 0.75, "y", P), "mid"), L(k.sideRing([cx, y, g.axis], g.rs * 0.82, "y", P), "lo"), D([[cx, y, g.axis]], 0.6, "hi")); }
  if (s < 0) put(thin([fast]), works());
  { const a = get("anchor")[0]; put(bx(a, "mid"), thin([dead])); }
  if (s > 0) put(inner());

  /* the near faces, the crown and the gin pole */
  put(lattice(s > 0 ? "door" : "works", "mid"), lattice("front", "mid"), leg(1, 1, 3, "hi"));
  if (s > 0) put(deck());
  const T = g.T, zd = T + 1.2, ho = g.wt, po = g.pw, sq = (a, z) => [[cx - a, CY - a, z], [cx + a, CY - a, z], [cx + a, CY + a, z], [cx - a, CY + a, z]];
  [...get("crown")].sort((a, b) => { const p = wb(a), q = wb(b); return (p.x + p.w / 2) * 0.485 + (p.y + p.d / 2) * 0.875 - (q.x + q.w / 2) * 0.485 - (q.y + q.d / 2) * 0.875; }).forEach((p) => put(bx(p)));
  put(`<path class="rs r-top" data-tone="hi" fill-rule="evenodd" d="${poly(...sq(po, zd))}${poly(...sq(ho, zd).reverse())}"/>`, face([[cx - po, CY + po, zd - 0.6], [cx + po, CY + po, zd - 0.6], [cx + po, CY + po, zd], [cx - po, CY + po, zd]], "r-s3"), face([[cx + po, CY - po, zd - 0.6], [cx + po, CY + po, zd - 0.6], [cx + po, CY + po, zd], [cx + po, CY - po, zd]], "r-s1"));
  const cr = (pts) => L(pts.map(([x, y]) => line([x, y, zd], [x, y, zd + 3.6])).join("") + [1.8, 3.6].map((h) => line(...pts.map(([x, y]) => [x, y, zd + h]))).join(""), "mid"), q = po - 0.25;
  put(cr([[cx - q, CY + q], [cx - q, CY], [cx - q, CY - q], [cx, CY - q], [cx + q, CY - q]]));
  const gin = get("gin", "leg").map((p) => ({ p, d: w(p.a)[0] * 0.485 + w(p.a)[1] * 0.875 })).sort((a, b) => a.d - b.d).map(({ p }) => strut(w(p.a), w(p.b), 0.55, 2, "mid"));
  put(gin[0], gin[1], box(cx - 0.6, Y(-2), 1.2, 0.4, zd, 2.6, 0.1, 0));
  put(thin([...all, fast, dead].map((p) => { const [a, b] = p.a[2] < p.b[2] ? [p.a, p.b] : [p.b, p.a], t = (zd - a[2]) / (b[2] - a[2]); return { a: a.map((v, n) => v + (b[n] - v) * t), b }; })));
  { const y0 = Y(-0.95), y1 = Y(0.95); put(drumY(cx, y0, y1, g.zc, g.rs, "hi", 34), L([1, 2, 3, 4, 5].map((n) => { const y = y0 + ((y1 - y0) * n) / 6; return line(...Array.from({ length: 13 }, (_, j) => { const a = -0.55 + (j / 12) * Math.PI * 0.98; return [cx + g.rs * Math.sin(a), y, g.zc + g.rs * Math.cos(a)]; })); }).join(""), "mid"), L(k.sideRing([cx, y1, g.zc], g.rs * 0.62, "y", P), "lo"), D([[cx, y1, g.zc]], 0.6, "hi"), box(cx - 0.6, Y(1.6), 1.2, 0.4, zd, 2.6, 0.1, 0)); }
  put(gin[2], gin[3], bx(get("gin", "header")[0], "hi"), D([[cx, CY + 0.45, T + 1.2 + g.R.derrick.E + 0.25]], 0.4));
  put(cr([[cx + q, CY - q], [cx + q, CY], [cx + q, CY + q], [cx, CY + q], [cx - q, CY + q]]));

  /* rails on the near edges of the floor; on the far rig the yard is already drawn */
  put(rail([[nearX, bk], [nearX, gx.near[0]]], "mid"), rail([[nearX, gx.near[1]], [nearX, fr], [C[4] + 0.4, fr]], "mid"), rail([[C[0] - 0.4, fr], [farX, fr]], "mid"));
  if (s > 0) put(yard());
  return out.join("");
}

/* ---------- the gauge board ---------- */
function board() {
  const out = [];
  for (const x of [-40, 34]) out.push(box(x - 3, BOARD.y - 5, 12, 18, 1.4, 2, 1, 0.4), box(x, BOARD.y + 1, 6, 6, 3.4, 4.6, 0.6, 0));
  out.push(S(k.slabOf(BOARD, BZ[0], BZ[1] - BZ[0], P, 4, 0.8), { tone: "mid" }));
  out.push(box(BOARD.x - 2, BOARD.y - 1.5, BOARD.w + 4, BOARD.d + 3, BZ[1], 3, 1.4, 0.6));
  const inset = (g, z0, z1) => poly([BOARD.x + g, FACE, z0], [BOARD.x + BOARD.w - g, FACE, z0], [BOARD.x + BOARD.w - g, FACE, z1], [BOARD.x + g, FACE, z1]);
  out.push(L(inset(2.6, BZ[0] + 2.6, BZ[1] - 2.6), "faint"), L(line([0, FACE, BZ[0] + 2.6], [0, FACE, BZ[1] - 2.6]), "faint"));
  out.push(D([[-46, FACE, 11], [46, FACE, 11], [-46, FACE, 58], [46, FACE, 58]], 0.55));
  DIAL.forEach((cx) => {
    const y = FACE + 3, rim = [...circ(cx, FACE, DZ, DR), ...circ(cx, y, DZ, DR)].map((q) => k.iso(q, P));
    out.push(`<path class="rs r-s1" data-tone="mid" d="M${hull(rim).map(([a, b]) => `${f(a)} ${f(b)}`).join("L")}Z"/>`);
    out.push(`<path class="rs r-s3" data-tone="hi" d="${poly(...circ(cx, y, DZ, DR))}"/><path class="rs r-face" data-tone="lo" d="${poly(...circ(cx, y, DZ, DR - 1.7))}"/>`);
    const tick = (a, r0, r1) => line([cx + r0 * Math.sin(a), y, DZ + r0 * Math.cos(a)], [cx + r1 * Math.sin(a), y, DZ + r1 * Math.cos(a)]);
    const minor = [], major = [];
    for (let i = 0; i <= 20; i++) (i % 5 ? minor : major).push(tick(((-135 + i * 13.5) * Math.PI) / 180, DR - 1.7, DR - (i % 5 ? 3.4 : 5)));
    out.push(L(minor.join(""), "lo"), L(major.join(""), "hi"));
    /* counter: a frame with three windows */
    out.push(`<path class="rs r-s3" data-tone="mid" d="${poly([cx - 13.5, FACE, 11.5], [cx + 13.5, FACE, 11.5], [cx + 13.5, FACE, 22.5], [cx - 13.5, FACE, 22.5])}"/>`);
    for (const i of [-1, 0, 1]) out.push(`<path class="rs r-win" data-tone="mid" d="${poly([cx + i * 8.4 - 3.8, FACE, 13], [cx + i * 8.4 + 3.8, FACE, 13], [cx + i * 8.4 + 3.8, FACE, 21], [cx + i * 8.4 - 3.8, FACE, 21])}"/>`);
  });
  return out.join("");
}

/* ---------- the yard ---------- */
function coreBox(side) {                   // ten rows; the live part fills one for each tenth covered
  const x = side ? 9 : -59, y = 12, w = 50, d = 26;
  const out = [S(k.slabOf({ x, y, w, d, r: 1 }, 0, 5, P, 3, 0.5), { tone: "mid" })];
  for (let i = 0; i < 10; i++) out.push(`<path class="rs r-dark" data-tone="lo" d="${poly([x + 2.4 + i * 4.6, y + 3, 5], [x + 6.2 + i * 4.6, y + 3, 5], [x + 6.2 + i * 4.6, y + d - 3, 5], [x + 2.4 + i * 4.6, y + d - 3, 5])}"/>`);
  return out.join("") + `<g data-live="box${side}"></g>`;
}
const boxRow = (side, i) => { const x = (side ? 9 : -59) + 2.7 + i * 4.6; return S(k.slabOf({ x, y: 15.6, w: 3.2, d: 18.8, r: 0.5 }, 4.2, 1.9, P, 2, 0.3), { tone: "mid", crease: "none" }); };
const cable = (a, via, b) => k.wireSvg(k.iso(a, P), k.iso(b, P), { via: via.map((q) => k.iso(q, P)), tone: "mid", size: 1.1 });

const M = { a: P.scale * Math.sin((AZ * Math.PI) / 180), b: P.scale * Math.cos((AZ * Math.PI) / 180) * Math.sin((EL * Math.PI) / 180), d: P.scale * Math.cos((EL * Math.PI) / 180) };
const plane = `matrix(${f(M.a)} ${f(M.b)} 0 ${f(M.d)} ${pt(0, YF, 0).replace(" ", " ")})`.replace(/(\S+) (\S+)\)$/, "$1 $2)");
const defs = `<defs><pattern id="rig-dots" width="9" height="6" patternUnits="userSpaceOnUse" patternTransform="${plane}"><circle cx="2" cy="1.5" r=".42"/><circle cx="6.5" cy="4.5" r=".42"/></pattern>`
  + `<pattern id="rig-dash" width="14" height="5" patternUnits="userSpaceOnUse" patternTransform="${plane}"><path d="M1 1.2h6M8 3.7h5"/></pattern>`
  + `<pattern id="rig-brick" width="16" height="8" patternUnits="userSpaceOnUse" patternTransform="${plane}"><path d="M0 0h16M0 4h16M4 0v4M12 4v4"/></pattern>`
  + `<pattern id="rig-hatch" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect class="h0" width="3.4" height="3.4"/><rect class="h1" width="3.4" height="1.6"/></pattern>`
  + `<pattern id="rig-cut" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V1.6"/></pattern><pattern id="rig-bit" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="bt" d="M0 0V2.2"/></pattern></defs>`;

/* the same path in relative steps, which is shorter; exact, since every step is taken between rounded points */
const short = (n) => String(n / 100).replace(/^(-?)0\./, "$1.");
function relative(d) {
  if (!/^[MLZ\d.\s-]+$/.test(d)) return d;
  let x = 0, y = 0, sx = 0, sy = 0, out = "", last = "";
  for (const [, c, rest] of d.matchAll(/([MLZ])([^MLZ]*)/g)) {
    if (c === "Z") { out += "z"; x = sx; y = sy; last = "z"; continue; }
    const [a, b] = rest.trim().split(/\s+/).map((v) => Math.round(v * 100)), dx = short(a - x), dy = short(b - y), join = dy[0] === "-" ? "" : " ";
    out += (c === "M" ? "m" : last === "l" ? (dx[0] === "-" ? "" : " ") : "l") + dx + join + dy;
    x = a; y = b; if (c === "M") { sx = a; sy = b; } last = c === "M" ? "m" : "l";
  }
  return out;
}
const svg = [defs, base(), trench(0), `<g data-live="core0"></g>`, trench(1), `<g data-live="core1"></g>`,
  cuts[0].map((_, i) => band(0, i, "out")).join(""), cuts[1].map((_, i) => band(1, i, "out")).join(""),
  topFace(), outline(), scale(), cable([-36, -1, 1.6], [[-36, 9, 0.2]], [-73, 9, 0.8]), cable([38, -1, 1.6], [[38, 9, 0.2]], [85, 9, 0.8]), rigArt(0),
  board(), `<g data-live="gauges"></g>`, coreBox(0), coreBox(1), rigArt(1)].join("").replace(/ d="([^"]+)"/g, (_, d) => ` d="${relative(d)}"`);

/* one line for each work, with the pages used; judgements are left out */
const RAW = JSON.parse(readFileSync(join(HERE, "spec.json"), "utf8")), BOOKS = new Map();
for (const [key, v] of Object.entries(RAW.refs)) if (!key.startsWith("est")) { const [, title, at] = v.match(/^(.*?), ((?:Tables?|Figs?\.|Eq\.|Appendix|pp?\.|sec\.) .*)$/) || [0, v.replace(/, p\. 1$/, ""), "p. 1"]; BOOKS.set(title, [...(BOOKS.get(title) || []), at]); }
const SOURCES = [...BOOKS].map(([title, at]) => [title, at.join("; ") + "."]);
const KNOWN = [0, 0];                    // [sourced, all]; a reference that is not listed stops the build
(function count(o) { if (Array.isArray(o) && o.length === 2 && typeof o[1] === "string") { if (!RAW.refs[o[1]]) throw new Error("no reference " + o[1]); KNOWN[1]++; if (!o[1].startsWith("est")) KNOWN[0]++; } else if (o && typeof o === "object") Object.values(o).forEach(count); })([RAW.rigs, RAW.both]);
const FROM = createHash("sha256").update(["spec.json", "geometry.mjs", "build.mjs", "rig.css"].map((n) => readFileSync(join(HERE, n), "utf8")).join("")).digest("hex").slice(0, 16);   // tools/verify_cursus.py compares it
const geo = { from: FROM, W, H, u: U, n: counts, o: P.origin.map(f), ax: k.iso([1, 0, 0], P).map((v, i) => +(v - k.iso([0, 0, 0], P)[i]).toFixed(5)), ay: k.iso([0, 1, 0], P).map((v, i) => +(v - k.iso([0, 0, 0], P)[i]).toFixed(5)), az: +(k.iso([0, 0, 1], P)[1] - k.iso([0, 0, 0], P)[1]).toFixed(5),
  s: +P.scale.toFixed(4), e: Math.sin((EL * Math.PI) / 180), core: spec.both.core, wide: Math.round((2 * CR * 12) / spec.both.core.dia), rigs: spec.rigs.map((r) => ({ after: r.after, a: r.derrick.A, b: r.derrick.B, mast: r.derrick.mast, f: r.sub.height })), known: KNOWN, src: SOURCES, beside: RAW.beside, well: WELL, cy: CY, cr: CR, dial: DIAL, dz: DZ, dr: DR, face: FACE, box: [0, 1].map((s) => Array.from({ length: 10 }, (_, i) => boxRow(s, i))) };
const css = readFileSync(join(HERE, "rig.css"), "utf8").replace(/\/\*[^]*?\*\//g, "").replace(/\s*\n\s*/g, "");
const live = readFileSync(join(HERE, "live.js"), "utf8");
const out = `/* The two-well coring rig. Built by tools/rig/build.mjs: change the files there, not this one. */\n(function(){\n"use strict";\nvar CSS=${JSON.stringify(css)};\nvar GEO=${JSON.stringify(geo)};\nvar ART=${JSON.stringify(svg)};\n${live}\n})();\n`.replace(/<\/(script|body)/gi, "<\\/$1");
writeFileSync(join(ROOT, "assets/coring-rig.js"), out);
const solids = (svg.match(/class="iso-solid/g) || []).length + (svg.match(/class="rs /g) || []).length;
console.log("coring-rig.js", (out.length / 1024).toFixed(0) + " KB,", solids, "solids,", (svg.match(/<path/g) || []).length, "paths; entries", totals.join(" + "));
