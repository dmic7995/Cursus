/* Anatomy Isometric Technical Blueprint Plates — 8 Stations, Carriers & Hyperjump Gates
   Every subsystem ID matches assets/fleet/specs.js 1:1 for interactive highlighting & explode. */
import { createBuilder, fitWorld } from "./kit_parts.mjs";

export const STATION_PLATES = {
  /* 01 — Sovereign Fleet Carrier Ferry */
  carrier(spec) {
    const P = fitWorld([[-128, -86, -46], [136, 86, 66]], { azimuth: 42, elevation: 28 });
    const B = createBuilder(P, {
      sponsons: { x: 0, y: 54, z: 0, mirrorY: true },
      deck: [0, 0, -44],
      island: [0, 24, 82],
      berths: { x: 0, y: 92, z: 0, mirrorY: true },
      drive: [-86, 0, 0]
    });
    B.datumPlinth({ x: -120, y: -74, w: 244, d: 148, r: 6 }, -44, "FIG 01 CARRIER");
    // Twin catamaran armored sponsons + hex prows
    for (const sd of [-1, 1]) {
      B.slab("sponsons", { x: -92, y: sd > 0 ? 18 : -46, w: 184, d: 28, r: 4 }, -14, 24, {
        tone: "mid", seams: [-4, 4], groove: true, rivets: true
      });
      B.turned("sponsons", [92, sd * 32, -2], [1, 0, 0], [[0, 14], [24, 6, 1], [32, 0]], { tone: "hi", steps: 12 });
      // 3 outboard shuttle docking piers per flank
      for (const bx of [-48, 0, 48]) {
        B.slab("berths", { x: bx - 6, y: sd > 0 ? 46 : -64, w: 12, d: 18, r: 1.5 }, -4, 6, { tone: "mid" });
        B.slab("berths", { x: bx - 10, y: sd > 0 ? 64 : -76, w: 20, d: 12, r: 2 }, -3, 7, { tone: "hi" });
      }
      B.wing("drive", { x: -94, y: sd > 0 ? 48 : -78, w: 46, d: 30, r: 1.5 }, 4, 2.2, { tone: "lo", cols: 4, rows: 3 });
    }
    // Central recessed through-deck landing bay + 4 brass gantry arches
    B.slab("deck", { x: -86, y: -18, w: 172, d: 36, r: 2 }, -14, 6, { tone: "lo", groove: true });
    B.viewports("deck", -74, -6, 148, 12, -8, 6, { tone: "lit" });
    for (const ax of [-56, -18, 18, 56]) {
      B.slab("deck", { x: ax - 3, y: -22, w: 6, d: 44, r: 1 }, 10, 4, { tone: "hi" });
    }
    // Starboard command island + cupola + rotating dish
    B.slab("island", { x: -34, y: 18, w: 54, d: 24, r: 3 }, 10, 28, { tone: "hi", seams: [24], groove: true, rivets: true });
    B.viewports("island", -26, 22, 38, 6, 38, 4, { tone: "lit" });
    B.ball("island", [-8, 30, 42], 8, { tone: "hi", lit: true });
    B.dish("island", [-22, 30, 46], [0, 0, 1], 10, 4.5, { tone: "hi" });
    // Quad capital plasma thrusters
    for (const py of [-40, -24, 24, 40]) {
      B.thrusterBell("drive", [-92, py, -4], [-1, 0, 0], 6.8, 22, { lit: Math.abs(py) < 30 });
    }
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 02 — Hyperjump Relay Station */
  hyperjump(spec) {
    const P = fitWorld([[-90, -96, -96], [90, 96, 96]], { azimuth: 40, elevation: 26 });
    const B = createBuilder(P, {
      torus: [0, 0, 0],
      pylons: { radialYZ: 66, x: 0 },
      accel: [72, 0, 0],
      aperture: [-72, 0, 0]
    });
    B.datumPlinth({ x: -72, y: -76, w: 144, d: 152, r: 6 }, -84, "FIG 02 HYPERJUMP");
    // Outer double containment torus + 6 radial stabilizer pylons
    B.torusTube("torus", [0, 0, 0], [1, 0, 0], 68, 6.2, { tone: "mid", segs: 36, maxLength: 32 });
    B.torusTube("torus", [0, 0, 0], [1, 0, 0], 76, 2.8, { tone: "lo", segs: 36, maxLength: 32 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const py = Math.cos(a) * 72, pz = Math.sin(a) * 72;
      B.slab("pylons", { x: -12, y: py - 8, w: 24, d: 16, r: 2 }, pz - 8, 16, { tone: "hi", rivets: true });
      B.ball("pylons", [0, Math.cos(a) * 58, Math.sin(a) * 58], 4.5, { tone: "hi", lit: true });
    }
    // Counter-rotating inner brass astrolabe accelerator ring + twin docking piers
    B.torusTube("accel", [4, 0, 0], [1, 0, 0], 54, 3.2, { tone: "hi", segs: 32, maxLength: 30 });
    for (const sd of [-1, 1]) {
      B.slab("accel", { x: 4, y: sd > 0 ? 74 : -94, w: 14, d: 20, r: 2 }, -5, 10, { tone: "hi" });
    }
    // Cherenkov jump-aperture containment halo
    B.ring("aperture", [-4, 0, 0], [1, 0, 0], 34, 44, 2.4, { tone: "hi", lit: true, steps: 40 });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 03 — Citadel Bastion */
  citadel(spec) {
    const P = fitWorld([[-96, -96, -68], [96, 96, 98]], { azimuth: 44, elevation: 28 });
    const B = createBuilder(P, {
      core: [0, 0, 68],
      petals: { radialXY: 68, z: 22 },
      halo: [0, 0, -34],
      piers: { radialXY: 54, z: -56 }
    });
    B.datumPlinth({ x: -86, y: -86, w: 172, d: 172, r: 8 }, -64, "FIG 03 CITADEL");
    // Central obsidian spindle + luminous cloister core + upper spire
    B.cyl("core", 0, 0, 14, -46, 92, { tone: "mid", seams: [-18, 14], bevel: 0.6 });
    B.ball("core", [0, 0, 12], 18, { tone: "hi", lit: true });
    B.turned("core", [0, 0, 46], [0, 0, 1], [[0, 11], [24, 5, 1], [44, 0]], { tone: "hi" });
    // 3 sweeping ward petals braced to core
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const px = Math.cos(a) * 44, py = Math.sin(a) * 44;
      B.slab("petals", { x: px - 12, y: py - 12, w: 24, d: 24, r: 3 }, -8, 56, { tone: "hi", seams: [12, 32], rivets: true });
      B.pipe("petals", [[0, 0, -14], [px * 0.6, py * 0.6, -14], [px, py, -4]], 2.8, { tone: "mid" });
    }
    // Canted brass meridian stabilizer ring
    B.torusTube("halo", [0, 0, 4], [0.28, 0.22, 0.93], 68, 3.2, { tone: "hi", segs: 36, maxLength: 32 });
    // 6 radial docking piers + ventral telemetry dish
    for (let d = 0; d < 6; d++) {
      const da = (d / 6) * Math.PI * 2;
      B.slab("piers", { x: Math.cos(da) * 62 - 6, y: Math.sin(da) * 62 - 6, w: 12, d: 12, r: 1.5 }, -16, 6, { tone: "mid" });
    }
    B.dish("piers", [0, 0, -48], [0, 0, -1], 14, 6, { tone: "hi" });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 04 — Grand Rotating Starport */
  starport(spec) {
    const P = fitWorld([[-98, -98, -68], [98, 98, 76]], { azimuth: 44, elevation: 30 });
    const B = createBuilder(P, {
      spindle: [0, 0, 74],
      wheel: [0, 0, 24],
      pylons: { radialXY: 68, z: 0 },
      piers: { radialXY: 46, z: -64 }
    });
    B.datumPlinth({ x: -88, y: -88, w: 176, d: 176, r: 8 }, -64, "FIG 04 STARPORT");
    // Central zero-G docking spindle + observation cupola + ventral dish
    B.cyl("spindle", 0, 0, 14, -44, 92, { tone: "mid", seams: [-14, 18], topRing: true });
    B.cyl("spindle", 0, 0, 19, 14, 14, { tone: "hi", lit: true, knurl: true });
    B.ball("spindle", [0, 0, 50], 11, { tone: "hi" });
    // Twin counter-rotating centrifuge habitat wheels + radial transfer spokes
    B.ring("wheel", [0, 0, 4], [0, 0, 1], 46, 60, 12, { tone: "hi", bolts: 16, steps: 48 });
    B.slab("wheel", { x: -52, y: -3.5, w: 104, d: 7, r: 1 }, 0, 6, { tone: "mid" });
    B.slab("wheel", { x: -3.5, y: -52, w: 7, d: 104, r: 1 }, 0, 6, { tone: "mid" });
    B.ring("wheel", [0, 0, -24], [0, 0, 1], 28, 38, 8, { tone: "mid", bolts: 12, steps: 36 });
    // 3 sweeping outer brass docking pylons
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      B.slab("pylons", { x: Math.cos(a) * 62 - 6, y: Math.sin(a) * 62 - 6, w: 12, d: 12, r: 2 }, -36, 72, { tone: "hi", seams: [0] });
    }
    // Peripheral docking piers & ventral dish
    B.dish("piers", [0, 0, -46], [0, 0, -1], 14, 6, { tone: "hi" });
    for (const sd of [-1, 1]) {
      B.wing("piers", { x: sd > 0 ? 16 : -44, y: -12, w: 28, d: 24, r: 1 }, 34, 2, { tone: "lo", cols: 3, rows: 2 });
    }
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 05 — O'Neill Cylinder Habitat */
  oneill(spec) {
    const P = fitWorld([[-116, -86, -54], [124, 86, 68]], { azimuth: 42, elevation: 28 });
    const B = createBuilder(P, {
      drum: [0, 0, 0],
      dock: [84, 0, 0],
      mirrors: { x: 0, y: 64, z: 54, mirrorY: true },
      radiators: [-78, 0, -24]
    });
    B.datumPlinth({ x: -104, y: -72, w: 212, d: 144, r: 6 }, -52, "FIG 05 O'NEILL");
    // Rotating pressure drum + 3 brass hoop ribs
    B.turned("drum", [-66, 0, 0], [1, 0, 0], [[0, 26], [132, 26]], {
      tone: "hi", seams: [[22, 26, 0], [66, 26, 0], [110, 26, 0]], bolts: [[12, 26, 12], [120, 26, 12]], steps: 36
    });
    for (const rx of [-44, 0, 44]) {
      B.ring("drum", [rx, 0, 0], [1, 0, 0], 26, 30, 4.5, { tone: "hi", lit: rx === 0, steps: 36 });
    }
    // De-spun forward Kapton docking hub & axial collar
    B.turned("dock", [66, 0, 0], [1, 0, 0], [[0, 22], [22, 16, 1], [30, 14]], { tone: "mid", bolts: [[14, 18, 10]] });
    B.dockingCollar("dock", [98, 0, 0], [1, 0, 0], 12, 5, { tone: "hi", lit: true });
    // 3 angled photovoltaic/mirror collector wings
    B.wing("mirrors", { x: -48, y: -16, w: 96, d: 32, r: 1.5 }, 38, 2.4, { tone: "hi", cols: 6, rows: 2 });
    for (const sd of [-1, 1]) {
      B.wing("mirrors", { x: -48, y: sd > 0 ? 36 : -68, w: 96, d: 32, r: 1.5 }, -16, 2.4, { tone: "mid", cols: 6, rows: 2 });
    }
    // Aft radiator collar & fins
    B.ring("radiators", [-74, 0, 0], [1, 0, 0], 14, 24, 5, { tone: "mid", bolts: 8 });
    for (const sd of [-1, 1]) {
      B.wing("radiators", { x: -94, y: sd > 0 ? 18 : -46, w: 28, d: 28, r: 1 }, -24, 2, { tone: "lo", cols: 3, rows: 2 });
    }
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 06 — Observatory Spire */
  spire(spec) {
    const P = fitWorld([[-90, -90, -86], [90, 90, 82]], { azimuth: 44, elevation: 28 });
    const B = createBuilder(P, {
      keel: [0, 0, -68],
      saucer: [0, 0, 0],
      dome: [0, 0, 78],
      dock: { x: 0, y: 42, z: -42, mirrorY: true }
    });
    B.datumPlinth({ x: -80, y: -80, w: 160, d: 160, r: 8 }, -82, "FIG 06 SPIRE");
    // Inverted tapered lower reactor keel
    B.turned("keel", [0, 0, -74], [0, 0, 1], [[0, 0], [10, 6, 1], [74, 28]], {
      tone: "mid", seams: [[28, 13, 0.3], [52, 21, 0.3]], steps: 28
    });
    // Wide panoramic observation saucer + glowing telemetry ring
    B.cyl("saucer", 0, 0, 56, 0, 16, { tone: "hi", bevel: 0.9, steps: 48, seams: [8], topRing: true });
    B.torusTube("saucer", [0, 0, 8], [0, 0, 1], 66, 2.6, { tone: "hi", segs: 36, maxLength: 32 });
    // Brass optical observatory dome + 4 interferometer sensor masts
    B.ball("dome", [0, 0, 18], 24, { tone: "hi", lit: true });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      B.turned("dome", [Math.cos(a) * 38, Math.sin(a) * 38, 16], [0, 0, 1], [[0, 2.4], [42, 1.0], [44, 0]], { tone: "hi" });
    }
    // Ventral docking collar & twin heat-rejection fins
    B.ring("dock", [0, 0, -26], [0, 0, 1], 18, 26, 4, { tone: "mid", bolts: 10 });
    for (const sd of [-1, 1]) {
      B.wing("dock", { x: sd > 0 ? 26 : -54, y: -10, w: 28, d: 20, r: 1 }, -28, 2, { tone: "lo", cols: 3, rows: 2 });
    }
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 07 — Orbital Ringyard */
  ringyard(spec) {
    const P = fitWorld([[-116, -90, -48], [116, 90, 58]], { azimuth: 44, elevation: 32 });
    const B = createBuilder(P, {
      ring: [0, 0, 0],
      bay: [0, 0, 62],
      towers: { x: 64, y: 0, z: 48, mirrorX: true },
      piers: [0, 0, -64]
    });
    B.datumPlinth({ x: -104, y: -78, w: 208, d: 156, r: 6 }, -46, "FIG 07 RINGYARD");
    // Octagonal drydock truss ring
    B.ring("ring", [0, 0, 0], [0, 0, 1], 44, 62, 14, { tone: "mid", bolts: 16, steps: 8 });
    B.ring("ring", [0, 0, 9], [0, 0, 1], 50, 56, 3, { tone: "hi", steps: 8 });
    // Central glowing fabrication bay + rotating overhead crane gantry
    B.cyl("bay", 0, 0, 22, -6, 14, { tone: "hi", lit: true, steps: 8 });
    B.slab("bay", { x: -56, y: -4, w: 112, d: 8, r: 1 }, 10, 5, { tone: "hi" });
    B.slab("bay", { x: -4, y: -56, w: 8, d: 112, r: 1 }, 10, 5, { tone: "hi" });
    // Twin opposing yard control towers + outboard solar wings
    for (const sd of [-1, 1]) {
      B.slab("towers", { x: sd > 0 ? 48 : -64, y: -12, w: 16, d: 24, r: 2 }, -8, 44, { tone: "hi", seams: [16], rivets: true });
      B.wing("towers", { x: sd > 0 ? 64 : -114, y: -22, w: 50, d: 44, r: 1.5 }, 4, 2.2, { tone: "mid", cols: 5, rows: 3 });
    }
    B.dish("piers", [0, 0, -24], [0, 0, -1], 13, 5.5, { tone: "hi" });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 08 — Frontier Outpost */
  outpost(spec) {
    const P = fitWorld([[-116, -96, -42], [116, 96, 48]], { azimuth: 44, elevation: 30 });
    const B = createBuilder(P, {
      truss: [0, 0, 0],
      node: [0, 0, 64],
      labs: { x: 74, y: 0, z: 0, mirrorX: true },
      arrays: { x: 0, y: 78, z: 0, mirrorY: true }
    });
    B.datumPlinth({ x: -104, y: -84, w: 208, d: 168, r: 6 }, -40, "FIG 08 OUTPOST");
    // Integrated cross-truss backbone
    B.slab("truss", { x: -6, y: -90, w: 12, d: 180, r: 1.5 }, -5, 10, { tone: "mid", seams: [0] });
    B.slab("truss", { x: -72, y: -6, w: 144, d: 12, r: 1.5 }, -5, 10, { tone: "mid" });
    // Central Kapton spherical node
    B.ball("node", [0, 0, 2], 18, { tone: "hi", lit: true });
    // Fore & aft pressurized laboratory/habitat cylinders + docking collars
    for (const sd of [-1, 1]) {
      B.turned("labs", [sd > 0 ? 18 : -64, 0, 2], [1, 0, 0], [[0, 12], [46, 12]], {
        tone: "hi", seams: [[14, 12, 0], [32, 12, 0]], bolts: [[6, 12, 8], [40, 12, 8]]
      });
      B.dockingCollar("labs", [sd * 66, 0, 2], [sd, 0, 0], 8.5, 4, { tone: "mid" });
    }
    // 4 gridded photovoltaic wings
    for (const sy of [-1, 1]) {
      for (const sx of [-1, 1]) {
        B.wing("arrays", { x: sx > 0 ? 10 : -46, y: sy > 0 ? 22 : -90, w: 36, d: 68, r: 1.2 }, 0, 2, {
          tone: "hi", cols: 3, rows: 6
        });
      }
    }
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  }
};
