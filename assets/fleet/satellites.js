/* Cursus Fleet — 8 NASA/JPL-Scaled Orbital Satellites & Deep-Space Observatories
   Purpose-built optical, thermal, nuclear RTG & comms assemblies with real tripods,
   spreader bars, Kapton baffles, solar hinges, and magnetometer booms. */
(function (root) {
  "use strict";

  function createSatelliteBuilders(THREE, M, P) {
    const templates = {};

    function satelliteModel(kind, accent) {
      const key = kind + ":" + accent;
      if (templates[key]) return templates[key].clone();
      const g = new THREE.Group();
      const acc = M.accent(accent || 0x7cc4ff);

      if (kind === "telescope") {
        // Webb-Class L2 Observatory: 7-hex beryllium primary mirror + 3-strut secondary spider + 5-layer kite sunshield
        const backplane = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.040, 0.006, 6), M.DARK);
        backplane.rotation.x = Math.PI / 2; backplane.position.set(0, 0.018, 0.002); g.add(backplane);
        const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 6), M.FOIL);
        mirror.rotation.x = Math.PI / 2; mirror.position.set(0, 0.018, 0.007); g.add(mirror);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0028, 6, 6), M.TRIM);
        rim.position.set(0, 0.018, 0.009); g.add(rim);
        const baffle = P.cylZ(0.006, 0.008, 0.012, M.CARBON, 8); baffle.position.set(0, 0.018, 0.012); g.add(baffle);
        // 3-strut secondary mirror tripod
        const sec = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.006, 0.005, 8), M.DARK);
        sec.rotation.x = Math.PI / 2; sec.position.set(0, 0.018, 0.048); g.add(sec);
        [Math.PI / 2, -Math.PI / 6, -5 * Math.PI / 6].forEach(a => {
          const sx = Math.cos(a) * 0.017, sy = 0.018 + Math.sin(a) * 0.017;
          const strut = P.cylZ(0.0014, 0.0014, 0.044, M.TRIM, 6);
          strut.position.set(sx, sy, 0.028);
          strut.rotation.y = Math.cos(a) * 0.36;
          strut.rotation.x = Math.PI / 2 - Math.sin(a) * 0.36;
          g.add(strut);
        });
        // Aft ISIM cryogenic instrument module + spacecraft bus below shield
        const isim = P.boxM(0.022, 0.020, 0.018, M.GOTHIC); isim.position.set(0, 0.016, -0.010); g.add(isim);
        const bus = P.boxM(0.026, 0.014, 0.030, M.DARK); bus.position.set(0, -0.034, 0); g.add(bus);
        P.addParabolicDish(g, 0.014, -0.040, -0.012, 0.010, 0.004, "-y", M.HULL);
        // 5-layer tensioned kite sunshield
        for (let i = 0; i < 5; i++) {
          const sh = new THREE.Mesh(new THREE.ConeGeometry(0.068 - i * 0.0028, 0.0016, 4), M.SHIELD);
          sh.scale.set(0.75, 1, 1.38); sh.position.set(0, -0.008 - i * 0.0042, 0); g.add(sh);
        }
        const glint = P.glowSprite(0x9fd8ff, 0.046, 0.85); glint.position.set(0, 0.018, 0.050); g.add(glint);

      } else if (kind === "relay") {
        // Voyager Deep-Space Comm Relay: decagonal Kapton bus + tripod-feed dish + twin solar wings + RTG & mag booms
        const bus = P.cylY(0.017, 0.017, 0.022, M.FOIL, 10); g.add(bus);
        const busTrim = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0022, 6, 16), M.TRIM);
        busTrim.rotation.x = Math.PI / 2; g.add(busTrim);
        P.addParabolicDish(g, 0, 0, 0.020, 0.038, 0.016, "+z", M.HULL);
        P.addTrussBeam(g, 0, -0.008, -0.054, 0.005, 0.005, 0.095, 6);
        // RTG boom + scan optics arm
        const rtg = P.cylX(0.0038, 0.0038, 0.036, M.CARBON, 8); rtg.position.set(-0.032, -0.016, -0.012); g.add(rtg);
        [-1, 1].forEach(sd => {
          P.addSolarWing(g, sd * 0.054, 0, -0.004, 0.072, 0.024, sd, 0, 3);
        });
        const tx = P.glowSprite(accent, 0.050, 0.90); tx.position.set(0, 0, 0.046); g.add(tx);

      } else if (kind === "probe") {
        // Juno Tri-Blade Polar Orbiter: radiation-vault octagonal hub + dorsal dish + 3 hinged pinwheel solar wings
        const hub = P.cylY(0.019, 0.019, 0.017, M.FOIL, 8); g.add(hub);
        const cap = P.cylY(0.012, 0.017, 0.009, M.DARK, 8); cap.position.y = 0.012; g.add(cap);
        P.addParabolicDish(g, 0, 0.018, 0, 0.015, 0.006, "+y", M.HULL);
        for (let b = 0; b < 3; b++) {
          const ba = (b / 3) * Math.PI * 2;
          const arm = new THREE.Group(); arm.rotation.y = ba;
          P.addSolarWing(arm, 0.060, 0, 0, 0.088, 0.022, 1, 0, 4);
          if (b === 0) {
            const magTip = P.boxM(0.018, 0.004, 0.006, M.TRIM); magTip.position.set(0.112, 0, 0); arm.add(magTip);
          }
          g.add(arm);
        }
        const strobe = P.glowSprite(0xffe09a, 0.044, 0.88); strobe.position.y = 0.028; g.add(strobe);

      } else if (kind === "beacon") {
        // Roche-Corridor Orbital Nav Buoy: obsidian-brass octahedral spire + Kapton lower cone + braced harmonic ring
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.076, 6), M.GOTHIC); spire.position.y = 0.012; g.add(spire);
        const base = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.042, 6), M.FOIL); base.rotation.x = Math.PI; base.position.y = -0.044; g.add(base);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.0032, 8, 24), acc); ring.rotation.x = Math.PI / 2; g.add(ring);
        const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0018, 6, 24), M.TRIM); ringOuter.rotation.x = Math.PI / 2; g.add(ringOuter);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          const strut = P.boxM(0.030, 0.0025, 0.0025, M.TRIM); strut.position.set(Math.cos(a) * 0.016, 0, Math.sin(a) * 0.016); strut.rotation.y = -a; g.add(strut);
          const whip = P.cylY(0.001, 0.0014, 0.032, M.TRIM, 6); whip.position.set(Math.cos(a) * 0.022, 0.018, Math.sin(a) * 0.022); g.add(whip);
        }
        const light = P.glowSprite(accent, 0.056, 0.95); light.position.y = 0.054; g.add(light);

      } else if (kind === "cassini") {
        // Cassini-Huygens: tall 12-sided Kapton bus + wide tripod-feed dish + conical Huygens probe + 3 RTGs + mag boom
        const bus = P.cylY(0.016, 0.015, 0.030, M.FOIL, 12); g.add(bus);
        const aftEng = P.cylY(0.007, 0.011, 0.012, M.DARK, 10); aftEng.position.y = -0.020; g.add(aftEng);
        P.addParabolicDish(g, 0, 0.018, 0.006, 0.033, 0.013, "+z", M.HULL);
        const huygens = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.011, 14), M.TRIM);
        huygens.rotation.z = -Math.PI / 2; huygens.position.set(0.022, 0, 0); g.add(huygens);
        const huyRim = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.002, 6, 16), M.DARK);
        huyRim.rotation.y = Math.PI / 2; huyRim.position.set(0.018, 0, 0); g.add(huyRim);
        // 3 radial finned RTG nuclear booms
        for (let r = 0; r < 3; r++) {
          const ra = (r / 3) * Math.PI * 2 + 0.4;
          const rtg = P.cylY(0.0032, 0.0032, 0.022, M.CARBON, 8);
          rtg.position.set(Math.cos(ra) * 0.022, -0.014, Math.sin(ra) * 0.022);
          rtg.rotation.z = Math.cos(ra) * 0.9; rtg.rotation.x = Math.sin(ra) * 0.9;
          g.add(rtg);
        }
        P.addTrussBeam(g, -0.014, 0, -0.052, 0.0045, 0.0045, 0.092, 6);
        const rtgGlow = P.glowSprite(0xffb86b, 0.036, 0.82); rtgGlow.position.set(0, -0.022, -0.010); g.add(rtgGlow);

      } else if (kind === "roman") {
        // Nancy Grace Roman Wide-Field Telescope: ribbed optical barrel + beveled sun-hood + aft bus + solar sunshield
        const barrel = P.cylZ(0.018, 0.018, 0.058, M.HULL, 16); g.add(barrel);
        [-0.015, 0.005, 0.022].forEach(rz => {
          const rib = new THREE.Mesh(new THREE.TorusGeometry(0.0185, 0.0018, 6, 18), M.TRIM); rib.position.z = rz; g.add(rib);
        });
        const aperture = P.cylZ(0.016, 0.016, 0.005, M.FOIL, 16); aperture.position.set(0, 0, 0.030); g.add(aperture);
        const bus = P.cylZ(0.020, 0.019, 0.016, M.GOTHIC, 6); bus.position.set(0, 0, -0.034); g.add(bus);
        P.addParabolicDish(g, 0, 0.022, -0.034, 0.012, 0.005, "+y", M.HULL);
        P.addSolarWing(g, 0, -0.024, 0.002, 0.074, 0.048, 1, 0, 3);
        const glint = P.glowSprite(0x9fd8ff, 0.042, 0.86); glint.position.set(0, 0, 0.036); g.add(glint);

      } else if (kind === "helios") {
        // Parker Solar Probe / Helios: hexagonal carbon TPS + truss standoffs + Kapton umbra bus + swept cooling wings + FIELDS whips
        const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 6), M.CARBON);
        shield.rotation.x = Math.PI / 2; shield.position.set(0, 0, 0.026); g.add(shield);
        const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0022, 6, 6), M.TRIM);
        shieldRim.position.set(0, 0, 0.026); g.add(shieldRim);
        for (let s = 0; s < 3; s++) {
          const sa = (s / 3) * Math.PI * 2;
          const strut = P.cylZ(0.0015, 0.0015, 0.012, M.TRIM, 6);
          strut.position.set(Math.cos(sa) * 0.014, Math.sin(sa) * 0.014, 0.020); g.add(strut);
        }
        const bus = P.cylZ(0.012, 0.015, 0.036, M.FOIL, 6); bus.position.set(0, 0, 0.0); g.add(bus);
        const radRing = P.cylZ(0.017, 0.017, 0.008, M.RADIATOR, 6); radRing.position.set(0, 0, 0.012); g.add(radRing);
        [-1, 1].forEach(sd => {
          const w = P.boxM(0.048, 0.0024, 0.016, M.PANEL); w.position.set(sd * 0.034, 0, -0.014); w.rotation.y = sd * -0.35; g.add(w);
          const whip = P.cylZ(0.0009, 0.0012, 0.046, M.TRIM, 6); whip.position.set(sd * 0.024, 0.014, 0.036); whip.rotation.y = sd * 0.35; g.add(whip);
        });
        P.addSensorMast(g, 0, 0, -0.044, 0.052, 0.0016, "z");
        const corona = P.glowSprite(0xffd27a, 0.048, 0.90); corona.position.set(0, 0, 0.032); g.add(corona);

      } else if (kind === "kepler_craft") {
        // Kepler / Euclid Photometer: tapered Schmidt barrel + angled brass sunshade + hexagonal bus + wide solar wing
        const barrel = P.cylZ(0.016, 0.020, 0.052, M.DARK, 12); g.add(barrel);
        const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.016, 0.016, 12, 1, true), M.TRIM);
        hood.rotation.x = Math.PI / 2; hood.position.set(0, 0, 0.032); g.add(hood);
        const bus = P.cylZ(0.022, 0.022, 0.016, M.FOIL, 6); bus.position.set(0, 0, -0.030); g.add(bus);
        P.addParabolicDish(g, 0, 0.018, -0.030, 0.011, 0.005, "+y", M.HULL);
        P.addSolarWing(g, 0, -0.022, -0.006, 0.086, 0.026, 1, 0, 4);
        const ping = P.glowSprite(accent, 0.040, 0.85); ping.position.set(0, 0, 0.038); g.add(ping);
      }

      templates[key] = g;
      return g.clone();
    }

    return { satelliteModel: satelliteModel };
  }

  const api = { createSatelliteBuilders: createSatelliteBuilders };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CursusFleetSatellites = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
