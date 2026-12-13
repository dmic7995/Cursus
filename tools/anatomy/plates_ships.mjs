/* Anatomy Isometric Technical Blueprint Plates — 11 Interplanetary Spacecraft
   Every subsystem ID matches assets/fleet/specs.js 1:1 for interactive highlighting & explode. */
import { createBuilder, fitWorld } from "./kit_parts.mjs";

export const SHIP_PLATES = {
  /* 09 — Archon Ark: Capital Ring-Cathedral Ark */
  archon(spec) {
    const P = fitWorld([
      [-128, -68, -46], [136, 68, 56], [-115, 0, -40], [120, 0, 52]
    ], { azimuth: 42, elevation: 27 });
    const B = createBuilder(P, {
      keel: [48, 0, 0],
      rings: [0, 0, 56],
      core: [-16, 0, 96],
      hangars: { x: 0, y: 68, z: -18, mirrorY: true },
      drive: [-82, 0, 0]
    });
    B.datumPlinth({ x: -118, y: -56, w: 240, d: 112, r: 6 }, -44, "FIG 09 ARCHON");
    // Central obsidian spine keel + dorsal crest + faceted hex prow + bow mast
    B.slab("keel", { x: -86, y: -20, w: 164, d: 40, r: 4 }, -14, 24, { tone: "mid", seams: [-6, 2], groove: true, rivets: true });
    B.slab("keel", { x: -74, y: -5, w: 140, d: 10, r: 2 }, 10, 12, { tone: "hi", bevel: 0.5 });
    B.turned("keel", [78, 0, -2], [1, 0, 0], [[0, 21], [10, 20], [34, 10, 1], [46, 3, 1], [50, 0]], {
      tone: "hi", seams: [[10, 20, -0.3], [26, 13, -0.4]], bolts: [[6, 20, 10]]
    });
    B.turned("keel", [126, 0, -2], [1, 0, 0], [[0, 3], [22, 1.4], [24, 0]], { tone: "mid" });
    // Dual canted astrolabe centrifuge rings + central luminous cloister core + aft observatory spire
    B.torusTube("rings", [-4, 0, 2], [0.92, 0.34, 0.18], 48, 3.8, { tone: "hi", segs: 32, maxLength: 28 });
    B.torusTube("rings", [-4, 0, 2], [0.22, -0.32, 0.92], 39, 2.8, { tone: "mid", segs: 28, maxLength: 28 });
    B.ball("core", [-4, 0, 2], 14, { tone: "hi", lit: true, bias: 0.3 });
    B.slab("core", { x: -64, y: -12, w: 32, d: 24, r: 3 }, 10, 16, { tone: "hi", seams: [18], rivets: true });
    B.turned("core", [-50, 0, 26], [0, 0, 1], [[0, 7.5], [16, 4.2, 1], [30, 1.0], [32, 0]], { tone: "hi", lit: true });
    // Flank shuttle hangar sponsons + ventral radiators
    for (const sd of [-1, 1]) {
      B.slab("hangars", { x: -56, y: sd > 0 ? 22 : -40, w: 104, d: 18, r: 3 }, -10, 18, {
        tone: "hi", seams: [-1], groove: true, rivets: true
      });
      B.viewports("hangars", -42, sd > 0 ? 25 : -37, 74, 6, 8, 5, { tone: "lit" });
      B.wing("hangars", { x: -82, y: sd > 0 ? 40 : -64, w: 46, d: 24, r: 1.2 }, -14, 2, { tone: "lo", cols: 5, rows: 2 });
    }
    // Propellant feed pipes & quad capital fusion bells
    for (const py of [-18, -6, 6, 18]) {
      B.thrusterBell("drive", [-86, py, -4], [-1, 0, 0], 6.4, 24, { lit: Math.abs(py) < 10 });
    }
    for (const sd of [-1, 1]) {
      B.turned("drive", [-72, sd * 14, -18], [1, 0, 0], [[0, 5.5], [22, 5.5]], { tone: "mid", seams: [[11, 5.5, 0]] });
      B.pipe("drive", [[-72, sd * 14, -18], [-82, sd * 14, -18], [-84, sd * 18, -8]], 1.8, { tone: "mid" });
    }
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 10 — Bastion Monitor: Heavy Armored Planetary Defense Monitor */
  bastion(spec) {
    const P = fitWorld([[-122, -62, -46], [128, 62, 56]], { azimuth: 42, elevation: 28 });
    const B = createBuilder(P, {
      armor: [44, 0, 0],
      citadel: [-14, 0, 74],
      sponsons: { x: 0, y: 66, z: 0, mirrorY: true },
      thermal: { x: -12, y: 34, z: -48, mirrorY: true },
      drive: [-84, 0, 0]
    });
    B.datumPlinth({ x: -112, y: -52, w: 224, d: 104, r: 6 }, -42, "FIG 10 BASTION");
    // Armored polygonal hull + 5 dorsal structural ribs + hex ram-prow
    B.slab("armor", { x: -82, y: -24, w: 158, d: 48, r: 4 }, -16, 30, { tone: "mid", seams: [-6, 4], groove: true, rivets: true });
    for (const rx of [-54, -27, 0, 27, 54]) {
      B.slab("armor", { x: rx - 4, y: -27, w: 8, d: 54, r: 1.5 }, 12, 7, { tone: "hi", bevel: 0.4 });
    }
    B.turned("armor", [76, 0, -1], [1, 0, 0], [[0, 24], [12, 22], [38, 11, 1], [48, 0]], {
      tone: "hi", seams: [[12, 22, -0.35], [26, 16, -0.4]], bolts: [[6, 23, 12]]
    });
    // Low recessed armored CIC bridge + rotating sensor halo
    B.slab("citadel", { x: -56, y: -15, w: 46, d: 30, r: 3 }, 14, 22, { tone: "hi", seams: [24], groove: true, rivets: true });
    B.viewports("citadel", -50, -10, 34, 6, 36, 4, { tone: "lit" });
    B.ring("citadel", [-33, 0, 44], [0, 0, 1], 14, 19, 3.2, { tone: "hi", lit: true, bolts: 12 });
    // Twin armored flank battery sponsons
    for (const sd of [-1, 1]) {
      B.slab("sponsons", { x: -50, y: sd > 0 ? 25 : -43, w: 96, d: 18, r: 3 }, -12, 20, { tone: "hi", seams: [-2], rivets: true });
      B.slab("sponsons", { x: -38, y: sd > 0 ? 43 : -47, w: 72, d: 4, r: 1 }, -4, 6, { tone: "hi", lit: true });
      B.wing("thermal", { x: -64, y: sd > 0 ? 12 : -28, w: 54, d: 16, r: 1 }, -19, 2.2, { tone: "lo", cols: 6, rows: 2 });
    }
    // Triple heavy plasma drive bells + feed pipes
    for (const py of [-16, 0, 16]) {
      B.thrusterBell("drive", [-82, py, -2], [-1, 0, 0], 7.8, 26, { lit: py === 0 });
    }
    B.pipe("drive", [[-70, 18, -14], [-82, 18, -14], [-84, 16, -4]], 2.0, { tone: "mid" });
    B.pipe("drive", [[-70, -18, -14], [-82, -18, -14], [-84, -16, -4]], 2.0, { tone: "mid" });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 11 — Galleon Bulk Hauler: Modular Spaceframe Freighter */
  galleon(spec) {
    const P = fitWorld([[-128, -68, -46], [134, 68, 50]], { azimuth: 43, elevation: 28 });
    const B = createBuilder(P, {
      spine: [0, 0, 0],
      cargo: { x: 0, y: 66, z: 22, mirrorY: true },
      bridge: { x: 58, y: 0, z: 46, mirrorX: true },
      radiators: { x: -24, y: 58, z: -48, mirrorY: true },
      drive: [-86, 0, 0]
    });
    B.datumPlinth({ x: -116, y: -56, w: 236, d: 112, r: 6 }, -44, "FIG 11 GALLEON");
    // Twin open spaceframe spine girders & cross-braces
    for (const sd of [-1, 1]) {
      B.slab("spine", { x: -84, y: sd * 11 - 4, w: 170, d: 8, r: 1.5 }, -7, 14, { tone: "mid", seams: [0] });
    }
    for (const bx of [-60, -20, 20, 60]) {
      B.slab("spine", { x: bx - 3, y: -15, w: 6, d: 30, r: 1 }, -5, 10, { tone: "lo" });
    }
    // 6 octagonal Kapton-gold & titanium cargo drums split around their brass cradle rings (band -> ring -> band)
    for (let i = 0; i < 3; i++) {
      const cx = 42 - i * 44;
      for (const sd of [-1, 1]) {
        const tone = i === 1 ? "hi" : "mid";
        B.turned("cargo", [cx - 16, sd * 27, 0], [1, 0, 0], [
          [0, 11], [3, 13], [14.4, 13]
        ], { tone, lit: i === 1, seams: [[7, 13, 0]], steps: 14 });
        B.ring("cargo", [cx, sd * 27, 0], [1, 0, 0], 13, 15.2, 3.2, { tone: "hi", steps: 18 });
        B.turned("cargo", [cx + 1.6, sd * 27, 0], [1, 0, 0], [
          [0, 13], [11.4, 13], [14.4, 11]
        ], { tone, lit: i === 1, seams: [[7, 13, 0]], steps: 14 });
      }
    }
    // Forward cupola command bridge + axial docking nose + aft engineering block
    B.turned("bridge", [84, 0, 4], [1, 0, 0], [[0, 15], [14, 16, 1], [28, 11, 1], [36, 4], [38, 0]], {
      tone: "hi", seams: [[14, 16, 0]], bolts: [[4, 15, 8]]
    });
    B.dockingCollar("bridge", [122, 0, 2], [1, 0, 0], 6.5, 3.2, { tone: "hi" });
    B.slab("bridge", { x: -92, y: -22, w: 34, d: 44, r: 3 }, 6, 24, { tone: "hi", seams: [18], groove: true, rivets: true });
    B.dish("bridge", [-76, 0, 31], [0, 0, 1], 10, 4.5, { tone: "hi" });
    // Twin canted ventral cooling radiator sails
    for (const sd of [-1, 1]) {
      B.wing("radiators", { x: -94, y: sd > 0 ? 22 : -58, w: 48, d: 36, r: 1.5 }, -18, 2.2, { tone: "mid", cols: 5, rows: 3 });
      B.thrusterBell("drive", [-92, sd * 14, 5], [-1, 0, 0], 6.2, 22, { lit: sd > 0 });
      B.thrusterBell("drive", [-92, sd * 14, -9], [-1, 0, 0], 6.2, 22);
    }
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 12 — Astrolabe Explorer: Deep-Space Harmonic Survey Cruiser */
  astrolabe(spec) {
    const P = fitWorld([[-120, -68, -42], [128, 68, 48]], { azimuth: 44, elevation: 30 });
    const B = createBuilder(P, {
      lens: [42, 0, 0],
      optic: [14, 0, 72],
      spars: { x: -12, y: 42, z: 0, mirrorY: true },
      nacelles: { x: -56, y: 74, z: 0, mirrorY: true }
    });
    B.datumPlinth({ x: -108, y: -56, w: 220, d: 112, r: 6 }, -40, "FIG 12 ASTROLABE");
    // Elongated lenticular hull + rotating brass equatorial instrument ring
    B.cyl("lens", 16, 0, 44, -8, 16, { tone: "hi", bevel: 1.0, steps: 44, seams: [0], topRing: true });
    B.ring("lens", [16, 0, 0], [0, 0, 1], 47, 53, 4.5, { tone: "hi", bolts: 16, steps: 48 });
    // Optical spectrometer dome + forward lidar boom + dorsal dish
    B.ball("optic", [24, 0, 13], 13, { tone: "hi", lit: true });
    B.turned("optic", [62, 0, 0], [1, 0, 0], [[0, 3.2], [44, 1.4], [46, 0]], { tone: "mid" });
    B.dish("optic", [-14, 0, 10], [0, 0, 1], 11, 5, { tone: "hi" });
    // Swept outrigger spars + twin ion-plasma drive nacelles
    for (const sd of [-1, 1]) {
      B.slab("spars", { x: -46, y: sd > 0 ? 18 : -54, w: 20, d: 36, r: 2 }, -3, 6, { tone: "mid", bevel: 0.4 });
      B.turned("nacelles", [-96, sd * 56, 2], [1, 0, 0], [
        [0, 6.5], [76, 8.2], [90, 4.5, 1], [96, 0]
      ], { tone: "hi", seams: [[26, 7.2, 0], [54, 7.8, 0]], bolts: [[10, 7.0, 8]] });
      B.wing("nacelles", { x: -82, y: sd > 0 ? 64 : -80, w: 42, d: 16, r: 1 }, 0, 1.8, { tone: "lo", cols: 4, rows: 2 });
      B.thrusterBell("nacelles", [-96, sd * 56, 2], [-1, 0, 0], 6.4, 20, { lit: sd > 0 });
    }
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 13 — Ion Cruiser (Dawn/Psyche): Solar-Electric Hall-Ion Cruiser */
  ion_cruiser(spec) {
    const P = fitWorld([[-90, -118, -38], [96, 118, 44]], { azimuth: 46, elevation: 30 });
    const B = createBuilder(P, {
      bus: [0, 0, 0],
      comms: [54, 0, 62],
      wings: { x: 0, y: 78, z: 0, mirrorY: true },
      ion: [-76, 0, 0]
    });
    B.datumPlinth({ x: -78, y: -96, w: 156, d: 192, r: 6 }, -36, "FIG 13 ION CRUISER");
    // Octagonal Kapton-wrapped spacecraft bus
    B.turned("bus", [-30, 0, 0], [1, 0, 0], [[0, 15], [8, 16], [56, 16], [64, 12], [68, 0]], {
      tone: "mid", seams: [[20, 16, 0], [42, 16, 0]], bolts: [[12, 16, 8]], steps: 16
    });
    // Dorsal Ka-band high-gain parabolic dish + magnetometer boom
    B.dish("comms", [12, 0, 18], [0.55, 0, 0.84], 16, 7, { tone: "hi", lit: true });
    B.turned("comms", [38, 0, -6], [1, 0, 0], [[0, 2.2], [38, 1.2], [40, 0]], { tone: "mid" });
    // Twin ultra-wide 4-segment hinged photovoltaic solar wings
    for (const sd of [-1, 1]) {
      B.slab("wings", { x: -8, y: sd > 0 ? 16 : -26, w: 14, d: 10, r: 1.5 }, -2, 4, { tone: "lo" });
      B.wing("wings", { x: -16, y: sd > 0 ? 26 : -114, w: 30, d: 88, r: 1.2 }, -1.5, 2.4, {
        tone: "hi", cols: 2, rows: 8
      });
    }
    // Spherical xenon tanks + triple Hall-effect ion thruster cluster
    for (const sd of [-1, 1]) {
      B.ball("ion", [-22, sd * 14, -10], 7.5, { tone: "hi" });
      B.pipe("ion", [[-22, sd * 14, -10], [-36, sd * 14, -10], [-36, sd * 6, -2]], 1.5, { tone: "mid" });
    }
    B.turned("ion", [-32, 0, 0], [-1, 0, 0], [[0, 13], [14, 11]], { tone: "hi", lit: true, bolts: [[12, 9, 6]] });
    B.ring("ion", [-46, 0, 0], [-1, 0, 0], 4, 10, 2.5, { tone: "hi", lit: true });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 14 — Lancer Frigate: Twin-Keel Escort Frigate */
  lancer(spec) {
    const P = fitWorld([[-112, -68, -40], [122, 68, 42]], { azimuth: 42, elevation: 28 });
    const B = createBuilder(P, {
      keels: { x: 34, y: 56, z: 0, mirrorY: true },
      bridge: [10, 0, 66],
      collar: [-14, 0, 44],
      drive: { x: -78, y: 24, z: 0, mirrorY: true }
    });
    B.datumPlinth({ x: -104, y: -58, w: 212, d: 116, r: 6 }, -38, "FIG 14 LANCER");
    // Parallel twin needle keels + faceted prows + outboard radiator vanes
    for (const sd of [-1, 1]) {
      B.turned("keels", [-70, sd * 24, 0], [1, 0, 0], [
        [0, 10.5], [136, 9.2], [170, 2.4, 1], [176, 0]
      ], { tone: "hi", seams: [[42, 10, 0], [92, 9.5, 0]], bolts: [[20, 10.2, 8]] });
      B.wing("drive", { x: -58, y: sd > 0 ? 34 : -60, w: 58, d: 26, r: 1.2 }, -1.5, 2.2, { tone: "mid", cols: 5, rows: 2 });
      B.thrusterBell("drive", [-70, sd * 24, 0], [-1, 0, 0], 8.2, 24, { lit: sd > 0 });
    }
    // Recessed armored central hull + sapphire visor + mid-ship brass gyro-collar
    B.slab("bridge", { x: -40, y: -18, w: 88, d: 36, r: 3 }, -9, 18, { tone: "mid", seams: [0], groove: true, rivets: true });
    B.slab("bridge", { x: 8, y: -12, w: 30, d: 24, r: 4 }, 9, 9, { tone: "hi", lit: true, bevel: 0.6 });
    B.turned("bridge", [48, 0, 6], [1, 0, 0], [[0, 2.2], [32, 1.1], [34, 0]], { tone: "mid" });
    B.ring("collar", [-18, 0, 0], [1, 0, 0], 28, 34, 4.5, { tone: "hi", bolts: 12, steps: 36 });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 15 — Vesper Corvette: Harmonic Ring-Drive Patrol Cutter */
  vesper(spec) {
    const P = fitWorld([[-108, -78, -38], [116, 78, 44]], { azimuth: 44, elevation: 28 });
    const B = createBuilder(P, {
      hull: [42, 0, 0],
      canopy: [12, 0, 66],
      wings: { x: -16, y: 74, z: 0, mirrorY: true },
      ring: [-82, 0, 0]
    });
    B.datumPlinth({ x: -100, y: -64, w: 204, d: 128, r: 6 }, -36, "FIG 15 VESPER");
    // Faceted arrowhead hull + dorsal stabilizer fin
    B.turned("hull", [-54, 0, 0], [1, 0, 0], [
      [0, 22], [36, 19, 1], [116, 7, 1], [154, 0]
    ], { tone: "mid", seams: [[36, 19, -0.14], [82, 12, -0.15]], steps: 16 });
    B.slab("hull", { x: -56, y: -3, w: 48, d: 6, r: 1.5 }, 14, 22, { tone: "hi", bevel: 0.4 });
    // Flush canopy blister
    B.slab("canopy", { x: 8, y: -10, w: 42, d: 20, r: 5 }, 10, 8, { tone: "hi", lit: true, bevel: 0.7 });
    // Swept crescent radiator wings
    for (const sd of [-1, 1]) {
      B.wing("wings", { x: -54, y: sd > 0 ? 18 : -72, w: 42, d: 54, r: 2 }, -2, 3, { tone: "hi", cols: 4, rows: 4 });
    }
    // Signature dual-hoop harmonic stern drive ring + vector bell
    B.torusTube("ring", [-68, 0, 0], [1, 0, 0], 26, 3.4, { tone: "hi", segs: 28 });
    B.torusTube("ring", [-68, 0, 0], [1, 0, 0], 32, 2.0, { tone: "mid", segs: 28 });
    B.thrusterBell("ring", [-54, 0, 0], [-1, 0, 0], 9.2, 26, { lit: true });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 16 — Caravel Clipper: Mid-Bulk Interplanetary Clipper */
  caravel(spec) {
    const P = fitWorld([[-108, -74, -40], [108, 74, 48]], { azimuth: 43, elevation: 28 });
    const B = createBuilder(P, {
      hold: [0, 0, 0],
      bridge: [56, 0, 56],
      sails: { x: 0, y: 68, z: 46, mirrorY: true },
      drive: { x: -76, y: 26, z: -12, mirrorY: true }
    });
    B.datumPlinth({ x: -96, y: -62, w: 192, d: 124, r: 6 }, -38, "FIG 16 CARAVEL");
    // Streamlined curved pressurized cargo hull + dorsal brass rail
    B.turned("hold", [-64, 0, 0], [1, 0, 0], [
      [0, 14], [24, 24, 1], [64, 26, 1], [104, 21, 1], [128, 8, 1], [136, 0]
    ], { tone: "hi", seams: [[32, 24.5, 0], [64, 26, 0], [96, 22, -0.2]], steps: 28 });
    B.slab("hold", { x: -52, y: -5, w: 108, d: 10, r: 2 }, 22, 6, { tone: "mid", bevel: 0.4 });
    // Forward lantern bridge + ventral docking collar
    B.slab("bridge", { x: 26, y: -16, w: 28, d: 32, r: 3 }, 18, 13, { tone: "hi", lit: true, rivets: true });
    B.dockingCollar("bridge", [10, 0, -24], [0, 0, -1], 9, 4, { tone: "mid" });
    // Twin canted dorsal thermal sails + underslung plasma pods + amber core
    for (const sd of [-1, 1]) {
      B.wing("sails", { x: -34, y: sd > 0 ? 24 : -68, w: 40, d: 44, r: 1.5 }, 14, 2.2, { tone: "mid", cols: 4, rows: 3 });
      B.turned("drive", [-54, sd * 34, -4], [1, 0, 0], [[0, 7.8], [52, 7.2], [60, 0]], { tone: "mid", seams: [[26, 7.5, 0]] });
      B.thrusterBell("drive", [-54, sd * 34, -4], [-1, 0, 0], 6.4, 20);
    }
    B.ball("drive", [-70, 0, 0], 14, { tone: "hi", lit: true });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 17 — Lander Ferry (Orion): Conical Crew Capsule + ESM Service Module */
  lander_ferry(spec) {
    const P = fitWorld([[-96, -86, -44], [100, 86, 48]], { azimuth: 42, elevation: 29 });
    const B = createBuilder(P, {
      capsule: [78, 0, 0],
      sm: [0, 0, 0],
      arrays: { x: -8, y: 72, z: 32, mirrorY: true, mirrorZ: true },
      oms: [-80, 0, 0]
    });
    B.datumPlinth({ x: -86, y: -74, w: 172, d: 148, r: 6 }, -42, "FIG 17 LANDER FERRY");
    // Conical crew capsule + forward docking ring + ablative heat-shield collar
    B.turned("capsule", [18, 0, 0], [1, 0, 0], [
      [0, 24], [6, 25], [38, 12, 1], [44, 10]
    ], { tone: "hi", lit: true, seams: [[6, 25, 0], [22, 18, -0.4]], bolts: [[3, 24.5, 12]] });
    B.dockingCollar("capsule", [64, 0, 0], [1, 0, 0], 9.5, 4, { tone: "mid" });
    // Cylindrical ESM service module + 4 RCS quad pods
    B.turned("sm", [-36, 0, 0], [1, 0, 0], [[0, 21], [54, 21]], {
      tone: "mid", seams: [[14, 21, 0], [28, 21, 0], [42, 21, 0]], bolts: [[48, 21, 12]]
    });
    for (const [ry, rz] of [[22, 0], [-22, 0], [0, 22], [0, -22]]) {
      B.slab("sm", { x: -24, y: ry - 4, w: 12, d: 8, r: 1.5 }, rz - 4, 8, { tone: "hi" });
    }
    // Cruciform 4-blade X-wing solar arrays
    for (const sy of [-1, 1]) {
      B.wing("arrays", { x: -26, y: sy > 0 ? 24 : -78, w: 22, d: 54, r: 1.2 }, 10, 2.2, { tone: "hi", cols: 2, rows: 5 });
      B.wing("arrays", { x: -26, y: sy > 0 ? 24 : -78, w: 22, d: 54, r: 1.2 }, -14, 2.2, { tone: "lo", cols: 2, rows: 5 });
    }
    // Single gimbaled OMS engine bell
    B.thrusterBell("oms", [-36, 0, 0], [-1, 0, 0], 11, 28, { lit: true });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 18 — Skiff Utility Tug: Orbital Dockyard Tug & Shuttle */
  skiff(spec) {
    const P = fitWorld([[-94, -66, -42], [116, 66, 48]], { azimuth: 42, elevation: 28 });
    const B = createBuilder(P, {
      chassis: [0, 0, 0],
      cockpit: [28, 0, 64],
      tanks: { x: -16, y: 68, z: 16, mirrorY: true },
      grapple: { x: 76, y: 36, z: 0, mirrorY: true }
    });
    B.datumPlinth({ x: -84, y: -56, w: 192, d: 112, r: 6 }, -40, "FIG 18 SKIFF TUG");
    // Rugged octagonal utility chassis + dorsal docking collar + heavy main bell
    B.slab("chassis", { x: -42, y: -24, w: 84, d: 48, r: 5 }, -18, 36, { tone: "mid", seams: [-6, 6], groove: true, rivets: true });
    B.dockingCollar("chassis", [-14, 0, 20], [0, 0, 1], 11, 4, { tone: "hi" });
    B.thrusterBell("chassis", [-42, 0, -2], [-1, 0, 0], 14, 30, { lit: true });
    // Panoramic work cockpit bubble + tubular roll-cage hoop
    B.ball("cockpit", [24, 0, 20], 16, { tone: "hi", lit: true });
    B.torusTube("cockpit", [16, 0, 18], [1, 0, 0], 22, 2.2, { tone: "mid", segs: 24 });
    // Twin outboard Kapton spherical propellant tanks + feed pipes
    for (const sd of [-1, 1]) {
      B.ball("tanks", [-12, sd * 34, 4], 16, { tone: "hi" });
      B.pipe("tanks", [[-12, sd * 34, -12], [-28, sd * 34, -12], [-40, sd * 14, -4]], 2.2, { tone: "mid" });
      // Articulated forward magnetic grapple arms + clamp jaws
      B.slab("grapple", { x: 42, y: sd > 0 ? 14 : -24, w: 54, d: 10, r: 2 }, -8, 10, { tone: "mid", rivets: true });
      B.ball("grapple", [96, sd * 19, -3], 5.5, { tone: "hi" });
      B.slab("grapple", { x: 96, y: sd > 0 ? 6 : -22, w: 12, d: 16, r: 1.5 }, -8, 10, { tone: "hi", lit: true });
    }
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 19 — Mote Messenger Dart: High-Impulse Courier Dart */
  mote(spec) {
    const P = fitWorld([[-102, -68, -42], [124, 68, 48]], { azimuth: 42, elevation: 28 });
    const B = createBuilder(P, {
      needle: [48, 0, 0],
      visor: [12, 0, 62],
      trifin: { x: -26, y: 66, z: 44, mirrorY: true },
      drive: [-82, 0, 0]
    });
    B.datumPlinth({ x: -94, y: -56, w: 208, d: 112, r: 6 }, -40, "FIG 19 MOTE DART");
    // Faceted hexagonal sprint needle hull + laser-comms nose mast
    B.turned("needle", [-58, 0, 0], [1, 0, 0], [
      [0, 19], [46, 15, 1], [122, 5.5, 1], [148, 0]
    ], { tone: "hi", seams: [[46, 15, -0.12], [90, 9.5, -0.13]], steps: 12 });
    B.turned("needle", [90, 0, 0], [1, 0, 0], [[0, 2.2], [30, 0.9], [32, 0]], { tone: "mid" });
    // Recessed sapphire avionics canopy
    B.slab("visor", { x: 4, y: -9, w: 38, d: 18, r: 5 }, 9, 8, { tone: "hi", lit: true, bevel: 0.6 });
    // Three 120-degree radial swept radiator-stabilizer fins
    B.slab("trifin", { x: -56, y: -3, w: 46, d: 6, r: 1.2 }, 15, 34, { tone: "hi", bevel: 0.4 });
    for (const sd of [-1, 1]) {
      B.wing("trifin", { x: -56, y: sd > 0 ? 16 : -62, w: 42, d: 46, r: 1.5 }, -10, 2.6, { tone: "mid", cols: 4, rows: 3 });
    }
    // Single high-impulse axial sprint drive bell
    B.thrusterBell("drive", [-58, 0, 0], [-1, 0, 0], 11.5, 28, { lit: true });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  }
};
