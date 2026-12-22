/* Cursus Fleet, level of detail (pages/cosmos.html) and merged models (pages/ships.html)

   The fleet builders make a craft from 80 to 490 small meshes. Cosmos flies about 1,080 craft, most of
   them a few pixels wide, so drawing every part of every craft cost some 45,000 draw calls a frame.
   Here each design (kind + accent colour) is built once and baked two ways:

     near  the same model, its static parts merged by material (about 15 meshes instead of 490). Spinning
           parts, plumes and glows stay separate, so everything that moved still moves. A craft gets it
           only while it is larger than NEAR_PX on screen.
     far   one light mesh: round parts with fewer sides, parts too small to see left out, colours,
           metalness and glow kept per vertex. A still lighter one serves craft of a few pixels. All
           far craft of a design and size are one instanced draw, and all their glows together are one.

   Designs are baked a few milliseconds at a time after the page has opened, so opening does not wait.

   craft(key, build) returns an empty Group to place like the model itself. The page tells the LOD what
   it used to write into the model: userData.beaconOp (beacon brightness) and userData.dep (0 none,
   1 dependency, 2 direct link: the highlight glow). Call update() after the craft have been placed.

   merged(build, spins) returns one near model on its own, for a page that shows each craft large; its
   spinning parts are pushed to spins as { mesh, axis, speed }. */
(function (root) {
  "use strict";

  const NEAR_PX = 8, FAR_PX = 6.5;       // radius in CSS px: larger than NEAR_PX gets the near model, smaller than FAR_PX gives it up
  const SPECK_PX = 2.4;                  // radius below which the lightest model serves
  const BUDGET_MS = 7;                   // baking time per frame
  const EMIS_MAX = 2;                    // far emissive colours are stored as bytes over this range

  function createLod(THREE, opts) {
    const scene = opts.scene, camera = opts.camera, viewHeight = opts.viewHeight;
    const designs = new Map(), crafts = [], queue = [];
    const pendingSpins = [];             // filled by the builders through collectSpin while a design is built
    const _m = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _n3 = new THREE.Matrix3(), _v = new THREE.Vector3(), _s = new THREE.Sphere();
    const _frustum = new THREE.Frustum(), _pv = new THREE.Matrix4(), _c = new THREE.Color();

    /* ---------- merging ---------- */
    function indexOf(geo) {
      if (geo.index) return geo.index.array;
      const n = geo.attributes.position.count, a = new Uint32Array(n);
      for (let i = 0; i < n; i++) a[i] = i;
      return a;
    }
    /* parts: [{ geo, matrix }] -> one indexed geometry with position, normal, uv */
    function merge(parts) {
      let nv = 0, ni = 0;
      const idx = parts.map(p => indexOf(p.geo));
      parts.forEach((p, i) => { nv += p.geo.attributes.position.count; ni += idx[i].length; });
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), ind = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let v = 0, k = 0;
      parts.forEach((p, i) => {
        const P = p.geo.attributes.position, N = p.geo.attributes.normal, U = p.geo.attributes.uv, flip = p.matrix.determinant() < 0;
        _n3.getNormalMatrix(p.matrix);
        for (let j = 0; j < P.count; j++) {
          _v.fromBufferAttribute(P, j).applyMatrix4(p.matrix).toArray(pos, (v + j) * 3);
          if (N) _v.fromBufferAttribute(N, j).applyMatrix3(_n3).normalize().toArray(nor, (v + j) * 3);
          if (U) { uv[(v + j) * 2] = U.getX(j); uv[(v + j) * 2 + 1] = U.getY(j); }
        }
        const a = idx[i];
        for (let j = 0; j < a.length; j += 3) {
          ind[k++] = a[j] + v; ind[k++] = a[j + (flip ? 2 : 1)] + v; ind[k++] = a[j + (flip ? 1 : 2)] + v;
        }
        v += P.count;
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      g.setIndex(new THREE.BufferAttribute(ind, 1));
      return g;
    }

    /* ---------- the far model's colours ---------- */
    const texMean = new Map();
    function meanOf(tex) {               // a texture's mean colour, in linear light
      if (!tex || !tex.image) return null;
      if (texMean.has(tex.uuid)) return texMean.get(tex.uuid);
      let out = null;
      try {
        const c = document.createElement("canvas"); c.width = c.height = 16;
        const x = c.getContext("2d"); x.drawImage(tex.image, 0, 0, 16, 16);
        const d = x.getImageData(0, 0, 16, 16).data, a = [0, 0, 0], srgb = tex.encoding === THREE.sRGBEncoding;
        for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) {
          const f = d[i + j] / 255; a[j] += srgb ? (f < 0.04045 ? f / 12.92 : Math.pow((f + 0.055) / 1.055, 2.4)) : f;
        }
        out = a.map(n => n / 256);
      } catch (e) { /* keep the plain colour */ }
      texMean.set(tex.uuid, out);
      return out;
    }
    function surface(mat) {              // { col, emis, metal, rough } of a material, textures averaged
      const mul = (c, t, k) => [0, 1, 2].map(i => c.toArray()[i] * (t ? t[i] : 1) * k);
      if (mat.isMeshBasicMaterial) {
        return { col: [0, 0, 0], emis: mul(mat.color, meanOf(mat.map), mat.transparent ? mat.opacity : 1), metal: 0, rough: 1 };
      }
      return {
        col: mul(mat.color, meanOf(mat.map), 1),
        emis: mat.emissive ? mul(mat.emissive, meanOf(mat.emissiveMap), mat.emissiveIntensity) : [0, 0, 0],
        metal: mat.metalness || 0, rough: mat.roughness === undefined ? 1 : mat.roughness
      };
    }
    /* the same primitive with fewer sides, where three.js kept its parameters */
    const TIERS = [
      { minPart: 0.035, k: 1 },          // far: leaves out parts smaller than this share of the craft's radius
      { minPart: 0.10, k: 0.55 }         // speck
    ];
    const CAPS = {
      CylinderGeometry: { radialSegments: 8, heightSegments: 1 }, ConeGeometry: { radialSegments: 8, heightSegments: 1 },
      SphereGeometry: { widthSegments: 10, heightSegments: 6 }, TorusGeometry: { radialSegments: 4, tubularSegments: 20 },
      LatheGeometry: { segments: 10 }, CircleGeometry: { segments: 12 }, RingGeometry: { thetaSegments: 18, phiSegments: 1 },
      TubeGeometry: { tubularSegments: 14, radialSegments: 4 }, CapsuleGeometry: { capSegments: 3, radialSegments: 8 }
    };
    const simple = new Map();
    function simplify(geo, k) {
      const type = geo.type.replace("BufferGeometry", "Geometry"), cap = CAPS[type], p = geo.parameters;
      if (!cap || !p || !THREE[type]) return geo;
      const id = geo.uuid + k;
      if (simple.has(id)) return simple.get(id);
      let out = geo;
      const top = n => n < 3 ? n : Math.max(/Torus|Tube/.test(type) ? 3 : 4, Math.round(n * k));
      try { out = new THREE[type](...Object.keys(p).map(q => (cap[q] !== undefined && p[q] > top(cap[q])) ? top(cap[q]) : p[q])); } catch (e) { out = geo; }
      simple.set(id, out);
      return out;
    }
    const farMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, side: THREE.DoubleSide });
    farMaterial.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aEmis;\nattribute vec4 aSurf;\nvarying vec3 vEmis;\nvarying vec2 vSurf;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvEmis = aEmis.rgb * " + EMIS_MAX.toFixed(1) + ";\nvSurf = aSurf.xy;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vEmis;\nvarying vec2 vSurf;")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vSurf.y;")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vSurf.x;")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vEmis;");
    };
    function bakeFar(parts, radius, tier) {    // parts: [{ geo, matrix, mat }]
      const keep = parts.filter(p => {
        if (!p.geo.boundingSphere) p.geo.computeBoundingSphere();
        return _s.copy(p.geo.boundingSphere).applyMatrix4(p.matrix).radius >= radius * tier.minPart;
      });
      if (!keep.length) return null;
      const low = keep.map(p => ({ geo: simplify(p.geo, tier.k), matrix: p.matrix, mat: p.mat }));
      const g = merge(low), nv = g.attributes.position.count;
      const col = new Uint8Array(nv * 4), em = new Uint8Array(nv * 4), sf = new Uint8Array(nv * 4), nr = new Int8Array(nv * 4), N = g.attributes.normal.array;
      const b = x => Math.max(0, Math.min(255, Math.round(x * 255)));
      let v = 0;
      low.forEach(p => {
        const s = surface(p.mat), n = p.geo.attributes.position.count;
        for (let j = 0; j < n; j++, v++) {
          for (let k = 0; k < 3; k++) { col[v * 4 + k] = b(s.col[k]); em[v * 4 + k] = b(s.emis[k] / EMIS_MAX); nr[v * 4 + k] = Math.round(N[v * 3 + k] * 127); }
          sf[v * 4] = b(s.metal); sf[v * 4 + 1] = b(s.rough);
        }
      });
      g.deleteAttribute("uv");
      g.setAttribute("normal", new THREE.BufferAttribute(nr, 4, true));
      g.setAttribute("color", new THREE.BufferAttribute(col, 4, true));
      g.setAttribute("aEmis", new THREE.BufferAttribute(em, 4, true));
      g.setAttribute("aSurf", new THREE.BufferAttribute(sf, 4, true));
      return g;
    }

    /* ---------- baking one design ---------- */
    function signature(m) {              // materials that would draw alike share one
      if (!m.isMeshBasicMaterial) return m.uuid;
      return ["b", m.color.getHex(), m.opacity, m.transparent, m.blending, m.side, m.depthWrite, m.map ? m.map.uuid : ""].join();
    }
    /* Take a freshly built model apart: static meshes by material, per spinning part; glows, plumes and
       lines on their own. */
    function analyse(build) {
      pendingSpins.length = 0;
      const proto = build();
      const spinOf = new Map(pendingSpins.map(s => [s.mesh, s])); pendingSpins.length = 0;
      proto.position.set(0, 0, 0); proto.quaternion.set(0, 0, 0, 1); proto.scale.set(1, 1, 1); proto.updateMatrixWorld(true);
      const rootFrame = { inv: new THREE.Matrix4(), parent: null, spin: null, buckets: new Map(), extras: [] };
      const frames = [rootFrame], all = [], glows = [], box = new THREE.Box3(), one = new THREE.Box3();
      (function visit(o, frame) {
        if (!o.visible && o.name !== "depGlow") return;
        const sp = spinOf.get(o);
        if (sp) {
          const f = { parent: frame, spin: sp, buckets: new Map(), extras: [], inv: new THREE.Matrix4().copy(o.matrixWorld).invert(),
            pre: new THREE.Matrix4().multiplyMatrices(frame.inv, o.parent.matrixWorld), pos: o.position.clone(), rot: o.rotation.clone(), scl: o.scale.clone() };
          frames.push(f); frame = f;
        }
        const rel = () => new THREE.Matrix4().multiplyMatrices(frame.inv, o.matrixWorld);
        if (o.isSprite) {
          const role = o.name === "depGlow" ? "dep" : (proto.userData.beacon === o ? "beacon" : "");
          frame.extras.push({ src: o, matrix: rel(), role });
          _v.setFromMatrixPosition(o.matrixWorld);
          glows.push({ at: _v.clone(), size: _v.setFromMatrixScale(o.matrixWorld).x, color: o.material.color.clone(), op: o.material.opacity, role });
        } else if (o.isMesh) {
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          if (o.name !== "plume") box.union(one.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
          const mats = Array.isArray(o.material) ? null : o.material;
          if (mats) all.push({ geo: o.geometry, matrix: o.matrixWorld.clone(), mat: mats });
          if (!mats || o.name === "plume") frame.extras.push({ src: o, matrix: rel(), role: o.name === "plume" ? "plume" : "" });
          else {
            const key = signature(mats); let b = frame.buckets.get(key);
            if (!b) frame.buckets.set(key, b = { mat: mats, parts: [] });
            b.parts.push({ geo: o.geometry, matrix: rel() });
          }
        } else if (o.isLine || o.isPoints) frame.extras.push({ src: o, matrix: rel(), role: "" });
        o.children.forEach(ch => visit(ch, frame));
      })(proto, rootFrame);
      box.getBoundingSphere(_s);
      return { frames, all, glows, radius: _s.radius + _s.center.length() };
    }
    function bake(d) {
      const { frames, all, glows, radius } = analyse(d.build);
      d.radius = radius;
      d.glows = glows;
      d.far = TIERS.map((tier, i) => {
        const geo = bakeFar(all, d.radius, tier); if (!geo) return null;
        const m = new THREE.InstancedMesh(geo, farMaterial, d.crafts.length);
        m.count = 0; m.visible = false; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.name = "far" + i + ":" + d.key;
        scene.add(m);
        return m;
      });
      d.frames = frames;                 // near geometry is merged the first time a craft of this design comes near
      d.merged = false;
      d.ready = true; d.born = performance.now();
    }
    function mergeNear(d) {
      d.frames.forEach(f => { f.meshes = [...f.buckets.values()].map(b => ({ geo: merge(b.parts), mat: b.mat })); f.buckets = null; });
      d.merged = true;
    }
    function makeNear(d) {               // one craft's own near model
      if (!d.merged) mergeNear(d);
      const near = { top: [], spins: [], beacon: null };
      d.frames.forEach(f => {
        let into = null;
        if (f.spin) {
          const hold = new THREE.Group(); hold.matrixAutoUpdate = false; hold.matrix.copy(f.pre);
          const g = new THREE.Group(); g.position.copy(f.pos); g.rotation.copy(f.rot); g.scale.copy(f.scl); hold.add(g);
          near.spins.push({ mesh: g, axis: f.spin.axis, speed: f.spin.speed });
          f.node = g; into = g;
          if (f.parent.node) f.parent.node.add(hold); else near.top.push(hold);
        } else f.node = null;
        const put = o => { if (into) into.add(o); else near.top.push(o); };
        f.meshes.forEach(m => { const o = new THREE.Mesh(m.geo, m.mat); o.matrixAutoUpdate = false; put(o); });
        f.extras.forEach(x => {
          const o = x.src.clone(false);
          if (x.role) o.material = x.src.material.clone();     // brightness and colour are this craft's own
          x.matrix.decompose(o.position, o.quaternion, o.scale);
          if (x.role === "beacon") near.beacon = o;
          put(o);
        });
      });
      d.frames.forEach(f => { f.node = null; });
      return near;
    }

    /* ---------- glows of the far craft: one point cloud ---------- */
    let glowPts = null, glowCap = 0;
    function glowCloud(n) {
      if (glowPts && glowCap >= n) return glowPts;
      if (glowPts) { scene.remove(glowPts); glowPts.geometry.dispose(); }
      glowCap = Math.max(256, Math.ceil(n * 1.3));
      const g = new THREE.BufferGeometry(), dyn = (len, size) => new THREE.BufferAttribute(new Float32Array(len * size), size).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute("position", dyn(glowCap, 3)); g.setAttribute("aCol", dyn(glowCap, 4)); g.setAttribute("aSize", dyn(glowCap, 1));
      const old = glowPts && glowPts.material;
      glowPts = new THREE.Points(g, old || new THREE.ShaderMaterial({
        uniforms: { map: { value: opts.glowTex }, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: "#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec4 aCol;attribute float aSize;uniform float uPx;varying vec4 vCol;void main(){vCol=aCol;vec4 mvPosition=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mvPosition;gl_PointSize=max(1.0,aSize*uPx/max(1e-4,-mvPosition.z));\n#include <logdepthbuf_vertex>\n}",
        fragmentShader: "#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform sampler2D map;varying vec4 vCol;void main(){\n#include <logdepthbuf_fragment>\nvec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vCol.rgb*t.rgb,vCol.a*t.a);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}"
      }));
      glowPts.frustumCulled = false; glowPts.name = "fleet-glows"; glowPts.renderOrder = 1; scene.add(glowPts);
      return glowPts;
    }

    const api = {
      collectSpin: (mesh, axis, speed) => { pendingSpins.push({ mesh, axis, speed }); },
      craft(key, build) {
        let d = designs.get(key);
        if (!d) { designs.set(key, d = { key, build, crafts: [], ready: false, radius: 0, far: [], n: [0, 0] }); queue.push(d); }
        const g = new THREE.Group(), c = { g, d, near: null, on: false };
        d.crafts.push(c); crafts.push(c);
        return g;
      },
      merged(build, spins) {
        const near = makeNear({ frames: analyse(build).frames, merged: false }), g = new THREE.Group();
        near.top.forEach(o => g.add(o)); g.updateMatrixWorld(true);
        near.spins.forEach(s => spins.push(s));
        return g;
      },
      get ready() { return !queue.length; },
      stats() {
        let near = 0, far = 0, tris = 0; crafts.forEach(c => { if (c.on) near++; }); designs.forEach(d => d.far.forEach(m => { if (m) { far += m.count; tris += m.count * m.geometry.index.count / 3; } }));
        return { crafts: crafts.length, designs: designs.size, queued: queue.length, near, far, farTriangles: Math.round(tris), glows: glowPts ? glowPts.geometry.drawRange.count : 0 };
      },
      update(tSec) {
        if (queue.length) { const t0 = performance.now(); do { bake(queue.shift()); } while (queue.length && performance.now() - t0 < BUDGET_MS); }
        const H = viewHeight(), px = H / (2 * Math.tan(camera.fov * Math.PI / 360));
        camera.updateMatrixWorld();
        _frustum.setFromProjectionMatrix(_pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        const eye = _s.center; let glowN = 0, merges = 0; const need = [];
        designs.forEach(d => { d.n[0] = d.n[1] = 0; });
        for (let i = 0; i < crafts.length; i++) {
          const c = crafts[i], g = c.g, d = c.d;
          if (!d.ready) continue;
          if (!g.visible) { if (c.on) { c.near.top.forEach(o => g.remove(o)); c.on = false; } continue; }
          const dist = _v.copy(g.position).distanceTo(camera.position), r = d.radius * g.scale.x, size = r * px / Math.max(1e-4, dist);
          const want = c.on ? size > FAR_PX : size > NEAR_PX;
          if (want !== c.on && !(want && merges > 2)) {
            if (want) { if (!c.near) { c.near = makeNear(d); merges++; } c.near.top.forEach(o => g.add(o)); g.updateMatrixWorld(true); }
            else c.near.top.forEach(o => g.remove(o));
            c.on = want;
          }
          if (c.on) {
            c.near.spins.forEach(s => { s.mesh.rotation[s.axis] += s.speed; });
            if (c.near.beacon && g.userData.beaconOp !== undefined) c.near.beacon.material.opacity = g.userData.beaconOp;
            continue;
          }
          eye.copy(g.position); _s.radius = r * 1.6;
          if (!_frustum.intersectsSphere(_s)) continue;
          g.updateMatrix();
          const tier = size < SPECK_PX ? 1 : 0;
          if (d.far[tier]) d.far[tier].setMatrixAt(d.n[tier]++, g.matrix);
          need.push(c); glowN += d.glows.length;
        }
        designs.forEach(d => d.far.forEach((m, i) => { if (!m) return; m.visible = d.n[i] > 0; m.count = d.n[i]; if (d.n[i]) m.instanceMatrix.needsUpdate = true; }));
        const pts = glowCloud(glowN), P = pts.geometry.attributes.position.array, C = pts.geometry.attributes.aCol.array, S = pts.geometry.attributes.aSize.array;
        let k = 0;
        for (let i = 0; i < need.length; i++) {
          const g = need[i].g, gl = need[i].d.glows, sc = g.scale.x, dep = g.userData.dep || 0;
          for (let j = 0; j < gl.length; j++) {
            const w = gl[j]; let op = w.op, col = w.color;
            if (w.role === "dep") { if (!dep) continue; op = (dep === 2 ? 0.88 : 0.52) * (0.82 + 0.18 * Math.sin(tSec * 4.5 + i)); col = _c.setHex(dep === 2 ? 0xffe08a : 0x7ce8ff); }
            else if (w.role === "beacon" && g.userData.beaconOp !== undefined) op = g.userData.beaconOp;
            _v.copy(w.at).applyMatrix4(g.matrix).toArray(P, k * 3);
            C[k * 4] = col.r; C[k * 4 + 1] = col.g; C[k * 4 + 2] = col.b; C[k * 4 + 3] = op; S[k] = w.size * sc; k++;
          }
        }
        pts.geometry.setDrawRange(0, k); pts.visible = k > 0;
        pts.geometry.attributes.position.needsUpdate = pts.geometry.attributes.aCol.needsUpdate = pts.geometry.attributes.aSize.needsUpdate = true;
        pts.material.uniforms.uPx.value = px * opts.pixelRatio();
      }
    };
    return api;
  }

  /* Planet spheres have up to 30,000 triangles, which show only close by. For every sphere of more
     than 3,200 triangles under `rootObj`, update() uses a 48 x 32 copy while its radius is under
     SPHERE_PX on screen; there the two differ by less than a sixth of a pixel. */
  const SPHERE_PX = 40;
  function createSphereLod(THREE, rootObj, camera, viewHeight) {
    const list = [], low = new Map(), p = new THREE.Vector3(), s = new THREE.Vector3();
    rootObj.traverse(o => {
      const g = o.isMesh && o.geometry;
      if (!g || !/^Sphere(Buffer)?Geometry$/.test(g.type) || !g.index || g.index.count < 9600 || !g.parameters) return;
      const a = g.attributes.position, R = g.parameters.radius;       // a sphere reshaped after it was made keeps its own geometry
      for (let i = 0; i < a.count; i += 97) if (Math.abs(p.fromBufferAttribute(a, i).length() - R) > R * 1e-3) return;
      const q = Object.assign({}, g.parameters, { widthSegments: 48, heightSegments: 32 }), key = JSON.stringify(q);
      if (!low.has(key)) low.set(key, new THREE.SphereGeometry(q.radius, q.widthSegments, q.heightSegments, q.phiStart, q.phiLength, q.thetaStart, q.thetaLength));
      list.push({ o, full: g, low: low.get(key), R });
    });
    return {
      count: list.length,
      update() {
        const px = viewHeight() / (2 * Math.tan(camera.fov * Math.PI / 360));
        for (let i = 0; i < list.length; i++) {
          const e = list[i]; p.setFromMatrixPosition(e.o.matrixWorld); s.setFromMatrixScale(e.o.matrixWorld);
          const d = p.distanceTo(camera.position) - e.R * s.x;
          e.o.geometry = d > 0 && e.R * s.x * px / d < SPHERE_PX ? e.low : e.full;
        }
      }
    };
  }

  const api = { createLod: createLod, createSphereLod: createSphereLod };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CursusFleetLod = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
