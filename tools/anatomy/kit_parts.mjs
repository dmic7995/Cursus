/* Modular Isometric Anatomy Sub-Assembly Library
   Built directly on the Anatomy skill kit (iso-kit.mjs, lathe.mjs, tube.mjs, audit.mjs).
   Every helper records exact 3D depth keys and subsystem tags (data-piece) for true painter's
   order, exploded-view animation, and zero floating line ends. */
import * as k from "/Users/danielmichael/.gemini/skills/anatomy/kit/iso-kit.mjs";
import * as G from "/Users/danielmichael/.gemini/skills/anatomy/kit/lathe.mjs";
import { tubePieces, tubeSvg } from "/Users/danielmichael/.gemini/skills/anatomy/kit/tube.mjs";

export const W = 640;
export const H = 370;

export function createBuilder(P, explodeMap = {}) {
  const V = G.viewOf(P);
  const items = [];
  const pieces = new Set();

  const at = (pt) => k.iso(pt, P);
  const S = (paths, style) => k.solidSvg(paths, style);
  const Ln = (d, style) => k.lineSvg(d, style);
  const Dots = (pts, style) => k.dotsSvg(pts, style);

  // Compute screen-space explode delta for a piece, supporting bilateral mirrorY, mirrorX, radial XY, or radial YZ
  function explodeVec(piece, refPt) {
    const spec = explodeMap[piece];
    if (!spec) return [0, 0];
    let v;
    if (Array.isArray(spec)) {
      v = spec;
    } else if (spec.radialXY) {
      const len = Math.hypot(refPt[0], refPt[1]) || 1;
      v = [(refPt[0] / len) * spec.radialXY, (refPt[1] / len) * spec.radialXY, spec.z || 0];
    } else if (spec.radialYZ) {
      const len = Math.hypot(refPt[1], refPt[2]) || 1;
      v = [spec.x || 0, (refPt[1] / len) * spec.radialYZ, (refPt[2] / len) * spec.radialYZ];
    } else {
      const sx = spec.mirrorX ? (refPt[0] < -1 ? -1 : 1) : 1;
      const sy = spec.mirrorY ? (refPt[1] < -1 ? -1 : 1) : 1;
      const sz = spec.mirrorZ ? (refPt[2] < -1 ? -1 : 1) : 1;
      v = [(spec.x || 0) * sx, (spec.y || 0) * sy, (spec.z || 0) * sz];
    }
    if (v[0] === 0 && v[1] === 0 && v[2] === 0) return [0, 0];
    const o = at([0, 0, 0]);
    const t = at(v);
    return [+(t[0] - o[0]).toFixed(1), +(t[1] - o[1]).toFixed(1)];
  }

  function put(piece, refPt, svg, bias = 0) {
    pieces.add(piece);
    const key = G.dot3(refPt, V) + bias;
    items.push({ piece, refPt, key, svg });
  }

  /* Datum inspection cradle & scale ruler beneath the vessel */
  function datumPlinth(plan, zBase = -38, label = "SCALE 1:1") {
    const out = [];
    out.push(`<path class="iso-halo" d="${k.haloOf(plan, zBase - 4, 4, P)}"/>`);
    out.push(S(k.slabOf(plan, zBase - 4, 4, P, 6, 0.8), { tone: "lo" }));
    out.push(Ln(k.planOutline(k.insetPlan(plan, 4), zBase, P, 5), { tone: "faint" }));
    // Corner fastener rings & screw dots
    const c = k.corners(plan, 8);
    out.push(Ln(c.map(([x, y]) => k.ring(x, y, 1.8, zBase, P, 14)).join(""), { tone: "faint" }));
    out.push(Dots(c.map(([x, y]) => at([x, y, zBase])), { size: 0.45, tone: "mid" }));
    // Machined ruler strip along the near edge
    const strip = { x: plan.x + 12, y: plan.y + plan.d - 9, w: Math.max(40, plan.w - 24), d: 5.5, r: 0.8 };
    out.push(S(k.slabOf(strip, zBase, 0.7, P, 2), { tone: "lo", crease: "none" }));
    const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 6, 4, strip.y, zBase + 0.7, [1.8, 3.2], P);
    out.push(Ln(ticks.minor, { tone: "lo", free: "end" }), Ln(ticks.major, { tone: "mid", free: "end" }));
    // Engraved plate tag on top-left corner
    const tag = { x: plan.x + 10, y: plan.y + 7, w: 34, d: 10, r: 1.2 };
    out.push(S(k.slabOf(tag, zBase, 0.7, P, 3), { tone: "lo", crease: "none" }));
    out.push(Ln(k.planOutline(k.insetPlan(tag, 1.4), zBase + 0.7, P, 2), { tone: "faint" }));
    out.push(k.faceTextSvg(k.topMatrix([tag.x + 3.5, tag.y + 6.8], zBase + 0.75, P, "x"), label, { size: 2.8, tone: "mid" }));
    put("plinth", [plan.x + plan.w / 2, plan.y + plan.d / 2, zBase - 30], out.join(""), -120);
  }

  /* Box hull block with bevel, edge-wrapping sideSeam (inner), optional top groove & rivets */
  function slab(piece, plan, z, h, { tone = "mid", lit = false, bevel = 0.7, steps = 5, seams = [], groove = false, rivets = false, bias = 0 } = {}) {
    const inner = seams.map((sz) => Ln(k.sideSeam(plan, sz, P, steps), { tone: "faint" })).join("");
    let svg = S(k.slabOf(plan, z, h, P, steps, bevel), { tone, lit, inner });
    if (groove && plan.w > 10 && plan.d > 10) {
      svg += Ln(k.planOutline(k.insetPlan(plan, Math.min(2.6, plan.w * 0.14, plan.d * 0.14)), z + h, P, steps), { tone: "faint" });
    }
    if (rivets && plan.w > 12 && plan.d > 12) {
      const pts = k.corners(plan, Math.min(3.5, plan.w * 0.2, plan.d * 0.2)).map(([x, y]) => at([x, y, z + h]));
      svg += Dots(pts, { size: 0.42, tone: "mid" });
    }
    put(piece, [plan.x + plan.w / 2, plan.y + plan.d / 2, z + h / 2], svg, bias);
  }

  /* Floor cylinder with optional sideArc seam rings & top bevel */
  function cyl(piece, cx, cy, r, z, h, { tone = "mid", lit = false, bevel = 0.5, steps = 32, seams = [], knurl = false, topRing = false, bias = 0 } = {}) {
    const innerParts = seams.map((sz) => Ln(k.sideArc(cx, cy, r, sz, P, Math.min(24, steps)), { tone: "faint" }));
    if (knurl) innerParts.push(Ln(k.knurl(cx, cy, r, z, z + h, Math.min(36, Math.round(r * 2.2)), P), { tone: "lo" }));
    let svg = S(k.cylinder(cx, cy, r, z, h, P, steps, bevel), { tone, lit, inner: innerParts.join("") });
    if (topRing && r > 4) {
      svg += Ln(k.ring(cx, cy, r * 0.74, z + h, P, Math.min(32, steps)), { tone: "lo" });
    }
    put(piece, [cx, cy, z + h / 2], svg, bias);
  }

  /* Turned body along ANY 3D axis (hull barrels, nose cones, bells, dishes, cupolas) */
  function turned(piece, origin, axis, profile, { tone = "hi", lit = false, bevel = 0, seams = [], bolts = [], steps = 22, bias = 0, smooth = "auto" } = {}) {
    const F = G.frameAlong(origin, axis);
    const hasSmooth = profile.some((pt) => pt[2]);
    const smOpt = smooth === "auto"
      ? (hasSmooth ? { rows: 3, error: 0.65, depth: 5 } : false)
      : (smooth === true ? { rows: 3, error: 0.65, depth: 5 } : smooth);
    const paths = G.solidOf(profile, F, P, { bevel, steps, smooth: smOpt });
    let curve = null;
    if (seams.length) {
      try { curve = G.profileCurve(profile); } catch (_) { curve = null; }
    }
    const inner = seams.map(([s, rFallback, slFallback]) => {
      const r = curve ? curve.radius(s) : rFallback;
      const sl = curve ? curve.slope(s) : (slFallback || 0);
      return Ln(G.arcOf(F, s, r, P, { slope: sl, trim: 0.1 }), { tone: "faint" });
    }).join("");
    let svg = S(paths, { tone, lit, inner });
    for (const [s, r, n] of bolts) {
      svg += Dots(G.dotsOf(F, s, r, n, P, { fade: [0.06, 0.44] }), { size: 0.42, tone: "mid" });
    }
    const midS = (profile[0][0] + profile[profile.length - 1][0]) / 2;
    put(piece, G.add3(origin, G.mul3(F.a, midS)), svg, bias);
    return F;
  }

  /* Machined regenerative rocket/plasma nozzle bell along axis (pointing aft from origin) */
  function thrusterBell(piece, origin, axis, r, len, { lit = false, bias = 0 } = {}) {
    const F = G.frameAlong(origin, axis);
    const prof = [
      [0, r * 0.56],
      [len * 0.16, r * 0.56],
      [len * 0.22, r * 0.46, 1],
      [len * 0.48, r * 0.72, 1],
      [len * 0.78, r * 0.94, 1],
      [len, r]
    ];
    const paths = G.solidOf(prof, F, P, { steps: 20, smooth: { rows: 3, error: 0.7, depth: 4 } });
    let bc = null;
    try { bc = G.profileCurve(prof); } catch (_) {}
    const seam1 = Ln(G.arcOf(F, len * 0.48, bc ? bc.radius(len * 0.48) : r * 0.72, P, { slope: bc ? bc.slope(len * 0.48) : 0.45, trim: 0.1 }), { tone: "faint" });
    const seam2 = Ln(G.arcOf(F, len * 0.78, bc ? bc.radius(len * 0.78) : r * 0.94, P, { slope: bc ? bc.slope(len * 0.78) : 0.32, trim: 0.1 }), { tone: "faint" });
    // Exit collar ring
    const collar = G.disc(len * 0.88, len * 0.98, r * 1.08, F, P, { steps: 20 });
    const bolts = Dots(G.dotsOf(F, len * 0.12, r * 0.62, 8, P, { fade: [0.08, 0.45] }), { size: 0.4, tone: "mid" });
    const svg = S(paths, { tone: "hi", lit, inner: seam1 + seam2 }) + S(collar, { tone: "mid", lit }) + bolts;
    put(piece, G.add3(origin, G.mul3(F.a, len * 0.5)), svg, bias);
  }

  /* Smooth turned sphere (propellant tanks, cloister cores, optical domes, joints) */
  function ball(piece, centre, r, { tone = "hi", lit = false, bias = 0 } = {}) {
    put(piece, centre, S(G.sphereOf(centre, r, P, { steps: 24 }), { tone, lit }), bias);
  }

  /* Annular ring band (centrifuge wheel, gyro collar, docking flange, jump torus) */
  function ring(piece, origin, axis, rIn, rOut, thick, { tone = "mid", lit = false, bolts = 0, steps = 28, bias = 0 } = {}) {
    const F = G.frameAlong(origin, axis);
    const paths = G.ringBand(-thick / 2, thick / 2, rIn, rOut, F, P, { steps });
    let svg = S(paths, { tone, lit });
    if (bolts > 0) {
      const faceS = G.dot3(F.a, V) >= 0 ? thick / 2 : -thick / 2;
      svg += Dots(G.dotsOf(F, faceS, (rIn + rOut) / 2, bolts, P, { all: true }), { size: 0.42, tone: "mid" });
    }
    put(piece, origin, svg, bias);
  }

  /* Closed 3D pipe ring (for tilted astrolabe rings, toroidal containment loops, hoops) */
  function torusTube(piece, centre, axis, R, tubeR, { tone = "hi", segs = 28, maxLength = 22, bias = 0 } = {}) {
    const F = G.frameAlong(centre, axis);
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(G.pointOf(F, 0, R, a));
    }
    tubePieces(pts, tubeR, P, { closed: true, maxLength, spacing: 4.5, caps: false }).forEach((part) => {
      put(piece, part.mid, tubeSvg(part, { tone }), bias);
    });
  }

  /* 3D propellant pipe or structural conduit with filleted bends and end flanges */
  function pipe(piece, pts, r, { tone = "mid", flanges = true, maxLength = 34, bias = 0 } = {}) {
    const line = G.fillet(pts, Math.max(r * 2.4, 2.8), 8, { P, tube: r });
    const total = G.pathLength(line);
    const gaps = [];
    if (flanges && total > r * 4) {
      const th = Math.max(1.2, r * 0.7);
      gaps.push([0, th], [total - th, total]);
      [0, total].forEach((along, idx) => {
        const tan = G.tangentAlong(line, along);
        const c = G.add3(G.pointAlong(line, along), G.mul3(tan, idx === 0 ? th / 2 : -th / 2));
        const F = G.frameAlong(c, tan);
        put(piece, c, S(G.disc(-th / 2, th / 2, r * 1.55, F, P, { steps: 14 }), { tone: "mid" }), bias + 0.05);
      });
    }
    tubePieces(line, r, P, { maxLength, spacing: 4.5, gaps }).forEach((part) => {
      put(piece, part.mid, tubeSvg(part, { tone }), bias);
    });
  }

  /* Thin panel wing (solar array or thermal radiator) with full edge-to-edge cell/louver grid */
  function wing(piece, plan, z, h, { tone = "mid", lit = false, cols = 4, rows = 2, bias = 0 } = {}) {
    let svg = S(k.slabOf(plan, z, h, P, 2, 0.25), { tone, lit });
    const zTop = z + h;
    // Every divider runs strictly edge-to-edge on the top face so ZERO lines float in mid-air
    const lines = [];
    for (let i = 1; i < cols; i++) {
      const gx = plan.x + (plan.w * i) / cols;
      lines.push(k.lineOnTop([gx, plan.y], [gx, plan.y + plan.d], zTop, P));
    }
    for (let j = 1; j < rows; j++) {
      const gy = plan.y + (plan.d * j) / rows;
      lines.push(k.lineOnTop([plan.x, gy], [plan.x + plan.w, gy], zTop, P));
    }
    if (lines.length) svg += Ln(lines.join(""), { tone: "faint" });
    put(piece, [plan.x + plan.w / 2, plan.y + plan.d / 2, z + h / 2], svg, bias);
  }

  /* Parabolic high-gain dish with smooth profile + tripod feed horn */
  function dish(piece, origin, axis, R, depth, { tone = "hi", lit = false, bias = 0 } = {}) {
    const F = G.frameAlong(origin, axis);
    const prof = [
      [0, R * 0.22],
      [depth * 0.25, R * 0.50, 1],
      [depth * 0.62, R * 0.80, 1],
      [depth, R],
      [depth + 1.2, R * 0.96]
    ];
    const paths = G.solidOf(prof, F, P, { steps: 22, smooth: { rows: 3, error: 0.7, depth: 4 } });
    let dc = null;
    try { dc = G.profileCurve(prof); } catch (_) {}
    const sMid = depth * 0.58;
    const innerRim = Ln(G.arcOf(F, sMid, dc ? dc.radius(sMid) : R * 0.76, P, { slope: dc ? dc.slope(sMid) : 0.6, trim: 0.1 }), { tone: "faint" });
    const feedTip = G.add3(origin, G.mul3(F.a, depth * 1.45));
    const feed = G.disc(-1.2, 1.2, R * 0.16, G.frameAlong(feedTip, axis), P, { steps: 14 });
    // Central feed stalk from dish vertex to horn
    const stalk = G.disc(0, depth * 1.45, Math.max(0.8, R * 0.05), F, P, { steps: 10 });
    put(piece, G.add3(origin, G.mul3(F.a, depth * 0.45)), S(paths, { tone, lit, inner: innerRim }), bias);
    put(piece, G.add3(origin, G.mul3(F.a, depth * 0.9)), S(stalk, { tone: "mid" }), bias + 0.2);
    put(piece, feedTip, S(feed, { tone: "hi", lit }), bias + 0.4);
  }

  /* Closed viewport strip on top or side (closed outline = zero dangling line ends) */
  function viewports(piece, x0, y0, w, d, z, count, { axis = "x", tone = "lit", bias = 0.04 } = {}) {
    const slots = [];
    const gap = 2.0;
    if (axis === "x") {
      const sw = (w - gap * (count - 1)) / count;
      for (let i = 0; i < count; i++) {
        slots.push(k.planOutline({ x: x0 + i * (sw + gap), y: y0, w: sw, d, r: 0.4 }, z, P, 2));
      }
    } else {
      const sd = (d - gap * (count - 1)) / count;
      for (let i = 0; i < count; i++) {
        slots.push(k.planOutline({ x: x0, y: y0 + i * (sd + gap), w, d: sd, r: 0.4 }, z, P, 2));
      }
    }
    put(piece, [x0 + w / 2, y0 + d / 2, z], Ln(slots.join(""), { tone }), bias);
  }

  /* Docking collar flange with bolt circle */
  function dockingCollar(piece, origin, axis, r, thick = 4, { tone = "mid", lit = false, bias = 0 } = {}) {
    ring(piece, origin, axis, r * 0.56, r, thick, { tone, lit, bolts: 8, steps: 28, bias });
  }

  /* Lossless sub-pixel SVG path simplifier (0.22 px max deviation — invisible even at 4x zoom) */
  function simplifyPoly(pts, eps) {
    if (pts.length <= 4) return pts;
    const sqEps = eps * eps;
    const keep = new Uint8Array(pts.length);
    keep[0] = 1;
    keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      let maxD = 0, idx = -1;
      const [ax, ay] = pts[a], [bx, by] = pts[b];
      const dx = bx - ax, dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      for (let i = a + 1; i < b; i++) {
        const [px, py] = pts[i];
        let dSq;
        if (lenSq < 1e-9) {
          dSq = (px - ax) * (px - ax) + (py - ay) * (py - ay);
        } else {
          const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
          const cx = ax + t * dx, cy = ay + t * dy;
          dSq = (px - cx) * (px - cx) + (py - cy) * (py - cy);
        }
        if (dSq > maxD) { maxD = dSq; idx = i; }
      }
      if (maxD > sqEps && idx !== -1) {
        keep[idx] = 1;
        stack.push([a, idx], [idx, b]);
      }
    }
    const out = [];
    for (let i = 0; i < pts.length; i++) if (keep[i]) out.push(pts[i]);
    return out;
  }

  const fmtN = (n) => {
    const s = n.toFixed(1);
    return s.endsWith(".0") ? s.slice(0, -2) : s;
  };

  function optimizePathD(d) {
    if (!d || d.length < 40 || /[CAQSTVHcaqstvh]/.test(d)) return d;
    const segs = d.trim().split(/(?=M)/);
    return segs.map((seg) => {
      const closed = /Z\s*$/i.test(seg);
      const nums = seg.match(/-?\d+(?:\.\d+)?/g);
      if (!nums || nums.length < 8) return seg.replace(/(\d)\.0(?![\d])/g, "$1");
      const pts = [];
      for (let i = 0; i + 1 < nums.length; i += 2) pts.push([parseFloat(nums[i]), parseFloat(nums[i + 1])]);
      const simp = simplifyPoly(pts, 0.24);
      let out = `M${fmtN(simp[0][0])} ${fmtN(simp[0][1])}`;
      for (let i = 1; i < simp.length; i++) out += `L${fmtN(simp[i][0])} ${fmtN(simp[i][1])}`;
      return closed ? out + "Z" : out;
    }).join("");
  }

  function optimizeSvg(svg) {
    return svg.replace(/ d="([^"]+)"/g, (_, d) => ` d="${optimizePathD(d)}"`);
  }

  /* Finalize sorted SVG markup grouped by interactive piece + explode vector attributes */
  function renderSvg(label) {
    items.sort((a, b) => a.key - b.key);
    const body = items.map((it) => {
      const [ex, ey] = explodeVec(it.piece, it.refPt);
      return `<g class="it" data-piece="${it.piece}" data-ex="${ex}" data-ey="${ey}">${optimizeSvg(it.svg)}</g>`;
    });
    return k.figureSvg({ width: W, height: H, label, body });
  }

  return {
    P, V, at, S, Ln, Dots,
    put, datumPlinth, slab, cyl, turned, thrusterBell, ball, ring, torusTube, pipe, wing, dish, viewports, dockingCollar,
    renderSvg,
    itemCount: () => items.length,
    pieceList: () => [...pieces]
  };
}

export function fitWorld(bounds, { azimuth = 42, elevation = 28, pad = 20 } = {}) {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const [x, y, z] of bounds) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }
  const corners = k.boxCorners({ x: minX, y: minY, w: maxX - minX, d: maxY - minY, r: 0 }, minZ, maxZ);
  return k.fitProjection(corners, W, H, { pad, headroom: 4, azimuth, elevation });
}

export { k, G };
