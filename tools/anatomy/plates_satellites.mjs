/* Anatomy Isometric Technical Blueprint Plates — 8 NASA/JPL-Scaled Satellites & Observatories
   Every subsystem ID matches assets/fleet/specs.js 1:1 for interactive highlighting & explode. */
import { createBuilder, fitWorld } from "./kit_parts.mjs";

export const SATELLITE_PLATES = {
  /* 20 — Webb-Class Telescope */
  telescope(spec) {
    const P = fitWorld([[-96, -74, -46], [104, 74, 72]], { azimuth: 42, elevation: 28 });
    const B = createBuilder(P, {
      mirror: [0, 0, 68],
      tripod: [78, 0, 68],
      shield: [0, 0, -44],
      bus: [-58, 0, -66]
    });
    B.datumPlinth({ x: -88, y: -64, w: 180, d: 128, r: 6 }, -44, "FIG 20 WEBB");
    // 4-layer kite sunshield membranes
    for (let i = 0; i < 4; i++) {
      const shrink = i * 5;
      B.slab("shield", { x: -72 + shrink, y: -48 + shrink * 0.7, w: 144 - shrink * 2, d: 96 - shrink * 1.4, r: 8 }, -16 + i * 4.5, 1.8, {
        tone: i === 3 ? "hi" : "mid", bevel: 0.25
      });
    }
    // Hexagonal primary mirror + dark backplane
    B.turned("mirror", [-8, 0, 32], [1, 0, 0], [[0, 30], [7, 30]], { tone: "hi", lit: true, steps: 6, bolts: [[6, 22, 6]] });
    B.ring("mirror", [0, 0, 32], [1, 0, 0], 26, 32, 3, { tone: "mid", steps: 6 });
    // 3-strut secondary mirror tripod & housing
    B.turned("tripod", [44, 0, 32], [1, 0, 0], [[0, 7], [6, 5]], { tone: "hi", steps: 12 });
    for (const [sy, sz] of [[0, 56], [22, 16], [-22, 16]]) {
      B.pipe("tripod", [[2, sy, sz], [44, 0, 32]], 1.4, { tone: "mid", flanges: false });
    }
    // Aft ISIM & spacecraft bus + comms dish
    B.slab("bus", { x: -34, y: -18, w: 26, d: 36, r: 3 }, 14, 30, { tone: "mid", rivets: true });
    B.slab("bus", { x: -24, y: -20, w: 48, d: 40, r: 3 }, -34, 16, { tone: "lo", rivets: true });
    B.dish("bus", [18, 0, -34], [0, 0, -1], 11, 5, { tone: "hi" });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 21 — Roman Wide-Field Telescope */
  roman(spec) {
    const P = fitWorld([[-94, -74, -46], [100, 74, 58]], { azimuth: 42, elevation: 28 });
    const B = createBuilder(P, {
      barrel: [52, 0, 34],
      bus: [-72, 0, 12],
      shield: [0, 0, -66]
    });
    B.datumPlinth({ x: -84, y: -62, w: 172, d: 124, r: 6 }, -44, "FIG 21 ROMAN");
    // Ribbed cylindrical optical barrel + primary aperture
    B.turned("barrel", [-36, 0, 12], [1, 0, 0], [[0, 22], [86, 22]], {
      tone: "hi", seams: [[24, 22, 0], [52, 22, 0], [74, 22, 0]], bolts: [[80, 20, 10]], steps: 32
    });
    B.ring("barrel", [52, 0, 12], [1, 0, 0], 17, 23, 4, { tone: "hi", lit: true, steps: 28 });
    // Hexagonal aft service bus + Ka-band dish
    B.turned("bus", [-64, 0, 12], [1, 0, 0], [[0, 26], [28, 26]], { tone: "mid", steps: 6, bolts: [[6, 24, 6]] });
    B.dish("bus", [-50, 0, 38], [0, 0, 1], 14, 6, { tone: "hi" });
    // Wide flat-panel solar aperture sunshield
    B.wing("shield", { x: -46, y: -56, w: 96, d: 112, r: 2 }, -22, 2.6, { tone: "hi", cols: 5, rows: 6 });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 22 — Helios / Parker Solar Probe */
  helios(spec) {
    const P = fitWorld([[-98, -74, -46], [96, 74, 52]], { azimuth: 42, elevation: 28 });
    const B = createBuilder(P, {
      tps: [80, 0, 0],
      bus: [0, 0, 0],
      arrays: { x: -10, y: 74, z: 0, mirrorY: true },
      fields: [-74, 0, 32]
    });
    B.datumPlinth({ x: -88, y: -62, w: 176, d: 124, r: 6 }, -44, "FIG 22 HELIOS");
    // Hexagonal carbon-carbon TPS heat shield + 3 standoff struts
    B.turned("tps", [36, 0, 4], [1, 0, 0], [[0, 36], [7, 36]], { tone: "hi", lit: true, steps: 6, bolts: [[6, 28, 6]] });
    for (const [sy, sz] of [[0, 18], [16, -6], [-16, -6]]) {
      B.pipe("tps", [[18, sy, sz], [36, sy, sz]], 1.6, { tone: "mid", flanges: false });
    }
    // Kapton umbra hexagonal bus + cooling radiator collar
    B.turned("bus", [-30, 0, 4], [1, 0, 0], [[0, 16], [48, 18]], { tone: "mid", seams: [[24, 17, 0]], steps: 6 });
    B.ring("bus", [10, 0, 4], [1, 0, 0], 18, 23, 6, { tone: "hi", steps: 6 });
    // Swept actively cooled solar wings
    for (const sd of [-1, 1]) {
      B.wing("arrays", { x: -28, y: sd > 0 ? 20 : -64, w: 28, d: 44, r: 1.5 }, 2, 2.2, { tone: "hi", cols: 3, rows: 4 });
    }
    // Aft magnetometer boom + forward FIELDS whip probes
    B.turned("fields", [-30, 0, 4], [-1, 0, 0], [[0, 3], [54, 1.4], [56, 0]], { tone: "mid" });
    for (const sd of [-1, 1]) {
      B.pipe("fields", [[42, sd * 24, 18], [76, sd * 38, 28]], 1.2, { tone: "hi", flanges: false });
    }
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 23 — Kepler Photometer */
  kepler_craft(spec) {
    const P = fitWorld([[-90, -76, -46], [96, 76, 52]], { azimuth: 42, elevation: 28 });
    const B = createBuilder(P, {
      barrel: [58, 0, 36],
      bus: [-68, 0, 10],
      wing: [0, 0, -68]
    });
    B.datumPlinth({ x: -82, y: -64, w: 168, d: 128, r: 6 }, -44, "FIG 23 KEPLER");
    // Tapered Schmidt barrel + angled brass sunshade hood
    B.turned("barrel", [-30, 0, 10], [1, 0, 0], [[0, 22], [64, 18]], {
      tone: "mid", seams: [[22, 20.6, -0.06], [44, 19.2, -0.06]], steps: 28
    });
    B.turned("barrel", [34, 0, 10], [1, 0, 0], [[0, 18], [22, 21]], { tone: "hi", lit: true, steps: 24 });
    // Hexagonal photometer bus + high-gain dish
    B.turned("bus", [-54, 0, 10], [1, 0, 0], [[0, 26], [24, 26]], { tone: "hi", steps: 6, bolts: [[6, 23, 6]] });
    B.dish("bus", [-42, 0, 36], [0, 0, 1], 12, 5.5, { tone: "hi" });
    // Wide 4-panel solar array wing
    B.wing("wing", { x: -34, y: -64, w: 46, d: 128, r: 1.5 }, -20, 2.4, { tone: "hi", cols: 3, rows: 8 });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 24 — Cassini-Huygens Orbiter */
  cassini(spec) {
    const P = fitWorld([[-112, -74, -56], [90, 82, 82]], { azimuth: 42, elevation: 28 });
    const B = createBuilder(P, {
      bus: [0, 0, 0],
      dish: [0, 0, 78],
      huygens: [0, 82, 0],
      booms: [-76, -24, -36]
    });
    B.datumPlinth({ x: -96, y: -64, w: 184, d: 136, r: 6 }, -54, "FIG 24 CASSINI");
    // Tall 12-sided Kapton spacecraft bus + aft engine bells
    B.cyl("bus", 0, 0, 20, -24, 52, { tone: "mid", seams: [-6, 12], steps: 12, topRing: true });
    B.thrusterBell("bus", [0, 0, -24], [0, 0, -1], 9, 18);
    // Wide white-titanium parabolic high-gain dish + feed horn
    B.dish("dish", [0, 0, 30], [0, 0, 1], 36, 14, { tone: "hi", lit: true });
    // Side-mounted conical Huygens descent probe
    B.turned("huygens", [0, 22, 4], [0, 1, 0], [[0, 21], [14, 13, 1], [18, 0]], {
      tone: "hi", seams: [[6, 18, -0.5]], bolts: [[2, 20, 10]], steps: 24
    });
    // 3 radial finned RTGs + long magnetometer boom
    for (let r = 0; r < 3; r++) {
      const a = (r / 3) * Math.PI * 2 + 0.5;
      B.turned("booms", [Math.cos(a) * 18, Math.sin(a) * 18, -14], [Math.cos(a), Math.sin(a), -0.3], [
        [0, 3.8], [26, 3.8]
      ], { tone: "lo", seams: [[10, 3.8, 0], [18, 3.8, 0]] });
    }
    B.turned("booms", [-18, -10, 4], [-1, -0.25, 0], [[0, 3.5], [82, 1.8], [86, 0]], { tone: "hi" });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 25 — Voyager Comm Relay */
  relay(spec) {
    const P = fitWorld([[-116, -96, -42], [96, 96, 52]], { azimuth: 44, elevation: 30 });
    const B = createBuilder(P, {
      dish: [76, 0, 0],
      bus: [0, 0, 0],
      wings: { x: 0, y: 80, z: 0, mirrorY: true },
      booms: [-80, 0, -32]
    });
    B.datumPlinth({ x: -104, y: -84, w: 196, d: 168, r: 6 }, -40, "FIG 25 VOYAGER");
    // Decagonal foil instrument bus
    B.cyl("bus", 0, 0, 20, -14, 28, { tone: "mid", seams: [0], steps: 10, topRing: true });
    // Large parabolic high-gain dish facing +x
    B.dish("dish", [22, 0, 0], [1, 0, 0], 38, 16, { tone: "hi", lit: true });
    // Twin wide gridded solar/relay wings
    for (const sd of [-1, 1]) {
      B.wing("wings", { x: -18, y: sd > 0 ? 22 : -92, w: 32, d: 70, r: 1.5 }, -1, 2.2, { tone: "hi", cols: 3, rows: 6 });
    }
    // Aft lattice magnetometer boom + RTG cylinder
    B.turned("booms", [-20, 0, -4], [-1, 0, 0], [[0, 3.8], [86, 1.8], [90, 0]], { tone: "hi" });
    B.turned("booms", [-12, -16, -16], [-0.8, -0.6, 0], [[0, 4.5], [34, 4.5]], { tone: "lo", seams: [[12, 4.5, 0], [24, 4.5, 0]] });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 26 — Juno Tri-Blade Probe */
  probe(spec) {
    const P = fitWorld([[-112, -112, -40], [112, 112, 48]], { azimuth: 44, elevation: 34 });
    const B = createBuilder(P, {
      hub: [0, 0, 70],
      blades: { radialXY: 68, z: 0 },
      mag: [92, 0, 18]
    });
    B.datumPlinth({ x: -96, y: -96, w: 192, d: 192, r: 8 }, -38, "FIG 26 JUNO");
    // Armored octagonal Kapton vault hub + dorsal high-gain dish
    B.cyl("hub", 0, 0, 24, -12, 24, { tone: "hi", seams: [0], steps: 8, topRing: true });
    B.dish("hub", [0, 0, 14], [0, 0, 1], 18, 7, { tone: "hi", lit: true });
    // 3 symmetrical 120-deg hinged solar-wing pinwheel blades
    B.wing("blades", { x: 24, y: -12, w: 74, d: 24, r: 1.2 }, -1, 2.4, { tone: "hi", cols: 6, rows: 2 });
    B.wing("blades", { x: -72, y: 20, w: 56, d: 24, r: 1.2 }, -1, 2.4, { tone: "mid", cols: 5, rows: 2 });
    B.wing("blades", { x: -72, y: -44, w: 56, d: 24, r: 1.2 }, -1, 2.4, { tone: "mid", cols: 5, rows: 2 });
    // Magnetometer tip boom extending off blade 1
    B.slab("mag", { x: 98, y: -5, w: 18, d: 10, r: 1.5 }, -2, 4.5, { tone: "hi", lit: true });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  },

  /* 27 — Nav Beacon Buoy */
  beacon(spec) {
    const P = fitWorld([[-66, -66, -72], [66, 66, 78]], { azimuth: 42, elevation: 26 });
    const B = createBuilder(P, {
      spire: { x: 0, y: 0, z: 54, mirrorZ: true },
      ring: [0, 0, 0],
      antennas: { radialXY: 48, z: 74 }
    });
    B.datumPlinth({ x: -58, y: -58, w: 116, d: 116, r: 6 }, -68, "FIG 27 BEACON");
    // Faceted obsidian upper spire + lower Kapton power-cell cone
    B.turned("spire", [0, 0, 0], [0, 0, 1], [[0, 18], [58, 4, 1], [66, 0]], { tone: "hi", seams: [[22, 13, -0.22]], steps: 6 });
    B.turned("spire", [0, 0, 0], [0, 0, -1], [[0, 18], [46, 4, 1], [52, 0]], { tone: "mid", seams: [[20, 12, -0.25]], steps: 6 });
    // Equatorial harmonic transponder ring on 4 radial struts
    B.ring("ring", [0, 0, 0], [0, 0, 1], 34, 42, 5, { tone: "hi", lit: true, bolts: 12, steps: 36 });
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      B.pipe("ring", [[ax * 16, ay * 16, 0], [ax * 35, ay * 35, 0]], 2.0, { tone: "mid", flanges: false });
    }
    // 4 dipole telemetry whips + polar optical strobe
    for (const [ax, ay] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      B.turned("antennas", [ax * 26, ay * 26, 2], [0, 0, 1], [[0, 1.8], [34, 0.8], [36, 0]], { tone: "mid" });
    }
    B.ball("antennas", [0, 0, 68], 6.5, { tone: "hi", lit: true });
    return B.renderSvg(`${spec.name} — ${spec.desc}`);
  }
};
