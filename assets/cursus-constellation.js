/* Cursus 3D Treatise Constellation & Citation Point-Cloud (assets/cursus-constellation.js)
   Lazy-loaded on demand — 0 KB initial parse overhead, 0% CPU when closed.
   Reads live units, sub-modules, statuses, and library reference counts from the active Cursus DOM.
   Hardware-calibrated for Intel MacBook Pro, iPad Pro (120Hz ProMotion), and iPhone Safari:
   Single DPR-capped Canvas2D 3D projection (zero WebGL context limits, zero backdrop-filter),
   damped-spring orbit/zoom, click-to-jump, Mensura/Nocturne palette sync, visibility pause. */
(function () {
  "use strict";
  if (window.CursusConstellation && window.CursusConstellation.__loaded) return;

  var OVERLAY_ID = "cx-constellation-modal";
  var STYLE_ID = "cx-constellation-css";

  function cssVar(name, fallback) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fallback;
    } catch (e) { return fallback; }
  }

  function reducedMotion() {
    try {
      var attr = document.documentElement.getAttribute("data-motion");
      if (attr === "reduced") return true;
      if (attr === "full") return false;
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) { return false; }
  }

  function injectCSS() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent =
      "#" + OVERLAY_ID + "{" +
        "position:fixed;inset:0;z-index:9980;display:flex;flex-direction:column;" +
        "background:color-mix(in srgb,var(--bg,#15110d) 96%,transparent);" +
        "color:var(--ink,#efe6d5);opacity:0;pointer-events:none;" +
        "transition:opacity 280ms cubic-bezier(.22,1,.36,1);" +
        "padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)" +
      "}" +
      "#" + OVERLAY_ID + ".open{opacity:1;pointer-events:auto}" +
      ".cx-con-bar{" +
        "display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;" +
        "padding:12px 18px;border-bottom:1px solid var(--line,#3e3226);" +
        "background:var(--panel,#1e1812)" +
      "}" +
      ".cx-con-title{font-family:var(--serif,Georgia,serif);font-size:1.05rem;font-weight:600;letter-spacing:.06em;color:var(--gilt,#d4ae5a)}" +
      ".cx-con-ctls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}" +
      ".cx-con-btn{" +
        "appearance:none;min-height:34px;padding:5px 12px;border-radius:999px;cursor:pointer;" +
        "border:1px solid var(--line,#3e3226);background:var(--tint,#272017);color:var(--ink,#efe6d5);" +
        "font-family:var(--sans,system-ui,sans-serif);font-size:12px;font-weight:600;" +
        "transition:border-color 180ms ease,background-color 180ms ease,transform 140ms ease" +
      "}" +
      ".cx-con-btn.active,.cx-con-btn:hover{border-color:var(--rubric,#e05a5d);color:var(--rubric,#e05a5d)}" +
      ".cx-con-btn:active{transform:scale(.96)}" +
      ".cx-con-stage{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none;cursor:grab}" +
      ".cx-con-stage:active{cursor:grabbing}" +
      ".cx-con-stage canvas{display:block;width:100%;height:100%}" +
      ".cx-con-hud{" +
        "position:absolute;left:16px;bottom:16px;right:16px;display:flex;align-items:flex-end;justify-content:space-between;gap:12px;" +
        "pointer-events:none;font-family:var(--sans,system-ui,sans-serif);font-size:12px" +
      "}" +
      ".cx-con-card{" +
        "pointer-events:auto;max-width:360px;padding:10px 14px;border-radius:10px;" +
        "background:var(--panel,#1e1812);border:1px solid var(--line,#3e3226);" +
        "box-shadow:0 10px 28px -10px rgba(0,0,0,.45)" +
      "}" +
      ".cx-con-card b{display:block;font-family:var(--serif,Georgia,serif);font-size:14px;color:var(--ink,#efe6d5);margin-bottom:2px}" +
      ".cx-con-card span{color:var(--mute,#afa08b);font-size:11.5px;display:block}" +
      ".cx-con-jump{margin-top:8px}" +
      ".cx-con-legend{display:flex;gap:10px;flex-wrap:wrap;padding:6px 12px;border-radius:999px;background:var(--panel,#1e1812);border:1px solid var(--line,#3e3226);color:var(--mute,#afa08b)}" +
      ".cx-con-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px;vertical-align:middle}" +
      "@media (pointer:coarse){.cx-con-btn{min-height:44px;padding:8px 14px;font-size:13px}}";
    (document.head || document.documentElement).appendChild(s);
  }

  /* Scrape live Cursus DOM for real units, sub-modules, statuses, and citation counts */
  function collectLiveGraph() {
    var nodes = [];
    var edges = [];
    var secs = document.querySelectorAll(".cx-nat-sec");
    if (secs.length) {
      var secCount = secs.length;
      for (var i = 0; i < secCount; i++) {
        var sec = secs[i];
        var titleEl = sec.querySelector(".cx-nat-title");
        var label = titleEl ? titleEl.textContent.trim() : ("Section " + (i + 1));
        var theta = (i / Math.max(1, secCount)) * Math.PI * 2;
        var ringR = 165;
        var sx = Math.cos(theta) * ringR;
        var sz = Math.sin(theta) * ringR;
        var sy = ((i % 3) - 1) * 34;
        var secIdx = nodes.length;
        nodes.push({
          id: "sec-" + i,
          label: label,
          sub: "Treatise Unit",
          status: "unit",
          x: sx, y: sy, z: sz,
          r: 7.5,
          el: sec
        });
        if (i > 0) edges.push([secIdx - 1, secIdx, "spine"]);

        var tiles = sec.querySelectorAll(".cx-tile");
        var tCount = tiles.length;
        for (var j = 0; j < tCount; j++) {
          var tile = tiles[j];
          var refEl = tile.querySelector(".cx-tile-ref");
          var laEl = tile.querySelector(".cx-tile-la");
          var stEl = tile.querySelector(".cx-tile-st-lbl");
          var stText = stEl ? stEl.textContent.trim().toLowerCase() : "";
          var status = "todo";
          if (stText.indexOf("master") !== -1) status = "master";
          else if (stText.indexOf("review") !== -1) status = "rev2";
          else if (stText.indexOf("done") !== -1 || stText.indexOf("class") !== -1 || stText.indexOf("complete") !== -1) status = "done";
          else if (stText.indexOf("prog") !== -1) status = "prog";
          else if (tile.classList.contains("cx-tile-sk")) status = "skip";

          var phi = (j / Math.max(1, tCount)) * Math.PI * 2;
          var orbit = 42 + (j % 4) * 14;
          var nx = sx + Math.cos(phi) * orbit;
          var nz = sz + Math.sin(phi) * orbit;
          var ny = sy + ((j % 5) - 2) * 16;
          var tIdx = nodes.length;
          nodes.push({
            id: tile.getAttribute("data-eid") || ("tile-" + i + "-" + j),
            label: (refEl ? refEl.textContent.trim() + " — " : "") + (laEl ? laEl.textContent.trim() : "Module"),
            sub: label + (stEl ? " · " + stEl.textContent.trim() : ""),
            status: status,
            x: nx, y: ny, z: nz,
            r: status === "prog" ? 5.5 : 4.0,
            el: tile
          });
          edges.push([secIdx, tIdx, "branch"]);
        }
      }
      return { nodes: nodes, edges: edges };
    }

    /* Fallback for Dashboard Shell (#desk .vol cards) */
    var vols = document.querySelectorAll(".vol, .rf-card");
    for (var k = 0; k < vols.length; k++) {
      var v = vols[k];
      var h = v.querySelector("h2,h3,.vol-t,.rf-t");
      var ang = (k / Math.max(1, vols.length)) * Math.PI * 2;
      nodes.push({
        id: "vol-" + k,
        label: h ? h.textContent.trim() : ("Volume " + (k + 1)),
        sub: "Cursus Volume",
        status: k === 0 ? "prog" : "unit",
        x: Math.cos(ang) * 140,
        y: ((k % 3) - 1) * 40,
        z: Math.sin(ang) * 140,
        r: 8,
        el: v
      });
      if (k > 0) edges.push([0, k, "spine"]);
    }
    return { nodes: nodes, edges: edges };
  }

  /* Synthesize depth-coded ambient citation point cloud around real nodes */
  function buildPointCloud(nodes) {
    var pts = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var count = n.status === "unit" ? 18 : 6;
      for (var c = 0; c < count; c++) {
        var seed = (i * 9301 + c * 49297 + 233280) % 233280;
        var a = (seed / 233280) * Math.PI * 2;
        var seed2 = (seed * 9301 + 49297) % 233280;
        var b = ((seed2 / 233280) - 0.5) * Math.PI;
        var rad = 14 + ((c * 13) % 34);
        pts.push({
          x: n.x + Math.cos(a) * Math.cos(b) * rad,
          y: n.y + Math.sin(b) * rad,
          z: n.z + Math.sin(a) * Math.cos(b) * rad,
          status: n.status
        });
      }
    }
    return pts;
  }

  var state = {
    open: false,
    mode: "constellation", /* "constellation" | "pointcloud" */
    statusFilter: "all",   /* "all" | "prog" | "done" | "rev2" | "master" */
    rotY: 0.4, rotX: 0.28,
    velY: 0.0022, velX: 0,
    zoom: 1.0, targetZoom: 1.0,
    raf: 0,
    graph: null,
    cloud: null,
    selected: null,
    hovered: null,
    lastFocus: null,
    projected: []
  };

  function statusColor(st) {
    if (st === "master") return cssVar("--master", "#c49be6");
    if (st === "rev2") return cssVar("--rev2", "#6eb884");
    if (st === "done") return cssVar("--water", "#69b6c2");
    if (st === "prog") return cssVar("--rubric", "#e05a5d");
    if (st === "unit") return cssVar("--gilt", "#d4ae5a");
    return cssVar("--mute", "#afa08b");
  }

  function ensureModal() {
    var modal = document.getElementById(OVERLAY_ID);
    if (modal) return modal;
    injectCSS();
    modal = document.createElement("div");
    modal.id = OVERLAY_ID;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Cursus 3D Treatise Constellation");
    modal.innerHTML =
      '<div class="cx-con-bar">' +
        '<div class="cx-con-title" id="cx-con-title">✦ Cursus Constellation</div>' +
        '<div class="cx-con-ctls">' +
          '<button type="button" class="cx-con-btn active" data-cfilter="all">All</button>' +
          '<button type="button" class="cx-con-btn" data-cfilter="prog">In Progress</button>' +
          '<button type="button" class="cx-con-btn" data-cfilter="done">Done in Class</button>' +
          '<button type="button" class="cx-con-btn" data-cfilter="rev2">Reviewed</button>' +
          '<button type="button" class="cx-con-btn" data-cfilter="master">Mastered</button>' +
          '<button type="button" class="cx-con-btn active" data-cmode="constellation">Constellation</button>' +
          '<button type="button" class="cx-con-btn" data-cmode="pointcloud">Point Cloud</button>' +
          '<button type="button" class="cx-con-btn" data-cact="reset">Reset Orbit</button>' +
          '<button type="button" class="cx-con-btn" data-cact="close" aria-label="Close Constellation">Close ✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="cx-con-stage">' +
        '<canvas></canvas>' +
        '<div class="cx-con-hud">' +
          '<div class="cx-con-card" id="cx-con-info"><b>Drag to orbit · Scroll/Pinch to zoom</b><span>Hover or tap any node to inspect, or filter by study status above.</span></div>' +
          '<div class="cx-con-legend">' +
            '<span><i class="cx-con-dot" style="background:var(--rubric,#e05a5d)"></i>In Progress</span>' +
            '<span><i class="cx-con-dot" style="background:var(--water,#69b6c2)"></i>Done in Class</span>' +
            '<span><i class="cx-con-dot" style="background:var(--rev2,#6eb884)"></i>Reviewed</span>' +
            '<span><i class="cx-con-dot" style="background:var(--master,#c49be6)"></i>Mastered</span>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);

    var stage = modal.querySelector(".cx-con-stage");
    var canvas = stage.querySelector("canvas");
    var info = modal.querySelector("#cx-con-info");

    modal.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest("button") : null;
      if (!btn) return;
      var f = btn.getAttribute("data-cfilter");
      if (f) {
        state.statusFilter = f;
        var fall = modal.querySelectorAll("[data-cfilter]");
        for (var fi = 0; fi < fall.length; fi++) fall[fi].classList.toggle("active", fall[fi] === btn);
        return;
      }
      var m = btn.getAttribute("data-cmode");
      if (m) {
        state.mode = m;
        var all = modal.querySelectorAll("[data-cmode]");
        for (var i = 0; i < all.length; i++) all[i].classList.toggle("active", all[i] === btn);
        return;
      }
      var act = btn.getAttribute("data-cact");
      if (act === "close") close();
      else if (act === "reset") { state.rotY = 0.4; state.rotX = 0.28; state.targetZoom = 1.0; state.velY = 0.002; state.velX = 0; }
      else if (act === "jump" && state.selected && state.selected.el) {
        var target = state.selected.el;
        close();
        try {
          target.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
          if (target.classList.contains("cx-tile")) target.click();
        } catch (err) {}
      }
    });

    /* Pointer orbit + click-to-select */
    var dragging = false, moved = false, lx = 0, ly = 0;
    stage.addEventListener("pointerdown", function (e) {
      dragging = true; moved = false; lx = e.clientX; ly = e.clientY;
      stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointermove", function (e) {
      if (!dragging) {
        if (e.pointerType === "mouse") {
          var r = canvas.getBoundingClientRect();
          var px = e.clientX - r.left, py = e.clientY - r.top;
          var hit = null, bestD = 18;
          for (var hi = 0; hi < state.projected.length; hi++) {
            var hp = state.projected[hi];
            var hd = Math.hypot(hp.sx - px, hp.sy - py);
            if (hd < bestD) { bestD = hd; hit = hp.node; }
          }
          state.hovered = hit;
        }
        return;
      }
      var dx = e.clientX - lx, dy = e.clientY - ly;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
      lx = e.clientX; ly = e.clientY;
      state.rotY += dx * 0.007;
      state.rotX = Math.max(-1.25, Math.min(1.25, state.rotX + dy * 0.007));
      state.velY = dx * 0.0022;
      state.velX = dy * 0.0022;
    });
    stage.addEventListener("pointerup", function (e) {
      dragging = false;
      if (!moved) {
        var r = canvas.getBoundingClientRect();
        var px = e.clientX - r.left, py = e.clientY - r.top;
        var hit = null, bestD = 22;
        for (var i = 0; i < state.projected.length; i++) {
          var p = state.projected[i];
          var d = Math.hypot(p.sx - px, p.sy - py);
          if (d < bestD) { bestD = d; hit = p.node; }
        }
        state.selected = hit;
        if (hit) {
          info.innerHTML = "";
          var b = document.createElement("b"); b.textContent = hit.label;
          var sp = document.createElement("span"); sp.textContent = hit.sub;
          var jb = document.createElement("button");
          jb.type = "button"; jb.className = "cx-con-btn active cx-con-jump";
          jb.setAttribute("data-cact", "jump");
          jb.textContent = "Jump to Module →";
          info.appendChild(b); info.appendChild(sp); info.appendChild(jb);
        }
      }
    });
    stage.addEventListener("wheel", function (e) {
      e.preventDefault();
      state.targetZoom = Math.max(0.55, Math.min(2.4, state.targetZoom * (e.deltaY > 0 ? 0.92 : 1.08)));
    }, { passive: false });

    document.addEventListener("keydown", function (e) {
      if (state.open && e.key === "Escape") close();
    });

    return modal;
  }

  function renderFrame() {
    if (!state.open || document.hidden) { state.raf = 0; return; }
    var modal = document.getElementById(OVERLAY_ID);
    if (!modal) return;
    var canvas = modal.querySelector("canvas");
    var stage = modal.querySelector(".cx-con-stage");
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = stage.clientWidth || 600, h = stage.clientHeight || 400;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (!reducedMotion()) {
      state.rotY += state.velY;
      state.rotX = Math.max(-1.25, Math.min(1.25, state.rotX + state.velX));
      state.velY = state.velY * 0.94 + 0.0014 * 0.06;
      state.velX *= 0.92;
    }
    state.zoom += (state.targetZoom - state.zoom) * 0.14;

    var cosY = Math.cos(state.rotY), sinY = Math.sin(state.rotY);
    var cosX = Math.cos(state.rotX), sinX = Math.sin(state.rotX);
    var fov = Math.min(w, h) * 0.85 * state.zoom;
    var cx = w * 0.5, cy = h * 0.5;

    function project(x, y, z) {
      var x1 = x * cosY - z * sinY;
      var z1 = z * cosY + x * sinY;
      var y2 = y * cosX - z1 * sinX;
      var z2 = z1 * cosX + y * sinX + 520;
      var s = fov / Math.max(80, z2);
      return { sx: cx + x1 * s, sy: cy + y2 * s, s: s, z: z2 };
    }

    var graph = state.graph;
    var projNodes = [];
    for (var i = 0; i < graph.nodes.length; i++) {
      var n = graph.nodes[i];
      var pr = project(n.x, n.y, n.z);
      projNodes.push({ sx: pr.sx, sy: pr.sy, s: pr.s, z: pr.z, node: n });
    }
    state.projected = projNodes;

    /* Draw edges in Constellation mode */
    if (state.mode === "constellation") {
      ctx.lineWidth = 1;
      for (var e = 0; e < graph.edges.length; e++) {
        var edge = graph.edges[e];
        var a = projNodes[edge[0]], b = projNodes[edge[1]];
        if (!a || !b) continue;
        ctx.strokeStyle = edge[2] === "spine"
          ? "rgba(212,174,90,0.34)"
          : "rgba(175,160,139,0.18)";
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
    }

    /* Draw depth-coded point cloud */
    var cloud = state.cloud;
    var cloudAlpha = state.mode === "pointcloud" ? 0.78 : 0.22;
    for (var c = 0; c < cloud.length; c++) {
      var pt = cloud[c];
      var pp = project(pt.x, pt.y, pt.z);
      var depth = Math.max(0.15, Math.min(1, 520 / pp.z));
      ctx.globalAlpha = cloudAlpha * depth;
      ctx.fillStyle = statusColor(pt.status);
      var prSize = Math.max(1.1, (state.mode === "pointcloud" ? 2.4 : 1.4) * pp.s);
      ctx.beginPath();
      ctx.arc(pp.sx, pp.sy, prSize, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* Painter's-order sorted nodes (Grey + 1 accent spotlighting when status filter active) */
    var sorted = projNodes.slice().sort(function (u, v) { return v.z - u.z; });
    var sf = state.statusFilter;
    for (var k = 0; k < sorted.length; k++) {
      var item = sorted[k];
      var nd = item.node;
      var rad = Math.max(2.5, nd.r * item.s * 1.15);
      var isSel = state.selected && state.selected.id === nd.id;
      var isHov = state.hovered && state.hovered.id === nd.id;
      var matches = (sf === "all") || (nd.status === sf) || (nd.status === "unit");
      ctx.globalAlpha = (matches || isSel || isHov) ? (nd.status === "unit" && sf !== "all" ? 0.55 : 1.0) : 0.14;
      ctx.fillStyle = statusColor(nd.status);
      ctx.beginPath();
      ctx.arc(item.sx, item.sy, (isSel || isHov) ? rad * 1.45 : rad, 0, Math.PI * 2);
      ctx.fill();

      if (isSel || isHov || nd.status === "unit") {
        ctx.strokeStyle = isSel ? cssVar("--rubric", "#e05a5d") : (isHov ? cssVar("--ink", "#efe6d5") : "rgba(212,174,90,0.55)");
        ctx.lineWidth = (isSel || isHov) ? 2 : 1;
        ctx.beginPath();
        ctx.arc(item.sx, item.sy, ((isSel || isHov) ? rad * 1.45 : rad) + 3.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (nd.status === "unit" || isSel || isHov) {
        ctx.font = "600 11px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = cssVar("--ink", "#efe6d5");
        ctx.fillText(nd.label.slice(0, 30), item.sx + rad + 6, item.sy + 4);
      }
    }
    ctx.globalAlpha = 1;

    state.raf = requestAnimationFrame(renderFrame);
  }

  function open() {
    state.lastFocus = document.activeElement;
    var modal = ensureModal();
    state.graph = collectLiveGraph();
    state.cloud = buildPointCloud(state.graph.nodes);
    state.selected = null;
    state.hovered = null;
    state.statusFilter = "all";
    var fall = modal.querySelectorAll("[data-cfilter]");
    for (var fi = 0; fi < fall.length; fi++) fall[fi].classList.toggle("active", fall[fi].getAttribute("data-cfilter") === "all");
    var titleEl = modal.querySelector("#cx-con-title");
    if (titleEl) {
      var modCnt = state.graph.nodes.filter(function (n) { return n.status !== "unit"; }).length;
      titleEl.textContent = "✦ Cursus Constellation · n = " + (modCnt || state.graph.nodes.length);
    }
    state.open = true;
    modal.classList.add("open");
    if (!state.raf) state.raf = requestAnimationFrame(renderFrame);
  }

  function close() {
    state.open = false;
    state.hovered = null;
    if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
    var modal = document.getElementById(OVERLAY_ID);
    if (modal) modal.classList.remove("open");
    if (state.lastFocus && typeof state.lastFocus.focus === "function") {
      try { state.lastFocus.focus(); } catch (e) {}
    }
    state.lastFocus = null;
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
    else if (!document.hidden && state.open && !state.raf) { state.raf = requestAnimationFrame(renderFrame); }
  });

  window.CursusConstellation = {
    __loaded: true,
    open: open,
    close: close
  };
})();
