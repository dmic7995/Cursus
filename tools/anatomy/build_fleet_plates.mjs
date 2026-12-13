#!/usr/bin/env node
/* Build all 27 Anatomy Isometric Technical Blueprint Plates for Cursus Fleet
   Outputs:
     data/fleet/plates-stations.json   (8 station/carrier/gate SVG plates)
     data/fleet/plates-ships.json      (11 spacecraft SVG plates)
     data/fleet/plates-satellites.json (8 satellite SVG plates)
   With --verify, also writes standalone dark + light HTML test pages to /tmp/cursus-anatomy-verify
   for automated line-end checking (scripts/lines.mjs) and 1x/4x visual capture (scripts/capture.mjs). */
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "/Users/danielmichael/.gemini/skills/anatomy/kit/iso-kit.mjs";
import { SHIP_PLATES } from "./plates_ships.mjs";
import { STATION_PLATES } from "./plates_stations.mjs";
import { SATELLITE_PLATES } from "./plates_satellites.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "../..");
const require = createRequire(import.meta.url);
const { SPECS } = require(join(REPO, "assets/fleet/specs.js"));

const BUILDERS = { ...STATION_PLATES, ...SHIP_PLATES, ...SATELLITE_PLATES };
const DO_VERIFY = process.argv.includes("--verify");

const bundles = { station: {}, ship: {}, satellite: {} };
let totalBytes = 0;

for (const spec of SPECS) {
  const fn = BUILDERS[spec.id];
  if (!fn) throw new Error(`Missing Anatomy plate builder for ${spec.id}`);
  const svg = fn(spec);
  if (/<\/script/i.test(svg)) throw new Error(`Unescaped closing script tag in ${spec.id}`);
  // Verify every declared subsystem ID appears in the SVG (consistency of purpose & construction)
  for (const sub of spec.subsystems) {
    if (!svg.includes(`data-piece="${sub.id}"`)) {
      throw new Error(`Plate ${spec.id} is missing subsystem data-piece="${sub.id}"`);
    }
  }
  bundles[spec.cat][spec.id] = svg;
  const b = Buffer.byteLength(svg, "utf8");
  totalBytes += b;
  console.log(`  ${spec.fig} ${spec.id.padEnd(14)} ${(b / 1024).toFixed(1)} KB`);
}

const pick = (src, ids) => Object.fromEntries(ids.map((id) => [id, src[id]]));

mkdirSync(join(REPO, "data/fleet"), { recursive: true });
const files = [
  ["data/fleet/plates-stations-1.json", pick(bundles.station, ["carrier", "hyperjump", "citadel", "starport"])],
  ["data/fleet/plates-stations-2.json", pick(bundles.station, ["oneill", "spire", "ringyard", "outpost"])],
  ["data/fleet/plates-ships-1.json", pick(bundles.ship, ["archon", "bastion", "galleon", "astrolabe"])],
  ["data/fleet/plates-ships-2.json", pick(bundles.ship, ["ion_cruiser", "lancer", "vesper", "caravel", "lander_ferry", "skiff", "mote"])],
  ["data/fleet/plates-satellites.json", bundles.satellite]
];

for (const [rel, obj] of files) {
  const json = JSON.stringify(obj);
  const bytes = Buffer.byteLength(json, "utf8");
  if (bytes >= 420 * 1024) throw new Error(`${rel} exceeds 420 KB target (${bytes} bytes)`);
  writeFileSync(join(REPO, rel), json, "utf8");
  console.log(`wrote ${rel}: ${Object.keys(obj).length} plates, ${(bytes / 1024).toFixed(1)} KB`);
}
console.log(`total 27 Anatomy plates: ${(totalBytes / 1024).toFixed(1)} KB`);

if (DO_VERIFY) {
  const outDir = "/tmp/cursus-anatomy-verify";
  mkdirSync(outDir, { recursive: true });
  // Write standalone Anatomy pages for representative plates (plus all 27 checkable)
  for (const spec of SPECS) {
    const svg = bundles[spec.cat][spec.id];
    for (const theme of ["dark", "light"]) {
      const body = k.plateHtml({
        fig: `Fig ${spec.fig}`,
        title: spec.name,
        hint: "Hover subsystem · Click to isolate",
        readout: `${spec.cls} · ${spec.lengthM} m`,
        keys: spec.subsystems.map((s, i) => ({ mark: i === 0 ? "lit" : "raised", label: s.label })),
        caption: spec.desc,
        body: svg
      });
      const html = k.pageHtml({ title: `${spec.name} (${theme})`, theme, body, width: 680 });
      writeFileSync(join(outDir, `${spec.id}-${theme}.html`), html, "utf8");
    }
  }
  console.log(`wrote 54 verification HTML pages to ${outDir}`);
}
