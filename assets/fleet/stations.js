/* Cursus Fleet — 8 Large-Scale Stations, Carrier Ferries & Hyperjump Gates
   Every station features purpose-built, class-rated docking zones (Class S / M / L / XL)
   with proportionally scaled, plume-off docked craft matching assets/fleet/specs.js 1:1. */
(function (root) {
  "use strict";

  function createStationBuilders(THREE, M, P, shipModelFn) {
    function stationKindForNode(id) {
      if (id.startsWith("tr-")) return "citadel";
      if (id === "p-peter" || id === "p-paul" || id === "p-john") return "outpost";
      if (id.startsWith("p-")) return "starport";
      if (id.startsWith("d-")) return "spire";
      if (id === "w-phil" || id === "w-concept" || id === "w-logic") return "oneill";
      return "ringyard";
    }

    /* Spawn a proportionally scaled, engines-cold berthed vessel at a station docking zone */
    function makeDockedCraft(type, accent, scaleVal) {
      if (!shipModelFn) {
        return P.boxM(0.014, 0.007, 0.026, M.HULL);
      }
      const craft = shipModelFn(type, accent);
      const toRemove = [];
      craft.traverse(obj => {
        if (obj.name === "plume" || obj.name === "depGlow") toRemove.push(obj);
      });
      for (let i = 0; i < toRemove.length; i++) {
        if (toRemove[i].parent) toRemove[i].parent.remove(toRemove[i]);
      }
      craft.scale.setScalar(scaleVal);
      return craft;
    }

    function addMajorStationExterior(g, kind, accent) {
      // 6 radial piers clear of rotating habitat rings/petals; Citadel alternates Heavy (L/XL) & Escort (S/M) piers
      for (let d = 0; d < 6; d++) {
        const da = (d / 6) * Math.PI * 2;
        const isHeavy = (kind === "citadel" && d % 2 === 0) || (kind === "starport" && d % 2 === 0);
        const pierLen = isHeavy ? 0.090 : 0.072;
        const pierX = isHeavy ? 0.158 : 0.148;
        const clampX = isHeavy ? 0.200 : 0.180;
        const arm = new THREE.Group(); arm.rotation.y = da;
        const pier = P.boxM(pierLen, isHeavy ? 0.009 : 0.007, isHeavy ? 0.018 : 0.014, M.TRIM);
        pier.position.set(pierX, -0.012, 0);
        const clamp = P.boxM(0.014, isHeavy ? 0.022 : 0.018, isHeavy ? 0.026 : 0.022, M.DARK);
        clamp.position.set(clampX, -0.012, 0);
        const bay = P.boxM(0.016, 0.009, 0.012, M.WIN); bay.position.set(0.132, -0.012, 0);
        P.addDockingCollar(arm, clampX + 0.008, -0.012, 0, isHeavy ? 0.010 : 0.0075, "x");
        const berth = P.glowSprite(isHeavy ? 0x7cc4ff : 0xffd27a, isHeavy ? 0.040 : 0.032, 0.88);
        berth.position.set(clampX + 0.012, -0.012, 0);
        arm.add(pier, clamp, bay, berth);
        g.add(arm);
      }

      // Illuminated dorsal observation cupola + rotating ventral telemetry dish
      const cupola = new THREE.Mesh(new THREE.SphereGeometry(0.024, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), M.GLASS);
      cupola.position.y = 0.118; g.add(cupola);
      const dishHub = new THREE.Group(); dishHub.position.set(0, -0.118, 0);
      P.addParabolicDish(dishHub, 0, 0, 0, 0.028, 0.014, "-y", M.FOIL);
      g.add(dishHub); P.spin(dishHub, "y", 0.012);

      // 4 radial heat-rejection radiator fins
      for (let r = 0; r < 4; r++) {
        const ra = (r / 4) * Math.PI * 2 + Math.PI / 4;
        const rg = new THREE.Group(); rg.rotation.y = ra;
        P.addRadiatorWing(rg, 0.064, 0.095, 0, 0.044, 0.026, 1, 0);
        g.add(rg);
      }

      // Proportionally fitted berthed craft matching each station's class-rated docking zones
      if (kind === "citadel") {
        // Class L/XL capital/cruiser berth on heavy pier 0 + Class M escort on pier 3
        const dg1 = new THREE.Group(); dg1.rotation.y = 0;
        const capShip = makeDockedCraft("astrolabe", accent, 0.24);
        capShip.position.set(0.242, -0.012, 0); capShip.rotation.y = Math.PI / 2;
        dg1.add(capShip); g.add(dg1);
        const dg2 = new THREE.Group(); dg2.rotation.y = Math.PI;
        const escShip = makeDockedCraft("lancer", accent, 0.18);
        escShip.position.set(0.214, -0.012, 0); escShip.rotation.y = -Math.PI / 2;
        dg2.add(escShip); g.add(dg2);
      } else if (kind === "starport") {
        // Class L bulk hauler on outer pier 0 + Class M clipper on pier 3 + Class S Orion ferry at ventral axial collar
        const dg1 = new THREE.Group(); dg1.rotation.y = 0;
        const hauler = makeDockedCraft("galleon", accent, 0.24);
        hauler.position.set(0.246, -0.012, 0); hauler.rotation.y = Math.PI / 2;
        dg1.add(hauler); g.add(dg1);
        const dg2 = new THREE.Group(); dg2.rotation.y = Math.PI;
        const clipper = makeDockedCraft("caravel", accent, 0.20);
        clipper.position.set(0.214, -0.012, 0); clipper.rotation.y = -Math.PI / 2;
        dg2.add(clipper); g.add(dg2);
      } else if (kind === "ringyard") {
        // Class S utility tugs berthed on exterior perimeter piers
        [0, Math.PI].forEach(da => {
          const dg = new THREE.Group(); dg.rotation.y = da;
          const tug = makeDockedCraft("skiff", accent, 0.15);
          tug.position.set(0.198, -0.012, 0); tug.rotation.y = Math.PI / 2;
          dg.add(tug); g.add(dg);
        });
      }
    }

    function stationModel(accent, kind) {
      const k = kind || "starport";
      const g = new THREE.Group();
      const acc = M.accent(accent);

      if (k === "citadel") {
        const hub = P.cylY(0.028, 0.036, 0.24, M.GOTHIC, 14); g.add(hub);
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 1), acc); core.position.y = 0.03; g.add(core);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.11, 6), M.TRIM); spire.position.y = 0.16; g.add(spire);
        const petals = new THREE.Group();
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          const armG = new THREE.Group(); armG.rotation.y = a;
          const petal = P.boxM(0.022, 0.145, 0.044, M.HULL); petal.position.set(0.095, 0.04, 0); petal.rotation.z = -0.38;
          const win = P.boxM(0.008, 0.115, 0.034, M.WIN); win.position.set(0.084, 0.04, 0); win.rotation.z = -0.38;
          const rib = P.boxM(0.026, 0.012, 0.048, M.TRIM); rib.position.set(0.112, 0.095, 0);
          const strut = P.boxM(0.086, 0.010, 0.014, M.DARK); strut.position.set(0.045, -0.025, 0);
          armG.add(petal, win, rib, strut); petals.add(armG);
        }
        g.add(petals); P.spin(petals, "y", 0.0032);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.006, 8, 40), M.TRIM); halo.rotation.x = Math.PI / 2 - 0.28; g.add(halo);
        const beacon = P.glowSprite(accent, 0.18, 0.95); beacon.position.y = 0.22; g.add(beacon); g.userData.beacon = beacon;

      } else if (k === "oneill") {
        const drum = new THREE.Group();
        drum.add(P.cylZ(0.046, 0.046, 0.26, M.GOTHIC, 18));
        drum.add(P.cylZ(0.048, 0.048, 0.17, M.WIN, 18));
        [-0.10, 0, 0.10].forEach(z => {
          const r = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.006, 8, 28), M.TRIM); r.position.z = z; drum.add(r);
        });
        g.add(drum); P.spin(drum, "z", 0.0045);
        // De-spun forward axial cargo/passenger transfer hub (accepts Class S/M/L along axis)
        const dock = P.cylZ(0.030, 0.042, 0.056, M.FOIL, 14); dock.position.z = 0.155; g.add(dock);
        P.addDockingCollar(g, 0, 0, 0.186, 0.022, "z");
        // Proportionally scaled Orion crew ferry docked nose-in at the de-spun forward axial collar
        const ferry = makeDockedCraft("lander_ferry", accent, 0.22);
        ferry.position.set(0, 0, 0.214); ferry.rotation.y = Math.PI; g.add(ferry);
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          const finG = new THREE.Group(); finG.rotation.z = a;
          const mirror = P.boxM(0.004, 0.132, 0.20, M.PANEL); mirror.position.set(0, 0.115, -0.02); mirror.rotation.x = 0.18;
          const strut = P.boxM(0.008, 0.066, 0.012, M.TRIM); strut.position.set(0, 0.065, 0.06);
          finG.add(mirror, strut); g.add(finG);
        }
        const beacon = P.glowSprite(accent, 0.15, 0.92); beacon.position.z = 0.238; g.add(beacon); g.userData.beacon = beacon;

      } else if (k === "spire") {
        const lower = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.20, 12), M.GOTHIC); lower.rotation.x = Math.PI; lower.position.y = -0.08; g.add(lower);
        const saucer = P.cylY(0.115, 0.075, 0.032, M.HULL, 20); saucer.position.y = 0.028; g.add(saucer);
        const winRim = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.006, 6, 32), M.WIN); winRim.rotation.x = Math.PI / 2; winRim.position.y = 0.032; g.add(winRim);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), M.TRIM); dome.position.y = 0.042; g.add(dome);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.005, 8, 36), acc); ring.rotation.x = Math.PI / 2; ring.position.y = 0.026; g.add(ring);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          P.addSensorMast(g, Math.cos(a) * 0.072, 0.078, Math.sin(a) * 0.072, 0.078, 0.0032, "y");
        }
        // Dedicated ventral umbilical docking booms below optical exclusion zone + berthed Ion Cruiser / Survey craft
        [-1, 1].forEach(sd => {
          const boom = P.boxM(0.042, 0.006, 0.009, M.TRIM); boom.position.set(sd * 0.058, -0.088, 0); g.add(boom);
          P.addDockingCollar(g, sd * 0.080, -0.088, 0, 0.008, "x");
        });
        const survey = makeDockedCraft("ion_cruiser", accent, 0.20);
        survey.position.set(0.104, -0.088, 0); survey.rotation.y = -Math.PI / 2; g.add(survey);
        const coreGlow = P.glowSprite(accent, 0.12, 0.85); coreGlow.position.y = -0.185; g.add(coreGlow);
        const beacon = P.glowSprite(accent, 0.14, 0.92); beacon.position.y = 0.105; g.add(beacon); g.userData.beacon = beacon;

      } else if (k === "ringyard") {
        const frame = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.016, 6, 8), M.GOTHIC); frame.rotation.x = Math.PI / 2; g.add(frame);
        const trim = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.005, 6, 8), M.TRIM); trim.rotation.x = Math.PI / 2; trim.position.y = 0.015; g.add(trim);
        const bay = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.045, 8), new THREE.MeshBasicMaterial({ color: 0x5cc4ff, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }));
        g.add(bay);
        // Proportionally scaled Class-M Lancer Frigate cradled inside the 460 m octagonal drydock slipway!
        const refitShip = makeDockedCraft("lancer", accent, 0.26);
        refitShip.position.set(0, 0, 0); g.add(refitShip);
        const gantry = new THREE.Group();
        [0, Math.PI / 2].forEach(a => { const s = P.boxM(0.23, 0.008, 0.010, M.HULL); s.position.y = 0.022; s.rotation.y = a; gantry.add(s); });
        g.add(gantry); P.spin(gantry, "y", 0.003);
        [-1, 1].forEach(sd => {
          const tower = P.boxM(0.026, 0.088, 0.026, M.HULL); tower.position.set(sd * 0.118, 0.022, 0); g.add(tower);
          const win = P.boxM(0.028, 0.014, 0.028, M.WIN); win.position.set(sd * 0.118, 0.046, 0); g.add(win);
          P.addSolarWing(g, sd * 0.195, 0.012, 0, 0.112, 0.068, sd, 0, 3);
        });
        const beacon = P.glowSprite(accent, 0.14, 0.92); beacon.position.y = 0.095; g.add(beacon); g.userData.beacon = beacon;

      } else if (k === "outpost") {
        const truss = P.boxM(0.24, 0.009, 0.009, M.TRIM); g.add(truss);
        const spine = P.boxM(0.012, 0.012, 0.165, M.HULL); g.add(spine);
        const node = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 12), M.FOIL); g.add(node);
        [-0.048, 0.048].forEach(z => {
          const mod = P.cylZ(0.018, 0.018, 0.054, M.HULL, 12); mod.position.z = z; g.add(mod);
          const w = P.cylZ(0.019, 0.019, 0.014, M.WIN, 12); w.position.z = z; g.add(w);
        });
        // Fore & aft Class-S axial airlocks + nadir standoff survey port (with docked Orion ferry)
        P.addDockingCollar(g, 0, 0, 0.078, 0.012, "z");
        P.addDockingCollar(g, 0, 0, -0.078, 0.012, "z");
        P.addDockingCollar(g, 0, -0.032, 0, 0.011, "y");
        const ferry = makeDockedCraft("lander_ferry", accent, 0.28);
        ferry.position.set(0, 0, 0.098); ferry.rotation.y = Math.PI; g.add(ferry);
        [-1, 1].forEach(sd => {
          P.addSolarWing(g, sd * 0.105, 0, 0.026, 0.084, 0.036, sd, 0, 3);
          P.addSolarWing(g, sd * 0.105, 0, -0.026, 0.084, 0.036, sd, 0, 3);
        });
        const beacon = P.glowSprite(accent, 0.11, 0.9); beacon.position.y = 0.045; g.add(beacon); g.userData.beacon = beacon;

      } else {
        // Grand Rotating Starport: twin counter-rotating wheels + 3 sweeping brass pylons + polar axial hub
        const core = P.cylY(0.026, 0.032, 0.24, M.HULL, 16); g.add(core);
        const obs = P.cylY(0.040, 0.040, 0.036, M.WIN, 16); obs.position.y = 0.048; g.add(obs);
        const dockCollar = P.cylY(0.040, 0.032, 0.026, M.FOIL, 14); dockCollar.position.y = -0.078; g.add(dockCollar);
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          const pyG = new THREE.Group(); pyG.rotation.y = a;
          const py1 = P.boxM(0.012, 0.16, 0.022, M.TRIM); py1.position.set(0.118, 0.01, 0); py1.rotation.z = 0.18;
          const py2 = P.boxM(0.012, 0.11, 0.022, M.GOTHIC); py2.position.set(0.118, -0.065, 0); py2.rotation.z = -0.22;
          pyG.add(py1, py2); g.add(pyG);
        }
        const wheel = new THREE.Group();
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.015, 10, 40), M.DARK); ring.rotation.x = Math.PI / 2;
        const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.0045, 6, 40), acc); trimRing.rotation.x = Math.PI / 2; trimRing.position.y = 0.014;
        const winRing = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.0045, 6, 36), M.WIN); winRing.rotation.x = Math.PI / 2;
        wheel.add(ring, trimRing, winRing);
        [0, Math.PI / 2].forEach(a => { const s = P.boxM(0.23, 0.008, 0.009, M.HULL); s.rotation.y = a; wheel.add(s); });
        g.add(wheel); P.spin(wheel, "y", 0.0038);

        const ring2 = new THREE.Group();
        const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.009, 8, 28), M.HULL); r2.rotation.x = Math.PI / 2;
        ring2.add(r2); ring2.position.y = -0.056; g.add(ring2); P.spin(ring2, "y", -0.0052);
        const beacon = P.glowSprite(accent, 0.15, 0.92); beacon.position.y = 0.155; g.add(beacon); g.userData.beacon = beacon;
      }

      if (k === "starport" || k === "ringyard" || k === "citadel") {
        addMajorStationExterior(g, k, accent);
      } else {
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.0045, 14, 42), M.TRIM);
        collar.rotation.x = Math.PI / 2; collar.position.y = -0.055; g.add(collar);
        [-1, 1].forEach(sd => {
          P.addRadiatorWing(g, sd * 0.058, -0.055, 0, 0.048, 0.022, sd, 0);
        });
      }

      g.traverse(obj => { if (obj.isMesh && obj.material && !obj.material.transparent) { obj.castShadow = true; obj.receiveShadow = true; } });
      return g;
    }

    function hyperjumpGateModel(accent) {
      const g = new THREE.Group();
      const acc = M.accent(accent || 0x5ee7ff);
      const outer = new THREE.Group();
      outer.add(
        new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.017, 22, 60), M.HULL),
        new THREE.Mesh(new THREE.TorusGeometry(0.268, 0.007, 14, 60), M.DARK),
        new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.0085, 14, 52), M.TRIM),
        new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.005, 12, 52), acc)
      );
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pG = new THREE.Group(); pG.rotation.z = a;
        const pylon = P.boxM(0.024, 0.105, 0.056, M.DARK); pylon.position.set(0, 0.255, 0);
        const rib = P.boxM(0.030, 0.018, 0.068, M.TRIM); rib.position.set(0, 0.295, 0);
        const coil = P.cylY(0.008, 0.008, 0.044, acc, 14); coil.position.set(0, 0.218, 0);
        const win = P.boxM(0.014, 0.022, 0.058, M.WIN); win.position.set(0, 0.268, 0);
        const wing = P.boxM(0.115, 0.003, 0.030, M.PANEL); wing.position.set(0, 0.285, -0.046);
        const nav = P.glowSprite(0x5ee7ff, 0.058, 0.92); nav.position.set(0, 0.318, 0);
        pG.add(pylon, rib, coil, win, wing, nav);
        outer.add(pG);
      }
      for (let c = 0; c < 12; c++) {
        const ca = (c / 12) * Math.PI * 2;
        const cg = new THREE.Group(); cg.rotation.z = ca;
        const plate = P.boxM(0.036, 0.024, 0.044, M.GOTHIC); plate.position.set(0, 0.252, 0);
        const strip = P.boxM(0.028, 0.005, 0.046, acc); strip.position.set(0, 0.236, 0);
        cg.add(plate, strip); outer.add(cg);
      }
      g.add(outer); P.spin(outer, "z", 0.0042);

      // Counter-rotating inner brass accelerator ring + twin Class S/M outer service piers with docked tenders
      const inner = new THREE.Group();
      inner.add(new THREE.Mesh(new THREE.TorusGeometry(0.196, 0.0045, 12, 52), M.TRIM));
      [-1, 1].forEach(sd => {
        const pier = P.boxM(0.064, 0.014, 0.024, M.HULL); pier.position.set(sd * 0.295, 0, 0.028);
        P.addDockingCollar(inner, sd * 0.326, 0, 0.028, 0.009, "x");
        const berth = P.glowSprite(0xffd27a, 0.044, 0.90); berth.position.set(sd * 0.332, 0, 0.028);
        const tender = makeDockedCraft(sd > 0 ? "skiff" : "lander_ferry", accent, 0.18);
        tender.position.set(sd * 0.348, 0, 0.028); tender.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2;
        inner.add(pier, berth, tender);
      });
      g.add(inner); P.spin(inner, "z", -0.0058);

      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.168, 0.013, 16, 52),
        new THREE.MeshBasicMaterial({ color: 0x6ae8ff, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      const vortex = new THREE.Mesh(
        new THREE.CircleGeometry(0.168, 44),
        new THREE.MeshBasicMaterial({ color: 0x4ad8ff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
      );
      const innerSwirl = new THREE.Mesh(
        new THREE.TorusGeometry(0.105, 0.006, 12, 44),
        new THREE.MeshBasicMaterial({ color: 0xdcf6ff, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      P.spin(innerSwirl, "z", -0.018);
      const aperture = P.glowSprite(0x6ae8ff, 0.44, 0.64);
      aperture.name = "jumpAperture";
      g.add(halo, vortex, innerSwirl, aperture);
      return g;
    }

    function carrierFerryModel(accent) {
      const g = new THREE.Group();
      const hero = new THREE.Group();
      const berthRoster = ["vesper", "caravel", "skiff"];
      [-1, 1].forEach(sd => {
        const hull = P.boxM(0.46, 0.28, 3.10, M.GOTHIC); hull.position.set(sd * 0.54, 0, 0);
        const armorCap = P.boxM(0.42, 0.08, 2.75, M.HULL); armorCap.position.set(sd * 0.54, 0.16, 0.05);
        const keel = P.boxM(0.32, 0.09, 2.50, M.DARK); keel.position.set(sd * 0.54, -0.17, -0.05);
        const prow = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.58, 6), M.HULL);
        prow.rotation.x = Math.PI / 2; prow.scale.set(1.0, 0.65, 1.0); prow.position.set(sd * 0.54, 0, 1.82);
        const winBand = P.boxM(0.48, 0.05, 1.85, M.WIN); winBand.position.set(sd * 0.54, 0.06, 0.10);
        // 3 outboard Class S/M mooring piers per flank with proportionally fitted craft!
        for (let b = -1; b <= 1; b++) {
          const pier = P.boxM(0.28, 0.05, 0.16, M.TRIM); pier.position.set(sd * 0.88, -0.02, b * 0.72);
          P.addDockingCollar(hero, sd * 1.03, -0.02, b * 0.72, 0.065, "x");
          const craftType = berthRoster[b + 1];
          const craftScale = craftType === "skiff" ? 1.55 : 1.75;
          const docked = makeDockedCraft(craftType, accent, craftScale);
          docked.position.set(sd * 1.18, 0.02, b * 0.72);
          const dBeacon = P.glowSprite(0xffd27a, 0.18, 0.88); dBeacon.position.set(sd * 1.06, 0.06, b * 0.72);
          hero.add(pier, docked, dBeacon);
        }
        P.addRadiatorWing(hero, sd * 0.98, 0.16, -0.82, 0.56, 0.74, sd, sd * 0.22);
        P.addPropellantTank(hero, sd * 0.54, -0.18, -1.18, 0.11, 0.42, M.FOIL);
        P.addRcsQuad(hero, sd * 0.78, 0.10, 1.42, 0.05);
        P.addRcsQuad(hero, sd * 0.78, -0.10, -1.42, 0.05);
        hero.add(hull, armorCap, keel, prow, winBand);
      });
      // Central 140 m through-deck pressurized landing bay + parked Class-S Mote & Skiff inside!
      const deckFloor = P.boxM(0.68, 0.06, 2.85, M.DARK); deckFloor.position.set(0, -0.11, 0);
      const runway = P.boxM(0.22, 0.065, 2.65, M.WIN); runway.position.set(0, -0.10, 0);
      const bayMote = makeDockedCraft("mote", accent, 1.15); bayMote.position.set(0, -0.02, 0.55);
      const baySkiff = makeDockedCraft("skiff", accent, 1.20); baySkiff.position.set(0, -0.01, -0.55);
      hero.add(deckFloor, runway, bayMote, baySkiff);
      for (let a = -2; a <= 2; a++) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 10, 28, Math.PI), M.TRIM);
        arch.position.set(0, 0.10, a * 0.52); hero.add(arch);
      }
      [-1.38, 1.38].forEach(zEnd => {
        const strobe = P.glowSprite(accent || 0x5ee7ff, 0.34, 0.82); strobe.position.set(0, 0.02, zEnd); hero.add(strobe);
      });
      const island = P.boxM(0.32, 0.44, 0.86, M.HULL); island.position.set(0.58, 0.38, -0.25);
      const bridgeWin = P.boxM(0.34, 0.09, 0.58, M.WIN); bridgeWin.position.set(0.58, 0.48, -0.18);
      const cupola = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), M.GLASS);
      cupola.position.set(0.58, 0.60, -0.22);
      const dishHub = new THREE.Group(); dishHub.position.set(0.58, 0.76, -0.42);
      P.addParabolicDish(dishHub, 0, 0, 0, 0.15, 0.065, "+z", M.FOIL);
      P.spin(dishHub, "y", 0.015);
      hero.add(island, bridgeWin, cupola, dishHub);
      [-0.64, -0.44, 0.44, 0.64].forEach(tx => P.addThruster(hero, tx, -0.02, -1.58, 0.10, accent || 0x7cc4ff, 0.62));
      P.addNavLights(hero, 1.15, 0.12, 1.25, 0.055);
      hero.scale.setScalar(0.1);
      g.add(hero);
      P.addDepGlow(g, 0.56);
      g.traverse(obj => { if (obj.isMesh && obj.material && !obj.material.transparent) { obj.castShadow = true; obj.receiveShadow = true; } });
      return g;
    }

    return {
      stationKindForNode: stationKindForNode,
      stationModel: stationModel,
      hyperjumpGateModel: hyperjumpGateModel,
      carrierFerryModel: carrierFerryModel
    };
  }

  const api = { createStationBuilders: createStationBuilders };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CursusFleetStations = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
