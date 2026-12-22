/* The rigs as plain shapes in feet, worked out from spec.json. The drawing (build.mjs) and the solid
   model (cad/rigs.py) both start from this list.
     node tools/rig/geometry.mjs out.json      writes the list, for the solid model
   Axes of one rig: the origin is the well at ground level; u points away from the other rig, v towards the
   reader, z up. Shapes: bar {a,b,w} a square bar; box {p:[u,v,z], s:[du,dv,dz]}; cyl {p, r, h, axis};
   tube {pts, r}; ball {p, r}. */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const strip = (o) => Array.isArray(o) ? (o.length === 2 && typeof o[1] === "string" ? o[0] : o.map(strip)) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, strip(v)])) : o;
export const spec = strip(JSON.parse(readFileSync(join(HERE, "spec.json"), "utf8")));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/* a hanging line of a given length between two points: the true catenary */
export function hang(a, b, length, n = 28) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), h = b[2] - a[2], k = Math.sqrt(length * length - h * h) / d;
  let lo = 1e-6, hi = 60; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (Math.sinh(m) / m < k) lo = m; else hi = m; }
  const c = d / (2 * lo), x0 = d / 2 - c * Math.asinh(h / (2 * c * Math.sinh(d / (2 * c)))), z0 = a[2] - c * Math.cosh(x0 / c);
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z0 + c * Math.cosh((d * t - x0) / c)]; });
}

export function rig(i) {
  const R = spec.rigs[i], S = spec.both, D = R.derrick, parts = [];
  const add = (group, name, shape) => parts.push({ group, name, ...shape });
  const bar = (g, n, a, b, w) => add(g, n, { k: "bar", a, b, w }), box = (g, n, p, s) => add(g, n, { k: "box", p, s });
  const cyl = (g, n, p, r, h, axis = "z") => add(g, n, { k: "cyl", p, r, h, axis }), tube = (g, n, pts, r) => add(g, n, { k: "tube", pts, r });
  const F = R.sub.height, clear = R.sub.clear, LEG = 0.667;

  /* ---- derrick: legs, girts at each level, crossed braces; the V-window outwards, the drawworks window inwards */
  const hb = D.B / 2, ht = D.D / 2 + LEG, slope = (hb - ht) / D.A, along = 1 / Math.hypot(1, slope);
  const half = (z) => hb - slope * z - LEG / 2;                        // leg centre line, z above the floor
  const corner = (su, sv, z) => [su * half(z), sv * half(z), F + z];
  const zV = D.V * along, zC = D.C * along, w0 = half(zV), w1 = half(D.A), q = (w1 / w0) ** (1 / D.panels);
  const up = Array.from({ length: D.panels + 1 }, (_, j) => (hb - LEG / 2 - w0 * q ** j) / slope);
  const faces = { door: [[1, -1], [1, 1]], works: [[-1, -1], [-1, 1]], back: [[-1, -1], [1, -1]], front: [[-1, 1], [1, 1]] };
  for (const su of [-1, 1]) for (const sv of [-1, 1]) { bar("legs", `leg${su}${sv}`, corner(su, sv, 0), corner(su, sv, D.A), LEG); box("feet", `foot${su}${sv}`, [su * half(0) - 1, sv * half(0) - 1, F - 0.12], [2, 2, 0.12]); }
  for (const [name, [p, r]] of Object.entries(faces)) {
    const P = (z) => corner(...p, z), Q = (z) => corner(...r, z), G = `face-${name}`;
    const girt = (z) => bar(G, "girt", P(z), Q(z), 0.36), cross = (a, b) => { bar(G, "brace", P(a), Q(b), 0.26); bar(G, "brace", Q(a), P(b), 0.26); };
    for (let j = 0; j < up.length; j++) { girt(up[j]); if (j) cross(up[j - 1], up[j]); }
    if (name === "door") {
      const m = mix(P(zV), Q(zV), 0.5), z = [0.41, 0.69].map((t) => t * zV);          // Fig. 4-1: two rungs beside the V
      for (const E of [P, Q]) {
        const V = (zz) => mix(E(0), m, zz / zV);
        bar(G, "vee", E(0), m, 0.36);
        for (const zz of z) bar(G, "rung", E(zz), V(zz), 0.26);
        bar(G, "brace", E(zV), V(z[1]), 0.26); bar(G, "brace", E(z[1]), V(z[0]), 0.26);
      }
    } else if (name === "works") { girt(zC); cross(zC, zV); }
    else { girt(zV / 2); cross(0, zV / 2); cross(zV / 2, zV); }
  }

  /* ---- crown: support beams, sheaves on one shaft, platform, gin pole */
  const T = F + D.A, BEAM = 1.2, rs = S.crown.sheaveDia / 2, pitch = 0.32, zc = T + BEAM + rs + 0.3, wt = ht + 0.4;
  for (const v of [-1.75, 1.75]) box("crown", "beam", [-wt, v - 0.25, T], [2 * wt, 0.5, BEAM]);
  for (const u of [-1, 1]) box("crown", "beam", [u * (wt - 0.25) - 0.25, -wt, T], [0.5, 2 * wt, BEAM]);
  const vs = (j) => (j - (S.crown.sheaves - 1) / 2) * pitch, vb = (j) => (j - (S.block.sheaves - 1) / 2) * pitch;
  for (let j = 0; j < S.crown.sheaves; j++) cyl("crown-sheaves", "sheave", [0, vs(j) - 0.12, zc], rs, 0.24, "y");
  cyl("crown-sheaves", "shaft", [0, -1.6, zc], 0.25, 3.2, "y");
  const pw = wt + 2.6;
  for (const e of [-1, 1]) { box("crown-deck", "deck", [-pw, e > 0 ? wt : -pw, T + 0.9], [2 * pw, 2.6, 0.3]); box("crown-deck", "deck", [e > 0 ? wt : -pw, -wt, T + 0.9], [2.6, 2 * wt, 0.3]); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) bar("gin", "leg", [a * (wt - 0.25), b * (wt - 0.25), T + BEAM], [a * 0.35, b * 0.35, T + BEAM + D.E], 0.4);
  box("gin", "header", [-1.1, -0.45, T + BEAM + D.E], [2.2, 0.9, 0.5]);

  /* ---- what hangs: block and hook, then the swivel and kelly, or the top drive */
  const top = R.drive === "top", zh = top ? F + R.topDrive.above + R.topDrive.overall : F + R.kelly.above + 1.5 + R.swivel.body + R.swivel.bail - 1.2;
  const zb = zh + R.hook.length, axis = zb + S.block.height - rs - 0.25;
  cyl("hook", "shank", [0, 0, zh + 1.6], 0.42, R.hook.length - 1.6);
  tube("hook", "bowl", Array.from({ length: 15 }, (_, j) => { const a = Math.PI * (0.5 + j / 14 * 1.35); return [1.0 * Math.cos(a), 0, zh + 0.95 + 1.0 * Math.sin(a)]; }), 0.3);
  for (const e of [-1, 1]) box("block", "plate", [-rs - 0.18, e > 0 ? S.block.depth / 2 - 0.2 : -S.block.depth / 2, zb], [2 * rs + 0.36, 0.2, S.block.height]);
  for (let j = 0; j < S.block.sheaves; j++) cyl("block", "sheave", [0, vb(j) - 0.12, axis], rs, 0.24, "y");
  cyl("block", "shaft", [0, -S.block.depth / 2, axis], 0.25, S.block.depth, "y");
  box("block", "yoke", [-0.7, -1, zb], [1.4, 2, 0.8]);
  const rl = S.line.dia / 2, e = rs + rl;
  for (let j = 0; j < S.block.sheaves; j++) { bar("lines", "line", [e, vb(j), axis], [e, vs(j), zc], 2 * rl); bar("lines", "line", [-e, vb(j), axis], [-e, vs(j + 1), zc], 2 * rl); }
  /* drawworks: drum on an axis along v; the fast line runs to it from the first crown sheave */
  const W = S.drawworks, du = -11.2, dz = F + 3.7, rd = W.drumDia / 2;
  box("drawworks", "skid", [du - W.width / 2, -W.length / 2, F], [W.width, W.length, 0.8]);
  for (const v of [-W.length / 2, -2.4, 1.8, W.length / 2 - 2.6]) box("drawworks", "stand", [du - 1.7, v, F + 0.8], [3.4, v === -2.4 || v === 1.8 ? 0.6 : 2.6, v === -2.4 || v === 1.8 ? 4.4 : W.height - 0.8]);
  cyl("drawworks", "drum", [du, -1.8, dz], rd, 3.6, "y"); cyl("drawworks", "shaft", [du, -W.length / 2 + 2.6, dz], 0.3, W.length - 5.2, "y");
  bar("lines", "fast line", [-e, vs(0), zc], [du + rd + rl, vs(0), dz], 2 * rl);
  const anchor = [half(3) - 1.2, half(3) - 1.2, F + 3]; box("anchor", "dead line anchor", [anchor[0] - 0.5, anchor[1] - 0.5, F], [1, 1, 3]);
  bar("lines", "dead line", [e, vs(S.crown.sheaves - 1), zc], anchor, 2 * rl);

  /* ---- rotary table, and what turns in it */
  const rt = R.table.opening / 2;
  box("table", "case", [-2.4, -2.1, F], [5.2, 4.2, 0.35]); cyl("table", "table", [0, 0, F + 0.35], 1.75, 0.2);
  const stand = half(45), sp = [-(stand - 1), -(stand - 1), F + S.hose.standpipe], s0 = [-(half(0) - 1.2), -(half(0) - 1.2), F + 0.1];
  tube("standpipe", "standpipe", [s0, sp], 0.25);
  let neck;
  if (top) {
    /* after the Canrig T250: the motor housing hangs before the well, the guide runs behind it */
    const t = R.topDrive, z = F + t.above, zt = z + t.overall, zs = zt - t.shaft, zu = zt - 1.1, zl = zu - t.housing, hw = t.width / 2;
    cyl("string", "drill pipe", [0, 0, 0], S.pipe.od / 2, z);
    box("top-drive", "housing", [-hw, 0.35, zl], [t.width, t.before - 0.35, t.housing]);
    box("top-drive", "gear case", [-1.1, -1.1, zl], [2.2, 1.45, t.housing - 0.6]);
    box("top-drive", "carriage", [-1.3, -t.behind + 0.02, zl + 1], [2.6, t.behind - 1.12, t.housing - 3]);
    cyl("top-drive", "shaft", [0, 0, zs], 0.4, zl - zs); box("top-drive", "grabber", [-0.8, -0.8, zs - 0.1], [1.6, 1.6, 1.8]); cyl("top-drive", "saver", [0, 0, z], 0.3, zs - 0.1 - z);
    for (const a of [-1, 1]) bar("top-drive", "link", [a * 1.35, 0, zl - 0.1], [a * 0.95, 0, zl - 0.1 - t.links], 0.22);
    cyl("top-drive", "elevator", [0, 0, z - 1.1], 0.8, 1); 
    tube("top-drive", "adapter", Array.from({ length: 13 }, (_, j) => { const a = Math.PI * j / 12; return [0.85 * Math.cos(a), 0, zu - 0.5 + 0.55 * Math.sin(a) + (j && j < 12 ? 0.75 : 0)]; }), 0.2);
    box("guide", "rail", [-0.3, -t.behind - 0.62, F + 8], [0.6, 0.6, D.A - 8]);
    neck = [-hw - 0.3, -0.7, zu - 1.4]; tube("top-drive", "gooseneck", [[-1.1, -0.7, zu - 0.9], [-hw, -0.7, zu - 0.9], neck], 0.25);
  } else {
    const K = R.kelly, z = F + K.above, sw = R.swivel, zs = z + 1.5;
    bar("string", "kelly", [0, 0, zs - K.length], [0, 0, zs], K.across);
    cyl("string", "upset", [0, 0, z], 0.36, 1.5);
    cyl("table", "kelly bushing", [0, 0, F + 0.55], 1.15, 0.9);
    cyl("swivel", "body", [0, 0, zs], sw.radius, sw.body);
    tube("swivel", "bail", Array.from({ length: 17 }, (_, j) => { const a = Math.PI * j / 16; return [(sw.radius + 0.2) * Math.cos(a), 0, zs + 1.6 + (sw.body + sw.bail - 1.6 - 0.25) * Math.sin(a) ** 0.6]; }), 0.22);
    neck = [-0.6, -1.7, zs + sw.body + 0.7]; tube("swivel", "gooseneck", [[0, 0, zs + sw.body], [0, 0, zs + sw.body + 1], neck], 0.25);
  }
  tube("hose", "rotary hose", hang(sp, neck, S.hose.length), 0.23);

  /* ---- monkeyboard and racked stands, on the door side */
  const zm = S.board.height, hm = half(zm), n = S.stand.n;
  box("monkeyboard", "deck", [hm + 0.35, -5, F + zm - 0.3], [5, 10, 0.3]); box("monkeyboard", "gangway", [3.1, -0.9, F + zm - 0.3], [hm - 3.1 - 0.4, 1.8, 0.3]);
  bar("monkeyboard", "finger", [4.6, -hm + 0.5, F + zm - 0.6], [4.6, hm - 0.5, F + zm - 0.6], 0.3);
  const lean = Math.sqrt(S.stand.length ** 2 - 3.9 ** 2 - 5.4 ** 2);
  for (let j = 0; j < n; j++) tube("stands", "stand", [[9, -11.4 + j * 0.9, F + 0.05], [5.1, -6 + j * 0.9, F + 0.05 + lean]], S.stand.od / 2);

  /* ---- preventers under the floor */
  const B = S.bop, z1 = B.head, z2 = z1 + B.ram, z3 = z2 + B.annular;
  cyl("bop", "casing head", [0, 0, 0], 0.95, z1); cyl("bop", "flange", [0, 0, z1 - 0.25], 1.15, 0.25);
  box("bop", "double ram", [-B.ramLong / 2, -B.ramWide / 2, z1], [B.ramLong, B.ramWide, B.ram]);
  cyl("bop", "annular", [0, 0, z2], B.annularDia / 2, B.annular); cyl("bop", "bell nipple", [0, 0, z3], 0.7, clear - z3);

  /* ---- substructure, floor, doghouse, stair, ramp */
  const f = S.floor.side / 2, x = i ? [-19, 31] : [-31, 19];
  for (const v of [-15, 15]) {
    box("sub", "skid", [x[0], v - 0.75, 0], [x[1] - x[0], 1.5, 1.5]);
    for (const u of [-15, 15]) { box("sub", "post", [u - 0.6, v - 0.6, 1.5], [1.2, 1.2, clear - 1.5]); bar("sub", "knee", [u, v, 5], [Math.sign(u) * 11.6, v, clear], 0.6); }
    box("sub", "floor beam", [-f, v - 0.6, clear], [2 * f, 1.2, F - clear - 0.25]);
  }
  for (const u of [-15, 15]) { box("sub", "floor beam", [u - 0.6, -14.4, clear], [1.2, 28.8, F - clear - 0.25]); bar("sub", "brace", [u, -14.4, 1.5], [u, 14.4, clear], 0.6); }
  for (const u of [-3.2, 2.4]) box("sub", "rotary beam", [u, -14.4, clear], [0.8, 28.8, F - clear - 0.25]);
  box("floor", "plate", [-f, -f, F - 0.25], [2 * f, 2 * f, 0.25]);
  box("doghouse", "frame", [-9, -f - 10, clear], [15, 10, F - clear]); box("doghouse", "house", [-8.5, -f - 9.5, F], [14, 9, 8]);
  for (const u of [-8.4, 4.8]) box("doghouse", "post", [u, -f - 9.8, 0], [1, 1, clear]);
  box("stair", "stair", [-f - 15, -11, 0], [15, 3, F]);
  const cw = 3.5, r1 = f + 16; box("ramp", "ramp", [f, -4, cw], [r1 - f, 8, F - cw]); box("ramp", "catwalk", [r1, -3, 0], [31, 6, cw]);

  /* ---- yard: pipe on racks, pits with their shaker, pumps, water tank */
  const pu = r1 + 1;
  for (const v of [5, -14]) for (const u of [pu + 3, pu + 25]) box("racks", "rack", [u, v, 0], [1.2, 9, 2.6]);
  const C = R.collars, pc = 0.72; for (let j = 0; j < C.n; j++) cyl("collars", "collar", [pu, 5.4 + pc * j + C.od / 2, 2.6 + C.od / 2], C.od / 2, C.length, "x");
  const pd = 0.54; for (let j = 0; j < S.pipe.n; j++) cyl("pipe", "joint", [pu, -13.8 + pd * j + S.pipe.od / 2, 2.6 + S.pipe.od / 2], S.pipe.od / 2, S.pipe.length, "x");
  const p = S.pits; for (let j = 0; j < p.tanks; j++) box("pits", "tank", [-p.length / 2, -49 - p.width * (j + 1) - j, 0], [p.length, p.width, p.height]);
  /* shakers on the near tank, fed by a header box between them; the flow line runs down to the box */
  const K2 = S.shaker, vk = -49 - (p.width + K2.width) / 2; box("pits", "header box", [-1, vk + 1, p.height], [2, K2.width - 2, 2.2]);
  for (let j = 0; j < R.shakers.n; j++) box("shakers", "shaker", [j ? -1.1 - K2.length : 1.1, vk, p.height], [K2.length, K2.width, K2.height]);
  tube("flow-line", "flow line", [[0, -0.7, clear - 0.35], [0, vk + K2.width - 1.2, p.height + 2.5]], 0.3);
  /* triplex pumps after the Weatherford MP10: power end at the rear, fluid end before it, dampener off to the side */
  const m = S.pump; for (let j = 0; j < m.n; j++) {
    const v = -50.6 - m.width - j * (m.width + 4.2), c = v + m.width / 2, u = 24, zf = m.height - m.skid, rb = zf / 2, w = m.body, x2 = u + m.length - m.suction;
    for (const q of [v + 0.45, v + m.width - 0.45]) cyl("pumps", "skid runner", [u, q, 0.45], 0.45, m.length, "x");
    box("pumps", "skid deck", [u + 0.3, v + 0.9, 0.5], [m.length - 0.6, m.width - 1.8, m.skid - 0.5]);
    cyl("pumps", "power end", [u + 0.3 + rb, c - w / 2, m.skid + rb], rb, w, "y"); box("pumps", "frame", [u + 0.3 + rb, c - w / 2, m.skid], [x2 - 0.8 - u - 0.3 - rb, w, 3.6]);
    box("pumps", "fluid end", [x2 - 0.8, c - w / 2 + 0.2, m.skid + 1.1], [1.6, w - 0.4, 2.8]);
    cyl("pumps", "suction", [x2 + 0.15, c - 2.6, 1.55], 0.5, 5.2, "y"); cyl("pumps", "discharge", [x2 + 1.05, c - 2.5, m.discharge], 0.24, 2.5 + m.reach - 0.24, "y");
    cyl("pumps", "riser", [x2 + 1.05, c + m.reach, m.discharge - 0.24], 0.24, 1.3); add("pumps", "dampener", { k: "ball", p: [x2 + 1.05, c + m.reach, m.damperTop - 0.5 - 1.05], r: 1.03 }); cyl("pumps", "dampener cap", [x2 + 1.05, c + m.reach, m.damperTop - 0.6], 0.3, 0.6);
  }
  const wt2 = R.water; cyl("water", "water tank", [50, -57, 0], wt2.dia / 2, wt2.height);
  tube("mud-line", "mud line", [[36.775, -49.1, 4.4167], [36.775, -46, 4.4167], [36.775, -46, 0.45], [-18.4, -46, 0.45], [-18.4, -17.6, 0.45], [-18.4, -17.6, F + 0.32], [-12.2, -17.6, F + 0.32], [-12.2, s0[1] + 0.4, F + 0.32], [s0[0], s0[1] + 0.4, F + 0.32]], 0.2);

  return { R, S, F, clear, T, half, zV, zC, up, corner, faces, zc, rs, axis, zb, zh, neck, sp, s0, wt, pw, pu, r1, f, anchor, du, dz, rd, e, vs, vb, lean, hm, zm, BEAM, parts };
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(process.argv[2], JSON.stringify([0, 1].map((i) => ({ spec: spec.rigs[i], both: spec.both, parts: rig(i).parts }))));
  console.log([0, 1].map((i) => rig(i).parts.length + " shapes").join(", "));
}
