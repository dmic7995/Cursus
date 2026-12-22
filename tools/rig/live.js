/* What moves or depends on progress. Copied into assets/coring-rig.js by tools/rig/build.mjs, after
   CSS, GEO and ART. mount(host, o) draws one rig:
     o.index    data/mensura/index.json
     o.model    window.__MENSURA_MODEL (assets/mensura-model.js), which Mensura uses too
     o.open     function(volume, entry): called to open an entry in its tracker (optional)
     o.list     false leaves out the list of tracts, for a page that has one already
   and returns { refresh, destroy, state }. It reads the trackers' records and writes only its own small
   note of what was shown last ("cursus-rig-v1"), so that it moves only by what is new. */
var KEY = "cursus-rig-v1", NAMES = { logic: "Logica", natural: "Philosophia Naturalis" }, CLS = ["", "prog", "skip", "read"];

function mount(host, o) {
  var doc = host.ownerDocument, win = doc.defaultView, M = o.model, NS = "http://www.w3.org/2000/svg", raf = 0, io = null, dead = false, sel = null;
  if (!doc.getElementById("rig-css")) { var st = doc.createElement("style"); st.id = "rig-css"; st.textContent = CSS; doc.head.appendChild(st); }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function f(n) { return Math.round(n * 100) / 100; }
  function iso(x, y, z) { return [GEO.o[0] + x * GEO.ax[0] + y * GEO.ay[0], GEO.o[1] + x * GEO.ax[1] + y * GEO.ay[1] + z * GEO.az]; }
  function p2(x, y, z) { var q = iso(x, y, z); return f(q[0]) + " " + f(q[1]); }
  function reduced() { var m = doc.documentElement.getAttribute("data-motion"); return m === "reduced" || (m !== "full" && win.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function per(x) { return x < 10 ? (Math.round(x * 10) / 10).toString() : String(Math.round(x)); }

  /* ---------- the frame ---------- */
  var wrap = el("div", "rig-wrap"), rig = el("section", "rig"); rig.setAttribute("aria-label", "Two wells: progress in both volumes"); wrap.appendChild(rig);
  var top = el("div", "rig-top"); top.appendChild(el("span", "", "Fig 2")); top.appendChild(el("b", "", "Two wells")); rig.appendChild(top);
  var body = el("div", "rig-body" + (o.list === false ? "" : " has-list")), fig = el("div", "rig-fig"); rig.appendChild(body); body.appendChild(fig);
  var svg = doc.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 " + GEO.W + " " + GEO.H); svg.setAttribute("role", "img"); svg.setAttribute("tabindex", "0");
  svg.innerHTML = ART + '<defs>' + ["read", "prog"].map(function (n) { return '<linearGradient id="rig-g-' + n + '"><stop class="s-b0" offset="0"/><stop class="s-b0" offset=".2"/><stop class="s-b1" offset=".2"/><stop class="s-b1" offset=".58"/><stop class="s-b2" offset=".58"/><stop class="s-b2" offset=".8"/><stop class="s-b1" offset=".8"/></linearGradient>'; }).join("") + '</defs>';
  fig.appendChild(svg);
  var side = null, foot = el("div", "rig-foot"), hint = el("span", "", win.matchMedia("(pointer:coarse)").matches ? "Tap a layer to read it" : "Point at a layer, or use the arrow keys"), read = el("span", "rig-read"), go = el("button", "rig-go", "Open");
  go.type = "button"; go.hidden = true; read.setAttribute("aria-live", "polite"); foot.appendChild(hint); foot.appendChild(read); foot.appendChild(go); rig.appendChild(foot);
  if (o.list !== false) { side = el("div", "rig-side"); body.appendChild(side); }
  var live = {}; svg.querySelectorAll("[data-live]").forEach(function (g) { live[g.getAttribute("data-live")] = g; });

  /* ---------- the state: everything shown comes from here ---------- */
  function compute() {
    var today = M.dayOf(Date.now()), vs = ["logic", "natural"].map(function (id, s) {
      var vol = o.index.volumes.filter(function (v) { return v.id === id; })[0], rec = M.record(id, o.seeds && o.seeds[id]).r, an = M.analyse(vol, rec, today), col = M.column(vol, rec), at = 0, cells = [], deep = 0;
      col.forEach(function (p, i) {
        var n = GEO.n[s][i] || p.s.length;
        p.top = at; p.n = n;
        p.s.forEach(function (c, j) { var z0 = at + j / p.s.length * n, z1 = at + (j + 1) / p.s.length * n, l = cells[cells.length - 1]; if (c) deep = z1; if (!c) return; if (l && l.c === c && l.p === i && Math.abs(l.b - z0) < 1e-6) l.b = z1; else cells.push({ c: c, a: z0, b: z1, p: i }); });
        at += n;
      });
      return { id: id, an: an, col: col, cells: cells, deep: deep, end: at, rate: an.fc ? an.fc.avg.rate : 0, slow: an.fc ? an.fc.slow.rate : 0, fast: an.fc ? an.fc.fast.rate : 0 };
    });
    var top = Math.max(vs[0].fast, vs[1].fast, vs[0].rate, vs[1].rate, 1), max = [10, 20, 40, 60, 80, 100, 200, 400, 800].filter(function (x) { return x >= top; })[0] || Math.ceil(top / 100) * 100;
    return { v: vs, max: max };
  }

  /* ---------- drawing ---------- */
  function piece(cx, y0, y1, r, cls) {        // an upright cylinder on the screen: body, then its top
    var rx = f(r * GEO.s), ry = f(r * GEO.s * GEO.e), a = f(cx - r * GEO.s), b = f(cx + r * GEO.s); y0 = f(y0); y1 = f(y1);
    return '<g class="' + cls + '"><path class="c-b" d="M' + a + " " + y0 + "V" + y1 + "A" + rx + " " + ry + " 0 0 0 " + b + " " + y1 + "V" + y0 + "A" + rx + " " + ry + " 0 0 0 " + a + " " + y0 + 'Z"/><ellipse class="c-t" cx="' + f(cx) + '" cy="' + y0 + '" rx="' + rx + '" ry="' + ry + '"/></g>';
  }
  /* The core stands in its barrel, both cut in half towards the reader: outer barrel, inner barrel, core, and
     the core head in section at the bottom. GEO.core holds the true sizes in inches; the core is widened, and
     everything round it keeps its true proportion to it. */
  function core(s, v) {
    var c = iso(GEO.well[s], GEO.cy, 0), Y = function (n) { return c[1] - n * GEO.u * GEO.az; }, K = GEO.core, q = GEO.cr * GEO.s / (K.dia / 2), e = GEO.e, out = [], id = "rig-clip" + s, x = c[0], y0 = c[1], ye = Y(v.end);
    var R = K.barrelOd / 2 * q, Ri = K.outerId / 2 * q, a = K.innerOd / 2 * q, b = K.innerId / 2 * q, rb = K.bitOd / 2 * q, rc = GEO.cr * GEO.s;
    function strip(cls, x0, x1) { return '<path class="' + cls + '" d="M' + f(x + x0) + " " + f(y0) + "V" + f(ye) + "H" + f(x + x1) + "V" + f(y0) + 'Z"/>'; }
    /* two clips that end with the bit: the barrel stops inside the core head, the core at its cutting face */
    out.push('<defs>' + [["b", -2 * q], ["c", rc * e]].map(function (m) { return '<clipPath id="' + id + m[0] + '"><rect data-clip="' + f(m[1]) + '" x="' + f(x - rb - 4) + '" y="' + f(y0 - 12) + '" width="' + f(2 * rb + 8) + '" height="0"/></clipPath>'; }).join("") + '</defs>');
    out.push('<path class="c-plan" d="M' + f(x) + " " + f(Y(v.deep) + 5) + "V" + f(Math.max(Y(v.deep) + 5, ye - 3)) + '"/>');
    out.push('<ellipse class="c-end" cx="' + f(x) + '" cy="' + f(ye) + '" rx="' + f(rb) + '" ry="' + f(rb * e) + '"/>');
    out.push('<g clip-path="url(#' + id + 'b)">' + strip("c-in", -Ri, Ri) + strip("c-tube", -a, -b) + strip("c-tube", b, a) + strip("c-in2", -b, b) + strip("c-wall", -R, -Ri) + strip("c-wall", Ri, R) + '</g><g clip-path="url(#' + id + 'c)">');
    for (var i = v.cells.length - 1; i >= 0; i--) {
      var l = v.cells[i], w = l.c === 2 ? GEO.cr * 0.8 : GEO.cr; out.push(piece(x, Y(l.a), Y(l.b), w, "c-" + CLS[l.c]));
      /* a recovered core is lined down its length: with its top upward, black on the left and red on the right */
      if (l.c === 3) [["c-blk", -0.3], ["c-red", 0.02]].forEach(function (m) { var dx = m[1] * rc, dy = Math.sqrt(1 - m[1] * m[1]) * rc * e; out.push('<path class="' + m[0] + '" d="M' + f(x + dx) + " " + f(Y(l.a) + dy) + "V" + f(Y(l.b) + dy) + '"/>'); });
    }
    out.push("</g>");
    var h = K.crown * q, hs = h + 5 * q, n = [], j; for (j = 0; j <= 10; j++) { var t = Math.PI * j / 10; n.push([rc + 0.3 + (rb - rc - 0.3) * (1 - Math.cos(t)) / 2, -1.1 * q * (1 - Math.sin(t))]); }
    var side = [[rc + 0.3, -h + 0.3 * q]].concat(n, [[rb, -h + 0.6 * q], [R, -h], [R, -hs], [Ri, -hs], [Ri, -h + 0.3 * q]]), nose = n.slice(1, 10);
    function path(g, pts, m) { return "M" + pts.map(function (p) { return f(m * p[0]) + " " + f(p[1]); }).join("L") + (g ? "Z" : ""); }
    var bit = ""; [-1, 1].forEach(function (m) {
      bit += '<path class="c-catch" d="' + path(1, [[rc + 0.4, -h], [a, -h], [a, -hs], [b, -hs]], m) + '"/><path class="c-bit" d="' + path(1, side, m) + '"/><path class="c-hatch" d="' + path(1, side, m) + '"/><path class="c-nose" d="' + path(0, nose, m) + '"/>';
    });
    out.push('<g data-bit>' + bit + "</g>");
    live["core" + s].innerHTML = out.join("");
  }
  function dialPt(s, a, r) { return p2(GEO.dial[s] + r * Math.sin(a), GEO.face + 3, GEO.dz + r * Math.cos(a)); }
  function ang(rate, max) { return (-135 + 270 * Math.min(1, rate / max)) * Math.PI / 180; }
  function gauges(state, at) {
    var out = [];
    state.v.forEach(function (v, s) {
      if (v.fast > 0) { var a0 = ang(v.slow, state.max), a1 = ang(v.fast, state.max), d = "M", n = 24; for (var i = 0; i <= n; i++) d += (i ? "L" : "") + dialPt(s, a0 + (a1 - a0) * i / n, GEO.dr - 6.4); out.push('<path class="g-band" d="' + d + '"/>'); }
      var a = ang(at[s].rate, state.max), h = iso(GEO.dial[s], GEO.face + 3, GEO.dz);
      out.push('<path class="g-need" d="M' + dialPt(s, a + Math.PI, 3.4) + "L" + dialPt(s, a, GEO.dr - 4.2) + '"/><circle class="g-hub" cx="' + f(h[0]) + '" cy="' + f(h[1]) + '" r="2.2"/>');
      ("00" + Math.round(at[s].covered)).slice(-3).split("").forEach(function (c, i) {
        out.push('<text class="g-dig" transform="matrix(' + [GEO.ax[0], GEO.ax[1], 0, -GEO.az].join(" ") + " " + p2(GEO.dial[s] + (i - 1) * 8.4, GEO.face + 0.05, 14.4) + ')">' + c + "</text>");
      });
    });
    live.gauges.innerHTML = out.join("");
  }
  function place(state, at) {                 // the parts that travel: bit, clip, needle, counter
    state.v.forEach(function (v, s) {
      var c = iso(GEO.well[s], GEO.cy, 0), y = c[1] - at[s].deep * GEO.u * GEO.az, g = live["core" + s];
      g.querySelector("[data-bit]").setAttribute("transform", "translate(" + f(c[0]) + " " + f(y) + ")");
      g.querySelectorAll("[data-clip]").forEach(function (q) { q.setAttribute("height", Math.max(0, f(y - c[1] + 12 + Number(q.getAttribute("data-clip"))))); });
    });
    gauges(state, at);
  }

  /* ---------- words ---------- */
  function pace(v) { return v.an.fc ? "about " + per(v.rate) + " a week; its slowest and fastest stretches of " + v.an.fc.k + " weeks, " + per(v.slow) + " and " + per(v.fast) : "no weekly pace yet"; }
  function words(state) {
    svg.setAttribute("aria-label", "Two wells cut through the two volumes, one layer for each tract, at one scale. " + state.v.map(function (v) { return NAMES[v.id] + ": " + v.an.covered + " of " + v.an.total + " entries covered, " + v.an.skip + " of them skipped in class, " + pace(v); }).join(". ") + ". Use the arrow keys to read the tracts.");
    var key = '<ul class="rig-key"><li><i class="k-read"></i>read</li><li><i class="k-skip"></i>skipped in class</li>' + (state.v.some(function (v) { return v.an.prog; }) ? '<li><i class="k-prog"></i>in progress</li>' : "") + '<li><i class="k-none"></i>not started</li></ul>';
    if (!side) { var kk = rig.querySelector(".rig-keyrow") || rig.insertBefore(el("div", "rig-keyrow"), foot); kk.innerHTML = key; return; }
    var was2 = [].map.call(side.querySelectorAll("details"), function (d) { return d.open; });
    side.textContent = "";
    var holder = el("div"), list = el("details"); list.appendChild(el("summary", "", "The tracts, layer by layer"));
    var note = el("p", "rig-note", "Each layer is a tract, as thick as its number of entries. Both wells share one scale, and a long mark on it is 100 entries. The dials run from 0 to " + state.max + " entries a week, with the red arc from the slowest to the fastest stretch. A filled row in a core box is a tenth of the volume.");
    var src = el("details", "rig-src"), sl = el("ul", "rig-srcs"); src.appendChild(el("summary", "", "The rigs, and where their sizes come from"));
    var g0 = GEO.rigs[0], g1 = GEO.rigs[1];
    ["Each rig is drawn to scale, one foot to a unit. Logica follows " + g0.after + ": a " + g0.f + " ft substructure, and a kelly to turn the string. Philosophia Naturalis follows " + g1.after + ": a " + g1.f + " ft substructure and a top drive. Their masts stood " + g0.mast + " and " + g1.mast + " ft high. No widths are given for them, so the derricks are the nearest standard sizes, " + g0.a + " and " + g1.a + " ft on a " + g1.b + " ft base.",
      "The core and its barrel are drawn about " + GEO.wide + " times too wide, but in true proportion to each other. The gauge board and core boxes are not to scale. A corner of each floor is cut away to show the blowout preventers.",
      "Of " + GEO.known[1] + " measurements, " + GEO.known[0] + " come from the pages below. The others, such as the drawworks, the pits and the doghouse, were judged from pictures. The preventers, top drive, shakers and pumps are drawn from SLB, Nabors and Weatherford sheets for equipment of the same rating or duty, since the rigs carried other makes."].forEach(function (x) { src.appendChild(el("p", "rig-note", x)); }); GEO.src.forEach(function (x) { var li = el("li"); li.appendChild(el("b", "", x[0])); li.appendChild(doc.createTextNode(": " + x[1])); sl.appendChild(li); }); src.appendChild(sl);
    var bh = el("h4", "", "Beside real rigs and cores"), bl = el("ul", "rig-srcs"); GEO.beside.forEach(function (x) { var li = el("li", "", x[0] + " "); li.appendChild(el("cite", "", x[1] + ".")); bl.appendChild(li); }); src.appendChild(bh); src.appendChild(bl);
    state.v.forEach(function (v, s) {
      var b = el("div", "rig-vol"), h = el("h3", "", NAMES[v.id]), n = el("p", "rig-num"); h.lang = "la";
      n.appendChild(el("b", "", v.an.covered + " of " + v.an.total)); n.appendChild(doc.createTextNode(" entries covered, " + v.an.skip + " of them skipped. ")); n.appendChild(el("b", "", v.an.fc ? per(v.rate) + " a week" : "No pace yet")); if (v.an.fc) n.appendChild(doc.createTextNode(" on average, " + per(v.slow) + " to " + per(v.fast) + " over " + v.an.fc.k + " weeks."));
      b.appendChild(h); b.appendChild(n); holder.appendChild(b);
      var lh = el("h3", "", NAMES[v.id]), ul = el("ul", "rig-list"); lh.lang = "la"; ul.setAttribute("aria-label", NAMES[v.id] + ", tracts");
      v.an.parts.forEach(function (p, i) { var li = el("li"), bt = el("button"); bt.type = "button"; bt.setAttribute("data-t", s + ":" + i); bt.appendChild(el("span", "", p.t)); bt.appendChild(el("span", "", p.read + p.skip + " / " + p.n)); li.appendChild(bt); ul.appendChild(li); });
      list.appendChild(lh); list.appendChild(ul);
    });
    var kd = el("div"); kd.innerHTML = key; side.appendChild(holder); side.appendChild(kd); side.appendChild(note); side.appendChild(list); side.appendChild(src); list.open = !!was2[0]; src.open = !!was2[1];
  }
  var state = null, order = [];
  function pick(id, quiet) {
    if (id === sel) return; sel = id;
    rig.querySelectorAll(".on").forEach(function (e) { e.classList.remove("on"); });
    if (!id) { read.textContent = ""; go.hidden = true; return; }
    svg.querySelectorAll('[data-p="' + id + '"]').forEach(function (e) { e.classList.add("on"); });
    var b = side && side.querySelector('[data-t="' + id + '"]'); if (b) b.classList.add("on");
    var a = id.split(":"), v = state.v[a[0]], p = v.an.parts[a[1]], left = p.n - p.read - p.skip;
    read.textContent = p.t + ": " + (p.read + p.skip) + " of " + p.n + " covered" + (p.skip ? ", " + p.skip + " skipped" : "") + (left ? ", " + left + " to go" : "");
    go.hidden = !o.open;
    go.textContent = left ? "Open the next one" : "Open"; go.setAttribute("aria-label", (left ? "Open the next entry not covered in " : "Open ") + p.t);
  }
  function next(id) {                         // the first entry of the tract still to cover, else the first skipped, else the first
    var a = id.split(":"), c = state.v[a[0]].col[a[1]], i = c.s.findIndex(function (x) { return x < 2; }); if (i < 0) i = c.s.indexOf(2); return [state.v[a[0]].id, c.ids[Math.max(0, i)]];
  }
  function hit(e) { var g = e.target.closest && e.target.closest("[data-p]"); return g && g.getAttribute("data-p"); }
  svg.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch") { var h = hit(e); if (h) pick(h); } });
  svg.addEventListener("click", function (e) { var h = hit(e); if (h) pick(h); });
  svg.addEventListener("keydown", function (e) {
    var i = order.indexOf(sel), d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: -99, End: 99 }[e.key];
    if (d) { e.preventDefault(); pick(order[Math.max(0, Math.min(order.length - 1, i < 0 ? (d === 99 || d === -1 ? order.length - 1 : 0) : i + d))]); }
    else if (e.key === "Enter" && sel && o.open) { e.preventDefault(); o.open.apply(null, next(sel)); }
    else if (e.key === "Escape") pick(null);
  });
  rig.addEventListener("click", function (e) { var b = e.target.closest("[data-t]"); if (b) pick(b.getAttribute("data-t")); });
  go.addEventListener("click", function () { if (sel && o.open) o.open.apply(null, next(sel)); });
  if (side) { side.addEventListener("pointerover", function (e) { if (e.pointerType === "touch") return; var b = e.target.closest("[data-t]"); if (b) pick(b.getAttribute("data-t")); }); side.addEventListener("focusin", function (e) { var b = e.target.closest("[data-t]"); if (b) pick(b.getAttribute("data-t")); }); }

  /* ---------- showing: still, except for what is new since it was last seen ---------- */
  function load() { try { return JSON.parse(win.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(n) { try { win.localStorage.setItem(KEY, JSON.stringify(n)); } catch (e) {} }
  function show() {
    if (dead) return; state = compute(); order = [];
    var keep = sel; sel = null;
    state.v.forEach(function (v, s) {
      core(s, v); v.an.parts.forEach(function (p, i) { order.push(s + ":" + i); });
      live["box" + s].innerHTML = GEO.box[s].slice(0, Math.floor(v.an.total ? v.an.covered / v.an.total * 10 + 1e-9 : 0)).join("");
    });
    words(state); if (keep && order.indexOf(keep) >= 0) pick(keep);
    var to = state.v.map(function (v) { return { deep: v.deep, covered: v.an.covered, rate: v.rate }; }), was = load(), from = state.v.map(function (v, s) { var w = was[v.id]; return w && isFinite(w.deep) && isFinite(w.covered) && isFinite(w.rate) ? w : to[s]; });
    var note = {}; state.v.forEach(function (v, s) { note[v.id] = to[s]; });
    if (raf) { win.cancelAnimationFrame(raf); raf = 0; } if (io) { io.disconnect(); io = null; }
    var moved = to.some(function (t, s) { return Math.abs(t.deep - from[s].deep) > 0.5 || t.covered !== from[s].covered; });
    if (!moved || reduced() || !win.IntersectionObserver) { place(state, to); save(note); return; }
    place(state, from);
    io = new win.IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return; io.disconnect(); io = null; save(note);
      var t0 = 0, D = 1100; (function step(t) {
        if (dead) return; if (!t0) t0 = t; var k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
        place(state, to.map(function (b, s) { var a = from[s]; return { deep: a.deep + (b.deep - a.deep) * e, covered: a.covered + (b.covered - a.covered) * e, rate: a.rate + (b.rate - a.rate) * e }; }));
        raf = k < 1 ? win.requestAnimationFrame(step) : 0;
      })(win.performance.now());
    }, { threshold: 0.5 });
    io.observe(svg);
  }
  /* a tracker saved: redraw soon if the rig is on screen, else when it next is */
  var stale = false, timer = 0, seen = null;
  function visible() { return wrap.getClientRects().length > 0; }
  function onStore(e) {
    if (e.key !== M.KEYS.logic && e.key !== M.KEYS.natural) return;
    stale = true; win.clearTimeout(timer); timer = win.setTimeout(function () { if (visible()) { stale = false; show(); } }, 500);
  }
  win.addEventListener("storage", onStore);
  host.textContent = ""; host.appendChild(wrap);
  if (win.IntersectionObserver) { seen = new win.IntersectionObserver(function (es) { if (stale && es.some(function (e) { return e.isIntersecting; })) { stale = false; show(); } }); seen.observe(wrap); }
  show();
  return { refresh: show, state: function () { return state; }, destroy: function () { dead = true; if (raf) win.cancelAnimationFrame(raf); if (io) io.disconnect(); if (seen) seen.disconnect(); win.clearTimeout(timer); win.removeEventListener("storage", onStore); host.textContent = ""; } };
}
window.__CURSUS_RIG = { mount: mount };
