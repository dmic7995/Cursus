/* Cursus Curated Pre-1955 Appearance Engine + Dynamically Illuminated Liquid-Glass Housing
   + Clickable Dashboard Module Cards + Fixed-Viewport Multi-Perspective Renaissance Art Backdrop
   + Back-to-Top / Jump-to-Latest-In-Progress Quick Menu (shell + all embedded iframes).
   - 6 WCAG-AA curated pre-1955 palettes (each with Light & Dark modes) inspired by
     Lethielleux, Ditchling Woodcut Press, Choir Stall & Beeswax, and Liturgical vestments.
   - Independent Body Font, Reading Size (90%–120%), Line Height (1.45–1.80), Motion,
     Liquid-Glass Modular Housing ("on" | "subtle" | "off"), Glass Blur slider (0–28px),
     and Renaissance Art Backdrop ("on" | "static" | "off")—all controllable from the
     bottom-right Appearance drawer.
   - Dynamic detail-roaming Renaissance & pre-modern Catholic art slideshows:
     * Each plate moves organically across architectural, manuscript, and cosmological
       details with smooth multi-waypoint drift (pan + detail zoom + subtle rotation),
       never feeling static even between slide changes.
   - Mobile/iOS Safari GPU & memory guard: caps blur radius, avoids stacking dozens of
     full-bleed backdrop-filter layers on coarse-pointer phones, and uses lighter
     image resolutions (1280px) on touch devices to stop repeated iOS WebKit tab reloads.
   - Persisted in localStorage["cursus-appearance-v1"]; never touches progress keys or data-theme.
   - Syncs from shell -> iframes via postMessage({ __cursus: 1, op: "appearance", cfg }). */
(function () {
  function cxReducedMotion(){
    var m=document.documentElement && document.documentElement.getAttribute("data-motion");
    if(m==="reduced") return true;
    if(m==="full") return false;
    try{ return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }catch(e){ return false; }
  }
  "use strict";
  if (window.__CURSUS_APPEARANCE) return;

  var KEY = "cursus-appearance-v1";
  var DEFAULTS = {
    palette: "lethielleux",
    font: "garamond",
    size: 100,
    lh: 1.58,
    motion: "full",
    glass: "on",
    blur: 14,
    art: "on"
  };
  var MOTIONS = [
    { id: "full", name: "Dynamic (Full)" },
    { id: "system", name: "Match OS" },
    { id: "reduced", name: "Reduced (Fade only)" }
  ];
  var GLASS_MODES = [
    { id: "on", name: "Liquid Glass (Illuminated)" },
    { id: "subtle", name: "Subtle Bevel" },
    { id: "off", name: "Classic Solid" }
  ];
  var ART_MODES = [
    { id: "on", name: "Slideshow (Dynamic)" },
    { id: "static", name: "Static Plate" },
    { id: "off", name: "Off" }
  ];

  var coarseDevice = false;
  try {
    coarseDevice = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
      /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || "") ||
      (navigator.maxTouchPoints > 1);
  } catch (e) {}

  /* Verified Public-Domain Wikimedia Commons Renaissance & Pre-Modern Catholic Artworks
     Uses 1280px on touch/mobile devices to protect iOS WebKit memory and 1920px on desktop. */
  function wm(file) {
    var w = coarseDevice ? 1280 : 1920;
    return "https://commons.wikimedia.org/wiki/Special:FilePath/" + file + "?width=" + w;
  }

  /* Each plate defines a multi-waypoint detail tour across the canvas so the background
     continuously explores figures, niches, spheres, and inscriptions rather than holding a single pan. */
  var PLATES = {
    bonaiuto_full: {
      url: wm("Andrea_di_bonaiuto,_cappellone_degli_spagnoli_09.jpg"),
      title: "Triumph of St. Thomas Aquinas",
      artist: "Andrea di Bonaiuto (S. Maria Novella, 1365)",
      pos: "50% 42%",
      tour: [
        "translate3d(-2.2%, -1.4%, 0) scale(1.12)",
        "translate3d(0.6%, -2.6%, 0) scale(1.26)",
        "translate3d(2.4%, 1.2%, 0) scale(1.22)",
        "translate3d(-1.4%, 1.8%, 0) scale(1.16)"
      ]
    },
    bonaiuto_detail: {
      url: wm("Andrea_di_bonaiuto,_apoteosi_di_san_tommaso_d%27aquino,_10_san_tommaso.jpg"),
      title: "St. Thomas Enthroned (Detail)",
      artist: "Andrea di Bonaiuto (1365)",
      pos: "50% 30%",
      tour: [
        "translate3d(1.6%, 1.4%, 0) scale(1.10)",
        "translate3d(0.4%, -2.2%, 0) scale(1.25)",
        "translate3d(-1.8%, 0.4%, 0) scale(1.20)",
        "translate3d(1.0%, 1.6%, 0) scale(1.12)"
      ]
    },
    lippi_full: {
      url: wm("Carafa_Kapelle;_Triumph_des_Hl_Thomas.JPG"),
      title: "Triumph of St. Thomas over the Heretics",
      artist: "Filippino Lippi (Carafa Chapel, 1489)",
      pos: "50% 38%",
      tour: [
        "translate3d(-2.0%, 0.8%, 0) scale(1.14)",
        "translate3d(0.0%, -2.0%, 0) scale(1.28)",
        "translate3d(2.2%, 0.6%, 0) scale(1.22)",
        "translate3d(-1.2%, 1.4%, 0) scale(1.15)"
      ]
    },
    lippi_detail: {
      url: wm("Filippino_Lippi_-_Triumph_of_St_Thomas_Aquinas_over_the_Heretics_(detail)_-_WGA13118.jpg"),
      title: "Dialectica & Philosophia (Detail)",
      artist: "Filippino Lippi (1489–1491)",
      pos: "50% 36%",
      tour: [
        "translate3d(1.8%, -1.0%, 0) scale(1.12)",
        "translate3d(-1.8%, -1.6%, 0) scale(1.24)",
        "translate3d(1.4%, 1.5%, 0) scale(1.20)",
        "translate3d(-1.0%, 0.8%, 0) scale(1.12)"
      ]
    },
    gozzoli_louvre: {
      url: wm("Le_Triomphe_de_saint_Thomas_d%27Aquin_-_Benozzo_Gozzoli_-_Mus%C3%A9e_du_Louvre_Peintures_INV_104_;_MR_255_-_avec_cadre.jpg"),
      title: "Triumph of St. Thomas Aquinas",
      artist: "Benozzo Gozzoli (Louvre, 1471)",
      pos: "50% 38%",
      tour: [
        "translate3d(0.0%, -2.2%, 0) scale(1.28)",
        "translate3d(-1.8%, 0.4%, 0) scale(1.36)",
        "translate3d(1.8%, 1.2%, 0) scale(1.34)",
        "translate3d(0.0%, 2.2%, 0) scale(1.29)"
      ]
    },
    memmi_pisa: {
      url: wm("Lippo_memmi_e_francesco_traini,_apoteosi_di_san_tommao_d%27aquino,_1363,_01.jpg"),
      title: "Apotheosis of St. Thomas Aquinas",
      artist: "Lippo Memmi & Francesco Traini (Pisa, 1363)",
      pos: "50% 35%",
      tour: [
        "translate3d(-1.4%, 1.2%, 0) scale(1.15)",
        "translate3d(0.2%, -2.4%, 0) scale(1.28)",
        "translate3d(1.8%, 0.8%, 0) scale(1.22)",
        "translate3d(-1.2%, 1.6%, 0) scale(1.16)"
      ]
    },
    angelico_annunc: {
      url: wm("Fra_Angelico_-_Annunciation.jpg"),
      title: "The Annunciation (San Marco)",
      artist: "Fra Angelico, O.P. (c. 1438–1447)",
      pos: "50% 44%",
      tour: [
        "translate3d(-2.2%, 0.6%, 0) scale(1.12)",
        "translate3d(-0.4%, -1.6%, 0) scale(1.24)",
        "translate3d(2.2%, 0.4%, 0) scale(1.20)",
        "translate3d(0.4%, 1.4%, 0) scale(1.14)"
      ]
    },
    raphael_disputa: {
      url: wm("Disputa_del_Sacramento_(Rafael).jpg"),
      title: "Disputation of the Holy Sacrament",
      artist: "Raphael (Vatican, 1509–1510)",
      pos: "50% 42%",
      tour: [
        "translate3d(1.8%, -1.4%, 0) scale(1.12)",
        "translate3d(0.0%, -2.4%, 0) scale(1.26)",
        "translate3d(-2.0%, 1.2%, 0) scale(1.22)",
        "translate3d(1.2%, 1.6%, 0) scale(1.14)"
      ]
    },
    raphael_athens: {
      url: wm("Raphael_School_of_Athens.jpg"),
      title: "The School of Athens",
      artist: "Raphael (Vatican, 1509–1511)",
      pos: "50% 45%",
      tour: [
        "translate3d(-2.0%, 0.8%, 0) scale(1.12)",
        "translate3d(0.2%, -1.8%, 0) scale(1.25)",
        "translate3d(2.0%, 1.0%, 0) scale(1.22)",
        "translate3d(-1.0%, 1.4%, 0) scale(1.14)"
      ]
    },
    giovanni_creation: {
      url: wm("Giovanni_di_Paolo_(Giovanni_di_Paolo_di_Grazia)_(Italian,_Udine_1487%E2%80%931564_Rome)_-_The_Creation_of_the_World_and_the_Expulsion_from_Paradise_-_Google_Art_Project.jpg"),
      title: "The Creation of the World",
      artist: "Giovanni di Paolo (Siena, 1445)",
      pos: "34% 48%",
      tour: [
        "translate3d(-1.8%, -1.0%, 0) scale(1.14)",
        "translate3d(-2.4%, -0.4%, 0) scale(1.28)",
        "translate3d(1.8%, 0.8%, 0) scale(1.24)",
        "translate3d(0.4%, 1.4%, 0) scale(1.16)"
      ]
    },
    botticelli_ognissanti: {
      url: wm("Sandro_botticelli,_sant%27agostino_nello_studio,_1480_circa,_dall%27ex-coro_dei_frati_umiliati,_01.jpg"),
      title: "St. Augustine in His Study",
      artist: "Sandro Botticelli (Ognissanti, 1480)",
      pos: "50% 34%",
      tour: [
        "translate3d(1.4%, 1.2%, 0) scale(1.14)",
        "translate3d(1.6%, -1.8%, 0) scale(1.26)",
        "translate3d(-1.8%, 0.8%, 0) scale(1.22)",
        "translate3d(0.6%, 1.6%, 0) scale(1.16)"
      ]
    },
    botticelli_uffizi: {
      url: wm("Sandro_Botticelli_-_St_Augustin_dans_son_cabinet_de_travail.jpg"),
      title: "St. Augustine in His Cell",
      artist: "Sandro Botticelli (Uffizi, c. 1494)",
      pos: "50% 38%",
      tour: [
        "translate3d(-1.6%, -1.0%, 0) scale(1.14)",
        "translate3d(1.6%, -1.4%, 0) scale(1.26)",
        "translate3d(1.4%, 1.4%, 0) scale(1.20)",
        "translate3d(-1.2%, 1.0%, 0) scale(1.14)"
      ]
    },
    cellarius_ptolemy: {
      url: wm("Cellarius_ptolemaic_system.jpg"),
      title: "Harmonia Macrocosmica (Ptolemaic System)",
      artist: "Andreas Cellarius (1660)",
      pos: "50% 50%",
      tour: [
        "translate3d(-1.6%, 1.0%, 0) scale(1.16)",
        "translate3d(1.4%, -1.6%, 0) scale(1.28)",
        "translate3d(1.8%, 1.2%, 0) scale(1.24)",
        "translate3d(-1.4%, -0.8%, 0) scale(1.18)"
      ]
    },
    agnese_world: {
      url: wm("1544_Battista_Agnese_Worldmap.jpg"),
      title: "Portolan World Atlas",
      artist: "Battista Agnese (Venice, 1544)",
      pos: "50% 50%",
      tour: [
        "translate3d(1.8%, -0.8%, 0) scale(1.18)",
        "translate3d(-2.0%, 1.2%, 0) scale(1.30)",
        "translate3d(-1.4%, -1.4%, 0) scale(1.24)",
        "translate3d(1.2%, 1.0%, 0) scale(1.18)"
      ]
    }
  };

  var ART_DECKS = {
    desk: [
      PLATES.bonaiuto_full,
      PLATES.lippi_full,
      PLATES.raphael_athens,
      PLATES.giovanni_creation,
      PLATES.gozzoli_louvre,
      PLATES.raphael_disputa,
      PLATES.angelico_annunc,
      PLATES.botticelli_ognissanti,
      PLATES.memmi_pisa,
      PLATES.cellarius_ptolemy,
      PLATES.bonaiuto_detail,
      PLATES.agnese_world
    ],
    logic: [
      PLATES.lippi_full,
      PLATES.lippi_detail,
      PLATES.bonaiuto_full,
      PLATES.memmi_pisa,
      PLATES.raphael_athens,
      PLATES.gozzoli_louvre,
      PLATES.bonaiuto_detail,
      PLATES.raphael_disputa
    ],
    cosmo: [
      PLATES.giovanni_creation,
      PLATES.cellarius_ptolemy,
      PLATES.botticelli_ognissanti,
      PLATES.raphael_athens,
      PLATES.angelico_annunc,
      PLATES.agnese_world,
      PLATES.bonaiuto_full,
      PLATES.raphael_disputa
    ],
    psych: [
      PLATES.botticelli_ognissanti,
      PLATES.gozzoli_louvre,
      PLATES.botticelli_uffizi,
      PLATES.angelico_annunc,
      PLATES.bonaiuto_detail,
      PLATES.memmi_pisa,
      PLATES.raphael_disputa
    ]
  };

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
    },
    {
      id: "cognac",
      name: "Cognac",
      note: "Library Leather, Burnt Copper & Amber Flame",
      swatch: ["#1a120d", "#e08a52"],
      light: {
        bg: "#f5ece1", panel: "#faf4ec", tint: "#ecdfcd", ink: "#2a1a10", mute: "#6a523f", line: "#d8c4ac",
        rubric: "#9a4a1e", rubricHover: "#7c3a16", rubricSoft: "#c98f6c", rubricBg: "#f4e2d6",
        gilt: "#8a5410", oil: "#8a5410", oilBg: "#f0e0c4", water: "#245760", waterBg: "#dce7e8", track: "#e6d6c1"
      },
      dark: {
        bg: "#1a120d", panel: "#231811", tint: "#2d1f16", ink: "#f6ecdf", mute: "#b39a80", line: "#4a3426",
        rubric: "#e08a52", rubricHover: "#ec9c66", rubricSoft: "#7a4426", rubricBg: "#3a2116",
        gilt: "#f2ae3d", oil: "#f2ae3d", oilBg: "#3a2a12", water: "#79b6bd", waterBg: "#172c2f", track: "#2f2219"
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

  function clampBlur(v) {
    var n = Number(v);
    if (isNaN(n)) return DEFAULTS.blur;
    return Math.max(0, Math.min(28, Math.round(n)));
  }

  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!o || typeof o !== "object") return Object.assign({}, DEFAULTS);
      return {
        palette: PALETTES.some(function (p) { return p.id === o.palette; }) ? o.palette : DEFAULTS.palette,
        font: FONTS.some(function (f) { return f.id === o.font; }) ? o.font : DEFAULTS.font,
        size: Math.max(90, Math.min(120, Number(o.size) || DEFAULTS.size)),
        lh: Math.max(1.42, Math.min(1.85, Math.round((Number(o.lh) || DEFAULTS.lh) * 100) / 100)),
        motion: MOTIONS.some(function (m) { return m.id === o.motion; }) ? o.motion : DEFAULTS.motion,
        glass: GLASS_MODES.some(function (g) { return g.id === o.glass; }) ? o.glass : DEFAULTS.glass,
        blur: typeof o.blur === "number" && !isNaN(o.blur) ? clampBlur(o.blur) : DEFAULTS.blur,
        art: ART_MODES.some(function (a) { return a.id === o.art; }) ? o.art : DEFAULTS.art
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

  function broadcastConfigToFrames(cfg) {
    var frames = document.querySelectorAll("#stage iframe, iframe");
    var msg = { __cursus: 1, op: "appearance", cfg: cfg };
    for (var i = 0; i < frames.length; i++) {
      try {
        if (frames[i].contentWindow) frames[i].contentWindow.postMessage(msg, "*");
      } catch (e) {}
    }
  }

  function isMotionReduced() {
    var m = document.documentElement.getAttribute("data-motion");
    if (m === "reduced") return true;
    if (m === "full") return false;
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function isEmbeddedWindow() {
    try { return !!(window.parent && window.parent !== window); } catch (e) { return false; }
  }

  function detectSurface() {
    if (document.getElementById("desk") && document.getElementById("room")) return "desk";
    if (document.getElementById("showcase-main") || document.getElementById("gl-canvas")) return "3d";
    if (document.querySelector(".app-frame") && document.querySelector(".app-shell")) return "3d";
    if (document.getElementById("k-tab-select") || document.getElementById("k-hdr-toggle")) return "logic";
    if (document.getElementById("tab-select") || document.getElementById("hdr-toggle")) return "natural";
    return "other";
  }

  /* ---------- Dynamically Illuminated Liquid-Glass Modular Housing + Fixed-Viewport Art CSS ---------- */
  var HOUSING_SELECTOR = [
    ".vol",
    ".rf-card",
    ".desk-head",
    ".aids-head",
    ".cursus-fab-popover",
    ".cursus-fab-btn",
    ".k-unit",
    ".k-entry",
    ".k-sticky",
    ".k-kdban",
    ".k-offpanel",
    "header.k-top",
    "header.top",
    ".cx-unit",
    ".cx-nat-sec",
    ".entry",
    ".sticky",
    ".card",
    ".ship-card",
    ".cx-liturgical-panel",
    ".workbench-dialog",
    ".chl-stage",
    "#cx-art-pill"
  ].join(",");

  function ensureLiquidGlassCSS() {
    if (document.getElementById("cursus-liquid-glass-css")) return;
    var s = document.createElement("style");
    s.id = "cursus-liquid-glass-css";
    s.textContent =
      ":root,:root[data-theme=\"light\"]{" +
        "--lg-surface:color-mix(in srgb,var(--panel,#fbf7ed) 68%,transparent);" +
        "--lg-surface-read:color-mix(in srgb,var(--panel,#fbf7ed) 74%,transparent);" +
        "--lg-surface-float:color-mix(in srgb,var(--panel,#fbf7ed) 70%,transparent);" +
        "--lg-rim-top:rgba(255,254,250,.88);" +
        "--lg-rim-inner:color-mix(in srgb,var(--gilt,#866a2a) 28%,rgba(255,255,255,.48));" +
        "--lg-spot:rgba(255,253,246,.52);" +
        "--lg-halo:color-mix(in srgb,var(--gilt,#866a2a) 16%,transparent);" +
        "--lg-top-sheen:rgba(255,253,248,.42);" +
        "--lg-bot-tint:color-mix(in srgb,var(--rubric,#a11a1e) 6%,transparent);" +
        "--lg-shadow:rgba(24,16,8,.20);" +
        "--lg-shadow-hover:rgba(24,16,8,.30);" +
        "--lg-blur:14px;" +
        "--cx-art-op:.96;" +
        "--cx-art-filter:brightness(1.02) saturate(.98) contrast(1.02);" +
        "--cx-art-veil:radial-gradient(ellipse at 50% 42%,color-mix(in srgb,var(--bg,#f7f0de) 8%,transparent) 0%,color-mix(in srgb,var(--bg,#f7f0de) 34%,transparent) 100%);" +
      "}" +
      ":root[data-theme=\"dark\"]{" +
        "--lg-surface:color-mix(in srgb,var(--panel,#1e1812) 72%,transparent);" +
        "--lg-surface-read:color-mix(in srgb,var(--panel,#1e1812) 72%,transparent);" +
        "--lg-surface-float:color-mix(in srgb,var(--panel,#1e1812) 74%,transparent);" +
        "--lg-rim-top:rgba(255,244,218,.28);" +
        "--lg-rim-inner:color-mix(in srgb,var(--gilt,#d4ae5a) 30%,rgba(255,255,255,.08));" +
        "--lg-spot:color-mix(in srgb,var(--gilt,#d4ae5a) 9%,rgba(255,248,230,.05));" +
        "--lg-halo:color-mix(in srgb,var(--rubric,#e05a5d) 12%,transparent);" +
        "--lg-top-sheen:rgba(255,245,222,.10);" +
        "--lg-bot-tint:rgba(0,0,0,.22);" +
        "--lg-shadow:rgba(0,0,0,.52);" +
        "--lg-shadow-hover:rgba(0,0,0,.70);" +
        "--lg-blur:14px;" +
        "--cx-art-op:.92;" +
        "--cx-art-filter:brightness(.76) saturate(1.0) contrast(1.06);" +
        "--cx-art-veil:radial-gradient(ellipse at 50% 38%,color-mix(in srgb,var(--bg,#15110d) 18%,transparent) 0%,color-mix(in srgb,var(--bg,#15110d) 54%,transparent) 100%);" +
      "}" +

      /* Appearance Drawer Blur Slider styling */
      ".cursus-aes-blur-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font:500 .74rem var(--sans,system-ui,sans-serif);color:var(--mute)}" +
      ".cursus-aes-blur-ctl{display:inline-flex;align-items:center;gap:6px;flex:1;justify-content:flex-end;min-width:0}" +
      "#cursus-aes-blur{width:100%;max-width:118px;min-height:28px;margin:0;accent-color:var(--rubric,#a11a1e);cursor:pointer;touch-action:pan-x}" +
      "#cursus-aes-blur:focus-visible{outline:2px solid var(--rubric,#a11a1e);outline-offset:2px;border-radius:4px}" +
      "@media (pointer:coarse){#cursus-aes-blur{min-height:44px}}" +

      /* Quick-Jump Popover anchored above the bottom-right Back-to-Top button */
      "#cx-top-pop{min-width:236px;max-width:min(300px,calc(100vw - 32px));padding:10px 8px 8px}" +
      "#cx-top-pop .cx-top-act{" +
        "width:100%;display:flex;align-items:flex-start;gap:10px;text-align:left;" +
        "padding:9px 10px;border:1px solid transparent;border-radius:6px;background:transparent;" +
        "color:var(--ink,#22190f);font-family:var(--sans,system-ui,sans-serif);cursor:pointer;" +
        "transition:background-color .15s ease,border-color .15s ease,color .15s ease;" +
      "}" +
      "@media (hover:hover){#cx-top-pop .cx-top-act:hover:not(:disabled){background:var(--rubric-bg,#f4e5e0);border-color:var(--rubric-soft,#cb847d);color:var(--rubric,#a11a1e)}}" +
      "#cx-top-pop .cx-top-act:focus-visible{outline:2px solid var(--rubric,#a11a1e);outline-offset:2px}" +
      "#cx-top-pop .cx-top-act:disabled{opacity:.52;cursor:not-allowed}" +
      "#cx-top-pop .cx-top-ico{flex:none;width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;font-size:14px;color:var(--rubric,#a11a1e);margin-top:1px}" +
      "#cx-top-pop .cx-top-ico.prog{color:var(--oil,#866a2a)}" +
      "#cx-top-pop .cx-top-txt{min-width:0;display:flex;flex-direction:column;gap:2px}" +
      "#cx-top-pop .cx-top-lbl{font-size:13px;font-weight:600;line-height:1.25}" +
      "#cx-top-pop .cx-top-sub{font-size:11.5px;color:var(--mute,#6b5d4e);line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px}" +
      "@media (pointer:coarse){#cx-top-pop .cx-top-act{min-height:44px;padding:10px 12px;touch-action:manipulation}}" +

      /* Fixed-Viewport Renaissance Art Cinematographic Stage (stays locked while scrolling!) */
      "#cx-art-stage{" +
        "position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;z-index:0;pointer-events:none;overflow:hidden;" +
        "background:var(--bg,#f7f0de);" + /* paper, not white, while a painting loads or when it cannot */
        "opacity:1;transition:opacity 520ms ease;" +
      "}" +
      "#cx-art-stage[hidden]," +
      ":root[data-art=\"off\"] #cx-art-stage," +
      ":root[data-glass=\"off\"] #cx-art-stage{" +
        "opacity:0;visibility:hidden;" +
      "}" +
      "#cx-art-stage .cx-art-layer{" +
        "position:absolute;top:-10%;left:-10%;right:auto;bottom:auto;" +
        "width:120%!important;height:120%!important;max-width:none!important;max-height:none!important;" +
        "min-width:120%!important;min-height:120%!important;margin:0!important;padding:0!important;border:0!important;" +
        "object-fit:cover!important;opacity:0;will-change:transform,opacity;" +
        "filter:var(--cx-art-filter);" +
        "transition:opacity 2000ms cubic-bezier(.22,1,.36,1);" +
      "}" +
      "#cx-art-stage .cx-art-layer.is-live{opacity:var(--cx-art-op)}" +
      "#cx-art-stage .cx-art-veil{" +
        "position:absolute;inset:0;background:var(--cx-art-veil);" +
      "}" +
      "@keyframes cxLightSweep{" +
        "0%{transform:translate3d(-7%,-5%,0) scale(1);opacity:.38}" +
        "50%{transform:translate3d(7%,5%,0) scale(1.10);opacity:.72}" +
        "100%{transform:translate3d(-7%,-5%,0) scale(1);opacity:.38}" +
      "}" +
      "#cx-art-stage .cx-art-light{" +
        "position:absolute;inset:-12%;" +
        "background:radial-gradient(50% 45% at 32% 24%,color-mix(in srgb,var(--gilt,#866a2a) 20%,transparent) 0%,transparent 72%);" +
        "animation:cxLightSweep 18s ease-in-out infinite;" +
      "}" +
      "#cx-art-stage[data-rest] .cx-art-light{animation-play-state:paused}" +
      ":root[data-art=\"static\"] #cx-art-stage .cx-art-light," +
      ":root[data-motion=\"reduced\"] #cx-art-stage .cx-art-light{animation:none!important;opacity:.36}" +

      /* Text on glass: the small grey and, in the dark, the red are made stronger inside these panels, so the
         painting can stay visible behind them. Measured by tools/checks/contrast_pages.py. */
      ":root{--glass-mute:color-mix(in srgb,var(--ink,#22190f) 74%,var(--mute,#6b5d4e));--sheet-mute:color-mix(in srgb,var(--ink,#22190f) 24%,var(--mute,#6b5d4e));--glass-red:var(--rubric,#a11a1e);--glass-red-small:var(--rubric,#a11a1e)}" +
      ":root[data-theme=\"dark\"]{--glass-red:color-mix(in srgb,var(--rubric,#e05a5d) 62%,#fff);--glass-red-small:color-mix(in srgb,var(--rubric,#e05a5d) 46%,#fff)}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) :is(.desk-head,header.k-top,header.top,.vol,.aids-head,.foot,.legend,.k-legend,.controls,.k-controls,.sticky,.k-sticky,#v-track>:is(.k-note,.note),#cx-art-pill){--mute:var(--glass-mute);--muted:var(--glass-mute)}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) :is(.desk-head,header.k-top,header.top,.vol,#cx-art-pill){--rubric:var(--glass-red)}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) :is(.desk-head .eyebrow,.vol .term,.aids-head,#cx-art-pill){--rubric:var(--glass-red-small)}" +

      /* Every tab of the trackers but the first is something to read: one sheet at the reading strength DESIGN.md sets
         (92%), and no blur, since it is long. The text used to lie on the bare painting. */
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) :is(.k-view.on,.view.on):not(#v-track){" +
        "--mute:var(--sheet-mute);--muted:var(--sheet-mute);" +
        "background-color:color-mix(in srgb,var(--bg,#f7f0de) 93%,transparent);border:1px solid color-mix(in srgb,var(--line,#d9cbae) 80%,transparent);" +
        "border-radius:10px;padding:clamp(12px,1.6vw,20px) clamp(12px,1.9vw,24px);margin-top:10px;" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) #v-track>h2{" +
        "background-color:color-mix(in srgb,var(--bg,#f7f0de) 93%,transparent);border:1px solid color-mix(in srgb,var(--line,#d9cbae) 80%,transparent);border-radius:8px;padding:9px 14px;" +
      "}" +

      /* Remove solid outer backgrounds on both shell (#desk & scrollable #room) and embedded trackers */
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]), " +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) body{" +
        "background:transparent!important;background-color:transparent!important;" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) #desk," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) #room:not(.room-viewport)," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .wrap," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .k-wrap{" +
        "position:relative;z-index:1;background:transparent!important;background-color:transparent!important;" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) #room:not(.room-viewport) .stage," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) #room:not(.room-viewport) .stage iframe," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) #desk .folio-frame," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) #desk .inner{" +
        "background:transparent!important;background-color:transparent!important;" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) #desk .folio-frame{" +
        "border-color:color-mix(in srgb,var(--rubric,#a11a1e) 58%,transparent);" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) #desk .inner{" +
        "border-color:color-mix(in srgb,var(--rubric-soft,#cb847d) 44%,transparent);" +
      "}" +

      /* Gently overlay essential headers, section titles, tabs & footer as frosted Liquid-Glass plaques */
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .desk-head," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) header.k-top," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) header.top{" +
        "background-color:var(--lg-surface-float)!important;" +
        "background-image:" +
          "radial-gradient(420px circle at var(--lg-x,50%) var(--lg-y,0%),var(--lg-spot) 0%,var(--lg-halo) 42%,transparent 75%)," +
          "linear-gradient(164deg,var(--lg-top-sheen) 0%,transparent 46%);" +
        "backdrop-filter:blur(var(--lg-blur)) saturate(148%);" +
        "-webkit-backdrop-filter:blur(var(--lg-blur)) saturate(148%);" +
        "border:1px solid color-mix(in srgb,var(--rubric-soft,#cb847d) 55%,var(--line,#d9cbae));" +
        "border-radius:10px;" +
        "padding:clamp(14px,1.8vw,22px) clamp(16px,2.2vw,26px)!important;" +
        "box-shadow:inset 0 1px 0 var(--lg-rim-top),0 10px 28px -8px var(--lg-shadow);" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) header.k-top," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) header.top{" +
        "margin-top:12px;margin-bottom:10px;" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .aids-sec{" +
        "border-top:0;padding-top:4px;" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .aids-head{" +
        "background-color:var(--lg-surface-float)!important;" +
        "background-image:linear-gradient(164deg,var(--lg-top-sheen) 0%,transparent 52%);" +
        "backdrop-filter:blur(var(--lg-blur)) saturate(145%);" +
        "-webkit-backdrop-filter:blur(var(--lg-blur)) saturate(145%);" +
        "border:1px solid color-mix(in srgb,var(--rubric-soft,#cb847d) 50%,var(--line,#d9cbae));" +
        "border-radius:8px;padding:10px 16px;" +
        "box-shadow:inset 0 1px 0 var(--lg-rim-top),0 6px 18px -6px var(--lg-shadow);" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .foot," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .legend," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) #v-track>.k-legend," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) #v-track>.k-note:not(:empty)," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) #v-track>.note:not(:empty)," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .k-controls," +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .controls{" +
        "background-color:var(--lg-surface-float)!important;" +
        "backdrop-filter:blur(var(--lg-blur)) saturate(140%);" +
        "-webkit-backdrop-filter:blur(var(--lg-blur)) saturate(140%);" +
        "border:1px solid color-mix(in srgb,var(--line,#d9cbae) 70%,transparent);" +
        "border-radius:8px;padding:9px 14px!important;" +
        "box-shadow:inset 0 1px 0 var(--lg-rim-top),0 4px 14px -6px var(--lg-shadow);" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .dtabs{" +
        "border-bottom-color:transparent;gap:6px;" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .dtabs button{" +
        "background:var(--lg-surface-float)!important;border-radius:999px;border:1px solid color-mix(in srgb,var(--rubric-soft,#cb847d) 55%,var(--line,#d9cbae));" +
        "backdrop-filter:blur(var(--lg-blur)) saturate(145%);-webkit-backdrop-filter:blur(var(--lg-blur)) saturate(145%);" +
        "margin-bottom:0;box-shadow:inset 0 1px 0 var(--lg-rim-top),0 4px 14px -6px var(--lg-shadow);" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .dtabs button[aria-selected=\"true\"]{" +
        "background:color-mix(in srgb,var(--rubric,#a11a1e) 86%,transparent)!important;color:#fbf7ed!important;border-color:var(--rubric,#a11a1e);" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .vol.planned{" +
        "background-color:color-mix(in srgb,var(--panel,#fbf7ed) 58%,transparent)!important;" +
        "backdrop-filter:blur(var(--lg-blur)) saturate(135%);-webkit-backdrop-filter:blur(var(--lg-blur)) saturate(135%);" +
        "border-radius:8px;" +
      "}" +
      ":root[data-cx-art-active=\"1\"]:not([data-art=\"off\"]):not([data-glass=\"off\"]) .chl-stage{" +
        "background-color:color-mix(in srgb,var(--panel,#fbf7ed) 64%,transparent)!important;" +
        "backdrop-filter:blur(12px) saturate(140%);-webkit-backdrop-filter:blur(12px) saturate(140%);" +
        "border-radius:8px;" +
      "}" +

      /* Interactive Art Caption & Plate Stepper Pill (fixed bottom-left, clear of Sync: off chip) */
      "#cx-art-pill{" +
        "position:fixed;left:max(14px,env(safe-area-inset-left,0px));bottom:max(54px,calc(env(safe-area-inset-bottom,0px) + 46px));" +
        "z-index:9940;display:inline-flex;align-items:center;gap:6px;max-width:min(360px,calc(100vw - 170px));" +
        "padding:5px 8px 5px 11px;border-radius:999px;" +
        "border:1px solid color-mix(in srgb,var(--rubric-soft,#cb847d) 65%,var(--line,#d9cbae));" +
        "background-color:var(--lg-surface-float);" +
        "background-image:radial-gradient(180px circle at var(--lg-x,50%) var(--lg-y,0%),var(--lg-spot) 0%,transparent 75%),linear-gradient(160deg,var(--lg-top-sheen) 0%,transparent 50%);" +
        "backdrop-filter:blur(var(--lg-blur)) saturate(150%);-webkit-backdrop-filter:blur(var(--lg-blur)) saturate(150%);" +
        "box-shadow:inset 0 1px 0 var(--lg-rim-top),0 8px 22px -6px var(--lg-shadow-hover);" +
        "font-family:var(--sans,\"IBM Plex Sans\",system-ui,sans-serif);font-size:12px;color:var(--ink,#22190f);" +
        "transition:opacity 240ms ease,transform 240ms ease;" +
      "}" +
      "#cx-art-pill[hidden],#cx-art-pill:has(.cx-art-t:empty)," +
      ":root[data-art=\"off\"] #cx-art-pill," +
      ":root[data-glass=\"off\"] #cx-art-pill{display:none!important}" +
      "#cx-art-pill .cx-art-meta{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.25}" +
      "#cx-art-pill .cx-art-t{font-family:var(--serif,\"EB Garamond\",Georgia,serif);font-weight:600;font-size:.86rem;color:var(--ink)}" +
      "#cx-art-pill .cx-art-a{color:var(--mute);font-size:11px;margin-left:5px}" +
      "#cx-art-pill .cx-art-ctls{display:inline-flex;align-items:center;gap:2px;flex:none}" +
      "#cx-art-pill button{" +
        "appearance:none;border:1px solid transparent;background:transparent;color:var(--rubric,#a11a1e);" +
        "min-width:28px;min-height:28px;border-radius:999px;cursor:pointer;font-size:12px;line-height:1;" +
        "display:inline-flex;align-items:center;justify-content:center;padding:0;" +
      "}" +
      "@media (hover:hover){#cx-art-pill button:hover{background:var(--rubric-bg,#f4e5e0);border-color:var(--rubric-soft,#cb847d)}}" +
      "#cx-art-pill button:focus-visible{outline:2px solid var(--rubric,#a11a1e);outline-offset:1px}" +
      "@media (max-width:600px){#cx-art-pill .cx-art-a{display:none}}" +
      "@media (pointer:coarse){#cx-art-pill button{min-width:36px;min-height:36px;touch-action:manipulation}}" +

      /* Clickable dashboard module cards (replaces "Open _____" button with full-card tap/click) */
      /* the button stays for the keyboard and for screen readers, but is not drawn */
      "#desk .vol:not(.planned) button.open:not(.alt),#desk .vol:not(.planned) .row.cx-row-empty{position:absolute!important;width:1px!important;height:1px!important;margin:-1px!important;padding:0!important;border:0!important;overflow:hidden!important;clip-path:inset(50%)!important;white-space:nowrap}" +
      "#desk .vol:not(.planned).cx-card-link{cursor:pointer;-webkit-tap-highlight-color:transparent}" +
      "#desk .vol:not(.planned).cx-card-link:has(button.open:not(.alt):focus-visible){outline:2px solid var(--rubric,#a11a1e)!important;outline-offset:3px!important}" +

      /* 1. Operate & Dashboard Modular Housing Units */
      ":root:not([data-glass=\"off\"]) .vol:not(.planned)," +
      ":root:not([data-glass=\"off\"]) .rf-card," +
      ":root:not([data-glass=\"off\"]) .cx-unit," +
      ":root:not([data-glass=\"off\"]) .k-unit," +
      ":root:not([data-glass=\"off\"]) .k-kdban," +
      ":root:not([data-glass=\"off\"]) .k-offpanel{" +
        "background-color:var(--lg-surface)!important;" +
        "background-image:" +
          "radial-gradient(340px circle at var(--lg-x,50%) var(--lg-y,-15%),var(--lg-spot) 0%,var(--lg-halo) 40%,transparent 74%)," +
          "linear-gradient(162deg,var(--lg-top-sheen) 0%,transparent 36%,transparent 78%,var(--lg-bot-tint) 100%);" +
        "backdrop-filter:blur(var(--lg-blur)) saturate(148%);" +
        "-webkit-backdrop-filter:blur(var(--lg-blur)) saturate(148%);" +
        "box-shadow:" +
          "inset 0 1px 0 var(--lg-rim-top)," +
          "inset 0 0 0 3px color-mix(in srgb,var(--panel,#fbf7ed) 26%,transparent)," +
          "inset 0 0 0 4px var(--lg-rim-inner)," +
          "0 10px 28px -8px var(--lg-shadow);" +
        "border-radius:8px;" +
      "}" +

      "@media (hover:hover) and (pointer:fine){" +
        ":root:not([data-glass=\"off\"]) .vol:not(.planned):hover," +
        ":root:not([data-glass=\"off\"]) .rf-card:hover," +
        ":root:not([data-glass=\"off\"]) .cx-unit:hover," +
        ":root:not([data-glass=\"off\"]) .k-unit:hover{" +
          "background-color:color-mix(in srgb,var(--lg-surface) 88%,var(--panel,#fbf7ed) 12%)!important;" +
          "box-shadow:" +
            "inset 0 1px 0 var(--lg-rim-top)," +
            "inset 0 0 0 3px color-mix(in srgb,var(--panel,#fbf7ed) 34%,transparent)," +
            "inset 0 0 0 4px color-mix(in srgb,var(--rubric,#a11a1e) 52%,var(--lg-rim-inner))," +
            "0 16px 34px -8px var(--lg-shadow-hover);" +
        "}" +
      "}" +

      /* 2. Read-Mode Entry Boxes */
      ":root:not([data-glass=\"off\"]) .entry," +
      ":root:not([data-glass=\"off\"]) .k-entry{" +
        "background-color:var(--lg-surface-read)!important;" +
        "background-image:" +
          "radial-gradient(300px circle at var(--lg-x,50%) var(--lg-y,-20%),var(--lg-spot) 0%,var(--lg-halo) 36%,transparent 70%)," +
          "linear-gradient(170deg,var(--lg-top-sheen) 0%,transparent 28%);" +
        "backdrop-filter:blur(var(--lg-blur)) saturate(138%);" +
        "-webkit-backdrop-filter:blur(var(--lg-blur)) saturate(138%);" +
        "box-shadow:" +
          "inset 0 1px 0 var(--lg-rim-top)," +
          "0 4px 14px -4px var(--lg-shadow);" +
        "border-radius:6px;" +
      "}" +

      /* 3. Floating Functional Layer */
      ":root:not([data-glass=\"off\"]) .cursus-fab-popover," +
      ":root:not([data-glass=\"off\"]) .cursus-fab-menu:not([aria-expanded=\"true\"])," +
      ":root:not([data-glass=\"off\"]) .cursus-fab-sec:not([aria-expanded=\"true\"])," +
      ":root:not([data-glass=\"off\"]) .k-sticky," +
      ":root:not([data-glass=\"off\"]) .sticky{" +
        "background-color:var(--lg-surface-float)!important;" +
        "background-image:" +
          "radial-gradient(240px circle at var(--lg-x,50%) var(--lg-y,0%),var(--lg-spot) 0%,var(--lg-halo) 44%,transparent 75%)," +
          "linear-gradient(160deg,var(--lg-top-sheen) 0%,transparent 48%,var(--lg-bot-tint) 100%);" +
        "backdrop-filter:blur(var(--lg-blur)) saturate(155%);" +
        "-webkit-backdrop-filter:blur(var(--lg-blur)) saturate(155%);" +
        "box-shadow:" +
          "inset 0 1px 0 var(--lg-rim-top)," +
          "inset 0 0 0 3px color-mix(in srgb,var(--panel,#fbf7ed) 32%,transparent)," +
          "inset 0 0 0 4px var(--lg-rim-inner)," +
          "0 12px 32px -6px var(--lg-shadow-hover);" +
      "}" +
      ":root:not([data-glass=\"off\"]) .cursus-fab-popover{border-radius:10px;}" +
      ":root:not([data-glass=\"off\"]) .k-sticky,:root:not([data-glass=\"off\"]) .sticky{" +
        "border-radius:8px;padding-left:12px!important;padding-right:12px!important;" +
        "box-shadow:inset 0 1px 0 var(--lg-rim-top),0 8px 22px -8px var(--lg-shadow);" +
      "}" +

      /* 4. 3D / WebGL Experience Surfaces (Specular rim & illumination ONLY — zero backdrop-filter) */
      ":root:not([data-glass=\"off\"]) .cx-liturgical-panel," +
      ":root:not([data-glass=\"off\"]) .card," +
      ":root:not([data-glass=\"off\"]) .ship-card," +
      ":root:not([data-glass=\"off\"]) .workbench-dialog{" +
        "background-image:" +
          "radial-gradient(320px circle at var(--lg-x,50%) var(--lg-y,-12%),var(--lg-spot) 0%,var(--lg-halo) 38%,transparent 72%)," +
          "linear-gradient(165deg,var(--lg-top-sheen) 0%,transparent 34%,var(--lg-bot-tint) 100%);" +
        "box-shadow:" +
          "inset 0 1px 0 var(--lg-rim-top)," +
          "inset 0 0 0 3px var(--panel,#fbf7ed)," +
          "inset 0 0 0 4px var(--lg-rim-inner)," +
          "0 8px 22px -6px var(--lg-shadow);" +
      "}" +

      ":root[data-glass=\"subtle\"] .vol:not(.planned)," +
      ":root[data-glass=\"subtle\"] .rf-card," +
      ":root[data-glass=\"subtle\"] .cx-unit," +
      ":root[data-glass=\"subtle\"] .k-unit," +
      ":root[data-glass=\"subtle\"] .entry," +
      ":root[data-glass=\"subtle\"] .k-entry{" +
        "background-image:linear-gradient(168deg,var(--lg-top-sheen) 0%,transparent 28%);" +
      "}" +

      /* Mobile / iOS Safari GPU & memory guard: prevent WebKit tab-crash loops under glass/art */
      "@media (pointer:coarse){" +
        "#v-track>.k-legend,#v-track>:is(.k-note,.note){backdrop-filter:none!important;-webkit-backdrop-filter:none!important}" +
        ":root:not([data-glass=\"off\"]) .vol:not(.planned)," +
        ":root:not([data-glass=\"off\"]) .rf-card," +
        ":root:not([data-glass=\"off\"]) .cx-unit," +
        ":root:not([data-glass=\"off\"]) .k-unit," +
        ":root:not([data-glass=\"off\"]) .entry," +
        ":root:not([data-glass=\"off\"]) .k-entry," +
        ":root:not([data-glass=\"off\"]) .desk-head," +
        ":root:not([data-glass=\"off\"]) .aids-head," +
        ":root:not([data-glass=\"off\"]) header.k-top," +
        ":root:not([data-glass=\"off\"]) header.top," +
        ":root:not([data-glass=\"off\"]) .k-controls," +
        ":root:not([data-glass=\"off\"]) .controls," +
        ":root:not([data-glass=\"off\"]) .foot," +
        ":root:not([data-glass=\"off\"]) .legend," +
        ":root:not([data-glass=\"off\"]) .dtabs button{" +
          "backdrop-filter:none!important;-webkit-backdrop-filter:none!important;" +
          "background-color:color-mix(in srgb,var(--panel,#fbf7ed) 86%,transparent)!important;" +
        "}" +
        "#cx-art-stage .cx-art-light{animation:none!important;opacity:.32}" +
      "}" +

      "@media (prefers-reduced-transparency:reduce){" +
        "#cx-art-stage,#cx-art-pill{display:none!important}" +
        ":root[data-cx-art-active=\"1\"],:root[data-cx-art-active=\"1\"] body," +
        ":root[data-cx-art-active=\"1\"] #room:not(.room-viewport)," +
        ":root[data-cx-art-active=\"1\"] #room:not(.room-viewport) .stage iframe," +
        ":root[data-cx-art-active=\"1\"] #desk .folio-frame,:root[data-cx-art-active=\"1\"] #desk .inner{" +
          "background:var(--bg,#f7f0de)!important;" +
        "}" +
        ":root:not([data-glass=\"off\"]) .vol:not(.planned)," +
        ":root:not([data-glass=\"off\"]) .vol.planned," +
        ":root:not([data-glass=\"off\"]) .rf-card," +
        ":root:not([data-glass=\"off\"]) .desk-head," +
        ":root:not([data-glass=\"off\"]) .aids-head," +
        ":root:not([data-glass=\"off\"]) header.k-top," +
        ":root:not([data-glass=\"off\"]) header.top," +
        ":root:not([data-glass=\"off\"]) .k-controls," +
        ":root:not([data-glass=\"off\"]) .controls," +
        ":root:not([data-glass=\"off\"]) .cx-unit," +
        ":root:not([data-glass=\"off\"]) .k-unit," +
        ":root:not([data-glass=\"off\"]) .entry," +
        ":root:not([data-glass=\"off\"]) .k-entry," +
        ":root:not([data-glass=\"off\"]) .cursus-fab-popover," +
        ":root:not([data-glass=\"off\"]) .cursus-fab-menu," +
        ":root:not([data-glass=\"off\"]) .cursus-fab-sec," +
        ":root:not([data-glass=\"off\"]) .k-sticky," +
        ":root:not([data-glass=\"off\"]) .sticky{" +
          "background-color:var(--panel,#fbf7ed)!important;" +
          "backdrop-filter:none!important;-webkit-backdrop-filter:none!important;" +
        "}" +
      "}" +

      ":root[data-motion=\"reduced\"] .vol," +
      ":root[data-motion=\"reduced\"] .rf-card," +
      ":root[data-motion=\"reduced\"] .cx-unit," +
      ":root[data-motion=\"reduced\"] .k-unit," +
      ":root[data-motion=\"reduced\"] .entry," +
      ":root[data-motion=\"reduced\"] .k-entry{" +
        "--lg-x:50%;--lg-y:0%;" +
      "}" +
      "@media (prefers-reduced-motion:reduce){" +
        ":root:not([data-motion=\"full\"]) #cx-art-stage .cx-art-light{animation:none!important;opacity:.36}" +
      "}";
    (document.head || document.documentElement).appendChild(s);
  }

  function initDynamicIllumination() {
    if (window.__cursusLiquidGlassPointer) return;
    window.__cursusLiquidGlassPointer = true;
    var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!finePointer) return;

    var activeEl = null;
    var pendingX = 0, pendingY = 0, rafId = 0;

    function clearEl(el) {
      if (!el) return;
      el.style.removeProperty("--lg-x");
      el.style.removeProperty("--lg-y");
    }

    function flush() {
      rafId = 0;
      if (!activeEl) return;
      var rect = activeEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      var px = Math.max(0, Math.min(100, ((pendingX - rect.left) / rect.width) * 100));
      var py = Math.max(0, Math.min(100, ((pendingY - rect.top) / rect.height) * 100));
      activeEl.style.setProperty("--lg-x", px.toFixed(1) + "%");
      activeEl.style.setProperty("--lg-y", py.toFixed(1) + "%");
    }

    document.addEventListener("pointermove", function (ev) {
      var gMode = document.documentElement.getAttribute("data-glass");
      if (gMode === "off" || gMode === "subtle" || isMotionReduced()) {
        if (activeEl) { clearEl(activeEl); activeEl = null; }
        return;
      }
      var target = ev.target && ev.target.closest ? ev.target.closest(HOUSING_SELECTOR) : null;
      if (target !== activeEl) {
        clearEl(activeEl);
        activeEl = target;
      }
      if (!activeEl) return;
      pendingX = ev.clientX;
      pendingY = ev.clientY;
      if (!rafId) rafId = requestAnimationFrame(flush);
    }, { passive: true });

    document.addEventListener("pointerleave", function () {
      if (activeEl) { clearEl(activeEl); activeEl = null; }
    }, { passive: true });
  }

  /* ---------- Fixed-Viewport Dynamic Detail-Roaming Renaissance Art Slideshow Engine ---------- */
  var artController = null;

  function startDetailTour(imgEl, plate, durationMs){
    if(!imgEl || typeof imgEl.animate!=="function") return null;
    var frames=(plate && Array.isArray(plate.tour) && plate.tour.length>=2)
      ? plate.tour.map(function(t){ return { transform: t }; })
      : [
          { transform: "translate3d(-1.8%, -1.0%, 0) scale(1.12)" },
          { transform: "translate3d(1.6%, -1.8%, 0) scale(1.24)" },
          { transform: "translate3d(1.8%, 1.2%, 0) scale(1.20)" },
          { transform: "translate3d(-1.2%, 1.2%, 0) scale(1.14)" }
        ];
    try{
      return imgEl.animate(frames, {
        duration: Math.max(12000, durationMs || 24000),
        easing: "ease-in-out",
        iterations: Infinity,
        direction: "alternate"
      });
    }catch(e){
      return null;
    }
  }

  function initArtBackdrop() {
    if (artController) return;
    var surface = detectSurface();
    if (surface === "3d" || surface === "other") return;
    if (!document.body) return;

    if ((surface === "logic" || surface === "natural") && isEmbeddedWindow()) {
      document.documentElement.setAttribute("data-cx-art-active", "1");
      var notifyParentDeck = function (deckKey) {
        try {
          window.parent.postMessage({ __cursus: 1, op: "art-deck", room: surface, deck: deckKey }, "*");
        } catch (e) {}
      };
      if (surface === "logic") {
        notifyParentDeck("logic");
      } else {
        var ft = document.getElementById("ft");
        var syncNatDeck = function () {
          var want = ft && /^Bio\./i.test(ft.value || "") ? "psych" : "cosmo";
          notifyParentDeck(want);
        };
        syncNatDeck();
        if (ft) ft.addEventListener("change", syncNatDeck);
      }
      artController = { refresh: function () {} };
      return;
    }

    document.documentElement.setAttribute("data-cx-art-active", "1");

    var stage = document.getElementById("cx-art-stage");
    if (!stage) {
      stage = document.createElement("div");
      stage.id = "cx-art-stage";
      stage.setAttribute("aria-hidden", "true");
      stage.innerHTML =
        '<img class="cx-art-layer" alt="" decoding="async" referrerpolicy="no-referrer">' +
        '<img class="cx-art-layer" alt="" decoding="async" referrerpolicy="no-referrer">' +
        '<div class="cx-art-light"></div>' +
        '<div class="cx-art-veil"></div>';
      document.body.insertBefore(stage, document.body.firstChild);
    }

    var layers = stage.querySelectorAll(".cx-art-layer");
    var slot = 0;
    var naturalSubDeck = "cosmo";
    var deckName = surface === "desk" ? "desk" : (surface === "logic" ? "logic" : "cosmo");
    var deck = ART_DECKS[deckName] || ART_DECKS.desk;
    var idx = 0;
    var timer = null;
    var userPaused = false;
    var activeAnim = null;

    var pill = document.getElementById("cx-art-pill");
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "cx-art-pill";
      pill.setAttribute("role", "region");
      pill.setAttribute("aria-label", "Background artwork slideshow controls");
      pill.innerHTML =
        '<span class="cx-art-meta"><span class="cx-art-t"></span><span class="cx-art-a"></span></span>' +
        '<span class="cx-art-ctls">' +
          '<button type="button" data-art-act="prev" aria-label="Previous painting" title="Previous painting">‹</button>' +
          '<button type="button" data-art-act="pause" aria-label="Pause artwork slideshow" title="Pause / Resume">❚❚</button>' +
          '<button type="button" data-art-act="next" aria-label="Next painting" title="Next painting">›</button>' +
        '</span>';
      document.body.appendChild(pill);
    }
    var pillTitle = pill.querySelector(".cx-art-t");
    var pillArtist = pill.querySelector(".cx-art-a");
    var pillPause = pill.querySelector('[data-art-act="pause"]');

    function slideDuration() {
      return deckName === "desk" ? 16000 : 22000;
    }

    function resolveShellDeck() {
      if (surface !== "desk") return deckName;
      var deskEl = document.getElementById("desk");
      var roomEl = document.getElementById("room");
      if (!deskEl || !deskEl.hidden) return "desk";
      if (!roomEl || roomEl.hidden || roomEl.classList.contains("room-viewport")) return "3d";
      var t = document.title || "";
      if (/Naturalis|Cosmolog|Biolog|Psycholog/i.test(t)) return naturalSubDeck;
      if (/Logic/i.test(t)) return "logic";
      var visFrame = document.querySelector("#stage iframe:not([hidden])");
      if (visFrame) {
        var fid = (visFrame.id || visFrame.getAttribute("data-id") || visFrame.title || "").toLowerCase();
        if (fid.indexOf("nat") >= 0) return naturalSubDeck;
        if (fid.indexOf("log") >= 0) return "logic";
      }
      return "logic";
    }

    function syncPauseBtn() {
      if (!pillPause) return;
      pillPause.textContent = userPaused ? "▶" : "❚❚";
      pillPause.setAttribute("aria-label", userPaused ? "Resume artwork slideshow" : "Pause artwork slideshow");
    }

    /* The painting drifts on the dashboard only. While a page is open it holds still where it is,
       and goes on from there when the page is closed; the pause button holds it too. The slideshow
       itself (one painting fading into the next) keeps its own rhythm. */
    function atRest() {
      if (userPaused || !canRunSlideshow()) return true;
      if (surface !== "desk") return true;
      var deskEl = document.getElementById("desk");
      return !!(deskEl && deskEl.hidden);
    }
    function syncDrift() {
      var rest = atRest();
      stage.toggleAttribute("data-rest", rest);
      if (activeAnim) { try { if (rest) activeAnim.pause(); else activeAnim.play(); } catch (e) {} }
    }

    function stopTimer() {
      if (timer) { clearTimeout(timer); timer = null; }
    }

    function canRunSlideshow() {
      if (document.hidden) return false;
      var aMode = document.documentElement.getAttribute("data-art");
      var gMode = document.documentElement.getAttribute("data-glass");
      if (aMode === "off" || gMode === "off") return false;
      if (surface === "desk" && resolveShellDeck() === "3d") return false;
      return true;
    }

    var misses = 0;
    function scheduleNext() {
      stopTimer();
      var aMode = document.documentElement.getAttribute("data-art");
      if (!canRunSlideshow() || aMode === "static" || userPaused || deck.length < 2) return;
      timer = setTimeout(function () {
        showPlate((idx + 1) % deck.length, false);
      }, slideDuration());
    }

    function preloadIndex(nextIdx) {
      if (coarseDevice) return;
      var p = deck[nextIdx];
      if (!p) return;
      var pre = new Image();
      pre.referrerPolicy = "no-referrer";
      pre.src = p.url;
    }

    function showPlate(targetIdx, manual) {
      if (!deck.length) return;
      idx = ((targetIdx % deck.length) + deck.length) % deck.length;
      var plate = deck[idx];
      var nextSlot = 1 - slot;
      var inImg = layers[nextSlot];
      var outImg = layers[slot];
      if (!inImg || !outImg) return;

      var commitLayer = function () {
        misses = 0;
        inImg.style.objectPosition = plate.pos || "50% 42%";
        if (activeAnim) {
          /* keep the outgoing painting where the drift had taken it, or it would jump as it fades */
          try { outImg.style.transform = getComputedStyle(outImg).transform; } catch (e) {}
          try { activeAnim.cancel(); } catch (e) {}
          activeAnim = null;
        }

        var aMode = document.documentElement.getAttribute("data-art");
        if (!coarseDevice && aMode !== "static" && !isMotionReduced()) {
          activeAnim = startDetailTour(inImg, plate, slideDuration() * 1.45);
          syncDrift();
        } else {
          inImg.style.transform = (plate.tour && plate.tour[0]) || "scale(1.12)";
        }

        inImg.classList.add("is-live");
        outImg.classList.remove("is-live");
        slot = nextSlot;

        if (pillTitle) pillTitle.textContent = plate.title;
        if (pillArtist) pillArtist.textContent = "· " + plate.artist;

        preloadIndex((idx + 1) % deck.length);
        scheduleNext();
      };

      inImg.onload = function () {
        inImg.onload = null;
        if (!coarseDevice && typeof inImg.decode === "function") {
          inImg.decode().then(commitLayer, commitLayer);
        } else {
          commitLayer();
        }
      };
      inImg.onerror = function () {
        inImg.onerror = null;
        if (!manual && deck.length > 1) {
          /* After three in a row the host is refusing or out of reach: asking every 1.5 s for ever only makes
             that last longer, so wait 30 s, then twice as long each time, up to 15 minutes. */
          misses++;
          stopTimer();
          timer = setTimeout(function () { showPlate((idx + 1) % deck.length, false); }, misses < 3 ? 1500 : Math.min(900000, 30000 * Math.pow(2, misses - 3)));
        }
      };
      inImg.src = plate.url;
      if (inImg.complete && inImg.naturalWidth > 0) {
        inImg.onload = null;
        commitLayer();
      }
    }

    function syncActiveDeck(forceShow) {
      syncDrift();
      var target = resolveShellDeck();
      var hideAll = (target === "3d");
      stage.hidden = hideAll;
      if (pill) pill.hidden = hideAll;
      if (hideAll) {
        stopTimer();
        return;
      }
      if (target !== deckName || !layers[slot].getAttribute("src") || forceShow) {
        deckName = target;
        deck = ART_DECKS[deckName] || ART_DECKS.desk;
        idx = 0;
        if (canRunSlideshow()) showPlate(0, false);
      } else {
        scheduleNext();
      }
    }

    pill.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("button[data-art-act]") : null;
      if (!b) return;
      var act = b.getAttribute("data-art-act");
      if (act === "prev") showPlate((idx - 1 + deck.length) % deck.length, true);
      else if (act === "next") showPlate((idx + 1) % deck.length, true);
      else if (act === "pause") {
        userPaused = !userPaused;
        syncPauseBtn();
        syncDrift();
        scheduleNext();
      }
    });

    if (surface === "desk") {
      if (typeof MutationObserver === "function") {
        var onShellChange = function () { syncActiveDeck(false); };
        var deskEl = document.getElementById("desk");
        var roomEl = document.getElementById("room");
        var titleEl = document.querySelector("title");
        if (deskEl) new MutationObserver(onShellChange).observe(deskEl, { attributes: true, attributeFilter: ["hidden"] });
        if (roomEl) new MutationObserver(onShellChange).observe(roomEl, { attributes: true, attributeFilter: ["hidden", "class"] });
        if (titleEl) new MutationObserver(onShellChange).observe(titleEl, { childList: true });
      }
      window.addEventListener("message", function (ev) {
        var m = ev && ev.data;
        if (!m || m.__cursus !== 1 || m.op !== "art-deck") return;
        if (m.room === "natural" && (m.deck === "cosmo" || m.deck === "psych")) {
          naturalSubDeck = m.deck;
          if (resolveShellDeck() === naturalSubDeck) syncActiveDeck(false);
        }
      });
    } else if (surface === "natural") {
      var ftStand = document.getElementById("ft");
      if (ftStand) {
        ftStand.addEventListener("change", function () {
          var want = /^Bio\./i.test(ftStand.value || "") ? "psych" : "cosmo";
          if (want !== deckName) {
            deckName = want;
            deck = ART_DECKS[deckName];
            showPlate(0, false);
          }
        });
      }
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopTimer();
      else scheduleNext();
    });

    artController = {
      refresh: function () {
        if (!canRunSlideshow()) { stopTimer(); syncDrift(); return; }
        syncActiveDeck(false);
      }
    };

    syncActiveDeck(true);
  }

  /* ---------- Back-to-Top Quick-Jump Menu (Back to Top OR Latest "In Progress" Module) ---------- */
  function initTopQuickJump() {
    if (window.__cursusTopJumpWired) return;
    var topBtn = document.getElementById("desk-fab-top");
    var deskEl = document.getElementById("desk");
    var roomEl = document.getElementById("room");
    if (!topBtn || !deskEl || !roomEl) return;
    window.__cursusTopJumpWired = true;

    var inProgByRoom = { logic: null, natural: null };

    function activeTrackerRoom() {
      if (!deskEl.hidden || roomEl.hidden || roomEl.classList.contains("room-viewport")) return null;
      var t = document.title || "";
      if (/Naturalis|Cosmolog|Biolog|Psycholog/i.test(t)) return "natural";
      if (/Logic/i.test(t)) return "logic";
      var visFrame = document.querySelector("#stage iframe:not([hidden])");
      if (visFrame) {
        var fid = (visFrame.id || visFrame.getAttribute("data-id") || visFrame.title || "").toLowerCase();
        if (fid.indexOf("nat") >= 0) return "natural";
        if (fid.indexOf("log") >= 0) return "logic";
      }
      return null;
    }

    function activeTrackerFrame() {
      var frames = document.querySelectorAll("#stage iframe");
      for (var i = 0; i < frames.length; i++) {
        if (!frames[i].hidden && frames[i].style.display !== "none") return frames[i];
      }
      return null;
    }

    function readFallbackInProgress(roomId) {
      var key = roomId === "natural" ? "hugon-natphil-v1" : "hugon-logica-merged-v1";
      try {
        var raw = localStorage.getItem(key);
        if (!raw) return null;
        var parsed = JSON.parse(raw);
        var st = (parsed && parsed.st) || (parsed && parsed.s && parsed.s.st) || {};
        var ids = Object.keys(st).filter(function (k) { return st[k] === "prog"; });
        if (!ids.length) return null;
        return { hasProg: true, label: ids.length + " marked In Progress" };
      } catch (e) {
        return null;
      }
    }

    var topPop = document.getElementById("cx-top-pop");
    if (!topPop) {
      topPop = document.createElement("div");
      topPop.id = "cx-top-pop";
      topPop.className = "cursus-fab-popover";
      topPop.setAttribute("role", "group");
      topPop.setAttribute("aria-label", "Quick jump options");
      document.body.appendChild(topPop);
    }

    function closeTopPop() {
      topPop.classList.remove("open");
      topBtn.setAttribute("aria-expanded", "false");
    }

    function closeOtherPops() {
      var p1 = document.getElementById("desk-fab-pop");
      var p2 = document.getElementById("desk-sec-pop");
      var b1 = document.getElementById("desk-fab-menu");
      var b2 = document.getElementById("desk-fab-section");
      if (p1) p1.classList.remove("open");
      if (p2) p2.classList.remove("open");
      if (b1) b1.setAttribute("aria-expanded", "false");
      if (b2) b2.setAttribute("aria-expanded", "false");
    }

    function renderTopPop(roomId) {
      var info = inProgByRoom[roomId] || readFallbackInProgress(roomId);
      var hasProg = !!(info && info.hasProg);
      var subText = hasProg
        ? (info.label || "Jump & open module")
        : "No module marked In Progress";

      topPop.innerHTML = "";
      var head = document.createElement("div");
      head.className = "cursus-fab-pop-head";
      head.textContent = "✠ Quick Jump";
      topPop.appendChild(head);

      var progBtn = document.createElement("button");
      progBtn.type = "button";
      progBtn.className = "cx-top-act";
      if (!hasProg) progBtn.disabled = true;
      progBtn.innerHTML =
        '<span class="cx-top-ico prog" aria-hidden="true">◎</span>' +
        '<span class="cx-top-txt">' +
          '<span class="cx-top-lbl">Latest “In Progress”</span>' +
          '<span class="cx-top-sub"></span>' +
        '</span>';
      progBtn.querySelector(".cx-top-sub").textContent = subText;
      progBtn.addEventListener("click", function () {
        closeTopPop();
        var f = activeTrackerFrame();
        if (f && f.contentWindow) {
          try { f.contentWindow.postMessage({ __cursus: 1, op: "jump-in-progress" }, "*"); } catch (e) {}
        }
      });
      topPop.appendChild(progBtn);

      var sep = document.createElement("div");
      sep.className = "cursus-fab-pop-sep";
      sep.setAttribute("role", "separator");
      topPop.appendChild(sep);

      var goTopBtn = document.createElement("button");
      goTopBtn.type = "button";
      goTopBtn.className = "cx-top-act";
      goTopBtn.innerHTML =
        '<span class="cx-top-ico" aria-hidden="true">↑</span>' +
        '<span class="cx-top-txt">' +
          '<span class="cx-top-lbl">Back to Top</span>' +
          '<span class="cx-top-sub">Scroll to top of page</span>' +
        '</span>';
      goTopBtn.addEventListener("click", function () {
        closeTopPop();
        window.scrollTo({ top: 0, behavior: (isMotionReduced() || coarseDevice) ? "auto" : "smooth" });
      });
      topPop.appendChild(goTopBtn);
    }

    topBtn.setAttribute("aria-controls", "cx-top-pop");
    topBtn.setAttribute("aria-expanded", "false");

    topBtn.addEventListener("click", function (ev) {
      var roomId = activeTrackerRoom();
      if (!roomId) {
        closeTopPop();
        return;
      }
      ev.preventDefault();
      ev.stopImmediatePropagation();
      closeOtherPops();
      var opening = !topPop.classList.contains("open");
      if (opening) {
        var f = activeTrackerFrame();
        if (f && f.contentWindow) {
          try { f.contentWindow.postMessage({ __cursus: 1, op: "query-in-progress" }, "*"); } catch (e) {}
        }
        renderTopPop(roomId);
        topPop.classList.add("open");
        topBtn.setAttribute("aria-expanded", "true");
      } else {
        closeTopPop();
      }
    }, true);

    topPop.addEventListener("click", function (ev) { ev.stopPropagation(); });
    document.addEventListener("click", function (ev) {
      if (topPop.classList.contains("open") && !topPop.contains(ev.target) && ev.target !== topBtn) {
        closeTopPop();
      }
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closeTopPop();
    });

    /* Glide the page to a module instead of jumping: ease-in-out over
       0.5-0.9 s, restarted from wherever it is if a new target arrives, and
       dropped at once if the reader scrolls or touches the page. */
    var glide = null;
    function stopGlide() { if (glide) { cancelAnimationFrame(glide.raf); glide = null; } }
    ["wheel", "touchstart", "keydown"].forEach(function (t) {
      window.addEventListener(t, stopGlide, { passive: true });
    });
    function gentleScrollTo(target) {
      stopGlide();
      var from = window.scrollY || window.pageYOffset || 0;
      var dist = target - from;
      if (Math.abs(dist) < 2) return;
      if (cxReducedMotion()) { window.scrollTo(0, target); return; }
      var dur = Math.max(500, Math.min(900, 420 + Math.abs(dist) * 0.25));
      var t0 = performance.now();
      var g = glide = { raf: 0 };
      var step = function (now) {
        if (glide !== g) return;
        var t = Math.min(1, (now - t0) / dur);
        var e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        window.scrollTo(0, Math.round(from + dist * e));
        if (t < 1) g.raf = requestAnimationFrame(step); else glide = null;
      };
      g.raf = requestAnimationFrame(step);
    }

    window.addEventListener("message", function (ev) {
      var m = ev && ev.data;
      if (!m || m.__cursus !== 1) return;
      if (m.op === "in-progress-info" && (m.room === "logic" || m.room === "natural")) {
        inProgByRoom[m.room] = { hasProg: !!m.hasProg, id: m.id || "", label: m.label || "" };
        if (topPop.classList.contains("open") && activeTrackerRoom() === m.room) {
          renderTopPop(m.room);
        }
      } else if (m.op === "scroll-to-y" && typeof m.y === "number" && !isNaN(m.y)) {
        var f = activeTrackerFrame();
        var fTop = f ? (f.getBoundingClientRect().top + window.scrollY) : 0;
        var target = Math.max(0, Math.round(fTop + m.y - 24));
        gentleScrollTo(target);
      }
    });
  }

  /* ---------- Dashboard Shell Enhancements: Housing, Blur Slider & Art Selectors + Clickable Cards ---------- */
  function injectAppearanceControls() {
    var fabHost = document.getElementById("desk-fab-content");
    if (!fabHost) return;
    var body = fabHost.querySelector(".cursus-fab-aes .cursus-aes-body");
    if (!body) return;

    if (!body.querySelector("#cursus-aes-glass")) {
      var gsel = document.createElement("select");
      gsel.id = "cursus-aes-glass";
      gsel.className = "cursus-aes-sel";
      gsel.setAttribute("aria-label", "Modular housing style");
      var curGlass = state.glass || DEFAULTS.glass;
      for (var i = 0; i < GLASS_MODES.length; i++) {
        var gm = GLASS_MODES[i];
        var opt = document.createElement("option");
        opt.value = gm.id;
        opt.textContent = "Housing: " + gm.name;
        if (curGlass === gm.id) opt.selected = true;
        gsel.appendChild(opt);
      }
      gsel.addEventListener("change", function () {
        var nextCfg = set({ glass: gsel.value });
        broadcastConfigToFrames(nextCfg);
      });
      body.appendChild(gsel);
    }

    if (!body.querySelector("#cursus-aes-blur")) {
      var curBlur = clampBlur(state.blur);
      var brow = document.createElement("div");
      brow.className = "cursus-aes-blur-row";
      var blbl = document.createElement("label");
      blbl.setAttribute("for", "cursus-aes-blur");
      blbl.textContent = "Glass blur";
      var bctl = document.createElement("span");
      bctl.className = "cursus-aes-blur-ctl";
      var bin = document.createElement("input");
      bin.type = "range";
      bin.id = "cursus-aes-blur";
      bin.min = "0";
      bin.max = "28";
      bin.step = "1";
      bin.value = String(curBlur);
      bin.setAttribute("aria-label", "Glass blur amount in pixels");
      var bval = document.createElement("span");
      bval.id = "cursus-aes-blur-val";
      bval.className = "cursus-aes-val";
      bval.textContent = curBlur + "px";

      bin.addEventListener("input", function () {
        var nextBlur = clampBlur(bin.value);
        bval.textContent = nextBlur + "px";
        var nextCfg = set({ blur: nextBlur });
        broadcastConfigToFrames(nextCfg);
      });

      bctl.appendChild(bin);
      bctl.appendChild(bval);
      brow.appendChild(blbl);
      brow.appendChild(bctl);
      body.appendChild(brow);
    }

    if (!body.querySelector("#cursus-aes-art")) {
      var asel = document.createElement("select");
      asel.id = "cursus-aes-art";
      asel.className = "cursus-aes-sel";
      asel.setAttribute("aria-label", "Background artwork slideshow");
      var curArt = state.art || DEFAULTS.art;
      for (var j = 0; j < ART_MODES.length; j++) {
        var am = ART_MODES[j];
        var aopt = document.createElement("option");
        aopt.value = am.id;
        aopt.textContent = "Art Backdrop: " + am.name;
        if (curArt === am.id) aopt.selected = true;
        asel.appendChild(aopt);
      }
      asel.addEventListener("change", function () {
        var nextCfg = set({ art: asel.value });
        broadcastConfigToFrames(nextCfg);
      });
      body.appendChild(asel);
    }
  }

  function enhanceModuleCards() {
    var desk = document.getElementById("desk");
    if (!desk) return;
    var cards = desk.querySelectorAll(".vol:not(.planned)");
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var openBtn = card.querySelector("button.open:not(.alt)");
      if (!openBtn) continue;

      var row = openBtn.closest(".row");
      if (row) {
        var hasOther = false;
        for (var j = 0; j < row.children.length; j++) {
          if (row.children[j] !== openBtn) { hasOther = true; break; }
        }
        row.classList.toggle("cx-row-empty", !hasOther);
      }

      if (card.__cxCardWired) continue;
      card.__cxCardWired = true;
      card.classList.add("cx-card-link");

      (function (c, btn) {
        c.addEventListener("click", function (ev) {
          if (ev.target && ev.target.closest && ev.target.closest("a, button, input, select, textarea, summary")) return;
          if (window.getSelection && String(window.getSelection()).trim().length > 0) return;
          btn.click();
        });
      })(card, openBtn);
    }
  }

  function initDOMFeatures() {
    initArtBackdrop();
    if (!document.getElementById("desk")) return;
    initTopQuickJump();
    injectAppearanceControls();
    enhanceModuleCards();

    if (typeof MutationObserver === "function") {
      var fabHost = document.getElementById("desk-fab-content");
      if (fabHost) {
        new MutationObserver(function () {
          injectAppearanceControls();
        }).observe(fabHost, { childList: true, subtree: true });
      }
      var vols = document.getElementById("vols");
      var aids = document.getElementById("aids");
      [vols, aids].forEach(function (container) {
        if (!container) return;
        new MutationObserver(function () {
          enhanceModuleCards();
        }).observe(container, { childList: true });
      });
    }
  }

  var state = load();

  function apply(next) {
    if (next) state = Object.assign({}, state, next);
    var root = document.documentElement;
    var pal = PALETTES.filter(function (p) { return p.id === state.palette; })[0] || PALETTES[0];
    var fnt = FONTS.filter(function (f) { return f.id === state.font; })[0] || FONTS[0];
    var blurPx = clampBlur(state.blur);
    state.blur = blurPx;
    ensureFont(fnt);
    ensureLiquidGlassCSS();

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
    root.setAttribute("data-glass", state.glass || DEFAULTS.glass);
    root.setAttribute("data-art", state.art || DEFAULTS.art);
    root.style.setProperty("--lg-blur", blurPx + "px");

    var gsel = document.getElementById("cursus-aes-glass");
    if (gsel && gsel.value !== (state.glass || DEFAULTS.glass)) {
      gsel.value = state.glass || DEFAULTS.glass;
    }
    var bin = document.getElementById("cursus-aes-blur");
    if (bin && bin.value !== String(blurPx)) {
      bin.value = String(blurPx);
    }
    var bval = document.getElementById("cursus-aes-blur-val");
    if (bval) {
      bval.textContent = blurPx + "px";
    }
    var asel = document.getElementById("cursus-aes-art");
    if (asel && asel.value !== (state.art || DEFAULTS.art)) {
      asel.value = state.art || DEFAULTS.art;
    }
    if (artController) artController.refresh();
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
  initDynamicIllumination();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDOMFeatures);
  } else {
    initDOMFeatures();
  }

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
    GLASS_MODES: GLASS_MODES,
    ART_MODES: ART_MODES,
    get: function () { return Object.assign({}, state); },
    set: set,
    apply: apply,
    reset: reset
  };
})();
