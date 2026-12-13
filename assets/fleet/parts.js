/* Cursus Fleet Modular Three.js Sub-Assembly Kit
   Consistent aerospace & hard-sci-fi mechanical assemblies shared across all 27 craft:
   - Propulsion: regenerative bells, Hall-ion clusters, RCS attitude quads, propellant tanks
   - Thermal & Power: radiator louver wings, multi-segment solar wings, Kapton baffles
   - Structure & Docking: ribbed keels, lattice trusses, docking collars, recessed hangars, command bridges
   - Sensors & Payload: tripod-feed parabolic dishes, telescopic booms, cradled cargo drums, nav beacons */
(function (root) {
  "use strict";

  function createParts(THREE, M, opts) {
    const glowSpriteFn = (opts && opts.glowSprite) || function (col, size, opacity) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: M.glowTex,
        color: col,
        transparent: true,
        opacity: opacity == null ? 0.85 : opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      }));
      sp.scale.set(size, size, 1);
      return sp;
    };
    const spinFn = (opts && opts.spin) || function () {};
    const specGlowTex = opts && opts.specGlowTex;

    const boxM = (w, h, l, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m);
    const cylZ = (r1, r2, l, m, seg) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, seg || 20), m);
      c.rotation.x = Math.PI / 2;
      return c;
    };
    const cylY = (r1, r2, l, m, seg) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, seg || 20), m);
    const cylX = (r1, r2, l, m, seg) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, seg || 20), m);
      c.rotation.z = Math.PI / 2;
      return c;
    };

    function addDepGlow(parent, size) {
      if (!specGlowTex) return null;
      const depGlow = glowSpriteFn(0xffe08a, size || 0.34, 0.0, specGlowTex);
      depGlow.name = "depGlow";
      depGlow.visible = false;
      parent.add(depGlow);
      return depGlow;
    }

    /* Regenerative-cooled magnetic-nozzle thruster + direct-child plumes for Cosmos Doppler animation */
    function addThruster(parent, x, y, z, r, plumeCol, plumeLen) {
      const pLen = plumeLen || 0.085;
      const g = new THREE.Group();
      g.position.set(x, y, z);
      // Gimbal neck & actuator housing
      const neck = cylZ(r * 0.62, r * 0.72, r * 0.65, M.GOTHIC, 14);
      neck.position.z = r * 0.95;
      // Flared regenerative cooling bell
      const nozzle = cylZ(r * 0.68, r * 1.08, r * 1.85, M.DARK, 16);
      // Mid-bell stiffening collar + aft exit manifold ring
      const midBand = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, r * 0.11, 6, 18), M.TRIM);
      midBand.position.z = -r * 0.05;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(r * 1.06, r * 0.14, 7, 20), M.TRIM);
      collar.position.z = -r * 0.88;
      // Glowing throat liner
      const throat = new THREE.Mesh(
        new THREE.CircleGeometry(r * 0.78, 14),
        new THREE.MeshBasicMaterial({ color: plumeCol, side: THREE.DoubleSide })
      );
      throat.position.z = -r * 0.72;
      g.add(neck, nozzle, midBand, collar, throat);
      parent.add(g);

      // Direct-child plasma cones so cosmos.html plume flicker/Doppler loop targets them directly
      const outer = new THREE.Mesh(
        new THREE.ConeGeometry(r * 0.92, pLen, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: plumeCol, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
      );
      outer.rotation.x = -Math.PI / 2;
      outer.position.set(x, y, z - r * 0.94 - pLen * 0.48);
      outer.name = "plume";

      const core = new THREE.Mesh(
        new THREE.ConeGeometry(r * 0.44, pLen * 0.64, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.90, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
      );
      core.rotation.x = -Math.PI / 2;
      core.position.set(x, y, z - r * 0.94 - pLen * 0.30);
      core.name = "plume";

      const glow = glowSpriteFn(plumeCol, r * 5.0, 0.86);
      glow.position.set(x, y, z - r * 1.18);
      parent.add(outer, core, glow);
    }

    /* Clustered Hall-effect xenon ion thruster module */
    function addIonCluster(parent, x, y, z, r, plumeCol, plumeLen) {
      const pLen = plumeLen || 0.13;
      const housing = cylZ(r * 1.18, r * 1.05, r * 0.95, M.DARK, 12);
      housing.position.set(x, y, z);
      const trim = new THREE.Mesh(new THREE.TorusGeometry(r * 1.08, r * 0.10, 6, 18), M.TRIM);
      trim.position.set(x, y, z - r * 0.46);
      parent.add(housing, trim);
      // 3 triangularly arrayed Hall discharge channels
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
        const cx = x + Math.cos(a) * r * 0.46;
        const cy = y + Math.sin(a) * r * 0.46;
        const ch = new THREE.Mesh(new THREE.TorusGeometry(r * 0.24, r * 0.08, 6, 14), M.accent(plumeCol));
        ch.position.set(cx, cy, z - r * 0.48);
        parent.add(ch);
      }
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(r * 0.85, pLen, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: plumeCol, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
      );
      beam.rotation.x = -Math.PI / 2;
      beam.position.set(x, y, z - r * 0.50 - pLen * 0.5);
      beam.name = "plume";
      const glow = glowSpriteFn(plumeCol, r * 4.4, 0.84);
      glow.position.set(x, y, z - r * 0.82);
      parent.add(beam, glow);
    }

    function addIonWake(parent, zStart, wakeLen, r, plumeCol) {
      const wake = new THREE.Mesh(
        new THREE.ConeGeometry(r * 0.70, wakeLen, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: plumeCol || 0x7cc4ff, transparent: true, opacity: 0.32,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        })
      );
      wake.rotation.x = -Math.PI / 2;
      wake.position.set(0, 0, zStart - wakeLen * 0.5);
      wake.name = "plume";
      parent.add(wake);
    }

    /* 4-nozzle RCS vernier attitude thruster cluster */
    function addRcsQuad(parent, x, y, z, s) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.add(boxM(s * 1.4, s * 1.2, s * 1.4, M.DARK));
      const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
      for (let i = 0; i < dirs.length; i++) {
        const d = dirs[i];
        const bell = new THREE.Mesh(new THREE.ConeGeometry(s * 0.36, s * 0.72, 6), M.TRIM);
        bell.position.set(d[0] * s * 0.85, d[1] * s * 0.80, 0);
        if (d[0] !== 0) bell.rotation.z = d[0] * Math.PI / 2;
        else bell.rotation.z = d[1] > 0 ? Math.PI : 0;
        g.add(bell);
      }
      parent.add(g);
    }

    /* Propellant tank (sphere or pill) with Kapton foil & brass cradle bands */
    function addPropellantTank(parent, x, y, z, r, len, mat) {
      const m = mat || M.FOIL;
      const g = new THREE.Group();
      g.position.set(x, y, z);
      if (len && len > r * 2.1) {
        const bodyLen = len - r * 2;
        g.add(cylZ(r, r, bodyLen, m, 14));
        const capF = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m);
        capF.position.z = bodyLen * 0.5;
        const capA = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m);
        capA.position.z = -bodyLen * 0.5;
        const b1 = new THREE.Mesh(new THREE.TorusGeometry(r * 1.03, r * 0.11, 6, 18), M.TRIM);
        b1.position.z = bodyLen * 0.32;
        const b2 = new THREE.Mesh(new THREE.TorusGeometry(r * 1.03, r * 0.11, 6, 18), M.TRIM);
        b2.position.z = -bodyLen * 0.32;
        g.add(capF, capA, b1, b2);
      } else {
        g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m));
        const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.03, r * 0.11, 6, 18), M.TRIM);
        g.add(band);
      }
      parent.add(g);
      return g;
    }

    /* Articulated thermal radiator louver wing with brass header spar */
    function addRadiatorWing(parent, x, y, z, w, l, sd, tiltZ) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      if (tiltZ) g.rotation.z = tiltZ;
      const panel = boxM(w, Math.max(0.0022, w * 0.03), l, M.RADIATOR);
      const spar = boxM(w * 1.02, Math.max(0.0038, w * 0.055), Math.max(0.004, l * 0.09), M.TRIM);
      const hinge = cylZ(Math.max(0.003, w * 0.045), Math.max(0.003, w * 0.045), l * 0.72, M.DARK, 8);
      hinge.position.x = -sd * w * 0.48;
      g.add(panel, spar, hinge);
      parent.add(g);
      return g;
    }

    /* Multi-segment hinged photovoltaic solar wing */
    function addSolarWing(parent, x, y, z, w, l, sd, tiltZ, segs) {
      const n = segs || 3;
      const g = new THREE.Group();
      g.position.set(x, y, z);
      if (tiltZ) g.rotation.z = tiltZ;
      const th = Math.max(0.002, w * 0.022);
      const panel = boxM(w, th, l, M.PANEL);
      const spar = boxM(w * 1.04, th * 1.75, Math.max(0.0035, l * 0.11), M.TRIM);
      g.add(panel, spar);
      // Inter-segment brass fold battens
      for (let i = 1; i < n; i++) {
        const bx = -w * 0.5 + (i / n) * w;
        const batten = boxM(Math.max(0.002, w * 0.022), th * 1.6, l * 1.02, M.TRIM);
        batten.position.x = bx;
        g.add(batten);
      }
      // Root deployment yoke
      const yoke = boxM(Math.max(0.005, w * 0.09), th * 2.2, l * 0.42, M.DARK);
      yoke.position.x = -sd * w * 0.52;
      g.add(yoke);
      parent.add(g);
      return g;
    }

    /* Standardized hermaphroditic docking ring collar */
    function addDockingCollar(parent, x, y, z, r, axis) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      if (axis === "y") g.rotation.x = Math.PI / 2;
      else if (axis === "x") g.rotation.y = Math.PI / 2;
      const sleeve = cylZ(r * 0.92, r * 1.02, r * 0.65, M.DARK, 16);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, r * 0.14, 6, 18), M.TRIM);
      ring.position.z = r * 0.32;
      const hatch = cylZ(r * 0.68, r * 0.68, r * 0.14, M.GOTHIC, 12);
      hatch.position.z = r * 0.28;
      g.add(sleeve, ring, hatch);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const petal = boxM(r * 0.22, r * 0.12, r * 0.24, M.HULL);
        petal.position.set(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76, r * 0.42);
        petal.rotation.z = a;
        g.add(petal);
      }
      parent.add(g);
      return g;
    }

    /* Real open-lattice structural truss spine */
    function addTrussBeam(parent, x, y, z, w, h, l, bays) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const rail = Math.max(0.0022, Math.min(w, h) * 0.24);
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(pair => {
        const longeron = boxM(rail, rail, l, M.DARK);
        longeron.position.set(pair[0] * w * 0.42, pair[1] * h * 0.42, 0);
        g.add(longeron);
      });
      const n = bays || 6;
      for (let i = 0; i <= n; i++) {
        const bz = -l * 0.5 + (i / n) * l;
        const frame = boxM(w, h, rail * 0.95, M.TRIM);
        frame.position.z = bz;
        // Hollow look: thin perimeter bars instead of solid block
        const topBar = boxM(w, rail * 0.85, rail * 0.85, M.TRIM); topBar.position.set(0, h * 0.42, bz);
        const botBar = boxM(w, rail * 0.85, rail * 0.85, M.TRIM); botBar.position.set(0, -h * 0.42, bz);
        const leftBar = boxM(rail * 0.85, h, rail * 0.85, M.TRIM); leftBar.position.set(-w * 0.42, 0, bz);
        const rightBar = boxM(rail * 0.85, h, rail * 0.85, M.TRIM); rightBar.position.set(w * 0.42, 0, bz);
        g.add(topBar, botBar, leftBar, rightBar);
      }
      parent.add(g);
      return g;
    }

    /* Recessed armored hangar bay with lit landing deck and approach beacon */
    function addHangarBay(parent, x, y, z, w, h, l, sd) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const frame = boxM(w, h, l, M.DARK);
      const litDeck = boxM(w * 0.55, h * 0.52, l * 0.80, M.WIN);
      litDeck.position.x = sd * w * 0.32;
      const lintel = boxM(w * 1.15, h * 0.16, l * 1.04, M.TRIM);
      lintel.position.y = h * 0.48;
      g.add(frame, litDeck, lintel);
      parent.add(g);
      return g;
    }

    /* Parabolic high-gain dish with 3-strut feed tripod & receiver horn */
    function addParabolicDish(parent, x, y, z, r, depth, orient, dishMat) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      if (orient === "+z") g.rotation.x = Math.PI / 2;
      else if (orient === "-z") g.rotation.x = -Math.PI / 2;
      else if (orient === "-y") g.rotation.x = Math.PI;
      else if (orient === "+x") g.rotation.z = -Math.PI / 2;
      const dish = new THREE.Mesh(new THREE.ConeGeometry(r, depth, 20, 1, true), dishMat || M.FOIL);
      dish.rotation.x = Math.PI;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.055, 6, 20), M.TRIM);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = depth * 0.5;
      const feed = cylY(r * 0.08, r * 0.12, depth * 1.1, M.TRIM, 8);
      feed.position.y = depth * 0.45;
      const sub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.18, r * 0.14, depth * 0.25, 10), M.DARK);
      sub.position.y = depth * 1.05;
      g.add(dish, rim, feed, sub);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const strut = cylY(r * 0.032, r * 0.032, Math.hypot(r * 0.72, depth * 0.9), M.TRIM, 6);
        strut.position.set(Math.cos(a) * r * 0.36, depth * 0.62, Math.sin(a) * r * 0.36);
        strut.rotation.z = Math.cos(a) * 0.55;
        strut.rotation.x = -Math.sin(a) * 0.55;
        g.add(strut);
      }
      parent.add(g);
      return g;
    }

    /* Telescopic sensor boom with crossbar dipoles */
    function addSensorMast(parent, x, y, z, len, r, axis) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const rod = axis === "y" ? cylY(r * 0.55, r, len, M.TRIM, 8) : cylZ(r * 0.55, r, len, M.TRIM, 8);
      const collar = axis === "y" ? cylY(r * 1.7, r * 1.7, len * 0.12, M.DARK, 8) : cylZ(r * 1.7, r * 1.7, len * 0.12, M.DARK, 8);
      const bar = boxM(r * 8.5, r * 0.9, r * 0.9, M.TRIM);
      if (axis === "y") {
        collar.position.y = -len * 0.35;
        bar.position.y = len * 0.22;
      } else {
        collar.position.z = -len * 0.35;
        bar.position.z = len * 0.22;
      }
      g.add(rod, collar, bar);
      parent.add(g);
      return g;
    }

    /* Standardized octagonal cargo canister in dual brass cradle rings */
    function addCargoDrum(parent, x, y, z, r, len, mat) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const drum = cylZ(r, r, len, mat || M.FOIL, 8);
      const capF = cylZ(r * 0.84, r * 0.96, len * 0.10, M.DARK, 8); capF.position.z = len * 0.50;
      const capA = cylZ(r * 0.96, r * 0.84, len * 0.10, M.DARK, 8); capA.position.z = -len * 0.50;
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(r * 1.06, r * 0.12, 6, 16), M.TRIM); r1.position.z = len * 0.26;
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(r * 1.06, r * 0.12, 6, 16), M.TRIM); r2.position.z = -len * 0.26;
      g.add(drum, capF, capA, r1, r2);
      parent.add(g);
      return g;
    }

    /* Port/Starboard navigation beacons */
    function addNavLights(parent, xSpan, y, z, r) {
      const rad = r || 0.0052;
      const pL = new THREE.Mesh(new THREE.SphereGeometry(rad, 6, 6), M.NAV_PORT);
      pL.position.set(-xSpan, y, z);
      const pR = new THREE.Mesh(new THREE.SphereGeometry(rad, 6, 6), M.NAV_STBD);
      pR.position.set(xSpan, y, z);
      parent.add(pL, pR);
    }

    return {
      boxM: boxM,
      cylZ: cylZ,
      cylY: cylY,
      cylX: cylX,
      glowSprite: glowSpriteFn,
      spin: spinFn,
      addDepGlow: addDepGlow,
      addThruster: addThruster,
      addIonCluster: addIonCluster,
      addIonWake: addIonWake,
      addRcsQuad: addRcsQuad,
      addPropellantTank: addPropellantTank,
      addRadiatorWing: addRadiatorWing,
      addSolarWing: addSolarWing,
      addDockingCollar: addDockingCollar,
      addTrussBeam: addTrussBeam,
      addHangarBay: addHangarBay,
      addParabolicDish: addParabolicDish,
      addSensorMast: addSensorMast,
      addCargoDrum: addCargoDrum,
      addNavLights: addNavLights
    };
  }

  const api = { createParts: createParts };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CursusFleetParts = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
