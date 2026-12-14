/* Cursus Curated Pre-1955 Appearance Engine (shell + embedded iframes).
   - 6 WCAG-AA curated pre-1955 palettes (each with Light & Dark modes) inspired by
     Lethielleux, Ditchling Woodcut Press, Choir Stall & Beeswax, and Liturgical vestments.
   - Independent Body Font, Reading Size (90%–120%), and Line Height (1.45–1.80).
   - Persisted in localStorage["cursus-appearance-v1"]; never touches progress keys or data-theme.
   - Syncs from shell -> iframes via postMessage({ __cursus: 1, op: "appearance", cfg }). */
(function () {
  "use strict";
  if (window.__CURSUS_APPEARANCE) return;

  var KEY = "cursus-appearance-v1";
  var DEFAULTS = { palette: "lethielleux", font: "garamond", size: 100, lh: 1.58, motion: "full" };
  var MOTIONS = [
    { id: "full", name: "Dynamic (Full)" },
    { id: "system", name: "Match OS" },
    { id: "reduced", name: "Reduced (Fade only)" }
  ];

  var PALETTES = [
    {
      id: "lethielleux",
      name: "Lethielleux",
      note: "1903 Rubricated Parchment",
      swatch: ["#f7f0de", "#a11a1e"],
      light: null,
      dark: null
    },
    {
      id: "ditchling",
      name: "Ditchling Press",
      note: "1916 Woodcut Ivory & Vermilion",
      swatch: ["#efe6d4", "#a63429"],
      light: {
        bg: "#efe6d4", panel: "#f8f3e7", tint: "#e6dbc5", ink: "#1f1c18", mute: "#5c554a", line: "#cfc3aa",
        rubric: "#a63429", rubricHover: "#86261d", rubricSoft: "#c9857d", rubricBg: "#f3e2df",
        gilt: "#7b5c1c", oil: "#7b5c1c", oilBg: "#ece1c4", water: "#1d5360", waterBg: "#dae7ea", track: "#dfd4bc"
      },
      dark: {
        bg: "#171512", panel: "#211e1a", tint: "#2b2722", ink: "#f2ead9", mute: "#a99f8e", line: "#3e382f",
        rubric: "#df6c60", rubricHover: "#ee8277", rubricSoft: "#7b3933", rubricBg: "#331c1a",
        gilt: "#d5b05f", oil: "#d5b05f", oilBg: "#332917", water: "#6eb6c2", waterBg: "#172d33", track: "#2c2822"
      }
    },
    {
      id: "beeswax",
      name: "Beeswax",
      note: "Low-Strain Choir Stall & Oak",
      swatch: ["#f2e9d8", "#9e3a2e"],
      light: {
        bg: "#f2e9d8", panel: "#f9f3e7", tint: "#e8dcc6", ink: "#2c2117", mute: "#6d5b49", line: "#d5c5ab",
        rubric: "#9e3a2e", rubricHover: "#7e2b21", rubricSoft: "#c78b82", rubricBg: "#f2e3df",
        gilt: "#7f5b20", oil: "#7f5b20", oilBg: "#eee1c6", water: "#245760", waterBg: "#dce7e8", track: "#e2d4bc"
      },
      dark: {
        bg: "#1b1510", panel: "#251d16", tint: "#2f251c", ink: "#f0e6d0", mute: "#a89882", line: "#443628",
        rubric: "#d97568", rubricHover: "#e98a7d", rubricSoft: "#7a3e36", rubricBg: "#361e1a",
        gilt: "#d1a658", oil: "#d1a658", oilBg: "#362815", water: "#6db1ba", waterBg: "#182d31", track: "#30261d"
      }
    },
    {
      id: "albus",
      name: "Albus",
      note: "Festal White Silk & Gold",
      swatch: ["#f7f4ec", "#83671c"],
      light: {
        bg: "#f7f4ec", panel: "#fcfaf4", tint: "#eee9dc", ink: "#242018", mute: "#665e4f", line: "#d8d0be",
        rubric: "#9e2620", rubricHover: "#7e1c17", rubricSoft: "#c9857f", rubricBg: "#f5e6e4",
        gilt: "#83671c", oil: "#83671c", oilBg: "#f2e8cc", water: "#1e5b68", waterBg: "#ddebed", track: "#e6dfd0"
      },
      dark: {
        bg: "#161410", panel: "#201d17", tint: "#2a261e", ink: "#f7f3e8", mute: "#a59d8b", line: "#3d372b",
        rubric: "#db766a", rubricHover: "#ea8b7f", rubricSoft: "#7c3f38", rubricBg: "#351e1b",
        gilt: "#e3c478", oil: "#e3c478", oilBg: "#352c16", water: "#74bcc6", waterBg: "#162e33", track: "#2c2820"
      }
    },
    {
      id: "viridis",
      name: "Viridis",
      note: "Chasuble Pine & Gilt",
      swatch: ["#edf1ea", "#26593d"],
      light: {
        bg: "#eef2eb", panel: "#f7faf5", tint: "#e1e8dc", ink: "#1b241d", mute: "#546357", line: "#c4d1be",
        rubric: "#26593d", rubricHover: "#1b432d", rubricSoft: "#7ba38b", rubricBg: "#dfece4",
        gilt: "#84641d", oil: "#84641d", oilBg: "#efe5c9", water: "#1f5a67", waterBg: "#d9eaee", track: "#d8e2d3"
      },
      dark: {
        bg: "#111a14", panel: "#18241c", tint: "#213026", ink: "#edf2eb", mute: "#98aa9d", line: "#2f4235",
        rubric: "#6db88c", rubricHover: "#84caa1", rubricSoft: "#3a6b4f", rubricBg: "#1a3123",
        gilt: "#d5b05d", oil: "#d5b05d", oilBg: "#312915", water: "#6bb6c2", waterBg: "#152d33", track: "#223127"
      }
    },
    {
      id: "dominican",
      name: "Dominican",
      note: "O.P. Black & Cream Habit",
      swatch: ["#f4f1ea", "#23201c"],
      light: {
        bg: "#f4f1ea", panel: "#fbf9f4", tint: "#e9e4d9", ink: "#181614", mute: "#5b564f", line: "#cfc9bc",
        rubric: "#8f1d21", rubricHover: "#701418", rubricSoft: "#bd7c7e", rubricBg: "#f1e3e3",
        gilt: "#6e5826", oil: "#6e5826", oilBg: "#ebe2cb", water: "#224e5b", waterBg: "#dce6e9", track: "#dfd9cc"
      },
      dark: {
        bg: "#121110", panel: "#1b1a18", tint: "#252320", ink: "#f2efe8", mute: "#a39d93", line: "#383530",
        rubric: "#de6266", rubricHover: "#ed787c", rubricSoft: "#783638", rubricBg: "#31191a",
        gilt: "#d2b164", oil: "#d2b164", oilBg: "#312816", water: "#70b3bf", waterBg: "#162a30", track: "#282622"
      }
    }
  ];

  var FONTS = [
    { id: "garamond", name: "EB Garamond", css: '"EB Garamond","Iowan Old Style",Georgia,serif', gfont: null },
    { id: "oldstandard", name: "Old Standard TT (1900s)", css: '"Old Standard TT","EB Garamond",Georgia,serif', gfont: "Old+Standard+TT:ital,wght@0,400;0,700;1,400" },
    { id: "literata", name: "Literata (Reading)", css: '"Literata","EB Garamond",Georgia,serif', gfont: "Literata:ital,opsz,wght@0,7..72,400;0,7..72,500;0,7..72,600;1,7..72,400" },
    { id: "cardo", name: "Cardo (Aldine)", css: '"Cardo","EB Garamond",Georgia,serif', gfont: "Cardo:ital,wght@0,400;0,700;1,400" }
  ];

  var VAR_MAP = {
    bg: "--bg", panel: "--panel", tint: "--tint", ink: "--ink", mute: "--mute", line: "--line",
    rubric: "--rubric", rubricHover: "--rubric-hover", rubricSoft: "--rubric-soft", rubricBg: "--rubric-bg",
    gilt: "--gilt", oil: "--oil", oilBg: "--oil-bg", water: "--water", waterBg: "--water-bg", track: "--track"
  };

  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!o || typeof o !== "object") return Object.assign({}, DEFAULTS);
      return {
        palette: PALETTES.some(function (p) { return p.id === o.palette; }) ? o.palette : DEFAULTS.palette,
        font: FONTS.some(function (f) { return f.id === o.font; }) ? o.font : DEFAULTS.font,
        size: Math.max(90, Math.min(120, Number(o.size) || DEFAULTS.size)),
        lh: Math.max(1.42, Math.min(1.85, Math.round((Number(o.lh) || DEFAULTS.lh) * 100) / 100)),
        motion: MOTIONS.some(function (m) { return m.id === o.motion; }) ? o.motion : DEFAULTS.motion
      };
    } catch (e) {
      return Object.assign({}, DEFAULTS);
    }
  }

  function save(cfg) {
    try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {}
  }

  function ensureFont(fontObj) {
    if (!fontObj || !fontObj.gfont) return;
    var id = "cursus-gf-" + fontObj.id;
    if (document.getElementById(id)) return;
    var l = document.createElement("link");
    l.id = id;
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=" + fontObj.gfont + "&display=swap";
    (document.head || document.documentElement).appendChild(l);
  }

  function ensureStyleTag() {
    var st = document.getElementById("cursus-appearance-css");
    if (st) return st;
    st = document.createElement("style");
    st.id = "cursus-appearance-css";
    (document.head || document.documentElement).appendChild(st);
    return st;
  }

  var state = load();

  function apply(next) {
    if (next) state = Object.assign({}, state, next);
    var root = document.documentElement;
    var pal = PALETTES.filter(function (p) { return p.id === state.palette; })[0] || PALETTES[0];
    var fnt = FONTS.filter(function (f) { return f.id === state.font; })[0] || FONTS[0];
    ensureFont(fnt);

    var rules = [];
    if (pal.light) {
      var lProps = Object.keys(VAR_MAP).map(function (k) { return pal.light[k] ? VAR_MAP[k] + ":" + pal.light[k] : ""; }).filter(Boolean).join(";");
      rules.push('html:root[data-theme="light"]{' + lProps + ";--paper:" + pal.light.tint + ";--muted:" + pal.light.mute + ";--rule:" + pal.light.line + "}");
    }
    if (pal.dark) {
      var dProps = Object.keys(VAR_MAP).map(function (k) { return pal.dark[k] ? VAR_MAP[k] + ":" + pal.dark[k] : ""; }).filter(Boolean).join(";");
      rules.push('html:root[data-theme="dark"]{' + dProps + ";--paper:" + pal.dark.tint + ";--muted:" + pal.dark.mute + ";--rule:" + pal.dark.line + "}");
    }
    rules.push("html:root{--serif:" + fnt.css + "}");
    if (state.size !== 100) {
      rules.push("html{font-size:calc(clamp(16px,calc(13.5px + .36vw),21.5px) * " + (state.size / 100).toFixed(2) + ")!important}");
    }
    if (Math.abs(state.lh - 1.58) > 0.01) {
      rules.push("body,.k-read,.k-ebody,.k-ebody p,.ebody,.ebody p,.lg p,.lg li,.lg blockquote{line-height:" + state.lh.toFixed(2) + "!important}");
    }

    ensureStyleTag().textContent = rules.join("\n");
    root.setAttribute("data-palette", pal.id);
    root.setAttribute("data-motion", state.motion || DEFAULTS.motion);
    return state;
  }

  function set(patch) {
    apply(patch);
    save(state);
    return state;
  }

  function reset() {
    state = Object.assign({}, DEFAULTS);
    apply(state);
    save(state);
    return state;
  }

  apply(state);

  window.addEventListener("message", function (ev) {
    var m = ev && ev.data;
    if (m && m.__cursus === 1 && m.op === "appearance" && m.cfg) {
      apply(m.cfg);
    }
  });

  window.__CURSUS_APPEARANCE = {
    PALETTES: PALETTES,
    FONTS: FONTS,
    MOTIONS: MOTIONS,
    get: function () { return Object.assign({}, state); },
    set: set,
    apply: apply,
    reset: reset
  };
})();
