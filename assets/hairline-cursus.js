/* hairline kernel sha256:346b48bdef2cdfafd5343eba01494255cf75f9c078e6fcd1aafc62bab62980a1 */
/*
 * HL: everything a figure may call. Read this index; the code under it is the
 * package's src/core, unchanged, and a figure should not need to read it.
 *
 * Every figure is drawn in a 400 × 320 viewBox. World space is x/y on the
 * ground and z up. Plates are filled with the ground colour and painted back
 * to front, so a nearer one covers a farther one: append in that order. At
 * the default camera, Cam(45, 0.5, S), +x runs down to the right and +y down
 * to the left, so the corner with the largest x and y is nearest the viewer:
 * append by ascending x + y, from the far corner (smallest x and y) to it.
 *
 * Camera
 *   Cam(azDeg, k, S)                       a camera: azimuth in degrees, k = sin(elevation) (0.5 is the 2:1 view), S = scale
 *   fit(C, points, cx, cy)                 centres the box of [x, y, z] points on (cx, cy); call it once, before proj
 *                                          it only centres, it never scales: choose S by trying values, with the most extreme pose in points.
 *                                          The six figures use S 1.42 to 2.12; the boxes they fit come out 230 to 310 wide and 180 to 245 tall
 *   proj(C)                                returns P(x, y, z), which gives [sx, sy]
 *   unproj(C, sx, sy, z)                   the world [x, y] under a screen point, on the plane at height z
 *   facing(C)                              returns front(sample): whether a ring sample faces the camera
 * Rounded solids
 *   rrect(u0, v0, u1, v1, r, n)            a rounded rectangle, as a ring of samples {u, v, nu, nv}
 *   circ(R, n)                             a circle, as a ring
 *   rings(x0, y0, x1, y1, r, b)            [ring, inner]: a rounded footprint and its crease ring, inset by b
 *                                          r, the corner radius, is cut to half the shorter side. b, the crease's inset in world units
 *                                          (0.6 to 2.2 in the figures), must stay under half the shorter side or the crease turns inside out
 *   prism(P, front, ring, inner, z0, z1)   {sil, crease}: a solid standing from z0 to z1, as two path strings
 *   ringAt(P, ring, z)                     the ring's points, projected at height z
 *   run(ring, keep)                        the one cyclic run of samples that pass keep
 *   hull(points)                           the convex hull of screen points
 *   extremes(P, ring)                      [left, right, nearest] samples: where dashed drops fall from
 *   fillet(points, radii, n)               rounds every vertex of a closed polygon; returns the new points
 *                                          radii is an array, one radius per vertex, each cut to half its shorter edge; a single number gives NaN.
 *                                          n is the steps round each corner, default 4: each vertex becomes n + 1 points
 *   ghost(P, front, ring, z0, depth)       a reflection's path {d, y0, y1}; reflect() draws it for you
 * Paths and numbers
 *   poly(points)                           a closed path string
 *   open(points)                           an open polyline string
 *   seg(a, b)                              one segment between two screen points [sx, sy], as its own subpath; project world points with P first
 *   clamp(v, a, b)
 *   lerp(a, b, t)
 *   rad(deg)
 *   r2(n)                                  two decimals
 * The continuous clock: one spring per moving number
 *   spring(x, opts)                        at rest on x; write .t to retarget; opts {k, c, m, eps}, default k 100, c 18, m 1
 *   stepS(sp, dt)                          advances by dt seconds; returns whether it is still moving
 * The discrete clock: a 700ms tween on (.32, .72, 0, 1)
 *   tween(v, dur)                          at rest on v; dur defaults to 700 (ms)
 *   tset(tw, to, now, delay)               retargets from where it is, after delay ms: the stagger
 *                                          the same target again does nothing, so calling it on every pointer move is safe
 *   tval(tw, now)                          its value at now
 *   tdone(tw, now)                         whether it has landed
 *   bezier(x1, y1, x2, y2)                 a CSS cubic-bezier, as a function of progress
 *   EASE_LIFT                              the lift curve itself
 *   reducedMotion()                        true when the reader asked for less motion; springs and tweens already land at once
 *   setReducedMotion(on)                   the loop's business, not a figure's
 * Drawing
 *   mk(tag, attrs, parent)                 one svg element: the only way a figure makes a node
 *   solid(parent)                          {g, sil, cr}: a group holding a silhouette path and a crease path
 *   put(solid, paths)                      writes prism()'s {sil, crease} into solid()'s {sil, cr}: sil into sil, crease into cr
 *   flatDot(parent, C, r, cls)             a dot lying on the ground plane; cls is "dot", "dot m" or "dot off"
 *   place(el, point)                       moves a dot or a circle to [sx, sy]
 *   reflect(svg, parent, P, front, ring, z0, depth)   a fading mirror under a solid
 *   fade(svg, y0, y1, a0)                  a vertical fade, as a mask; returns the value for a mask attribute
 * Life
 *   register(stage, tick)                  joins the one frame loop; tick(dt in seconds, now in ms) returns true to ask for another frame; gives {wake, unregister}
 *   pointer(stage, handlers)               {move(point), down(point), leave()}, points in viewBox units; returns its disposer
 *   disposer()                             {add, on, dispose}: collects tear-down, so destroy is bag.dispose
 * The bench's business, not a figure's
 *   css(lightDark)
 *   inject(root)
 *   tour(stage, stops, onStop)             an unseen pointer that walks the stops, [x, y] in viewBox units or null to leave, and gives way to a real one; onStop(i) on each arrival; returns {stop}
 *   LAP                                    the default stops: a diamond around the centre, then a leave
 *
 * Classes, on path, polygon, ellipse and line. They are the whole palette; a
 * figure sets no colour, width or fill of its own.
 *     (none)   filled with the ground colour, medium stroke
 *     sil      the silhouette's stroke        hi    the bright stroke: the only highlight
 *     lo       the dim stroke                 nf    no fill        fo   fill only, no stroke
 *     dash     a dashed guide
 *     dot      a bright dot                   dot m   a medium dot     dot off   a dim dot
 */
var HL = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // packages/hairline/src/core/kernel.ts
  var kernel_exports = {};
  __export(kernel_exports, {
    Cam: () => Cam,
    EASE_LIFT: () => EASE_LIFT,
    LAP: () => LAP,
    bezier: () => bezier,
    circ: () => circ,
    clamp: () => clamp,
    css: () => css,
    disposer: () => disposer,
    extremes: () => extremes,
    facing: () => facing,
    fade: () => fade,
    fillet: () => fillet,
    fit: () => fit,
    flatDot: () => flatDot,
    ghost: () => ghost,
    hull: () => hull,
    inject: () => inject,
    lerp: () => lerp,
    mk: () => mk,
    open: () => open,
    place: () => place,
    pointer: () => pointer,
    poly: () => poly,
    prism: () => prism,
    proj: () => proj,
    put: () => put,
    r2: () => r2,
    rad: () => rad,
    reducedMotion: () => reducedMotion,
    reflect: () => reflect,
    register: () => register,
    ringAt: () => ringAt,
    rings: () => rings,
    rrect: () => rrect,
    run: () => run,
    seg: () => seg,
    setReducedMotion: () => setReducedMotion,
    solid: () => solid,
    spring: () => spring,
    stepS: () => stepS,
    tdone: () => tdone,
    tour: () => tour,
    tset: () => tset,
    tval: () => tval,
    tween: () => tween,
    unproj: () => unproj
  });

  // packages/hairline/src/core/iso.ts
  var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  var lerp = (a, b, t) => a + (b - a) * t;
  var rad = (d) => d * Math.PI / 180;
  var r2 = (n) => Math.round(n * 100) / 100;
  var poly = (pts) => "M" + pts.map((p) => r2(p[0]) + " " + r2(p[1])).join("L") + "Z";
  var seg = (a, b) => `M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}`;
  var open = (pts) => pts.length < 2 ? "" : "M" + pts.map((p) => r2(p[0]) + " " + r2(p[1])).join("L");
  var Cam = (azDeg, k, S) => ({ az: rad(azDeg), k, S, ox: 0, oy: 0 });
  function proj(C) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    return (x, y, z) => {
      const X = x * c - y * s, Y = x * s + y * c;
      return [C.ox + C.S * X, C.oy + C.S * (Y * C.k - z * zf)];
    };
  }
  function unproj(C, sx, sy, z) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const X = (sx - C.ox) / C.S, Y = ((sy - C.oy) / C.S + z * zf) / C.k;
    return [X * c + Y * s, -X * s + Y * c];
  }
  function fit(C, pts, cx, cy) {
    C.ox = 0;
    C.oy = 0;
    const P = proj(C);
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (const p of pts) {
      const q = P(p[0], p[1], p[2]);
      a = Math.min(a, q[0]);
      b = Math.max(b, q[0]);
      c = Math.min(c, q[1]);
      d = Math.max(d, q[1]);
    }
    C.ox = cx - (a + b) / 2;
    C.oy = cy - (c + d) / 2;
  }
  function rrect(u0, v0, u1, v1, r, n = 4) {
    r = Math.max(0, Math.min(r, (u1 - u0) / 2, (v1 - v0) / 2));
    const out = [];
    for (const [cu, cv, a0] of [[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180], [u1 - r, v0 + r, 270]])
      for (let k = 0; k <= n; k++) {
        const a = rad(a0 + 90 * k / n), ca = Math.cos(a), sa = Math.sin(a);
        out.push({ u: cu + r * ca, v: cv + r * sa, nu: ca, nv: sa });
      }
    return out;
  }
  function circ(R, n = 96) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      out.push({ u: R * ca, v: R * sa, nu: ca, nv: sa });
    }
    return out;
  }
  function hull(input) {
    const pts = input.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) {
      while (lo.length > 1 && x(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
      lo.push(p);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      while (up.length > 1 && x(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
      up.push(p);
    }
    lo.pop();
    up.pop();
    return lo.concat(up);
  }
  var ringAt = (P, ring, z) => ring.map((q) => P(q.u, q.v, z));
  var facing = (C) => {
    const s = Math.sin(C.az), c = Math.cos(C.az);
    return (q) => q.nu * s + q.nv * c >= -1e-6;
  };
  function run(ring, keep) {
    const n = ring.length;
    let s = -1;
    for (let i = 0; i < n; i++) if (keep(ring[i]) && !keep(ring[(i + n - 1) % n])) {
      s = i;
      break;
    }
    if (s < 0) return keep(ring[0]) ? ring.slice() : [];
    const out = [];
    for (let k = 0; k < n && keep(ring[(s + k) % n]); k++) out.push(ring[(s + k) % n]);
    return out;
  }
  function prism(P, front, ring, inner, z0, z1) {
    return {
      sil: poly(hull(ringAt(P, ring, z1).concat(ringAt(P, ring, z0)))),
      crease: inner ? open(ringAt(P, run(inner, front), z1)) : ""
    };
  }
  var rings = (x0, y0, x1, y1, r, b) => [
    rrect(x0, y0, x1, y1, r),
    rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(0.3, r - b))
  ];
  function extremes(P, ring) {
    const pr = ring.map((q) => P(q.u, q.v, 0));
    let a = 0, b = 0, c = 0;
    pr.forEach((p, k) => {
      if (p[0] < pr[a][0]) a = k;
      if (p[0] > pr[b][0]) b = k;
      if (p[1] > pr[c][1]) c = k;
    });
    return [ring[a], ring[b], ring[c]];
  }
  function fillet(pts, rs, n = 4) {
    const m = pts.length, out = [];
    for (let i = 0; i < m; i++) {
      const a = pts[(i + m - 1) % m], p = pts[i], b = pts[(i + 1) % m];
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const t = Math.min(rs[i], la / 2, lb / 2);
      const p1 = [p[0] + (a[0] - p[0]) / la * t, p[1] + (a[1] - p[1]) / la * t];
      const p2 = [p[0] + (b[0] - p[0]) / lb * t, p[1] + (b[1] - p[1]) / lb * t];
      for (let k = 0; k <= n; k++) {
        const s = k / n, w = 1 - s;
        out.push([w * w * p1[0] + 2 * w * s * p[0] + s * s * p2[0], w * w * p1[1] + 2 * w * s * p[1] + s * s * p2[1]]);
      }
    }
    return out;
  }
  function ghost(P, front, ring, z0, depth) {
    const f = run(ring, front), lowP = ringAt(P, f, z0 - depth);
    return {
      d: open(lowP) + [f[0], f[f.length - 1]].map((q) => seg(P(q.u, q.v, z0), P(q.u, q.v, z0 - depth))).join(""),
      y0: Math.min(...ringAt(P, f, z0).map((p) => p[1])),
      y1: Math.max(...lowP.map((p) => p[1])) + 2
    };
  }

  // packages/hairline/src/core/motion.ts
  var reduced = false;
  var setReducedMotion = (on) => {
    reduced = on;
  };
  var reducedMotion = () => reduced;
  function spring(x, o = {}) {
    return { x, v: 0, t: x, k: o.k ?? 100, c: o.c ?? 18, m: o.m ?? 1, eps: o.eps ?? 0.01 };
  }
  function stepS(sp, dt) {
    if (reduced) {
      sp.x = sp.t;
      sp.v = 0;
      return false;
    }
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = (-sp.k * (sp.x - sp.t) - sp.c * sp.v) / sp.m;
      sp.v += a * h;
      sp.x += sp.v * h;
    }
    if (Math.abs(sp.x - sp.t) < sp.eps && Math.abs(sp.v) < sp.eps * 10) {
      sp.x = sp.t;
      sp.v = 0;
      return false;
    }
    return true;
  }
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (u) => ((ax * u + bx) * u + cx) * u;
    const Y = (u) => ((ay * u + by) * u + cy) * u;
    const dX = (u) => (3 * ax * u + 2 * bx) * u + cx;
    return (t) => {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      let u = t;
      for (let i = 0; i < 8; i++) {
        const e = X(u) - t;
        if (Math.abs(e) < 1e-5) break;
        const d = dX(u);
        if (Math.abs(d) < 1e-6) break;
        u -= e / d;
      }
      if (!(u >= 0 && u <= 1) || Math.abs(X(u) - t) > 1e-4) {
        let lo = 0, hi = 1;
        u = t;
        for (let i = 0; i < 24; i++) {
          if (X(u) < t) lo = u;
          else hi = u;
          u = (lo + hi) / 2;
        }
      }
      return Y(u);
    };
  }
  var EASE_LIFT = bezier(0.32, 0.72, 0, 1);
  var tween = (v, dur = 700) => ({ from: v, to: v, t0: -1e9, dur });
  var tval = (tw, now) => {
    const p = clamp((now - tw.t0) / tw.dur, 0, 1);
    return tw.from + (tw.to - tw.from) * (reduced ? 1 : EASE_LIFT(p));
  };
  var tset = (tw, to, now, delay) => {
    if (tw.to === to) return;
    tw.from = tval(tw, now);
    tw.to = to;
    tw.t0 = now + delay;
  };
  var tdone = (tw, now) => reduced || now >= tw.t0 + tw.dur;

  // packages/hairline/src/core/stage.ts
  var NS = "http://www.w3.org/2000/svg";
  function mk(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, String(attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  }
  function solid(parent) {
    const g = mk("g", {}, parent);
    return { g, sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) };
  }
  var put = (el, s) => {
    el.sil.setAttribute("d", s.sil);
    el.cr.setAttribute("d", s.crease);
  };
  var flatDot = (parent, C, r, cls) => mk("ellipse", { rx: r2(r * C.S), ry: r2(r * C.S * C.k), class: cls }, parent);
  var place = (el, q) => {
    el.setAttribute("cx", String(r2(q[0])));
    el.setAttribute("cy", String(r2(q[1])));
  };
  var fid = 0;
  function fade(svg, y0, y1, a0 = 0.7) {
    const id = "hl-fd" + ++fid, defs = mk("defs", {}, svg);
    const lg = mk("linearGradient", { id: id + "g", gradientUnits: "userSpaceOnUse", x1: 0, y1: r2(y0), x2: 0, y2: r2(y1) }, defs);
    mk("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": a0 }, lg);
    mk("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }, lg);
    const m = mk("mask", { id, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 400, height: 320 }, defs);
    mk("rect", { x: 0, y: 0, width: 400, height: 320, fill: `url(#${id}g)` }, m);
    return `url(#${id})`;
  }
  function reflect(svg, parent, P, front, ring, z0, depth) {
    const r = ghost(P, front, ring, z0, depth);
    const gh = mk("g", { class: "ghost", mask: fade(svg, r.y0, r.y1) }, parent);
    mk("path", { d: r.d }, gh);
  }
  var boards = [];
  var byStage = /* @__PURE__ */ new Map();
  var raf = 0;
  var last = 0;
  var io = null;
  var rm = null;
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1e3));
    last = now;
    let any = false;
    for (const b of boards.slice()) if (b.vis && b.awake) {
      try {
        b.awake = !!b.tick(dt, now);
      } catch (err) {
        b.awake = false;
        setTimeout(() => {
          throw err;
        });
      }
      any = any || b.awake;
    }
    raf = any ? requestAnimationFrame(frame) : 0;
  }
  function wake(b) {
    b.awake = true;
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  /* the site's Motion setting first, then the system's */
  var siteReduced = () => {
    const m = document.documentElement.getAttribute("data-motion");
    return m === "reduced" || m !== "full" && !!rm?.matches;
  };
  var onMotion = () => {
    setReducedMotion(siteReduced());
    boards.forEach(wake);
  };
  function start() {
    if (io) return;
    io = new IntersectionObserver((es) => {
      for (const e of es) {
        const set = byStage.get(e.target);
        if (!set) continue;
        for (const b of set) {
          b.vis = e.isIntersecting;
          if (b.vis) wake(b);
        }
      }
    }, { rootMargin: "80px" });
    rm = matchMedia("(prefers-reduced-motion: reduce)");
    onMotion();
    rm.addEventListener("change", onMotion);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    io?.disconnect();
    io = null;
    rm?.removeEventListener("change", onMotion);
    rm = null;
  }
  function register(stage, tick) {
    start();
    const b = { stage, tick, vis: false, awake: true };
    boards.push(b);
    const peers = byStage.get(stage);
    if (peers) {
      for (const p of peers) b.vis = p.vis;
      peers.add(b);
      if (b.vis) wake(b);
    } else {
      byStage.set(stage, /* @__PURE__ */ new Set([b]));
      io.observe(stage);
    }
    tick(0, performance.now());
    let gone = false;
    return {
      wake: () => {
        if (!gone) wake(b);
      },
      unregister: () => {
        if (gone) return;
        gone = true;
        boards = boards.filter((x) => x !== b);
        const set = byStage.get(stage);
        if (set) {
          set.delete(b);
          if (!set.size) {
            byStage.delete(stage);
            io?.unobserve(stage);
          }
        }
        if (!boards.length) stop();
      }
    };
  }
  var handlers = /* @__PURE__ */ new WeakMap();
  var touring = /* @__PURE__ */ new WeakMap();
  function pointer(stage, on) {
    handlers.set(stage, on);
    let tm = 0;
    const pt = (e) => {
      const r = stage.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * 400, (e.clientY - r.top) / r.height * 320];
    };
    const move = (e) => {
      clearTimeout(tm);
      touring.get(stage)?.hold();
      on.move(pt(e), e);
    };
    const down = (e) => {
      clearTimeout(tm);
      touring.get(stage)?.hold();
      if (e.pointerType !== "mouse") stage.releasePointerCapture?.(e.pointerId);
      if (on.down) on.down(pt(e), e);
      else on.move(pt(e), e);
    };
    const leave = (e) => {
      clearTimeout(tm);
      tm = window.setTimeout(() => {
        on.leave(e);
        touring.get(stage)?.release();
      }, e.pointerType === "mouse" ? 0 : 1400);
    };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointerleave", leave);
    return () => {
      clearTimeout(tm);
      if (handlers.get(stage) === on) handlers.delete(stage);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointerleave", leave);
    };
  }
  var LAP = [[128, 150], [200, 118], [272, 150], [200, 206], null];
  var TRAVEL = 900;
  var DWELL = 1200;
  var REST = 1800;
  var RESUME = 1200;
  var STAGGER = 450;
  var GHOST = { pointerType: "ghost" };
  var started = 0;
  function entry([x, y]) {
    const dx = x - 200, dy = y - 160;
    if (!dx && !dy) return [200, 320];
    const k = Math.min(dx ? (dx > 0 ? 200 : -200) / dx : Infinity, dy ? (dy > 0 ? 160 : -160) / dy : Infinity);
    return [200 + dx * k, 160 + dy * k];
  }
  function tour(stage, stops, onStop) {
    let i = 0;
    let wait = RESUME + STAGGER * (started++ % 4);
    let t = -1;
    let at = null;
    let origin = [200, 320];
    let hand = false, keys = stage.contains(stage.ownerDocument.activeElement);
    let gone = false;
    const leave = () => {
      at = null;
      t = -1;
      handlers.get(stage)?.leave(GHOST);
    };
    const tick = (dt) => {
      if (hand || keys || !stops.length) return false;
      if (reducedMotion()) {
        if (at) leave();
        return false;
      }
      if (wait > 0) {
        wait -= dt * 1e3;
        return true;
      }
      const stop2 = stops[i];
      if (stop2 === null) {
        if (at) leave();
        onStop?.(i);
        i = (i + 1) % stops.length;
        wait = REST;
        return true;
      }
      const h = handlers.get(stage);
      if (!h) return true;
      if (t < 0) {
        origin = at ?? entry(stop2);
        t = 0;
      }
      t = Math.min(TRAVEL, t + dt * 1e3);
      const k = EASE_LIFT(t / TRAVEL);
      at = [origin[0] + (stop2[0] - origin[0]) * k, origin[1] + (stop2[1] - origin[1]) * k];
      h.move(at, GHOST);
      if (t < TRAVEL) return true;
      onStop?.(i);
      i = (i + 1) % stops.length;
      t = -1;
      wait = DWELL;
      return true;
    };
    const take = () => {
      at = null;
      t = -1;
    };
    const give = () => {
      if (hand || keys) return;
      i = 0;
      t = -1;
      wait = RESUME;
      board.wake();
    };
    const me = {
      hold: () => {
        hand = true;
        take();
      },
      release: () => {
        if (!hand) return;
        hand = false;
        give();
      }
    };
    const focusIn = () => {
      keys = true;
      take();
    };
    const focusOut = (e) => {
      if (keys && !stage.contains(e.relatedTarget)) {
        keys = false;
        give();
      }
    };
    stage.addEventListener("focusin", focusIn);
    stage.addEventListener("focusout", focusOut);
    touring.set(stage, me);
    const board = register(stage, tick);
    return {
      stop: () => {
        if (gone) return;
        gone = true;
        board.unregister();
        stage.removeEventListener("focusin", focusIn);
        stage.removeEventListener("focusout", focusOut);
        if (touring.get(stage) === me) touring.delete(stage);
        if (at) leave();
      }
    };
  }
  function disposer() {
    let fns = [];
    return {
      add: (fn) => {
        fns.push(fn);
      },
      on: (target, type, fn, opts) => {
        const h = fn;
        target.addEventListener(type, h, opts);
        fns.push(() => target.removeEventListener(type, h, opts));
      },
      dispose: () => {
        const run2 = fns;
        fns = [];
        for (let i = run2.length - 1; i >= 0; i--) run2[i]();
      }
    };
  }

  // packages/hairline/src/core/styles.ts
  var LIGHT = { plate: "#ffffff", hi: "#232327", edge: "#a4a4ac", mid: "#c3c3c9", lo: "#e0e0e4" };
  var DARK = { plate: "#08090a", hi: "#d0d6e0", edge: "#5b5d64", mid: "#3e3e44", lo: "#29292d" };
  var KEYS = ["plate", "hi", "edge", "mid", "lo"];
  var vars = (p) => KEYS.map((k) => `--hl-${k}:var(--hairline-${k},${p[k]});`).join("");
  var EASE = "cubic-bezier(0.5,0,0.1,1)";
  var SVG = ":where([data-hairline]>svg)";
  function css(lightDark) {
    const both = Object.fromEntries(KEYS.map((k) => [k, `light-dark(${LIGHT[k]},${DARK[k]})`]));
    return [
      // the box, and the palette: light unless something below says otherwise
      `:where([data-hairline]){display:block;position:relative;aspect-ratio:5/4;touch-action:pan-y;user-select:none;-webkit-user-select:none;--hl-sw:var(--hairline-stroke,0.9);${vars(LIGHT)}}`,
      // the page's color-scheme
      lightDark ? `:where([data-hairline]){${vars(both)}}` : "",
      // an ancestor that says dark
      `:where(.dark,[data-theme="dark"]) :where([data-hairline]){${vars(DARK)}}`,
      // the figure's own theme option
      `:where([data-hairline][data-hairline-theme="light"]){${vars(LIGHT)}}`,
      `:where([data-hairline][data-hairline-theme="dark"]){${vars(DARK)}}`,
      `:where([data-hairline]:focus-visible){outline:1.5px solid var(--hl-hi);outline-offset:2px}`,
      `${SVG}{position:absolute;inset:0;width:100%;height:100%;display:block}`,
      // Riffle's live region: read, not seen
      `:where([data-hairline]>[data-hairline-live]){position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`,
      // the drawing: plates are filled with the plate colour and painted back to front
      `${SVG} :where(path,polygon,ellipse,line){fill:var(--hl-plate);stroke:var(--hl-mid);stroke-width:var(--hl-sw);vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round;transition:stroke 260ms ${EASE}}`,
      `${SVG} :where(.nf){fill:none}`,
      `${SVG} :where(.fo){stroke:none}`,
      `${SVG} :where(.sil){stroke:var(--hl-edge)}`,
      `${SVG} :where(.hi){stroke:var(--hl-hi)}`,
      `${SVG} :where(.lo){stroke:var(--hl-lo)}`,
      `${SVG} :where(.dash){stroke-dasharray:1 3}`,
      `${SVG} :where(.dot){stroke:none;fill:var(--hl-hi);transition:fill 260ms ${EASE}}`,
      `${SVG} :where(.dot.m){fill:var(--hl-edge)}`,
      `${SVG} :where(.dot.off){fill:var(--hl-lo)}`,
      `${SVG} :where(.ghost path){fill:none;stroke:var(--hl-mid)}`
    ].join("");
  }
  var done = /* @__PURE__ */ new WeakSet();
  function inject(root) {
    if (done.has(root)) return;
    done.add(root);
    const doc = root.nodeType === 9 ? root : root.ownerDocument;
    const win = doc.defaultView;
    const text = css(!!win?.CSS?.supports?.("color", "light-dark(#000,#fff)"));
    if (win && "adoptedStyleSheets" in root) {
      try {
        const sheet = new win.CSSStyleSheet();
        sheet.replaceSync(text);
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        return;
      } catch {
      }
    }
    const style = doc.createElement("style");
    style.setAttribute("data-hairline-style", "");
    style.textContent = text;
    (root.nodeType === 9 ? doc.head ?? doc.documentElement : root).appendChild(style);
  }
  return __toCommonJS(kernel_exports);
})();
/* /hairline kernel */


/* Cursus Hairline figures: Codices Cursus (Dashboard) & Logica 8-Part Riffle (Logica)
   Follows all 10 Hairline rules: single-stroke rounded solids, static hit bands,
   distance-staggered 700ms ease-out lift, stroke-only rubric highlight, offscreen sleep. */
(function(){
  "use strict";
  if(window.__CURSUS_HAIRLINE) return;
  if(typeof HL==="undefined") return;

  function injectCursusHairlineCss(){
    if(document.getElementById("cursus-hairline-css")) return;
    var s=document.createElement("style");
    s.id="cursus-hairline-css";
    s.textContent=
      ".chl-wrap{position:relative;border:1px solid var(--line,#d9cbae);background:var(--panel,#fbf7ed);border-radius:3px;padding:10px 12px 10px;box-shadow:inset 0 0 0 3px var(--panel,#fbf7ed),inset 0 0 0 4px var(--line,#d9cbae);display:grid;gap:4px;user-select:none;-webkit-user-select:none}"+
      ".chl-stage{position:relative;width:100%;aspect-ratio:400/250;cursor:pointer;touch-action:manipulation;outline:none}"+
      ".chl-stage:focus-visible{outline:2px solid var(--rubric,#a11a1e);outline-offset:2px}"+
      ".chl-stage svg{display:block;width:100%;height:100%;overflow:visible}"+
      ".chl-stage path,.chl-stage polygon,.chl-stage ellipse,.chl-stage line{fill:var(--panel,#fbf7ed);stroke:var(--ink,#22190f);stroke-width:1.05;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke;transition:stroke 220ms cubic-bezier(.32,.72,0,1)}"+
      ".chl-stage .sil{stroke:var(--ink,#22190f);stroke-width:1.2}"+
      ".chl-stage .lo{stroke:var(--line,#d9cbae);stroke-width:.9}"+
      ".chl-stage .hi{stroke:var(--rubric,#a11a1e)!important;stroke-width:1.45}"+
      ".chl-stage .nf{fill:none}"+
      ".chl-stage .fo{stroke:none}"+
      ".chl-stage .dash{fill:none;stroke:var(--line,#d9cbae);stroke-dasharray:3 3;stroke-width:.85}"+
      ".chl-stage .dot{fill:var(--rubric,#a11a1e);stroke:none}"+
      ".chl-stage .dot.m{fill:var(--ink,#22190f);opacity:.55}"+
      ".chl-stage .dot.off{fill:var(--line,#d9cbae);opacity:.85}"+
      ".chl-foot{display:flex;align-items:baseline;justify-content:space-between;gap:8px;min-height:18px;padding:4px 2px 0;border-top:1px solid var(--line,#d9cbae);overflow:hidden}"+
      ".chl-read{font:500 .78rem var(--sans,system-ui,sans-serif);color:var(--ink,#22190f);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"+
      ".chl-hint{font:400 .72rem var(--serif,Georgia,serif);font-style:italic;color:var(--mute,#6b5d4e);white-space:nowrap;flex:none}"+
      "@media (prefers-reduced-motion:reduce){:root:not([data-motion=\"full\"]) .chl-stage path{transition:none}}:root[data-motion=\"reduced\"] .chl-stage path{transition:none}";
    (document.head||document.documentElement).appendChild(s);
  }

  function LR(pts){ return pts[0][0]<=pts[pts.length-1][0]?pts:pts.slice().reverse(); }

  function buildTray(P,front,outer,inner,X0,X1,Y1,WH){
    var far=[
      [HL.poly(HL.hull(HL.ringAt(P,outer,0).concat(HL.ringAt(P,outer,WH)))),"sil"],
      [HL.poly(HL.ringAt(P,inner,WH)),"nf"],
      [HL.open(HL.ringAt(P,HL.run(inner,function(q){return !front(q);}),2.2)),"nf lo"]
    ];
    var iF=LR(HL.ringAt(P,HL.run(inner,front),WH));
    var oT=LR(HL.ringAt(P,HL.run(outer,front),WH));
    var oB=LR(HL.ringAt(P,HL.run(outer,front),0));
    var hx=(X0+X1)/2;
    var onFront=function(ring){ return ring.map(function(q){ return P(q.u,Y1,q.v); }); };
    var near=[
      [HL.poly(iF.concat([oT[oT.length-1]],oB.slice().reverse(),[oT[0]])),"fo"],
      [HL.open(oT),"nf lo"],
      [HL.open(iF),"nf"],
      [HL.open([oT[0]].concat(oB,[oT[oT.length-1]])),"nf sil"],
      [HL.poly(onFront(HL.rrect(hx-11,5.5,hx+11,11.5,2.8,5))),"nf"],
      [HL.poly(onFront(HL.rrect(hx-9.4,7,hx+9.4,10,1.4,5))),"nf lo"]
    ];
    return {far:far,near:near};
  }

  /* ---------- 1. Book-Part Folio Riffle (Logica 8 parts & Natural Philosophy 7 tracts) ---------- */
  function mountLogicRiffle(host, parts, onSelect, opts){
    injectCursusHairlineCss();
    host.innerHTML="";
    var wrap=document.createElement("div"); wrap.className="chl-wrap";
    var stage=document.createElement("div"); stage.className="chl-stage"; stage.tabIndex=0;
    stage.setAttribute("role","group");
    stage.setAttribute("aria-label",(opts&&opts.ariaLabel)||"Interactive isometric folio tray of Hugon Cursus parts; move across to inspect progress or click a folio to filter the tracker");
    var svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 400 250");
    svg.setAttribute("aria-hidden","true");
    stage.appendChild(svg);
    var foot=document.createElement("div"); foot.className="chl-foot";
    var read=document.createElement("span"); read.className="chl-read";
    var hint=document.createElement("span"); hint.className="chl-hint"; hint.textContent="Hover · click to filter";
    foot.appendChild(read); foot.appendChild(hint);
    wrap.appendChild(stage); wrap.appendChild(foot); host.appendChild(wrap);

    var N=parts.length||8, W=86, H=52, G=13.5, TW=24, TH=7.5, TABS=[6,31,56], TK=1.5;
    var REST=-12, BACK=-24, FWD=19, LIFT=15, STAG=36;
    var X0=-5, X1=W+5, Y0=-9, Y1=(N-1)*G+9, WH=18, WR=6, WT=2.4;

    var C=HL.Cam(45,0.5,1.52);
    HL.fit(C,[[X0,Y0,0],[X1,Y1,-6],[X1,Y0,0],[X0,Y1,0],[X0,Y0,H+TH],[X1,Y0,H+TH+LIFT]],200,136);
    var P=HL.proj(C), front=HL.facing(C);
    var outer=HL.rrect(X0,Y0,X1,Y1,WR,6), inner=HL.rrect(X0+WT,Y0+WT,X1-WT,Y1-WT,WR-WT,6);
    var tPaths=buildTray(P,front,outer,inner,X0,X1,Y1,WH);

    var g=HL.mk("g",{},svg);
    tPaths.far.forEach(function(it){ HL.mk("path",{d:it[0],"class":it[1]},g); });

    function makeShape(t0){
      return HL.fillet([[0,0],[W,0],[W,H],[t0+TW,H],[t0+TW,H+TH],[t0,H+TH],[t0,H],[0,H]],[1,1,3.2,1.8,2.4,2.4,1.8,3.2]);
    }
    function pose(i,t0,shape,th,lift){
      var yb=i*G, s=Math.sin(HL.rad(th)), c=Math.cos(HL.rad(th));
      var w=function(u,v){ return P(u,yb+v*s,v*c+lift); };
      var wb=function(u,v){ return P(u,yb+v*s-TK*c,v*c+TK*s+lift); };
      var dots=[];
      for(var k=0;k<4;k++) dots.push(w(t0+TW/2+(k-1.5)*4.2,H+TH/2));
      return {
        back:HL.poly(shape.map(function(p){ return wb(p[0],p[1]); })),
        face:HL.poly(shape.map(function(p){ return w(p[0],p[1]); })),
        head:HL.seg(w(6,H-11),w(W-6,H-11)),
        rules:[H-18,H-25,H-32].map(function(v){ return HL.seg(w(6,v),w(W-6,v)); }).join(""),
        dots:dots
      };
    }

    var cards=[];
    var data=parts.slice();
    var locked=-1, hover=-1;

    for(var i=0;i<N;i++){
      /* Index 0 is farthest back (Maj. III), index N-1 is nearest front (Prol.) so Prol. leads the eye */
      var pIdx=N-1-i;
      var t0=TABS[pIdx%3], shape=makeShape(t0);
      var grp=HL.mk("g",{},g);
      var back=HL.mk("path",{"class":"lo"},grp);
      var face=HL.mk("path",{"class":"sil"},grp);
      var head=HL.mk("path",{"class":"nf"},grp);
      var rules=HL.mk("path",{"class":"nf lo"},grp);
      var dots=[];
      for(var k=0;k<4;k++) dots.push(HL.mk("circle",{r:1.25,"class":"dot off"},grp));
      cards.push({pIdx:pIdx,t0:t0,shape:shape,back:back,face:face,head:head,rules:rules,dots:dots,a:HL.tween(REST),z:HL.tween(0),lastA:999,lastZ:999});
    }
    tPaths.near.forEach(function(it){ HL.mk("path",{d:it[0],"class":it[1]},g); });

    /* Static hit bands along resting top edges (Rule 01: hit areas never move) */
    var topAt=function(i){ return P(W/2,i*G+H*Math.sin(HL.rad(REST)),H*Math.cos(HL.rad(REST))); };
    var c0=topAt(0), c1=topAt(1), dv=[c1[0]-c0[0],c1[1]-c0[1]];
    var px0=P(0,0,0), px1=P(1,0,0), ex=[px1[0]-px0[0],px1[1]-px0[1]];
    var HALF=W/2+10, det=dv[0]*ex[1]-dv[1]*ex[0];

    function hit(pt){
      var qx=pt[0]-c0[0], qy=pt[1]-c0[1];
      var s=(qx*ex[1]-qy*ex[0])/det, r=(dv[0]*qy-dv[1]*qx)/det;
      if(Math.abs(r)>HALF||s<-0.6||s>N+0.8) return -1;
      return HL.clamp(Math.round(s),0,N-1);
    }

    function activeCard(){ return hover>=0?hover:locked; }

    function syncDots(){
      var act=activeCard();
      /* Rest highlight goes to the most active part when nothing hovered/locked (Rule 04 & 05) */
      var restIdx=N-1;
      for(var j=0;j<cards.length;j++){
        var d0=data[cards[j].pIdx];
        if(d0&&d0.done>0&&d0.done<d0.total){ restIdx=j; break; }
      }
      cards.forEach(function(cd,i){
        var item=data[cd.pIdx]||{done:0,total:0};
        var frac=item.total?item.done/item.total:0;
        var litDots=frac>=0.99?4:frac>=0.65?3:frac>=0.35?2:item.done>0?1:0;
        var isHi=(act>=0)?(i===act):(i===restIdx);
        cd.face.classList.toggle("hi",isHi);
        cd.head.classList.toggle("hi",isHi);
        for(var k=0;k<4;k++){
          var cls="dot off";
          if(k<litDots) cls=isHi?"dot":"dot m";
          cd.dots[k].setAttribute("class",cls);
        }
      });
    }

    function caption(){
      var a=activeCard();
      if(a<0){
        var totD=0, totN=0;
        data.forEach(function(p){ totD+=p.done||0; totN+=p.total||0; });
        return "Whole book · "+totD+" / "+totN+" tracked";
      }
      var item=data[cards[a].pIdx];
      if(!item) return "Whole book";
      return item.short+" · "+item.label+" · "+item.done+"/"+item.total+(locked===a?" (filtered)":"");
    }

    function drawCard(i,th,lift){
      var cd=cards[i];
      if(Math.abs(th-cd.lastA)<0.01&&Math.abs(lift-cd.lastZ)<0.01) return;
      cd.lastA=th; cd.lastZ=lift;
      var q=pose(i,cd.t0,cd.shape,th,lift);
      cd.back.setAttribute("d",q.back);
      cd.face.setAttribute("d",q.face);
      cd.head.setAttribute("d",q.head);
      cd.rules.setAttribute("d",q.rules);
      q.dots.forEach(function(pt,k){ HL.place(cd.dots[k],pt); });
    }

    var B=HL.register(stage,function(_dt,now){
      var moving=false;
      cards.forEach(function(cd,i){
        drawCard(i,HL.tval(cd.a,now),HL.tval(cd.z,now));
        if(!HL.tdone(cd.a,now)||!HL.tdone(cd.z,now)) moving=true;
      });
      return moving;
    });

    function applyPose(prev){
      var a=activeCard();
      var now=performance.now(), from=a>=0?a:(prev>=0?prev:0);
      cards.forEach(function(cd,i){
        var delay=Math.abs(i-from)*STAG;
        var th=a<0?REST:(i<a?BACK:(i>a?FWD:0));
        HL.tset(cd.a,th,now,delay);
        HL.tset(cd.z,i===a?LIFT:0,now,delay);
      });
      syncDots();
      read.textContent=caption();
      B.wake();
    }

    var bag=HL.disposer();
    bag.add(B.unregister);
    bag.add(HL.pointer(stage,{
      move:function(pt){
        var h=hit(pt);
        if(h!==hover){ var prev=activeCard(); hover=h; applyPose(prev); }
      },
      down:function(pt){
        var h=hit(pt);
        if(h<0) return;
        var prev=activeCard();
        locked=(locked===h)?-1:h;
        applyPose(prev);
        if(onSelect){
          var item=locked>=0?data[cards[locked].pIdx]:null;
          onSelect(item?item.name:"*");
        }
      },
      leave:function(){
        if(hover>=0){ var prev=activeCard(); hover=-1; applyPose(prev); }
      }
    }));

    bag.on(stage,"keydown",function(ev){
      if(ev.key==="ArrowRight"||ev.key==="ArrowDown"){
        ev.preventDefault();
        var cur=locked<0?N-1:Math.max(0,locked-1);
        var prev=activeCard(); locked=cur; applyPose(prev);
        if(onSelect) onSelect(data[cards[locked].pIdx].name);
      } else if(ev.key==="ArrowLeft"||ev.key==="ArrowUp"){
        ev.preventDefault();
        var cur2=locked<0?0:Math.min(N-1,locked+1);
        var prev2=activeCard(); locked=cur2; applyPose(prev2);
        if(onSelect) onSelect(data[cards[locked].pIdx].name);
      } else if(ev.key==="Escape"){
        var prev3=activeCard(); locked=-1; hover=-1; applyPose(prev3);
        if(onSelect) onSelect("*");
      }
    });

    /* Initial rest draw */
    cards.forEach(function(cd,i){ drawCard(i,REST,0); });
    syncDots();
    read.textContent=caption();

    return {
      update:function(nextParts,selectedName){
        if(Array.isArray(nextParts)&&nextParts.length===N) data=nextParts.slice();
        var prev=activeCard();
        locked=-1;
        if(selectedName&&selectedName!=="*"){
          for(var i=0;i<cards.length;i++){
            if(data[cards[i].pIdx]&&data[cards[i].pIdx].name===selectedName){ locked=i; break; }
          }
        }
        applyPose(prev);
      },
      destroy:bag.dispose
    };
  }

  /* ---------- 2. Dashboard Codices Cursus (index.html) ---------- */
  function mountDashboardCodices(host, items, onSelect){
    injectCursusHairlineCss();
    host.innerHTML="";
    var wrap=document.createElement("div"); wrap.className="chl-wrap";
    var stage=document.createElement("div"); stage.className="chl-stage"; stage.style.aspectRatio="400/220"; stage.tabIndex=0;
    stage.setAttribute("role","group");
    stage.setAttribute("aria-label","Isometric volumes of Hugon Cursus; hover to inspect progress or click to open a volume");
    var svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 400 220");
    svg.setAttribute("aria-hidden","true");
    stage.appendChild(svg);
    var foot=document.createElement("div"); foot.className="chl-foot";
    var read=document.createElement("span"); read.className="chl-read";
    var hint=document.createElement("span"); hint.className="chl-hint"; hint.textContent="Hover · click to open";
    foot.appendChild(read); foot.appendChild(hint);
    wrap.appendChild(stage); wrap.appendChild(foot); host.appendChild(wrap);

    var vols=items.slice(0,3);
    var N=vols.length;
    var W=82, H=54, G=26, TW=22, TH=7, TK=6.5;
    var REST=-10, BACK=-20, FWD=16, LIFT=15, STAG=48;
    var X0=-6, X1=W+6, Y0=-12, Y1=(N-1)*G+14, WH=16, WR=6, WT=2.4;

    var C=HL.Cam(45,0.5,1.62);
    HL.fit(C,[[X0,Y0,0],[X1,Y1,-6],[X1,Y0,0],[X0,Y1,0],[X0,Y0,H+TH],[X1,Y0,H+TH+LIFT]],200,124);
    var P=HL.proj(C), front=HL.facing(C);
    var outer=HL.rrect(X0,Y0,X1,Y1,WR,6), inner=HL.rrect(X0+WT,Y0+WT,X1-WT,Y1-WT,WR-WT,6);
    var tPaths=buildTray(P,front,outer,inner,X0,X1,Y1,WH);

    var g=HL.mk("g",{},svg);
    tPaths.far.forEach(function(it){ HL.mk("path",{d:it[0],"class":it[1]},g); });

    var tabs=[8,30,52];
    function makeShape(t0){
      return HL.fillet([[0,0],[W,0],[W,H],[t0+TW,H],[t0+TW,H+TH],[t0,H+TH],[t0,H],[0,H]],[1.5,1.5,3.2,1.8,2.4,2.4,1.8,3.2]);
    }
    function pose(i,t0,shape,th,lift){
      var yb=i*G, s=Math.sin(HL.rad(th)), c=Math.cos(HL.rad(th));
      var w=function(u,v){ return P(u,yb+v*s,v*c+lift); };
      var wb=function(u,v){ return P(u,yb+v*s-TK*c,v*c+TK*s+lift); };
      var dots=[];
      for(var k=0;k<3;k++) dots.push(w(t0+TW/2+(k-1)*4.8,H+TH/2));
      return {
        back:HL.poly(shape.map(function(p){ return wb(p[0],p[1]); })),
        face:HL.poly(shape.map(function(p){ return w(p[0],p[1]); })),
        head:HL.seg(w(8,H-12),w(W-8,H-12)),
        rules:[H-20,H-28,H-36].map(function(v){ return HL.seg(w(8,v),w(W-8,v)); }).join(""),
        dots:dots
      };
    }

    var cards=[];
    for(var i=0;i<N;i++){
      /* Index 0 back = III Metaphysica, index 1 mid = II NatPhil, index 2 front = I Logica */
      var vIdx=N-1-i;
      var t0=tabs[vIdx%3], shape=makeShape(t0);
      var grp=HL.mk("g",{},g);
      var back=HL.mk("path",{"class":"lo"},grp);
      var face=HL.mk("path",{"class":"sil"},grp);
      var head=HL.mk("path",{"class":"nf"},grp);
      var rules=HL.mk("path",{"class":"nf lo"},grp);
      var dots=[];
      for(var k=0;k<3;k++) dots.push(HL.mk("circle",{r:1.35,"class":"dot off"},grp));
      cards.push({vIdx:vIdx,t0:t0,shape:shape,back:back,face:face,head:head,rules:rules,dots:dots,a:HL.tween(REST),z:HL.tween(0),lastA:999,lastZ:999});
    }
    tPaths.near.forEach(function(it){ HL.mk("path",{d:it[0],"class":it[1]},g); });

    var topAt=function(i){ return P(W/2,i*G+H*Math.sin(HL.rad(REST)),H*Math.cos(HL.rad(REST))); };
    var c0=topAt(0), c1=topAt(1), dv=[c1[0]-c0[0],c1[1]-c0[1]];
    var px0=P(0,0,0), px1=P(1,0,0), ex=[px1[0]-px0[0],px1[1]-px0[1]];
    var HALF=W/2+12, det=dv[0]*ex[1]-dv[1]*ex[0];

    function hit(pt){
      var qx=pt[0]-c0[0], qy=pt[1]-c0[1];
      var s=(qx*ex[1]-qy*ex[0])/det, r=(dv[0]*qy-dv[1]*qx)/det;
      if(Math.abs(r)>HALF||s<-0.6||s>N+0.6) return -1;
      return HL.clamp(Math.round(s),0,N-1);
    }

    var hover=-1;
    function syncStyles(){
      cards.forEach(function(cd,i){
        var v=vols[cd.vIdx];
        var isHi=hover>=0?(i===hover):(i===N-1);
        cd.face.classList.toggle("hi",isHi);
        cd.head.classList.toggle("hi",isHi);
        /* Roman ordinal encoded as 1, 2, or 3 dots on the tab (Rule 10) */
        for(var k=0;k<3;k++){
          var onDot=k<=cd.vIdx;
          cd.dots[k].setAttribute("class",onDot?(isHi?"dot":"dot m"):"dot off");
        }
      });
    }
    function caption(){
      var idx=hover>=0?hover:(N-1);
      var v=vols[cards[idx].vIdx];
      return v.roman+" · "+v.la+(v.meta?" · "+v.meta:"");
    }
    function drawCard(i,th,lift){
      var cd=cards[i];
      if(Math.abs(th-cd.lastA)<0.01&&Math.abs(lift-cd.lastZ)<0.01) return;
      cd.lastA=th; cd.lastZ=lift;
      var q=pose(i,cd.t0,cd.shape,th,lift);
      cd.back.setAttribute("d",q.back);
      cd.face.setAttribute("d",q.face);
      cd.head.setAttribute("d",q.head);
      cd.rules.setAttribute("d",q.rules);
      q.dots.forEach(function(pt,k){ HL.place(cd.dots[k],pt); });
    }
    var B=HL.register(stage,function(_dt,now){
      var moving=false;
      cards.forEach(function(cd,i){
        drawCard(i,HL.tval(cd.a,now),HL.tval(cd.z,now));
        if(!HL.tdone(cd.a,now)||!HL.tdone(cd.z,now)) moving=true;
      });
      return moving;
    });
    function setHover(h){
      if(h===hover) return;
      var now=performance.now(), from=h>=0?h:(hover>=0?hover:N-1);
      hover=h;
      cards.forEach(function(cd,i){
        var delay=Math.abs(i-from)*STAG;
        var th=h<0?REST:(i<h?BACK:(i>h?FWD:0));
        HL.tset(cd.a,th,now,delay);
        HL.tset(cd.z,i===h?LIFT:0,now,delay);
      });
      syncStyles();
      read.textContent=caption();
      B.wake();
    }
    var bag=HL.disposer();
    bag.add(B.unregister);
    bag.add(HL.pointer(stage,{
      move:function(pt){ setHover(hit(pt)); },
      down:function(pt){
        var h=hit(pt);
        if(h<0) return;
        var v=vols[cards[h].vIdx];
        if(v&&v.ready&&onSelect) onSelect(v.id);
      },
      leave:function(){ setHover(-1); }
    }));

    cards.forEach(function(cd,i){ drawCard(i,REST,0); });
    syncStyles();
    read.textContent=caption();

    return {
      update:function(nextItems){
        if(Array.isArray(nextItems)&&nextItems.length) vols=nextItems.slice(0,3);
        syncStyles();
        read.textContent=caption();
      },
      destroy:bag.dispose
    };
  }

  window.__CURSUS_HAIRLINE={
    mountLogicRiffle:mountLogicRiffle,
    mountDashboardCodices:mountDashboardCodices
  };
})();
