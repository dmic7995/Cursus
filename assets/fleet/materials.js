/* Cursus Fleet Shared Materials & Procedural PBR Textures
   Unified Scholastic-Celestial palette:
   obsidian-titanium structural plating, brushed hull titanium, dark heat-sink steel,
   antique-brass structural ribs/gimbals, crinkled Kapton gold MLI foil, silver sunshield,
   sapphire optical glass, architectural cabin viewports, solar arrays, and thermal radiators. */
(function (root) {
  "use strict";

  function createMaterials(THREE, opts) {
    const renderer = opts && opts.renderer;
    const isIOS = !!(opts && opts.isIOS);
    const maxTex = (opts && opts.maxTex) || (isIOS ? 1024 : 2048);
    const maxAniso = renderer && renderer.capabilities ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;

    function hiResTex(c) {
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = maxAniso;
      return t;
    }

    const HULL_TEX = (() => {
      const S = isIOS ? 512 : Math.min(1024, maxTex);
      const c = document.createElement("canvas");
      c.width = c.height = S;
      const x = c.getContext("2d");
      x.fillStyle = "#9eaac0";
      x.fillRect(0, 0, S, S);
      const stepY = S / 32, stepX = S / 16;
      for (let iy = 0; iy < 32; iy++) {
        for (let ix = 0; ix < 16; ix++) {
          const v = ((ix * 13 + iy * 7) % 19) / 19;
          x.fillStyle = v > 0.5
            ? "rgba(255,255,255," + ((v - 0.5) * 0.17).toFixed(3) + ")"
            : "rgba(12,18,28," + ((0.5 - v) * 0.25).toFixed(3) + ")";
          x.fillRect(ix * stepX, iy * stepY, stepX, stepY);
        }
      }
      x.strokeStyle = "rgba(12,18,28,0.50)";
      x.lineWidth = Math.max(1, S / 512);
      for (let iy = 0; iy <= 32; iy++) {
        x.beginPath(); x.moveTo(0, iy * stepY); x.lineTo(S, iy * stepY); x.stroke();
      }
      for (let ix = 0; ix <= 16; ix++) {
        x.beginPath(); x.moveTo(ix * stepX, 0); x.lineTo(ix * stepX, S); x.stroke();
      }
      for (let iy = 0; iy < 16; iy++) {
        for (let ix = 0; ix < 8; ix++) {
          const xx = ix * stepX * 2 + stepX * 0.18;
          const yy = iy * stepY * 2 + stepY * 0.25;
          x.fillStyle = "rgba(10,14,22,0.56)";
          x.fillRect(xx, yy, stepX * 0.34, stepY * 0.26);
          x.fillStyle = "rgba(218,178,96,0.44)";
          x.fillRect(xx + stepX * 0.65, yy + stepY * 0.06, stepX * 0.22, stepY * 0.32);
          x.fillStyle = "rgba(215,232,255,0.24)";
          x.fillRect(xx, yy - stepY * 0.06, stepX * 0.34, Math.max(1, S / 600));
        }
      }
      x.fillStyle = "rgba(235,244,255,0.24)";
      const rv = Math.max(1.5, S / 340);
      for (let iy = 0; iy < 32; iy++) {
        for (let ix = 0; ix < 16; ix++) {
          x.fillRect(ix * stepX + stepX * 0.1, iy * stepY + stepY * 0.12, rv, rv);
          x.fillRect(ix * stepX + stepX * 0.82, iy * stepY + stepY * 0.12, rv, rv);
        }
      }
      return hiResTex(c);
    })();

    const SOLAR_TEX = (() => {
      const S = isIOS ? 512 : Math.min(1024, maxTex);
      const c = document.createElement("canvas");
      c.width = c.height = S;
      const x = c.getContext("2d");
      x.fillStyle = "#0e2652";
      x.fillRect(0, 0, S, S);
      x.strokeStyle = "rgba(130,195,255,0.34)";
      x.lineWidth = Math.max(1, S / 680);
      const cell = S / 32;
      for (let i = cell; i < S; i += cell) {
        x.beginPath(); x.moveTo(i, 0); x.lineTo(i, S); x.stroke();
        x.beginPath(); x.moveTo(0, i); x.lineTo(S, i); x.stroke();
      }
      x.strokeStyle = "rgba(218,184,116,0.52)";
      x.lineWidth = Math.max(2, S / 340);
      const bus = S / 8;
      for (let i = bus; i < S; i += bus) {
        x.beginPath(); x.moveTo(i, 0); x.lineTo(i, S); x.stroke();
      }
      return hiResTex(c);
    })();

    const RADIATOR_TEX = (() => {
      const S = isIOS ? 256 : 512;
      const c = document.createElement("canvas");
      c.width = c.height = S;
      const x = c.getContext("2d");
      x.fillStyle = "#262f3e";
      x.fillRect(0, 0, S, S);
      const step = S / 32;
      for (let i = 0; i < 32; i++) {
        x.fillStyle = i % 2 === 0 ? "rgba(255,152,84,0.22)" : "rgba(14,18,26,0.58)";
        x.fillRect(0, i * step, S, step * 0.58);
      }
      x.strokeStyle = "rgba(216,180,110,0.45)";
      x.lineWidth = Math.max(1.5, S / 200);
      for (let i = 1; i < 4; i++) {
        x.beginPath(); x.moveTo((S / 4) * i, 0); x.lineTo((S / 4) * i, S); x.stroke();
      }
      return hiResTex(c);
    })();

    const WIN_TEX = (() => {
      const c = document.createElement("canvas");
      c.width = isIOS ? 512 : 1024;
      c.height = isIOS ? 128 : 256;
      const sc = isIOS ? 0.5 : 1;
      const x = c.getContext("2d");
      x.scale(sc, sc);
      x.fillStyle = "#141a24";
      x.fillRect(0, 0, 1024, 256);
      for (let row = 0; row < 2; row++) {
        for (let i = 20; i < 1004; i += 44) {
          if ((i + row * 17) % 5 === 0) continue;
          x.fillStyle = ((i + row) % 3 === 0) ? "#ffe4a8" : "#b8e8ff";
          x.fillRect(i, 42 + row * 104, 24, 56);
        }
      }
      return hiResTex(c);
    })();

    const FOIL_TEX = (() => {
      const S = isIOS ? 256 : 512;
      const c = document.createElement("canvas");
      c.width = c.height = S;
      const x = c.getContext("2d");
      x.fillStyle = "#d9a94e";
      x.fillRect(0, 0, S, S);
      const cell = S / 16;
      for (let iy = 0; iy < 16; iy++) {
        for (let ix = 0; ix < 16; ix++) {
          const n = ((ix * 31 + iy * 17 + ix * iy * 7) % 23) / 23;
          x.fillStyle = n > 0.5
            ? "rgba(255,244,200," + ((n - 0.5) * 0.48).toFixed(3) + ")"
            : "rgba(92,58,12," + ((0.5 - n) * 0.45).toFixed(3) + ")";
          x.beginPath();
          x.moveTo(ix * cell, iy * cell);
          x.lineTo((ix + 1) * cell, iy * cell + ((ix + iy) % 2 ? 0 : cell * 0.5));
          x.lineTo((ix + 0.5) * cell, (iy + 1) * cell);
          x.closePath();
          x.fill();
        }
      }
      return hiResTex(c);
    })();

    const defaultGlowTex = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d");
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.28, "rgba(255,255,255,0.55)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    })();

    const mats = {
      HULL: new THREE.MeshStandardMaterial({ color: 0xcbd7e8, map: HULL_TEX, bumpMap: HULL_TEX, bumpScale: 0.012, metalness: 0.54, roughness: 0.30, emissive: 0x162033, emissiveIntensity: 0.34 }),
      DARK: new THREE.MeshStandardMaterial({ color: 0x455269, map: HULL_TEX, metalness: 0.48, roughness: 0.44, emissive: 0x0e1524, emissiveIntensity: 0.28 }),
      TRIM: new THREE.MeshStandardMaterial({ color: 0xebd08c, metalness: 0.68, roughness: 0.22, emissive: 0x3b2c10, emissiveIntensity: 0.32 }),
      GOTHIC: new THREE.MeshStandardMaterial({ color: 0x38445c, map: HULL_TEX, bumpMap: HULL_TEX, bumpScale: 0.012, metalness: 0.52, roughness: 0.36, emissive: 0x121929, emissiveIntensity: 0.30 }),
      FOIL: new THREE.MeshStandardMaterial({ color: 0xf4c868, map: FOIL_TEX, bumpMap: FOIL_TEX, bumpScale: 0.016, metalness: 0.72, roughness: 0.24, emissive: 0x4a340e, emissiveIntensity: 0.36 }),
      SHIELD: new THREE.MeshStandardMaterial({ color: 0xa4b3c8, metalness: 0.88, roughness: 0.16, side: THREE.DoubleSide }),
      CARBON: new THREE.MeshStandardMaterial({ color: 0x242a34, map: HULL_TEX, metalness: 0.28, roughness: 0.62, emissive: 0x0b0e14, emissiveIntensity: 0.22 }),
      GLASS: new THREE.MeshPhysicalMaterial({ color: 0x162b46, emissive: 0x1f5c99, emissiveIntensity: 0.48, metalness: 0.2, roughness: 0.08, clearcoat: 1.0 }),
      WIN: new THREE.MeshStandardMaterial({ color: 0x263042, emissive: 0xffe0a0, emissiveMap: WIN_TEX, emissiveIntensity: 1.38, roughness: 0.32 }),
      PANEL: new THREE.MeshStandardMaterial({ color: 0x1e437d, map: SOLAR_TEX, emissive: 0x0f2d5e, emissiveIntensity: 0.65, metalness: 0.46, roughness: 0.25 }),
      RADIATOR: new THREE.MeshStandardMaterial({ color: 0x4b5568, map: RADIATOR_TEX, emissive: 0x7c3416, emissiveMap: RADIATOR_TEX, emissiveIntensity: 0.52, metalness: 0.56, roughness: 0.34 }),
      NAV_PORT: new THREE.MeshBasicMaterial({ color: 0xff4658 }),
      NAV_STBD: new THREE.MeshBasicMaterial({ color: 0x38f28c }),
      BEACON_WHITE: new THREE.MeshBasicMaterial({ color: 0xeef6ff }),
      glowTex: (opts && opts.glowTex) || defaultGlowTex
    };

    const accentCache = {};
    mats.accent = function (hex) {
      const key = String(hex);
      if (!accentCache[key]) accentCache[key] = new THREE.MeshBasicMaterial({ color: hex });
      return accentCache[key];
    };

    return mats;
  }

  const api = { createMaterials: createMaterials };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CursusFleetMaterials = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
