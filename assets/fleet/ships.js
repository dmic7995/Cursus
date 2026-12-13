/* Cursus Fleet — 11 Purpose-Built Interplanetary Spacecraft
   Every vessel is constructed exclusively from mission-consistent modular sub-assemblies
   (zero generic overlays; geometry matches assets/fleet/specs.js 1:1). */
(function (root) {
  "use strict";

  function createShipBuilders(THREE, M, P) {
    const templates = {};

    function buildArchon(g, accent) {
      const acc = M.accent(accent);
      // Central obsidian armored keel & dorsal/ventral strakes
      g.add(P.boxM(0.086, 0.044, 0.44, M.GOTHIC));
      const dorsalDeck = P.boxM(0.056, 0.014, 0.36, M.HULL); dorsalDeck.position.set(0, 0.028, 0.01); g.add(dorsalDeck);
      const ventralKeel = P.boxM(0.042, 0.014, 0.34, M.DARK); ventralKeel.position.set(0, -0.028, -0.01); g.add(ventralKeel);
      // Faceted Whipple armored hex prow + bow telemetry mast
      const prow = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.115, 6), M.HULL);
      prow.rotation.x = Math.PI / 2; prow.scale.set(1.0, 0.72, 1.0); prow.position.z = 0.275; g.add(prow);
      const prowCollar = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.0045, 6, 18), M.TRIM);
      prowCollar.scale.set(1.0, 0.74, 1.0); prowCollar.position.z = 0.218; g.add(prowCollar);
      P.addSensorMast(g, 0, 0.008, 0.355, 0.068, 0.0022, "z");
      // Dorsal structural crest & brass hull ribs (clear of the central centrifuge ring bay)
      const crest = P.boxM(0.010, 0.044, 0.34, M.TRIM); crest.position.set(0, 0.036, 0.01); g.add(crest);
      [-0.17, -0.11, 0.11, 0.17].forEach(rz => {
        const rib = P.boxM(0.092, 0.050, 0.008, M.TRIM); rib.position.set(0, 0, rz); g.add(rib);
      });
      // Luminous cloister archive core encircled by dual canted astrolabe centrifuge rings
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.040, 1), acc);
      core.position.set(0, 0.008, -0.01); g.add(core);
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.0085, 10, 36), M.TRIM);
      r1.rotation.y = 0.25; r1.position.z = -0.01; g.add(r1);
      const r1Win = new THREE.Mesh(new THREE.TorusGeometry(0.110, 0.004, 6, 32), M.WIN);
      r1Win.rotation.y = 0.25; r1Win.position.z = -0.01; g.add(r1Win);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.006, 8, 32), acc);
      r2.rotation.x = Math.PI / 2; r2.rotation.y = -0.35; r2.position.z = -0.01; g.add(r2);
      // Recessed twin flank shuttle hangars & ventral radiator wings
      [-1, 1].forEach(sd => {
        const flank = P.boxM(0.038, 0.032, 0.26, M.HULL); flank.position.set(sd * 0.062, -0.002, -0.02); g.add(flank);
        P.addHangarBay(g, sd * 0.080, -0.002, -0.02, 0.014, 0.016, 0.19, sd);
        P.addRadiatorWing(g, sd * 0.082, -0.024, -0.145, 0.056, 0.082, sd, -sd * 0.28);
        P.addPropellantTank(g, sd * 0.034, -0.022, -0.175, 0.014, 0.064, M.FOIL);
        P.addRcsQuad(g, sd * 0.048, 0.018, 0.19, 0.0055);
        P.addRcsQuad(g, sd * 0.052, 0.018, -0.20, 0.0055);
      });
      // Aft terraced observatory citadel & polar spire (clear of centrifuge rings)
      const bridge = P.boxM(0.034, 0.028, 0.072, M.DARK); bridge.position.set(0, 0.042, -0.125); g.add(bridge);
      const bWin = P.boxM(0.036, 0.009, 0.052, M.WIN); bWin.position.set(0, 0.046, -0.122); g.add(bWin);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.084, 6), M.TRIM); spire.position.set(0, 0.088, -0.132); g.add(spire);
      P.addParabolicDish(g, 0, -0.038, 0.08, 0.016, 0.008, "-y", M.FOIL);
      // Quad capital magnetic-nozzle fusion thrusters
      [-0.048, -0.016, 0.016, 0.048].forEach(x => P.addThruster(g, x, -0.004, -0.232, 0.015, 0x9fd8ff, 0.125));
      P.addIonWake(g, -0.252, 0.28, 0.046, accent);
      P.addNavLights(g, 0.118, 0.012, 0.08);
    }

    function buildBastion(g, accent) {
      const acc = M.accent(accent);
      // Dense faceted composite-armor main hull & layered ventral keel
      g.add(P.boxM(0.078, 0.052, 0.39, M.GOTHIC));
      const topArmor = P.boxM(0.064, 0.012, 0.34, M.HULL); topArmor.position.set(0, 0.031, 0.01); g.add(topArmor);
      const botArmor = P.boxM(0.060, 0.014, 0.33, M.DARK); botArmor.position.set(0, -0.031, -0.01); g.add(botArmor);
      // Sloping armored hex ram-prow + Whipple bumper rim
      const prow = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.125, 6), M.HULL);
      prow.rotation.x = Math.PI / 2; prow.scale.set(0.94, 0.80, 1.0); prow.position.z = 0.255; g.add(prow);
      const prowBand = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.005, 6, 6), M.TRIM);
      prowBand.scale.set(0.94, 0.80, 1.0); prowBand.position.z = 0.196; g.add(prowBand);
      // 5 gilded gothic dorsal structural rib frames
      for (let rz = -0.12; rz <= 0.121; rz += 0.06) {
        const rib = P.boxM(0.086, 0.015, 0.012, M.TRIM); rib.position.set(0, 0.034, rz); g.add(rib);
      }
      // Low recessed armored CIC command citadel + rotating brass fire-control halo
      const bridge = P.boxM(0.044, 0.042, 0.096, M.HULL); bridge.position.set(0, 0.052, -0.076); g.add(bridge);
      const bCap = P.boxM(0.034, 0.014, 0.064, M.DARK); bCap.position.set(0, 0.076, -0.082); g.add(bCap);
      const bWin = P.boxM(0.046, 0.010, 0.066, M.WIN); bWin.position.set(0, 0.056, -0.066); g.add(bWin);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.0042, 8, 24), M.TRIM);
      halo.rotation.x = Math.PI / 2; halo.position.set(0, 0.092, -0.078); g.add(halo);
      // Shielded flank battery sponsons + flush armored radiator louvers + RCS blocks
      [-1, 1].forEach(sd => {
        const pod = P.boxM(0.040, 0.030, 0.21, M.HULL); pod.position.set(sd * 0.058, -0.004, -0.015); g.add(pod);
        const cap = P.boxM(0.032, 0.010, 0.18, M.DARK); cap.position.set(sd * 0.058, 0.015, -0.015); g.add(cap);
        const line = P.boxM(0.005, 0.007, 0.175, acc); line.position.set(sd * 0.079, 0.002, -0.015); g.add(line);
        const louver = P.boxM(0.014, 0.004, 0.11, M.RADIATOR); louver.position.set(sd * 0.044, -0.028, -0.08); g.add(louver);
        P.addRcsQuad(g, sd * 0.044, 0.016, 0.175, 0.006);
        P.addRcsQuad(g, sd * 0.046, -0.016, -0.178, 0.006);
      });
      // Triple heavy plasma drive bells
      [-0.040, 0, 0.040].forEach(x => P.addThruster(g, x, -0.004, -0.208, 0.017, 0xffb36b, 0.115));
      P.addIonWake(g, -0.23, 0.24, 0.038, 0xffb36b);
      P.addNavLights(g, 0.082, 0.010, 0.08);
    }

    function buildGalleon(g) {
      // Open twin-rail lattice spaceframe spines + cross-bracing girders
      [-1, 1].forEach(sd => {
        P.addTrussBeam(g, sd * 0.022, 0, 0.01, 0.014, 0.018, 0.37, 8);
      });
      [-0.12, -0.02, 0.08, 0.16].forEach(cz => {
        const brace = P.boxM(0.058, 0.008, 0.009, M.TRIM); brace.position.set(0, 0, cz); g.add(brace);
      });
      // Forward armored command cupola + axial docking nose collar
      const cupola = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), M.HULL);
      cupola.scale.set(1.15, 0.78, 1.32); cupola.position.set(0, 0.010, 0.222); g.add(cupola);
      const cWin = P.boxM(0.048, 0.010, 0.014, M.WIN); cWin.position.set(0, 0.016, 0.252); g.add(cWin);
      const cCap = P.boxM(0.036, 0.008, 0.042, M.DARK); cCap.position.set(0, 0.032, 0.215); g.add(cCap);
      P.addDockingCollar(g, 0, -0.002, 0.264, 0.012, "z");
      // 6 standardized octagonal Kapton-gold & titanium pressurized cargo drums in brass cradles
      for (let i = 0; i < 3; i++) {
        const z = 0.115 - i * 0.095;
        [-1, 1].forEach(sd => {
          P.addCargoDrum(g, sd * 0.048, 0, z, 0.027, 0.076, i === 1 ? M.FOIL : M.GOTHIC);
        });
      }
      // Aft engineering & reactor block + crew deck viewports + dorsal comms dish
      const aft = P.boxM(0.072, 0.050, 0.076, M.HULL); aft.position.set(0, 0.028, -0.175); g.add(aft);
      const aWin = P.boxM(0.062, 0.012, 0.008, M.WIN); aWin.position.set(0, 0.040, -0.136); g.add(aWin);
      P.addParabolicDish(g, 0, 0.062, -0.18, 0.015, 0.007, "+y", M.FOIL);
      // Twin canted ventral thermal radiator sails + aft propellant tanks + 2x2 quad torch bells
      [-1, 1].forEach(sd => {
        P.addRadiatorWing(g, sd * 0.078, -0.024, -0.155, 0.068, 0.098, sd, sd * 0.34);
        P.addPropellantTank(g, sd * 0.026, -0.020, -0.165, 0.014, 0.052, M.FOIL);
        P.addThruster(g, sd * 0.036, 0.010, -0.222, 0.0155, 0x7fc8ff, 0.105);
        P.addThruster(g, sd * 0.036, -0.014, -0.222, 0.0155, 0x7fc8ff, 0.105);
        P.addRcsQuad(g, sd * 0.034, 0.014, 0.20, 0.005);
      });
      P.addIonWake(g, -0.244, 0.22, 0.036, 0x7fc8ff);
      P.addNavLights(g, 0.082, 0.018, 0.20);
    }

    function buildAstrolabe(g, accent) {
      const acc = M.accent(accent);
      // Elongated lenticular titanium survey lab hull
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.072, 22, 16), M.HULL);
      lens.scale.set(1.24, 0.28, 1.92); lens.position.set(0, 0.006, 0.03); g.add(lens);
      const lensWin = new THREE.Mesh(new THREE.TorusGeometry(0.080, 0.0038, 6, 32), M.WIN);
      lensWin.rotation.x = Math.PI / 2; lensWin.scale.set(1.06, 1.56, 1.0); lensWin.position.set(0, 0.008, 0.03); g.add(lensWin);
      // Equatorial brass instrument & gravimetric calibration ring (spins slowly)
      const ringWrap = new THREE.Group();
      ringWrap.position.set(0, 0.006, 0.03);
      const brassRim = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.0052, 8, 36), M.TRIM);
      brassRim.rotation.x = Math.PI / 2; brassRim.scale.set(1.02, 1.54, 1.0);
      ringWrap.add(brassRim);
      g.add(ringWrap);
      // Dorsal crystal spectrometer dome + forward lidar interferometer mast + comms dish
      const optic = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), M.GLASS);
      optic.position.set(0, 0.024, 0.065); g.add(optic);
      const opticCore = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 8), M.accent(0x6ce0ff));
      opticCore.position.set(0, 0.023, 0.065); g.add(opticCore);
      const oGlow = P.glowSprite(0x6ce0ff, 0.082, 0.80); oGlow.position.set(0, 0.030, 0.065); g.add(oGlow);
      P.addSensorMast(g, 0, 0.006, 0.205, 0.076, 0.0020, "z");
      P.addParabolicDish(g, 0, 0.032, -0.035, 0.017, 0.008, "+y", M.FOIL);
      P.addDockingCollar(g, 0, -0.016, 0.03, 0.012, "y");
      // Swept outrigger spars isolating twin shielded plasma-ion drive nacelles
      [-1, 1].forEach(sd => {
        const spar = P.boxM(0.088, 0.007, 0.034, M.DARK); spar.position.set(sd * 0.074, 0, -0.056); spar.rotation.y = -sd * 0.35; g.add(spar);
        const trimSpar = P.boxM(0.086, 0.009, 0.007, M.TRIM); trimSpar.position.set(sd * 0.074, 0, -0.044); trimSpar.rotation.y = -sd * 0.35; g.add(trimSpar);
        const outrigger = P.cylZ(0.014, 0.012, 0.195, M.GOTHIC, 14); outrigger.position.set(sd * 0.114, 0.008, -0.085); g.add(outrigger);
        const capF = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.028, 12), M.TRIM);
        capF.rotation.x = Math.PI / 2; capF.position.set(sd * 0.114, 0.008, 0.026); g.add(capF);
        const rail = P.boxM(0.0045, 0.0075, 0.155, acc); rail.position.set(sd * 0.128, 0.008, -0.085); g.add(rail);
        P.addRadiatorWing(g, sd * 0.114, -0.016, -0.10, 0.030, 0.078, sd, sd * 0.85);
        P.addThruster(g, sd * 0.114, 0.008, -0.186, 0.0125, 0x70d8ff, 0.095);
      });
      P.addIonWake(g, -0.202, 0.21, 0.030, 0x70d8ff);
      P.addNavLights(g, 0.128, 0.012, -0.02);
    }

    function buildIonCruiser(g) {
      // Pure Dawn/Psyche solar-electric architecture — octagonal thermal-blanketed bus
      const bus = P.cylZ(0.022, 0.022, 0.078, M.HULL, 8); g.add(bus);
      const foilMid = P.cylZ(0.0235, 0.0235, 0.040, M.FOIL, 8); foilMid.position.z = -0.004; g.add(foilMid);
      const noseCap = P.cylZ(0.016, 0.022, 0.014, M.DARK, 8); noseCap.position.z = 0.044; g.add(noseCap);
      const busCollar = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0028, 6, 16), M.TRIM);
      busCollar.position.z = 0.034; g.add(busCollar);
      // Dorsal Ka-band parabolic dish with tripod feed + star tracker + magnetometer boom
      P.addParabolicDish(g, 0, 0.026, 0.016, 0.024, 0.011, "+z", M.FOIL);
      P.addSensorMast(g, 0, -0.014, 0.068, 0.056, 0.0018, "z");
      // Twin ultra-wide 4-segment hinged photovoltaic solar wings
      [-1, 1].forEach(sd => {
        P.addSolarWing(g, sd * 0.102, 0, -0.004, 0.155, 0.038, sd, 0, 4);
        P.addPropellantTank(g, sd * 0.018, -0.015, -0.028, 0.0105, 0, M.FOIL);
      });
      // Triple clustered Hall-effect xenon ion thruster array
      P.addIonCluster(g, 0, 0, -0.044, 0.015, 0x5ee7ff, 0.135);
      P.addIonWake(g, -0.064, 0.24, 0.016, 0x5ee7ff);
      P.addNavLights(g, 0.178, 0.004, -0.004, 0.0042);
    }

    function buildLancer(g, accent) {
      const acc = M.accent(accent);
      // Twin-catamaran forward-swept needle keels with faceted sensor prows & outboard radiator vanes
      [-1, 1].forEach(sd => {
        const keel = P.cylZ(0.015, 0.020, 0.30, M.HULL, 10); keel.position.set(sd * 0.045, 0, 0); g.add(keel);
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0028, 6, 12), M.TRIM);
        rib.position.set(sd * 0.045, 0, 0.06); g.add(rib);
        const prow = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.072, 8), M.DARK);
        prow.rotation.x = Math.PI / 2; prow.position.set(sd * 0.045, 0, 0.186); g.add(prow);
        P.addRadiatorWing(g, sd * 0.080, 0, -0.045, 0.046, 0.115, sd, 0);
        P.addThruster(g, sd * 0.045, 0, -0.160, 0.015, 0x8fd0ff, 0.105);
        P.addRcsQuad(g, sd * 0.045, 0.016, 0.13, 0.0045);
      });
      // Recessed central armored core hull + sapphire flight visor + mid-ship brass gyro-collar
      const hull = P.boxM(0.078, 0.026, 0.185, M.GOTHIC); hull.position.set(0, 0.005, 0.01); g.add(hull);
      const visor = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), M.GLASS);
      visor.scale.set(1.15, 0.54, 1.48); visor.position.set(0, 0.022, 0.062); g.add(visor);
      const bridgeTrim = P.boxM(0.034, 0.006, 0.056, M.TRIM); bridgeTrim.position.set(0, 0.018, 0.02); g.add(bridgeTrim);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.0048, 8, 26), M.TRIM); collar.position.z = -0.042; g.add(collar);
      const stripe = P.boxM(0.008, 0.005, 0.185, acc); stripe.position.set(0, 0.021, -0.01); g.add(stripe);
      P.addSensorMast(g, 0, 0.014, 0.135, 0.054, 0.0018, "z");
      P.addDockingCollar(g, 0, -0.012, 0.02, 0.011, "y");
      P.addIonWake(g, -0.18, 0.19, 0.024, 0x8fd0ff);
      P.addNavLights(g, 0.102, 0.004, -0.045, 0.0046);
    }

    function buildVesper(g, accent) {
      const acc = M.accent(accent);
      // Faceted gilded Kapton-foil arrowhead hull
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.30, 8), M.FOIL);
      body.rotation.x = Math.PI / 2; body.scale.set(1.06, 0.45, 1.0); body.position.z = 0.03; g.add(body);
      const dorsalSpine = P.boxM(0.014, 0.012, 0.20, M.GOTHIC); dorsalSpine.position.set(0, 0.015, -0.02); g.add(dorsalSpine);
      // Flush sapphire flight canopy & dorsal stabilizer comms fin
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.020, 14, 10), M.GLASS);
      canopy.scale.set(0.82, 0.50, 2.0); canopy.position.set(0, 0.017, 0.046); g.add(canopy);
      const fin = P.boxM(0.006, 0.044, 0.096, M.TRIM); fin.position.set(0, 0.028, -0.062); g.add(fin);
      const finRad = P.boxM(0.003, 0.032, 0.058, M.RADIATOR); finRad.position.set(0, 0.028, -0.072); g.add(finRad);
      // Swept crescent radiator wings with luminous field-conductor leading edges
      [-1, 1].forEach(sd => {
        const wing = P.boxM(0.148, 0.006, 0.068, M.GOTHIC); wing.position.set(sd * 0.076, -0.002, -0.052); wing.rotation.y = -sd * 0.52; g.add(wing);
        const radStrip = P.boxM(0.110, 0.007, 0.024, M.RADIATOR); radStrip.position.set(sd * 0.076, -0.002, -0.068); radStrip.rotation.y = -sd * 0.52; g.add(radStrip);
        const edge = P.boxM(0.144, 0.0045, 0.008, acc); edge.position.set(sd * 0.078, 0.002, -0.022); edge.rotation.y = -sd * 0.52; g.add(edge);
        P.addRcsQuad(g, sd * 0.026, -0.010, -0.09, 0.004);
      });
      // Dual-hoop stern harmonic magnetic-focus drive ring + radial struts
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.007, 10, 28), acc); ring.position.z = -0.135; g.add(ring);
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.0042, 6, 28), M.TRIM); ringB.position.z = -0.135; g.add(ringB);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
        const strut = P.boxM(0.004, 0.034, 0.008, M.DARK);
        strut.position.set(Math.cos(a) * 0.032, Math.sin(a) * 0.032, -0.135);
        strut.rotation.z = a - Math.PI / 2;
        g.add(strut);
      }
      P.addThruster(g, 0, 0, -0.135, 0.017, accent, 0.12);
      P.addIonWake(g, -0.16, 0.21, 0.026, accent);
      P.addNavLights(g, 0.140, 0.004, -0.085, 0.0044);
    }

    function buildCaravel(g) {
      // Streamlined pressurized clipper cargo hold with brass hull bands
      const hull = new THREE.Mesh(new THREE.SphereGeometry(0.048, 18, 14), M.HULL);
      hull.scale.set(0.92, 0.62, 2.08); g.add(hull);
      [-0.045, 0.0, 0.045].forEach(bz => {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.0028, 6, 22), M.TRIM);
        band.scale.set(1.02, 0.70, 1.0); band.position.z = bz; g.add(band);
      });
      // Forward lantern bridge gallery + dorsal spine rail + ventral docking airlock
      const bridge = P.boxM(0.036, 0.016, 0.034, M.WIN); bridge.position.set(0, 0.024, 0.078); g.add(bridge);
      const bRoof = P.boxM(0.038, 0.005, 0.038, M.DARK); bRoof.position.set(0, 0.033, 0.076); g.add(bRoof);
      const spine = P.boxM(0.012, 0.010, 0.175, M.TRIM); spine.position.set(0, 0.030, -0.005); g.add(spine);
      P.addDockingCollar(g, 0, -0.028, 0.015, 0.011, "y");
      // Twin canted dorsal thermal/solar sails + underslung plasma thruster pods
      [-1, 1].forEach(sd => {
        P.addSolarWing(g, sd * 0.070, 0.020, -0.015, 0.090, 0.056, sd, sd * 0.32, 3);
        const pylon = P.boxM(0.026, 0.008, 0.042, M.DARK); pylon.position.set(sd * 0.044, -0.006, -0.020); g.add(pylon);
        const pod = P.cylZ(0.014, 0.016, 0.088, M.DARK, 12); pod.position.set(sd * 0.062, -0.006, -0.025); g.add(pod);
        const podTrim = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0025, 6, 14), M.TRIM);
        podTrim.position.set(sd * 0.062, -0.006, -0.056); g.add(podTrim);
        P.addThruster(g, sd * 0.062, -0.006, -0.072, 0.012, 0xffb84d, 0.088);
        P.addRcsQuad(g, sd * 0.036, 0.006, 0.065, 0.004);
      });
      // Central amber magnetic-confinement fusion core dome aft
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 12), M.accent(0xffb84d));
      core.position.set(0, 0, -0.102); g.add(core);
      const cage = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.003, 6, 20), M.TRIM);
      cage.position.set(0, 0, -0.098); g.add(cage);
      P.addIonWake(g, -0.12, 0.20, 0.026, 0xffb84d);
      P.addNavLights(g, 0.112, 0.030, -0.015, 0.0044);
    }

    function buildLanderFerry(g) {
      // Pure NASA Orion / Artemis crew capsule + ESM service module (no battleship bridge!)
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.028, 16), M.HULL);
      cap.rotation.x = Math.PI / 2; cap.position.set(0, 0, 0.034); g.add(cap);
      // Forward axial docking ring + cabin viewport strip + ablative heat shield collar
      P.addDockingCollar(g, 0, 0, 0.048, 0.009, "z");
      const capWin = P.boxM(0.016, 0.005, 0.006, M.GLASS); capWin.position.set(0, 0.014, 0.034); g.add(capWin);
      const shield = P.cylZ(0.0255, 0.0245, 0.006, M.CARBON, 16); shield.position.set(0, 0, 0.019); g.add(shield);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0245, 0.0026, 6, 18), M.TRIM);
      ring.position.set(0, 0, 0.017); g.add(ring);
      // Cylindrical European-style service module with radiator panel band & 4 RCS pods
      const sm = P.cylZ(0.022, 0.022, 0.042, M.DARK, 16); sm.position.set(0, 0, -0.004); g.add(sm);
      const smRad = P.cylZ(0.0226, 0.0226, 0.020, M.RADIATOR, 16); smRad.position.set(0, 0, -0.006); g.add(smRad);
      const aftRing = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0024, 6, 16), M.TRIM);
      aftRing.position.set(0, 0, -0.024); g.add(aftRing);
      for (let w = 0; w < 4; w++) {
        const wa = (w * Math.PI) / 2 + Math.PI / 4;
        const wg = new THREE.Group(); wg.rotation.z = wa;
        P.addSolarWing(wg, 0.056, 0, -0.006, 0.068, 0.018, 1, 0, 3);
        g.add(wg);
        const ra = (w * Math.PI) / 2;
        P.addRcsQuad(g, Math.cos(ra) * 0.023, Math.sin(ra) * 0.023, -0.012, 0.0032);
      }
      P.addThruster(g, 0, 0, -0.032, 0.013, 0x9fd8ff, 0.095);
      P.addIonWake(g, -0.046, 0.16, 0.012, 0x9fd8ff);
      P.addNavLights(g, 0.092, 0.004, -0.006, 0.0038);
    }

    function buildSkiff(g, accent) {
      const acc = M.accent(accent);
      // Rugged chamfered octagonal utility work chassis with tubular brass roll-cage
      g.add(P.boxM(0.068, 0.050, 0.122, M.HULL));
      const frameTop = P.boxM(0.072, 0.006, 0.112, M.DARK); frameTop.position.set(0, 0.026, -0.002); g.add(frameTop);
      const frameBot = P.boxM(0.064, 0.008, 0.104, M.DARK); frameBot.position.set(0, -0.026, -0.004); g.add(frameBot);
      // Wide panoramic forward glass work cockpit + tubular brass roll-cage guard + dorsal airlock
      const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 12), M.GLASS);
      cockpit.scale.set(1.12, 0.80, 1.05); cockpit.position.set(0, 0.030, 0.034); g.add(cockpit);
      const cage = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.004, 6, 18, Math.PI), M.TRIM);
      cage.position.set(0, 0.024, 0.022); g.add(cage);
      const cage2 = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0032, 6, 16, Math.PI), M.TRIM);
      cage2.position.set(0, 0.024, 0.042); g.add(cage2);
      P.addDockingCollar(g, 0, 0.028, -0.028, 0.014, "y");
      // Twin Kapton-gold spherical propellant tanks + articulated magnetic grapple arms + RCS quads
      [-1, 1].forEach(sd => {
        P.addPropellantTank(g, sd * 0.044, 0.014, -0.018, 0.026, 0, M.FOIL);
        const arm = P.boxM(0.010, 0.010, 0.095, M.DARK); arm.position.set(sd * 0.032, -0.004, 0.10); arm.rotation.y = -sd * 0.22; g.add(arm);
        const wrist = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), M.TRIM); wrist.position.set(sd * 0.022, -0.004, 0.144); g.add(wrist);
        const claw = P.boxM(0.024, 0.010, 0.010, acc); claw.position.set(sd * 0.016, -0.004, 0.150); g.add(claw);
        P.addRcsQuad(g, sd * 0.038, -0.020, 0.042, 0.0042);
        P.addRcsQuad(g, sd * 0.038, -0.020, -0.048, 0.0042);
      });
      P.addThruster(g, 0, -0.002, -0.082, 0.026, 0x7fc8ff, 0.115);
      P.addIonWake(g, -0.104, 0.16, 0.022, 0x7fc8ff);
      P.addNavLights(g, 0.070, 0.022, 0.04, 0.0042);
    }

    function buildMote(g, accent) {
      const acc = M.accent(accent);
      // Razor-faceted hexagonal sprint needle fuselage + forward laser-comms needle
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.040, 0.275, 6), M.HULL);
      body.rotation.x = Math.PI / 2; body.position.z = 0.025; g.add(body);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0032, 6, 12), M.TRIM);
      collar.position.z = -0.085; g.add(collar);
      P.addSensorMast(g, 0, 0, 0.185, 0.055, 0.0014, "z");
      // Flush sapphire avionics canopy
      const visor = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), M.GLASS);
      visor.scale.set(0.85, 0.52, 1.92); visor.position.set(0, 0.017, 0.042); g.add(visor);
      // Three 120-degree radial swept radiator-stabilizer fins with luminous leading edges
      for (let f = 0; f < 3; f++) {
        const fa = (f / 3) * Math.PI * 2 + Math.PI / 6;
        const finG = new THREE.Group(); finG.rotation.z = fa;
        const fin = P.boxM(0.086, 0.0045, 0.068, M.GOTHIC); fin.position.set(0.048, 0, -0.062); fin.rotation.y = -0.45;
        const rad = P.boxM(0.060, 0.0052, 0.024, M.RADIATOR); rad.position.set(0.048, 0, -0.074); rad.rotation.y = -0.45;
        const tip = P.boxM(0.084, 0.0045, 0.007, acc); tip.position.set(0.050, 0, -0.032); tip.rotation.y = -0.45;
        finG.add(fin, rad, tip); g.add(finG);
      }
      P.addThruster(g, 0, 0, -0.115, 0.016, 0xffa852, 0.115);
      P.addIonWake(g, -0.138, 0.23, 0.018, 0xffa852);
      P.addNavLights(g, 0.084, 0.008, -0.065, 0.0038);
    }

    const BUILDERS = {
      archon: buildArchon,
      bastion: buildBastion,
      galleon: buildGalleon,
      astrolabe: buildAstrolabe,
      ion_cruiser: buildIonCruiser,
      lancer: buildLancer,
      vesper: buildVesper,
      caravel: buildCaravel,
      lander_ferry: buildLanderFerry,
      skiff: buildSkiff,
      mote: buildMote
    };

    function shipModel(type, accent) {
      const key = type + ":" + accent;
      if (templates[key]) return templates[key].clone();
      const g = new THREE.Group();
      const fn = BUILDERS[type] || buildLancer;
      fn(g, accent || 0x7cc4ff);
      P.addDepGlow(g, 0.34);
      templates[key] = g;
      return g.clone();
    }

    return { shipModel: shipModel, BUILDERS: BUILDERS };
  }

  const api = { createShipBuilders: createShipBuilders };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CursusFleetShips = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
