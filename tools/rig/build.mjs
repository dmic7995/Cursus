/* Builds assets/coring-rig.js: the two-well coring rig (DESIGN.md section 5), drawn with the Anatomy kit.
     node tools/rig/build.mjs --kit <path to the anatomy skill's kit folder>
   The kit (MIT licence; see the skill's own LICENSE) is used only here, to compute the still paths;
   nothing of it ships. What moves or depends on progress is drawn by tools/rig/live.js, which is copied
   into the result. Entry counts come from data/mensura/index.json: rebuild after changing that file.

   The world: x along the block, y towards the reader, z up; the ground is z = 0. One ground block is
   split at x = 0. Logica's tracts are the strata on the left, Philosophia Naturalis's on the right, at
   one scale, so a deeper stack is a longer volume. Each well stands in a trench cut in from the front. */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "../..");
const kitArg = process.argv[process.argv.indexOf("--kit") + 1];
if (!process.argv.includes("--kit")) { console.error("usage: node tools/rig/build.mjs --kit <anatomy kit folder>"); process.exit(2); }
const k = await import(pathToFileURL(join(resolve(kitArg), "iso-kit.mjs")).href);

const index = JSON.parse(readFileSync(join(ROOT, "data/mensura/index.json"), "utf8"));
const VOLS = ["logic", "natural"].map((id) => index.volumes.find((v) => v.id === id));
const counts = VOLS.map((v) => v.parts.map((p) => p.units.reduce((n, u) => n + (u.ids ? u.ids.length : u.n), 0)));
const totals = counts.map((c) => c.reduce((a, b) => a + b, 0));

const W = 640, H = 540;
const BX = 170, YF = 44, YB = -44, DEEP = 150, BOT = -157;       // the block; DEEP is the longer volume's last entry
const U = DEEP / Math.max(...totals);                            // depth of one entry
const WELL = [-104, 104], CY = 24, CR = 5.6;                     // core axis and radius
const TR = WELL.map((x) => [x - 8, x + 21]), TB = 13, TF = -153; // trench: x range, back wall, floor
const BASE = { x: -184, y: -60, w: 368, d: 122, r: 10 };
const BOARD = { x: -50, y: -14, w: 100, d: 8, r: 2 }, BZ = [7, 62];
const FACE = BOARD.y + BOARD.d;                                  // the gauge board's front
const DIAL = [-24, 24], DZ = 41, DR = 16;
const FLOOR = 17, TOP = 112;

const P = k.fitProjection(
  [...k.boxCorners(BASE, -174, -157), [WELL[0], CY, TOP + 16], [WELL[1], CY, TOP + 16], [BX, YB, 0]],
  W, H, { pad: 16, azimuth: 61, elevation: 27 });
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

/* ---------- a derrick over a well: [behind the string, in front of it] ---------- */
function derrick(cx) {
  const back = [], front = [], ys = CY, LV = [0, 0.19, 0.36, 0.51, 0.645, 0.765, 0.875, 1], z = (t) => FLOOR + 2 + t * (TOP - FLOOR - 2), half = (t) => 16.5 - 12 * t;
  const c = (sx, sy, t) => [cx + sx * half(t), ys + sy * half(t), z(t)];
  /* skids over the trench, posts, floor */
  for (const y of [ys - 19, ys + 14]) back.push(box(cx - 25, y, 52, 5, 0, 4, 0.8, 0.4));
  for (const [x, y] of [[-17, -16.5], [17, -16.5], [-17, 16.5], [17, 16.5]]) back.push(box(cx + x - 2, ys + y - 2, 4, 4, 4, 10, 0.4, 0));
  back.push(strut([cx - 17, ys + 18.5, 5], [cx + 17, ys + 18.5, 13], 1, 1, "lo"), strut([cx - 17, ys + 18.5, 13], [cx + 17, ys + 18.5, 5], 1, 1, "lo"));
  back.push(box(cx - 21, ys - 20, 42, 40, 14, 3, 1, 0.5));
  back.push(L(k.planOutline({ x: cx - 18.5, y: ys - 17.5, w: 37, d: 35, r: 0.6 }, FLOOR, P), "faint"), D([[cx - 19.5, ys - 18.5, FLOOR], [cx + 19.5, ys - 18.5, FLOOR], [cx - 19.5, ys + 18.5, FLOOR], [cx + 19.5, ys + 18.5, FLOOR]], 0.45));
  /* four legs in bays; each face braced; the front has a gate at the bottom */
  const face = (p, q, gate, bucket, tone) => {
    for (let i = 0; i < LV.length - 1; i++) {
      const a = LV[i], b = LV[i + 1];
      if (gate && i === 0) { const m = c(...p, b).map((v, j) => (v + c(...q, b)[j]) / 2); bucket.push(L(line(c(...p, a), m, c(...q, a)), tone)); }
      else bucket.push(L(line(c(...p, a), c(...q, b)) + line(c(...q, a), c(...p, b)), tone));
      if (i < LV.length - 2) bucket.push(strut(c(...p, b), c(...q, b), 1.1, 3, tone));
    }
  };
  const leg = (sx, sy, bucket, shade) => { bucket.push(strut(c(sx, sy, 0), c(sx, sy, 1), 2.1, shade, "mid"), box(...(([x, y]) => [x - 2.6, y - 2.6])(c(sx, sy, 0)), 5.2, 5.2, FLOOR, 2, 0.5, 0)); };
  face([-1, -1], [-1, 1], false, back, "lo"); face([-1, -1], [1, -1], false, back, "lo");
  leg(-1, -1, back, 0);
  /* drawworks with its drum, behind the string */
  back.push(box(cx - 13, ys - 12, 9, 15, FLOOR, 7, 1, 0.5), post(cx - 8.5, ys - 4.5, 3, FLOOR + 7, 3, "mid", 20), L(k.knurl(cx - 8.5, ys - 4.5, 3, FLOOR + 7, FLOOR + 10, 18, P), "lo"));
  leg(-1, 1, back, 1); leg(1, -1, back, 1);
  /* rotary table */
  back.push(post(cx, ys, 7, FLOOR, 2, "mid", 32), L(k.ring(cx, ys, 5, FLOOR + 2, P, 28), "lo"));
  face([1, -1], [1, 1], false, front, "mid"); face([-1, 1], [1, 1], true, front, "mid");
  leg(1, 1, front, 3);
  /* crown block, sheaves, gin pole */
  front.push(box(cx - 7, ys - 7, 14, 14, TOP, 3.4, 1, 0.5), post(cx - 2.6, ys, 2.6, TOP + 3.4, 3, "mid", 18), post(cx + 3, ys, 2.6, TOP + 3.4, 3, "mid", 18), D([[cx - 2.6, ys, TOP + 6.4], [cx + 3, ys, TOP + 6.4]], 0.5));
  /* hand rail on the two near edges of the floor */
  const X = cx + 20, Y = ys + 19, RZ = FLOOR + 8, posts = [[cx - 19, Y], [cx - 9.5, Y], [cx + 9.5, Y], [X, Y], [X, ys + 6], [X, ys - 7], [X, ys - 19]];
  posts.forEach(([x, y]) => front.push(strut([x, y, FLOOR], [x, y, RZ], 0.8, 3, "mid")));
  for (const h of [4, 8]) front.push(L(line([cx - 19, Y, FLOOR + h], [cx - 9.5, Y, FLOOR + h]) + line([cx + 9.5, Y, FLOOR + h], [X, Y, FLOOR + h], [X, ys - 19, FLOOR + h]), h === 8 ? "hi" : "mid"));
  /* ramp off the right side */
  const r0 = [cx + 21, FLOOR], r1 = [cx + 40, 0.4];
  front.push(`<path class="rs r-s2" data-tone="mid" d="${poly([r0[0], ys - 14, r0[1]], [r1[0], ys - 14, r1[1]], [r1[0], ys - 3, r1[1]], [r0[0], ys - 3, r0[1]])}"/>`);
  front.push(`<path class="rs r-s0" data-tone="mid" d="${poly([r0[0], ys - 3, r0[1]], [r1[0], ys - 3, r1[1]], [r0[0], ys - 3, 0.4])}"/>`);
  front.push(L([0.2, 0.4, 0.6, 0.8].map((t) => { const x = r0[0] + (r1[0] - r0[0]) * t, zz = r0[1] + (r1[1] - r0[1]) * t; return line([x, ys - 14, zz], [x, ys - 3, zz]); }).join(""), "lo"));
  /* the hoist: lines, travelling block, hook, swivel, kelly */
  const mid = [];
  mid.push(L([-2.4, -0.8, 0.8, 2.4].map((d) => line([cx + d, ys, 78], [cx + d, ys, TOP])).join(""), "mid"));
  mid.push(box(cx - 4, ys - 2.6, 8, 5.2, 67, 11, 1, 0.5, "hi"), L(k.sideRing([cx, ys + 2.6, 72.5], 2.6, "y", P), "mid"), D([[cx, ys + 2.6, 72.5]], 0.6, "hi"));
  mid.push(strut([cx, ys, 60], [cx, ys, 67], 1.6, 2, "hi"), post(cx, ys, 2.8, 54, 6, "hi", 18), L(k.sideArc(cx, ys, 2.8, 57, P, 14), "lo"));
  mid.push(post(cx, ys, 1.3, FLOOR + 5, 32.5, "hi", 10), post(cx, ys, 3.4, FLOOR + 2, 3, "hi", 18));
  return back.join("") + mid.join("") + front.join("");
}
/* the string from the floor to the ground, and the well head round it */
const stub = (cx) => post(cx, CY, 1.7, 0, 14, "hi", 12) + post(cx, CY, 7.2, 0, 3, "mid", 32) + L(k.ring(cx, CY, 3.8, 3, P, 20), "lo") + D([0, 1, 2, 3, 4, 5].map((i) => [cx + 5.6 * Math.cos(i * 1.047), CY + 5.6 * Math.sin(i * 1.047), 3]), 0.35);

/* ---------- the gauge board ---------- */
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q) => { const h = []; for (const c of q) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (c[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (c[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(c); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
const circ = (cx, y, cz, r, n = 56) => Array.from({ length: n }, (_, i) => [cx + r * Math.sin((i / n) * 2 * Math.PI), y, cz + r * Math.cos((i / n) * 2 * Math.PI)]);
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
function pipes() {                         // drill pipe on two sleepers, box ends to the front
  const out = [box(-166, -34, 34, 4, 0, 3), box(-166, 20, 34, 4, 0, 3)];
  const row = (n, x0, z) => { for (let i = 0; i < n; i++) { const x = x0 + i * 6.2; out.push(strut([x, -40, z], [x, 30, z], 4.6, 2, "mid"), L(line([x - 1.1, -39.9, z + 1.2], [x - 1.1, 29.9, z + 1.2]), "faint"));
    out.push(`<path class="rs r-top2" data-tone="mid" d="${poly(...circ(x, 30, z, 2.6, 20))}"/>`, `<path class="rs r-dark" data-tone="lo" d="${poly(...circ(x, 30, z, 1.4, 16))}"/>`); } };
  row(5, -161.4, 5.4); row(4, -158.3, 10.4);
  return out.join("");
}
function tank() {                          // mud tank with a hatch, a walkway and a valve
  const out = [box(140, -38, 26, 60, 0, 15, 1.4, 0.6)];
  for (const y of [-24, -9, 6]) out.push(L(line([166, y, 0], [166, y, 15]), "lo"));
  out.push(L(k.planOutline({ x: 144, y: -34, w: 18, d: 52, r: 1 }, 15, P), "faint"));
  out.push(box(146, -30, 14, 14, 15, 2, 1, 0.5), L(k.planOutline({ x: 148, y: -28, w: 10, d: 10, r: 0.8 }, 17, P), "lo"), D([[153, -23, 17]], 0.6));
  out.push(post(153, 2, 5, 15, 4, "mid", 24), post(153, 2, 1.2, 19, 6, "mid", 10), post(153, 2, 4.2, 25, 1.2, "mid", 24), L(line([148.8, 2, 26.2], [157.2, 2, 26.2]) + line([153, -2.2, 26.2], [153, 6.2, 26.2]), "lo"), D([[153, 2, 26.2]], 0.5, "hi"));
  out.push(D([[142, -36, 15], [164, -36, 15], [142, 20, 15], [164, 20, 15]], 0.45));
  return out.join("");
}
function coreBox(side) {                   // ten rows; the live part fills one for each tenth covered
  const x = side ? 9 : -59, y = 12, w = 50, d = 26;
  const out = [S(k.slabOf({ x, y, w, d, r: 1 }, 0, 5, P, 3, 0.5), { tone: "mid" })];
  for (let i = 0; i < 10; i++) out.push(`<path class="rs r-dark" data-tone="lo" d="${poly([x + 2.4 + i * 4.6, y + 3, 5], [x + 6.2 + i * 4.6, y + 3, 5], [x + 6.2 + i * 4.6, y + d - 3, 5], [x + 2.4 + i * 4.6, y + d - 3, 5])}"/>`);
  return out.join("") + `<g data-live="box${side}"></g>`;
}
const boxRow = (side, i) => { const x = (side ? 9 : -59) + 2.7 + i * 4.6; return S(k.slabOf({ x, y: 15.6, w: 3.2, d: 18.8, r: 0.5 }, 4.2, 1.9, P, 2, 0.3), { tone: "mid", crease: "none" }); };
const cable = (a, via, b) => k.wireSvg(k.iso(a, P), k.iso(b, P), { via: via.map((q) => k.iso(q, P)), tone: "mid", size: 1.1 });

const M = { a: P.scale * Math.sin((61 * Math.PI) / 180), b: P.scale * Math.cos((61 * Math.PI) / 180) * Math.sin((27 * Math.PI) / 180), d: P.scale * Math.cos((27 * Math.PI) / 180) };
const plane = `matrix(${f(M.a)} ${f(M.b)} 0 ${f(M.d)} ${pt(0, YF, 0).replace(" ", " ")})`.replace(/(\S+) (\S+)\)$/, "$1 $2)");
const defs = `<defs><pattern id="rig-dots" width="9" height="6" patternUnits="userSpaceOnUse" patternTransform="${plane}"><circle cx="2" cy="1.5" r=".42"/><circle cx="6.5" cy="4.5" r=".42"/></pattern>`
  + `<pattern id="rig-dash" width="14" height="5" patternUnits="userSpaceOnUse" patternTransform="${plane}"><path d="M1 1.2h6M8 3.7h5"/></pattern>`
  + `<pattern id="rig-brick" width="16" height="8" patternUnits="userSpaceOnUse" patternTransform="${plane}"><path d="M0 0h16M0 4h16M4 0v4M12 4v4"/></pattern>`
  + `<pattern id="rig-hatch" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect class="h0" width="3.4" height="3.4"/><rect class="h1" width="3.4" height="1.6"/></pattern></defs>`;

const svg = [defs, base(), trench(0), `<g data-live="core0"></g>`, trench(1), `<g data-live="core1"></g>`,
  cuts[0].map((_, i) => band(0, i, "out")).join(""), cuts[1].map((_, i) => band(1, i, "out")).join(""),
  topFace(), outline(), scale(), pipes(), cable([-36, -1, 1.6], [[-36, 7.5, 0.2]], [-77, 7.5, 2]), cable([38, -1, 1.6], [[38, 7.5, 0.2]], [79, 7.5, 2]), stub(WELL[0]), derrick(WELL[0]),
  board(), `<g data-live="gauges"></g>`, tank(), coreBox(0), coreBox(1), stub(WELL[1]), derrick(WELL[1])].join("");

const geo = { W, H, u: U, n: counts, o: P.origin.map(f), ax: k.iso([1, 0, 0], P).map((v, i) => +(v - k.iso([0, 0, 0], P)[i]).toFixed(5)), ay: k.iso([0, 1, 0], P).map((v, i) => +(v - k.iso([0, 0, 0], P)[i]).toFixed(5)), az: +(k.iso([0, 0, 1], P)[1] - k.iso([0, 0, 0], P)[1]).toFixed(5),
  s: +P.scale.toFixed(4), e: Math.sin((27 * Math.PI) / 180), well: WELL, cy: CY, cr: CR, dial: DIAL, dz: DZ, dr: DR, face: FACE, box: [0, 1].map((s) => Array.from({ length: 10 }, (_, i) => boxRow(s, i))) };
const css = readFileSync(join(HERE, "rig.css"), "utf8").replace(/\/\*[^]*?\*\//g, "").replace(/\s*\n\s*/g, "");
const live = readFileSync(join(HERE, "live.js"), "utf8");
const out = `/* The two-well coring rig. Built by tools/rig/build.mjs: change the files there, not this one. */\n(function(){\n"use strict";\nvar CSS=${JSON.stringify(css)};\nvar GEO=${JSON.stringify(geo)};\nvar ART=${JSON.stringify(svg)};\n${live}\n})();\n`.replace(/<\/(script|body)/gi, "<\\/$1");
writeFileSync(join(ROOT, "assets/coring-rig.js"), out);
const solids = (svg.match(/class="iso-solid/g) || []).length + (svg.match(/class="rs /g) || []).length;
console.log("coring-rig.js", (out.length / 1024).toFixed(0) + " KB,", solids, "solids,", (svg.match(/<path/g) || []).length, "paths; entries", totals.join(" + "));
