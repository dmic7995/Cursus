/* ============================================================================
   Hugon's Cursus Tracker — Pre-1955 Liturgical & Ambient Aesthetics Selector
   - 33 pre-1955 color schemas (WCAG AA >= 4.65:1 verified on every light & dark
     scheme) following the 60-30-10 rule.
   - Independent Display, Body, UI, Size, and Line-Height controls: changing one
     never overwrites the others, and Size/Line work even with native fonts.
   - Leaves the site's native theme button & data-theme attribute untouched.
   - Floating, collapsible bar (auto-collapsed on phone widths <= 680px).
   - Lazy Google Fonts loading on demand; persisted in localStorage.
   - Syncs shell -> embedded iframes via verified same-parent postMessage.
   ============================================================================ */
(function () {
  "use strict";
  if (window.__cxAestheticsLoaded) return;
  window.__cxAestheticsLoaded = true;

  var STORAGE_KEY = "cursus.aesthetics.v1";
  var FONT_SPEC = {"Baskervville":"Baskervville:ital@0;1","Bodoni Moda":"Bodoni+Moda:ital,opsz,wght@0,6..96,500;0,6..96,600;1,6..96,400","Cabin":"Cabin:wght@400;500;600","Cardo":"Cardo:ital,wght@0,400;0,700;1,400","Cinzel Decorative":"Cinzel+Decorative:wght@400;700","Cinzel":"Cinzel:wght@500;600;700","Cormorant Garamond":"Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,400;1,600","EB Garamond":"EB+Garamond:ital,wght@0,400;0,500;0,600;1,400","Fondamento":"Fondamento:ital@0;1","Goudy Bookletter 1911":"Goudy+Bookletter+1911","IM Fell English SC":"IM+Fell+English+SC","IM Fell English":"IM+Fell+English:ital@0;1","Libre Baskerville":"Libre+Baskerville:ital,wght@0,400;0,700;1,400","Libre Caslon Display":"Libre+Caslon+Display","Libre Caslon Text":"Libre+Caslon+Text:ital,wght@0,400;0,700;1,400","Marcellus":"Marcellus","Old Standard TT":"Old+Standard+TT:ital,wght@0,400;0,700;1,400","Quattrocento":"Quattrocento:wght@400;700","Sorts Mill Goudy":"Sorts+Mill+Goudy:ital@0;1","Uncial Antiqua":"Uncial+Antiqua","UnifrakturMaguntia":"UnifrakturMaguntia","Alegreya Sans":"Alegreya+Sans:wght@400;500;600","Alegreya":"Alegreya:ital,wght@0,400;0,500;0,600;1,400","Gentium Book Plus":"Gentium+Book+Plus:ital,wght@0,400;0,700;1,400","Literata":"Literata:ital,opsz,wght@0,7..72,400;0,7..72,500;1,7..72,400","Lora":"Lora:ital,wght@0,400;0,500;0,600;1,400","Newsreader":"Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400","Spectral":"Spectral:ital,wght@0,400;0,500;0,600;1,400","Vollkorn":"Vollkorn:ital,wght@0,400;0,500;0,600;1,400","IBM Plex Sans":"IBM+Plex+Sans:wght@400;500;600"};
  var ORDERS = [
    {"id":"vest_white","name":"Albus — White & Gold Silk (Christmas, Easter, Corpus Christi)","group":"Universal Pre-1955 Vestments (Temporal Cycle)","dark":{"page":"#181612","panel":"#221f19","card":"#2b2720","subtle":"rgba(232, 206, 146, 0.08)","borderSoft":"rgba(232, 206, 146, 0.22)","borderStrong":"rgba(232, 206, 146, 0.5)","ink":"#f7f3e8","ink2":"#cfc7b4","muted":"#99917f","rubric":"#db766a","accent":"#e3c478","accentSoft":"rgba(227, 196, 120, 0.16)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(235, 212, 152, 0.14), transparent 62%)"},"light":{"page":"#f7f4ec","panel":"#fcfaf4","card":"#ffffff","subtle":"rgba(168, 134, 52, 0.07)","borderSoft":"rgba(168, 134, 52, 0.22)","borderStrong":"rgba(168, 134, 52, 0.48)","ink":"#242018","ink2":"#5c5444","muted":"#6e6656","rubric":"#9e2620","accent":"#83671c","accentSoft":"rgba(168, 132, 36, 0.14)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(214, 182, 98, 0.14), transparent 60%)"}},
    {"id":"vest_red","name":"Ruber — Roman Crimson (Pentecost, Passiontide, Martyrs)","group":"Universal Pre-1955 Vestments (Temporal Cycle)","dark":{"page":"#1d1012","panel":"#281619","card":"#331c20","subtle":"rgba(224, 178, 86, 0.09)","borderSoft":"rgba(224, 178, 86, 0.24)","borderStrong":"rgba(224, 96, 102, 0.52)","ink":"#f6eee6","ink2":"#d0b9bd","muted":"#a28a8f","rubric":"#e56b72","accent":"#e0b256","accentSoft":"rgba(224, 178, 86, 0.18)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(186, 46, 58, 0.2), transparent 62%)"},"light":{"page":"#f6efec","panel":"#fbf7f5","card":"#ffffff","subtle":"rgba(146, 28, 38, 0.07)","borderSoft":"rgba(146, 28, 38, 0.2)","borderStrong":"rgba(146, 28, 38, 0.48)","ink":"#2a1417","ink2":"#614448","muted":"#7a5f64","rubric":"#961c26","accent":"#8a6519","accentSoft":"rgba(166, 122, 30, 0.15)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(168, 44, 54, 0.1), transparent 60%)"}},
    {"id":"vest_green","name":"Viridis — Chasuble Pine Green (After Epiphany & Pentecost)","group":"Universal Pre-1955 Vestments (Temporal Cycle)","dark":{"page":"#111a14","panel":"#18241c","card":"#202f25","subtle":"rgba(199, 165, 89, 0.09)","borderSoft":"rgba(199, 165, 89, 0.22)","borderStrong":"rgba(199, 165, 89, 0.48)","ink":"#eeeae0","ink2":"#b6c4b8","muted":"#909e92","rubric":"#cfa85b","accent":"#8ab893","accentSoft":"rgba(138, 184, 147, 0.16)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(74, 134, 88, 0.16), transparent 62%)"},"light":{"page":"#eef2ec","panel":"#f6f8f4","card":"#fcfdf9","subtle":"rgba(42, 89, 54, 0.07)","borderSoft":"rgba(42, 89, 54, 0.18)","borderStrong":"rgba(154, 122, 42, 0.46)","ink":"#1a291e","ink2":"#495c4e","muted":"#5e6e62","rubric":"#806523","accent":"#2a5936","accentSoft":"rgba(42, 89, 54, 0.13)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(62, 118, 76, 0.1), transparent 60%)"}},
    {"id":"vest_violet","name":"Violaceus — Roman Violet (Advent, Septuagesima, Lent, Vigils)","group":"Universal Pre-1955 Vestments (Temporal Cycle)","dark":{"page":"#17121d","panel":"#211a29","card":"#2a2135","subtle":"rgba(184, 145, 204, 0.09)","borderSoft":"rgba(184, 145, 204, 0.24)","borderStrong":"rgba(216, 186, 122, 0.48)","ink":"#f1eae0","ink2":"#c4b6cf","muted":"#9c8fa8","rubric":"#c498db","accent":"#d6b676","accentSoft":"rgba(184, 145, 204, 0.18)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(146, 92, 178, 0.18), transparent 62%)"},"light":{"page":"#f3eef6","panel":"#f9f6fb","card":"#ffffff","subtle":"rgba(98, 54, 122, 0.07)","borderSoft":"rgba(98, 54, 122, 0.2)","borderStrong":"rgba(98, 54, 122, 0.46)","ink":"#24192c","ink2":"#584766","muted":"#71617e","rubric":"#683882","accent":"#7e6226","accentSoft":"rgba(104, 56, 130, 0.13)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(126, 76, 154, 0.1), transparent 60%)"}},
    {"id":"vest_rose","name":"Rosaceus — Old Roman Rose (Gaudete & Laetare Sundays)","group":"Universal Pre-1955 Vestments (Temporal Cycle)","dark":{"page":"#1d1418","panel":"#281c21","card":"#332329","subtle":"rgba(217, 138, 152, 0.1)","borderSoft":"rgba(217, 138, 152, 0.25)","borderStrong":"rgba(222, 184, 118, 0.48)","ink":"#f5ecee","ink2":"#cfb8be","muted":"#a59197","rubric":"#e08d9c","accent":"#deb876","accentSoft":"rgba(217, 138, 152, 0.18)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(204, 114, 130, 0.18), transparent 62%)"},"light":{"page":"#f7eff1","panel":"#fcf7f8","card":"#ffffff","subtle":"rgba(166, 78, 96, 0.07)","borderSoft":"rgba(166, 78, 96, 0.2)","borderStrong":"rgba(166, 78, 96, 0.46)","ink":"#2d1c20","ink2":"#634a50","muted":"#7c656a","rubric":"#a64e60","accent":"#836228","accentSoft":"rgba(166, 78, 96, 0.13)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(196, 108, 126, 0.11), transparent 60%)"}},
    {"id":"vest_black","name":"Niger — Velvet Black & Silver (Good Friday & Requiem)","group":"Universal Pre-1955 Vestments (Temporal Cycle)","dark":{"page":"#101012","panel":"#18181b","card":"#212125","subtle":"rgba(186, 191, 200, 0.07)","borderSoft":"rgba(186, 191, 200, 0.19)","borderStrong":"rgba(186, 191, 200, 0.45)","ink":"#ece8df","ink2":"#b6b8be","muted":"#8a8c93","rubric":"#b8bec8","accent":"#d8dce2","accentSoft":"rgba(216, 220, 226, 0.14)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(168, 174, 186, 0.09), transparent 62%)"},"light":{"page":"#efefef","panel":"#f7f7f6","card":"#ffffff","subtle":"rgba(42, 44, 48, 0.06)","borderSoft":"rgba(42, 44, 48, 0.16)","borderStrong":"rgba(42, 44, 48, 0.44)","ink":"#1a1b1e","ink2":"#4d5057","muted":"#62656c","rubric":"#4a4e57","accent":"#2c2f36","accentSoft":"rgba(44, 47, 54, 0.11)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(100, 104, 112, 0.08), transparent 60%)"}},
    {"id":"vest_gold","name":"Pannus Aureus — Cloth of Gold (Pre-1955 Solemn Substitute)","group":"Universal Pre-1955 Vestments (Temporal Cycle)","dark":{"page":"#1a150c","panel":"#251e11","card":"#302717","subtle":"rgba(232, 191, 90, 0.1)","borderSoft":"rgba(232, 191, 90, 0.25)","borderStrong":"rgba(232, 191, 90, 0.54)","ink":"#f7f0dc","ink2":"#d1c29d","muted":"#a29371","rubric":"#dd786d","accent":"#e8bf5a","accentSoft":"rgba(232, 191, 90, 0.19)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(232, 191, 90, 0.18), transparent 62%)"},"light":{"page":"#f5eedc","panel":"#fbf6e9","card":"#fffdf7","subtle":"rgba(166, 124, 24, 0.08)","borderSoft":"rgba(166, 124, 24, 0.24)","borderStrong":"rgba(166, 124, 24, 0.5)","ink":"#2b2210","ink2":"#61502e","muted":"#776747","rubric":"#9e2a22","accent":"#826113","accentSoft":"rgba(166, 124, 24, 0.15)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(212, 166, 52, 0.16), transparent 60%)"}},
    {"id":"prop_lenten_array","name":"Monastic Lenten Array — Unbleached Ash & Passion Red","group":"Order-Proper Pre-1955 Temporal Vestments","dark":{"page":"#191815","panel":"#23211d","card":"#2c2a25","subtle":"rgba(198, 76, 68, 0.09)","borderSoft":"rgba(218, 210, 194, 0.2)","borderStrong":"rgba(198, 76, 68, 0.5)","ink":"#efeae0","ink2":"#c2bbb0","muted":"#9b968c","rubric":"#db766e","accent":"#d6cebe","accentSoft":"rgba(214, 206, 190, 0.15)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(196, 86, 76, 0.12), transparent 62%)"},"light":{"page":"#ede8dc","panel":"#f5f1e7","card":"#faf7f0","subtle":"rgba(154, 42, 36, 0.06)","borderSoft":"rgba(84, 78, 68, 0.2)","borderStrong":"rgba(154, 42, 36, 0.46)","ink":"#26241f","ink2":"#59554b","muted":"#6a655c","rubric":"#9a2a24","accent":"#544e43","accentSoft":"rgba(84, 78, 67, 0.12)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(160, 146, 122, 0.12), transparent 60%)"}},
    {"id":"prop_marian_blue","name":"Caeruleus — Marian Blue Privilege (Immaculate Conception)","group":"Order-Proper Pre-1955 Temporal Vestments","dark":{"page":"#0f1624","panel":"#162033","card":"#1e2b42","subtle":"rgba(116, 162, 224, 0.1)","borderSoft":"rgba(116, 162, 224, 0.24)","borderStrong":"rgba(226, 196, 120, 0.5)","ink":"#f4f6fa","ink2":"#bcc8db","muted":"#8b9ab2","rubric":"#e2c478","accent":"#82b4f0","accentSoft":"rgba(130, 180, 240, 0.17)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(72, 126, 204, 0.2), transparent 62%)"},"light":{"page":"#f0f4fa","panel":"#f7f9fd","card":"#ffffff","subtle":"rgba(34, 78, 142, 0.07)","borderSoft":"rgba(34, 78, 142, 0.2)","borderStrong":"rgba(34, 78, 142, 0.46)","ink":"#16243b","ink2":"#465975","muted":"#5e6e86","rubric":"#87691e","accent":"#224e8e","accentSoft":"rgba(34, 78, 142, 0.13)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(56, 108, 184, 0.11), transparent 60%)"}},
    {"id":"prop_dominican_rite","name":"Dominican Rite Vestments — White, Black & Martyrs’ Ruber","group":"Order-Proper Pre-1955 Temporal Vestments","dark":{"page":"#100f0f","panel":"#191717","card":"#221f1f","subtle":"rgba(209, 66, 60, 0.09)","borderSoft":"rgba(242, 238, 230, 0.19)","borderStrong":"rgba(209, 66, 60, 0.52)","ink":"#f6f3ed","ink2":"#c5bfba","muted":"#8f8985","rubric":"#dd6661","accent":"#f0ece4","accentSoft":"rgba(240, 236, 228, 0.15)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(209, 66, 60, 0.14), transparent 62%)"},"light":{"page":"#f4f1ec","panel":"#faf8f4","card":"#ffffff","subtle":"rgba(158, 32, 28, 0.06)","borderSoft":"rgba(26, 24, 24, 0.17)","borderStrong":"rgba(158, 32, 28, 0.46)","ink":"#141212","ink2":"#4a4545","muted":"#6e6868","rubric":"#9e201c","accent":"#1c1a1a","accentSoft":"rgba(28, 26, 26, 0.11)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(158, 32, 28, 0.07), transparent 60%)"}},
    {"id":"prop_carmelite_rite","name":"Carmelite Rite (Jerusalem Use) — Mantle White & Gold Brocade","group":"Order-Proper Pre-1955 Temporal Vestments","dark":{"page":"#1b130d","panel":"#261b12","card":"#312217","subtle":"rgba(224, 186, 102, 0.09)","borderSoft":"rgba(224, 186, 102, 0.23)","borderStrong":"rgba(242, 235, 222, 0.48)","ink":"#f7f2e8","ink2":"#ccbeaa","muted":"#9f917f","rubric":"#d9746b","accent":"#e3be6d","accentSoft":"rgba(227, 190, 109, 0.17)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(224, 186, 102, 0.15), transparent 62%)"},"light":{"page":"#f6f0e5","panel":"#fbf7ef","card":"#ffffff","subtle":"rgba(154, 114, 38, 0.07)","borderSoft":"rgba(92, 62, 38, 0.19)","borderStrong":"rgba(154, 114, 38, 0.46)","ink":"#2f1f14","ink2":"#614a38","muted":"#776251","rubric":"#9c2f28","accent":"#886522","accentSoft":"rgba(154, 114, 38, 0.14)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(196, 154, 72, 0.13), transparent 60%)"}},
    {"id":"prop_solesmes_nocturns","name":"Solesmes Monastic Nocturns — Abbey Plum & Gold Leaf","group":"Order-Proper Pre-1955 Temporal Vestments","dark":{"page":"#141118","panel":"#1d1822","card":"#26202e","subtle":"rgba(212, 175, 78, 0.08)","borderSoft":"rgba(212, 175, 78, 0.22)","borderStrong":"rgba(176, 134, 198, 0.48)","ink":"#f0eae0","ink2":"#bfb5c7","muted":"#92889c","rubric":"#b98ed1","accent":"#d4af4e","accentSoft":"rgba(212, 175, 78, 0.16)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(142, 96, 168, 0.15), transparent 62%)"},"light":{"page":"#f2edf4","panel":"#f8f5fa","card":"#ffffff","subtle":"rgba(92, 56, 112, 0.07)","borderSoft":"rgba(72, 54, 84, 0.18)","borderStrong":"rgba(154, 120, 32, 0.46)","ink":"#211929","ink2":"#554761","muted":"#6e6177","rubric":"#643a7d","accent":"#80641b","accentSoft":"rgba(154, 120, 32, 0.14)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(124, 86, 148, 0.09), transparent 60%)"}},
    {"id":"prop_carthusian_austeritas","name":"Carthusian / Cistercian Austeritas — Undyed Silk & Iron-Gall","group":"Order-Proper Pre-1955 Temporal Vestments","dark":{"page":"#161716","panel":"#1f2120","card":"#282b29","subtle":"rgba(224, 220, 210, 0.07)","borderSoft":"rgba(224, 220, 210, 0.18)","borderStrong":"rgba(224, 220, 210, 0.42)","ink":"#f1eee8","ink2":"#c0bdb6","muted":"#999892","rubric":"#c4b8a6","accent":"#e0dcd2","accentSoft":"rgba(224, 220, 210, 0.14)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(206, 200, 188, 0.08), transparent 62%)"},"light":{"page":"#f0eee8","panel":"#f7f5f0","card":"#fcfbf8","subtle":"rgba(54, 52, 48, 0.06)","borderSoft":"rgba(54, 52, 48, 0.18)","borderStrong":"rgba(54, 52, 48, 0.44)","ink":"#22211e","ink2":"#54524c","muted":"#67655f","rubric":"#5c5244","accent":"#363430","accentSoft":"rgba(54, 52, 48, 0.11)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(128, 122, 112, 0.09), transparent 60%)"}},
    {"id":"dominican","name":"Dominican (O.P.)","group":"Mendicant Orders (Habit & Heraldry)","dark":{"page":"#0d0d0d","panel":"#161616","card":"#1f1f1f","subtle":"rgba(245, 243, 238, 0.06)","borderSoft":"rgba(245, 243, 238, 0.16)","borderStrong":"rgba(245, 243, 238, 0.45)","ink":"#f6f4ef","ink2":"#c2c0ba","muted":"#8c8a85","rubric":"#e5e2da","accent":"#f2efe9","accentSoft":"rgba(242, 239, 233, 0.14)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(255, 255, 255, 0.06), transparent 62%)"},"light":{"page":"#f4f2ee","panel":"#faf9f6","card":"#ffffff","subtle":"rgba(17, 17, 17, 0.05)","borderSoft":"rgba(17, 17, 17, 0.16)","borderStrong":"rgba(17, 17, 17, 0.48)","ink":"#111111","ink2":"#444444","muted":"#676767","rubric":"#1a1a1a","accent":"#141414","accentSoft":"rgba(20, 20, 20, 0.1)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(0, 0, 0, 0.04), transparent 60%)"}},
    {"id":"franciscan","name":"Franciscan (O.F.M.)","group":"Mendicant Orders (Habit & Heraldry)","dark":{"page":"#21140c","panel":"#2c1b11","card":"#362216","subtle":"rgba(218, 187, 148, 0.09)","borderSoft":"rgba(218, 187, 148, 0.22)","borderStrong":"rgba(218, 187, 148, 0.48)","ink":"#f4ece0","ink2":"#cfbda7","muted":"#a28d79","rubric":"#d69966","accent":"#dabb94","accentSoft":"rgba(218, 187, 148, 0.18)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(168, 102, 54, 0.16), transparent 62%)"},"light":{"page":"#efe6d8","panel":"#f6efe3","card":"#fbf7ef","subtle":"rgba(110, 63, 33, 0.08)","borderSoft":"rgba(110, 63, 33, 0.2)","borderStrong":"rgba(110, 63, 33, 0.45)","ink":"#3a2214","ink2":"#664631","muted":"#7a5f4a","rubric":"#874b24","accent":"#6e3f21","accentSoft":"rgba(110, 63, 33, 0.14)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(140, 88, 48, 0.12), transparent 60%)"}},
    {"id":"carmelite","name":"Carmelite (O.Carm. / O.C.D.)","group":"Mendicant Orders (Habit & Heraldry)","dark":{"page":"#1c120d","panel":"#271a13","card":"#312118","subtle":"rgba(244, 238, 227, 0.08)","borderSoft":"rgba(226, 214, 194, 0.2)","borderStrong":"rgba(226, 214, 194, 0.46)","ink":"#f7f3eb","ink2":"#cec0ae","muted":"#a09080","rubric":"#e0c078","accent":"#ebe2d3","accentSoft":"rgba(235, 226, 211, 0.16)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(224, 192, 120, 0.12), transparent 62%)"},"light":{"page":"#f5f0e7","panel":"#faf7f1","card":"#ffffff","subtle":"rgba(94, 59, 40, 0.07)","borderSoft":"rgba(94, 59, 40, 0.19)","borderStrong":"rgba(94, 59, 40, 0.44)","ink":"#311f15","ink2":"#61483a","muted":"#7f6657","rubric":"#806121","accent":"#5c3824","accentSoft":"rgba(92, 56, 36, 0.13)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(176, 140, 74, 0.11), transparent 60%)"}},
    {"id":"augustinian","name":"Augustinian (O.S.A.)","group":"Mendicant Orders (Habit & Heraldry)","dark":{"page":"#101012","panel":"#18181c","card":"#212126","subtle":"rgba(217, 72, 59, 0.09)","borderSoft":"rgba(217, 72, 59, 0.24)","borderStrong":"rgba(217, 72, 59, 0.52)","ink":"#f0ece4","ink2":"#bab5ae","muted":"#8e8a88","rubric":"#e46a5f","accent":"#df675c","accentSoft":"rgba(217, 72, 59, 0.18)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(217, 72, 59, 0.14), transparent 62%)"},"light":{"page":"#f3eee6","panel":"#f9f6f0","card":"#ffffff","subtle":"rgba(176, 35, 29, 0.07)","borderSoft":"rgba(32, 32, 38, 0.16)","borderStrong":"rgba(176, 35, 29, 0.45)","ink":"#18181c","ink2":"#4c4946","muted":"#67645f","rubric":"#b0231d","accent":"#9e1f1a","accentSoft":"rgba(158, 31, 26, 0.12)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(176, 35, 29, 0.09), transparent 60%)"}},
    {"id":"trinitarian","name":"Trinitarian (O.SS.T.)","group":"Mendicant Orders (Habit & Heraldry)","dark":{"page":"#10151e","panel":"#181f2c","card":"#212a3b","subtle":"rgba(86, 137, 214, 0.1)","borderSoft":"rgba(86, 137, 214, 0.25)","borderStrong":"rgba(217, 75, 75, 0.52)","ink":"#f5f7fa","ink2":"#bbc4d4","muted":"#8b97ab","rubric":"#e57070","accent":"#6298e8","accentSoft":"rgba(98, 152, 232, 0.18)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(86, 137, 214, 0.16), transparent 62%)"},"light":{"page":"#f3f6fa","panel":"#f9fbfd","card":"#ffffff","subtle":"rgba(34, 85, 164, 0.06)","borderSoft":"rgba(34, 85, 164, 0.18)","borderStrong":"rgba(184, 37, 42, 0.44)","ink":"#162030","ink2":"#47556b","muted":"#5f6a7d","rubric":"#b8252a","accent":"#2255a4","accentSoft":"rgba(34, 85, 164, 0.12)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(34, 85, 164, 0.09), transparent 60%)"}},
    {"id":"servite","name":"Servite (O.S.M.)","group":"Mendicant Orders (Habit & Heraldry)","dark":{"page":"#0e0f14","panel":"#161820","card":"#1f222d","subtle":"rgba(155, 168, 212, 0.08)","borderSoft":"rgba(155, 168, 212, 0.2)","borderStrong":"rgba(155, 168, 212, 0.48)","ink":"#eef0f6","ink2":"#b6bccb","muted":"#898e9f","rubric":"#a3b2e0","accent":"#cfd7ec","accentSoft":"rgba(155, 168, 212, 0.16)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(130, 146, 200, 0.13), transparent 62%)"},"light":{"page":"#f1f2f7","panel":"#f8f9fc","card":"#ffffff","subtle":"rgba(61, 74, 122, 0.07)","borderSoft":"rgba(42, 48, 72, 0.16)","borderStrong":"rgba(61, 74, 122, 0.44)","ink":"#171924","ink2":"#4a4f63","muted":"#666b7e","rubric":"#3d4a7a","accent":"#272d47","accentSoft":"rgba(61, 74, 122, 0.12)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(61, 74, 122, 0.09), transparent 60%)"}},
    {"id":"benedictine","name":"Benedictine (O.S.B.)","group":"Monastic & Canons Regular (Habit & Heraldry)","dark":{"page":"#101215","panel":"#171a1f","card":"#20242b","subtle":"rgba(212, 175, 55, 0.08)","borderSoft":"rgba(212, 175, 55, 0.22)","borderStrong":"rgba(212, 175, 55, 0.48)","ink":"#efebe2","ink2":"#b8bec7","muted":"#8a919c","rubric":"#789bc7","accent":"#d4af37","accentSoft":"rgba(212, 175, 55, 0.17)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(92, 128, 178, 0.14), transparent 62%)"},"light":{"page":"#f2efe6","panel":"#f8f6ef","card":"#ffffff","subtle":"rgba(45, 74, 110, 0.07)","borderSoft":"rgba(32, 38, 48, 0.16)","borderStrong":"rgba(158, 123, 24, 0.46)","ink":"#181b21","ink2":"#47505e","muted":"#626a76","rubric":"#2d4a6e","accent":"#836614","accentSoft":"rgba(158, 123, 24, 0.14)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(45, 74, 110, 0.09), transparent 60%)"}},
    {"id":"carthusian","name":"Carthusian (O.Cart.)","group":"Monastic & Canons Regular (Habit & Heraldry)","dark":{"page":"#171b20","panel":"#20252c","card":"#293039","subtle":"rgba(232, 238, 244, 0.07)","borderSoft":"rgba(202, 214, 226, 0.2)","borderStrong":"rgba(226, 234, 242, 0.46)","ink":"#f4f7fa","ink2":"#bac4cf","muted":"#939fab","rubric":"#a7bacd","accent":"#e3eaf1","accentSoft":"rgba(227, 234, 241, 0.15)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(176, 196, 218, 0.12), transparent 62%)"},"light":{"page":"#f3f5f7","panel":"#f9fafb","card":"#ffffff","subtle":"rgba(66, 82, 98, 0.06)","borderSoft":"rgba(66, 82, 98, 0.16)","borderStrong":"rgba(66, 82, 98, 0.42)","ink":"#1f2730","ink2":"#4e5b68","muted":"#626e79","rubric":"#425262","accent":"#354554","accentSoft":"rgba(53, 69, 84, 0.11)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(132, 152, 172, 0.1), transparent 60%)"}},
    {"id":"cistercian","name":"Cistercian / Trappist (O.C.S.O.)","group":"Monastic & Canons Regular (Habit & Heraldry)","dark":{"page":"#141412","panel":"#1d1c19","card":"#262521","subtle":"rgba(222, 214, 196, 0.07)","borderSoft":"rgba(222, 214, 196, 0.19)","borderStrong":"rgba(222, 214, 196, 0.44)","ink":"#efeae0","ink2":"#c0b9a9","muted":"#999488","rubric":"#b8ac94","accent":"#ded6c4","accentSoft":"rgba(222, 214, 196, 0.15)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(214, 204, 184, 0.08), transparent 62%)"},"light":{"page":"#ede8dc","panel":"#f5f1e7","card":"#faf7f0","subtle":"rgba(34, 32, 28, 0.06)","borderSoft":"rgba(56, 52, 44, 0.18)","borderStrong":"rgba(34, 32, 28, 0.46)","ink":"#1c1b18","ink2":"#524e44","muted":"#656156","rubric":"#5c5546","accent":"#24221e","accentSoft":"rgba(36, 34, 30, 0.11)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(120, 112, 96, 0.09), transparent 60%)"}},
    {"id":"norbertine","name":"Norbertine (O.Praem.)","group":"Monastic & Canons Regular (Habit & Heraldry)","dark":{"page":"#101726","panel":"#172136","card":"#1f2c47","subtle":"rgba(224, 189, 96, 0.09)","borderSoft":"rgba(224, 189, 96, 0.22)","borderStrong":"rgba(224, 189, 96, 0.5)","ink":"#f7f9fc","ink2":"#c2cde0","muted":"#8b99b3","rubric":"#e0bd60","accent":"#eef3fa","accentSoft":"rgba(238, 243, 250, 0.16)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(66, 114, 196, 0.18), transparent 62%)"},"light":{"page":"#f5f7fb","panel":"#fafbfe","card":"#ffffff","subtle":"rgba(38, 76, 140, 0.06)","borderSoft":"rgba(38, 76, 140, 0.18)","borderStrong":"rgba(168, 130, 30, 0.46)","ink":"#182845","ink2":"#485a78","muted":"#606e86","rubric":"#836517","accent":"#264c8c","accentSoft":"rgba(38, 76, 140, 0.12)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(38, 76, 140, 0.09), transparent 60%)"}},
    {"id":"bridgettine","name":"Bridgettine (O.Ss.S.)","group":"Monastic & Canons Regular (Habit & Heraldry)","dark":{"page":"#19191b","panel":"#222225","card":"#2b2b2f","subtle":"rgba(196, 94, 94, 0.09)","borderSoft":"rgba(216, 214, 210, 0.2)","borderStrong":"rgba(196, 94, 94, 0.48)","ink":"#f2efea","ink2":"#c2c0bc","muted":"#959492","rubric":"#d67c7c","accent":"#dedbd4","accentSoft":"rgba(222, 219, 212, 0.15)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(186, 102, 102, 0.12), transparent 62%)"},"light":{"page":"#efeee9","panel":"#f6f5f1","card":"#fcfbf8","subtle":"rgba(148, 48, 48, 0.06)","borderSoft":"rgba(82, 82, 88, 0.18)","borderStrong":"rgba(148, 48, 48, 0.42)","ink":"#29292d","ink2":"#5c5c61","muted":"#66666a","rubric":"#943030","accent":"#55555c","accentSoft":"rgba(85, 85, 92, 0.12)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(148, 48, 48, 0.07), transparent 60%)"}},
    {"id":"olivetan","name":"Olivetan / Camaldolese (O.S.B. Oliv.)","group":"Monastic & Canons Regular (Habit & Heraldry)","dark":{"page":"#161a15","panel":"#1f241d","card":"#282e25","subtle":"rgba(154, 179, 130, 0.09)","borderSoft":"rgba(154, 179, 130, 0.22)","borderStrong":"rgba(232, 226, 212, 0.44)","ink":"#f1ede2","ink2":"#bec4b4","muted":"#909886","rubric":"#a3be8c","accent":"#e5dfd0","accentSoft":"rgba(163, 190, 140, 0.16)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(132, 160, 108, 0.14), transparent 62%)"},"light":{"page":"#f1efe7","panel":"#f7f5ef","card":"#fdfcf8","subtle":"rgba(79, 104, 62, 0.07)","borderSoft":"rgba(79, 104, 62, 0.19)","borderStrong":"rgba(79, 104, 62, 0.44)","ink":"#242b20","ink2":"#525e4b","muted":"#5f685a","rubric":"#4f683e","accent":"#425934","accentSoft":"rgba(66, 89, 52, 0.13)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(114, 142, 92, 0.1), transparent 60%)"}},
    {"id":"redemptorist","name":"Redemptorist (C.Ss.R.)","group":"Active Pre-1955 Congregations (Habit & Heraldry)","dark":{"page":"#140f12","panel":"#1e161b","card":"#281d24","subtle":"rgba(209, 63, 73, 0.1)","borderSoft":"rgba(216, 174, 72, 0.22)","borderStrong":"rgba(209, 63, 73, 0.52)","ink":"#f4eee6","ink2":"#c5b8be","muted":"#988a91","rubric":"#df6069","accent":"#dfb24c","accentSoft":"rgba(223, 178, 76, 0.17)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(196, 48, 60, 0.16), transparent 62%)"},"light":{"page":"#f6f1ea","panel":"#fbf8f3","card":"#ffffff","subtle":"rgba(156, 31, 40, 0.07)","borderSoft":"rgba(64, 38, 46, 0.16)","borderStrong":"rgba(156, 31, 40, 0.46)","ink":"#1e161b","ink2":"#57464e","muted":"#78666e","rubric":"#9c1f28","accent":"#274a7d","accentSoft":"rgba(39, 74, 125, 0.12)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(156, 31, 40, 0.09), transparent 60%)"}},
    {"id":"salesian","name":"Salesian (S.D.B.)","group":"Active Pre-1955 Congregations (Habit & Heraldry)","dark":{"page":"#0f1724","panel":"#162133","card":"#1e2c42","subtle":"rgba(227, 180, 72, 0.09)","borderSoft":"rgba(98, 148, 214, 0.24)","borderStrong":"rgba(227, 180, 72, 0.5)","ink":"#f2efe8","ink2":"#bac6d9","muted":"#8a99b2","rubric":"#e2746c","accent":"#e3b448","accentSoft":"rgba(227, 180, 72, 0.17)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(62, 118, 198, 0.18), transparent 62%)"},"light":{"page":"#f1f4f8","panel":"#f8fafc","card":"#ffffff","subtle":"rgba(35, 76, 130, 0.07)","borderSoft":"rgba(35, 76, 130, 0.18)","borderStrong":"rgba(35, 76, 130, 0.44)","ink":"#162438","ink2":"#465870","muted":"#5d6c7f","rubric":"#b53831","accent":"#234c82","accentSoft":"rgba(35, 76, 130, 0.13)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(35, 76, 130, 0.1), transparent 60%)"}},
    {"id":"jesuit","name":"Jesuit Pre-1955 (S.J.)","group":"Active Pre-1955 Congregations (Habit & Heraldry)","dark":{"page":"#0f0c0d","panel":"#191416","card":"#231c1f","subtle":"rgba(229, 181, 58, 0.09)","borderSoft":"rgba(229, 181, 58, 0.22)","borderStrong":"rgba(229, 181, 58, 0.5)","ink":"#f3ede3","ink2":"#c4b8b2","muted":"#988a88","rubric":"#da6b72","accent":"#e5b53a","accentSoft":"rgba(229, 181, 58, 0.18)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(207, 66, 75, 0.14), transparent 62%)"},"light":{"page":"#f5efe5","panel":"#faf6ee","card":"#fffdf9","subtle":"rgba(153, 31, 40, 0.07)","borderSoft":"rgba(58, 36, 40, 0.16)","borderStrong":"rgba(153, 31, 40, 0.44)","ink":"#1b1416","ink2":"#544347","muted":"#756467","rubric":"#991f28","accent":"#896510","accentSoft":"rgba(176, 130, 20, 0.15)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(204, 154, 44, 0.13), transparent 60%)"}},
    {"id":"passionist","name":"Passionist (C.P.)","group":"Active Pre-1955 Congregations (Habit & Heraldry)","dark":{"page":"#100d13","panel":"#19141f","card":"#231c2b","subtle":"rgba(169, 126, 201, 0.09)","borderSoft":"rgba(169, 126, 201, 0.24)","borderStrong":"rgba(234, 228, 238, 0.48)","ink":"#f4f1f7","ink2":"#c0b6ca","muted":"#93899f","rubric":"#b487d6","accent":"#ece5f2","accentSoft":"rgba(169, 126, 201, 0.18)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(142, 92, 184, 0.16), transparent 62%)"},"light":{"page":"#f4f1f7","panel":"#faf8fc","card":"#ffffff","subtle":"rgba(92, 52, 120, 0.07)","borderSoft":"rgba(64, 44, 82, 0.16)","borderStrong":"rgba(92, 52, 120, 0.46)","ink":"#1b1421","ink2":"#52445e","muted":"#74667f","rubric":"#68388a","accent":"#4e2869","accentSoft":"rgba(78, 40, 105, 0.12)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(104, 56, 138, 0.09), transparent 60%)"}},
    {"id":"oratorian","name":"Oratorian (C.O.)","group":"Active Pre-1955 Congregations (Habit & Heraldry)","dark":{"page":"#17110f","panel":"#221915","card":"#2c201b","subtle":"rgba(223, 169, 82, 0.09)","borderSoft":"rgba(223, 169, 82, 0.22)","borderStrong":"rgba(204, 82, 69, 0.5)","ink":"#f5ede2","ink2":"#c8b8a8","muted":"#9c8b7c","rubric":"#d96d61","accent":"#dfa952","accentSoft":"rgba(223, 169, 82, 0.17)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(204, 98, 66, 0.15), transparent 62%)"},"light":{"page":"#f5eee4","panel":"#fbf7f0","card":"#fffdf9","subtle":"rgba(158, 45, 36, 0.07)","borderSoft":"rgba(74, 52, 40, 0.17)","borderStrong":"rgba(158, 45, 36, 0.44)","ink":"#241a15","ink2":"#5c493e","muted":"#766357","rubric":"#9e2d24","accent":"#8c5f19","accentSoft":"rgba(168, 114, 30, 0.14)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(188, 126, 52, 0.12), transparent 60%)"}},
    {"id":"vincentian","name":"Vincentian (C.M.)","group":"Active Pre-1955 Congregations (Habit & Heraldry)","dark":{"page":"#11161c","panel":"#19212a","card":"#222c37","subtle":"rgba(111, 156, 196, 0.1)","borderSoft":"rgba(111, 156, 196, 0.24)","borderStrong":"rgba(111, 156, 196, 0.5)","ink":"#f0f3f7","ink2":"#b6c3d1","muted":"#8998a7","rubric":"#7faed6","accent":"#d8d2c5","accentSoft":"rgba(111, 156, 196, 0.18)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(86, 134, 178, 0.16), transparent 62%)"},"light":{"page":"#f0f4f7","panel":"#f7fafc","card":"#ffffff","subtle":"rgba(46, 92, 133, 0.07)","borderSoft":"rgba(46, 92, 133, 0.18)","borderStrong":"rgba(46, 92, 133, 0.45)","ink":"#1a242e","ink2":"#4a5a6a","muted":"#606e7b","rubric":"#2e5c85","accent":"#234a6e","accentSoft":"rgba(35, 74, 110, 0.12)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(46, 92, 133, 0.09), transparent 60%)"}},
    {"id":"choirstall","name":"Choir Stall & Beeswax (Pre-1955 Sanctuary)","group":"Pre-1955 Sanctuary & Catholic Press","dark":{"page":"#1b1510","panel":"#251d16","card":"#2e241c","subtle":"rgba(207, 164, 88, 0.09)","borderSoft":"rgba(207, 164, 88, 0.21)","borderStrong":"rgba(207, 164, 88, 0.48)","ink":"#f0e6d0","ink2":"#c5b59b","muted":"#a0917d","rubric":"#d6786c","accent":"#d1a658","accentSoft":"rgba(209, 166, 88, 0.17)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(209, 166, 88, 0.15), transparent 62%)"},"light":{"page":"#f2e9d8","panel":"#f8f1e4","card":"#fdf9f0","subtle":"rgba(156, 114, 42, 0.08)","borderSoft":"rgba(98, 72, 42, 0.18)","borderStrong":"rgba(164, 58, 46, 0.42)","ink":"#2c2117","ink2":"#5f4c3a","muted":"#766351","rubric":"#a43a2e","accent":"#7f5b20","accentSoft":"rgba(153, 110, 38, 0.14)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(194, 152, 78, 0.14), transparent 60%)"}},
    {"id":"ditchling","name":"Ditchling Woodcut Press (1916–1937)","group":"Pre-1955 Sanctuary & Catholic Press","dark":{"page":"#191714","panel":"#23201c","card":"#2c2823","subtle":"rgba(212, 86, 70, 0.09)","borderSoft":"rgba(232, 222, 202, 0.19)","borderStrong":"rgba(212, 86, 70, 0.5)","ink":"#f2ead9","ink2":"#c4baa6","muted":"#9e9586","rubric":"#df786a","accent":"#e5dac3","accentSoft":"rgba(229, 218, 195, 0.15)","accentInk":"#141210","glow":"radial-gradient(circle at 50% 0%, rgba(204, 88, 70, 0.11), transparent 62%)"},"light":{"page":"#efe6d4","panel":"#f6efe0","card":"#fbf7ec","subtle":"rgba(166, 52, 41, 0.07)","borderSoft":"rgba(54, 48, 38, 0.18)","borderStrong":"rgba(166, 52, 41, 0.46)","ink":"#1f1c18","ink2":"#524b41","muted":"#655f54","rubric":"#a63429","accent":"#2b2620","accentSoft":"rgba(43, 38, 32, 0.11)","accentInk":"#ffffff","glow":"radial-gradient(circle at 50% 0%, rgba(176, 146, 98, 0.11), transparent 60%)"}}
  ];
  var DISPLAY_FONTS = [
    {"label":"Fondamento (Foundational Hand Revival)","css":"'Fondamento', Georgia, serif","family":"Fondamento"},
    {"label":"UnifrakturMaguntia (1901 Pustet)","css":"'UnifrakturMaguntia', Georgia, serif","family":"UnifrakturMaguntia"},
    {"label":"Uncial Antiqua (Medieval Uncial Revival)","css":"'Uncial Antiqua', Georgia, serif","family":"Uncial Antiqua"},
    {"label":"IM Fell English SC (1672 Oxford)","css":"'IM Fell English SC', Georgia, serif","family":"IM Fell English SC"},
    {"label":"IM Fell English (1672 Oxford)","css":"'IM Fell English', Georgia, serif","family":"IM Fell English"},
    {"label":"Cormorant Garamond (1540s Garamont)","css":"'Cormorant Garamond', Georgia, serif","family":"Cormorant Garamond"},
    {"label":"EB Garamond (1592 Berner)","css":"'EB Garamond', Georgia, serif","family":"EB Garamond"},
    {"label":"Old Standard TT (1900s Lethielleux)","css":"'Old Standard TT', Georgia, serif","family":"Old Standard TT"},
    {"label":"Libre Caslon Display (1722 Caslon)","css":"'Libre Caslon Display', Georgia, serif","family":"Libre Caslon Display"},
    {"label":"Goudy Bookletter 1911 (1911 Goudy)","css":"'Goudy Bookletter 1911', Georgia, serif","family":"Goudy Bookletter 1911"},
    {"label":"Baskervville (1757 Baskerville)","css":"'Baskervville', Georgia, serif","family":"Baskervville"},
    {"label":"Bodoni Moda (1798 Vatican/Bodoni)","css":"'Bodoni Moda', Georgia, serif","family":"Bodoni Moda"},
    {"label":"Cardo (1495 Aldine Bembo)","css":"'Cardo', Georgia, serif","family":"Cardo"},
    {"label":"Quattrocento (15th-c. Venetian)","css":"'Quattrocento', Georgia, serif","family":"Quattrocento"},
    {"label":"Cinzel (Roman Lapidary)","css":"'Cinzel', Georgia, serif","family":"Cinzel"},
    {"label":"Cinzel Decorative (Altar Missal)","css":"'Cinzel Decorative', Georgia, serif","family":"Cinzel Decorative"},
    {"label":"Marcellus (Classical Roman)","css":"'Marcellus', Georgia, serif","family":"Marcellus"},
    {"label":"Lora (Soft Brushed Serif)","css":"'Lora', Georgia, serif","family":"Lora"},
    {"label":"Vollkorn (Plush Book Press)","css":"'Vollkorn', Georgia, serif","family":"Vollkorn"},
    {"label":"Alegreya (Calligraphic Flow)","css":"'Alegreya', Georgia, serif","family":"Alegreya"},
    {"label":"Spectral (Quiet French Serif)","css":"'Spectral', Georgia, serif","family":"Spectral"}
  ];
  var BODY_FONTS = [
    {"label":"EB Garamond (1592 Berner)","css":"'EB Garamond', Georgia, serif","family":"EB Garamond"},
    {"label":"Old Standard TT (1900s Lethielleux)","css":"'Old Standard TT', Georgia, serif","family":"Old Standard TT"},
    {"label":"Cardo (1495 Aldine Bembo)","css":"'Cardo', Georgia, serif","family":"Cardo"},
    {"label":"Libre Caslon Text (1722 Caslon)","css":"'Libre Caslon Text', Georgia, serif","family":"Libre Caslon Text"},
    {"label":"Sorts Mill Goudy (1915 Goudy)","css":"'Sorts Mill Goudy', Georgia, serif","family":"Sorts Mill Goudy"},
    {"label":"Goudy Bookletter 1911 (1911 Goudy)","css":"'Goudy Bookletter 1911', Georgia, serif","family":"Goudy Bookletter 1911"},
    {"label":"Libre Baskerville (1757 Baskerville)","css":"'Libre Baskerville', Georgia, serif","family":"Libre Baskerville"},
    {"label":"Baskervville (1757 Baskerville)","css":"'Baskervville', Georgia, serif","family":"Baskervville"},
    {"label":"IM Fell English (1672 Oxford)","css":"'IM Fell English', Georgia, serif","family":"IM Fell English"},
    {"label":"Bodoni Moda (1798 Bodoni)","css":"'Bodoni Moda', Georgia, serif","family":"Bodoni Moda"},
    {"label":"Quattrocento (15th-c. Venetian)","css":"'Quattrocento', Georgia, serif","family":"Quattrocento"},
    {"label":"Cormorant Garamond (1540s Garamont)","css":"'Cormorant Garamond', Georgia, serif","family":"Cormorant Garamond"},
    {"label":"Lora (Soothing Low-Strain)","css":"'Lora', Georgia, serif","family":"Lora"},
    {"label":"Newsreader (Serene Optical)","css":"'Newsreader', Georgia, serif","family":"Newsreader"},
    {"label":"Gentium Book Plus (Restful Latin)","css":"'Gentium Book Plus', Georgia, serif","family":"Gentium Book Plus"},
    {"label":"Vollkorn (Warm Rag-Paper)","css":"'Vollkorn', Georgia, serif","family":"Vollkorn"},
    {"label":"Literata (Fatigue-Free E-Book)","css":"'Literata', Georgia, serif","family":"Literata"},
    {"label":"Spectral (Calm Evening Flow)","css":"'Spectral', Georgia, serif","family":"Spectral"},
    {"label":"Alegreya (Warm Calligraphic)","css":"'Alegreya', Georgia, serif","family":"Alegreya"}
  ];
  var UI_FONTS = [
    {"label":"IBM Plex Sans (Cursus Native UI)","css":"'IBM Plex Sans', system-ui, -apple-system, sans-serif","family":"IBM Plex Sans"},
    {"label":"IM Fell English SC (1672 Small Caps)","css":"'IM Fell English SC', Georgia, serif","family":"IM Fell English SC"},
    {"label":"Cabin (1928 Gill Humanist)","css":"'Cabin', Georgia, serif","family":"Cabin"},
    {"label":"Cinzel (Roman Inscriptional)","css":"'Cinzel', Georgia, serif","family":"Cinzel"},
    {"label":"Marcellus (Classical Roman)","css":"'Marcellus', Georgia, serif","family":"Marcellus"},
    {"label":"EB Garamond (1592 Book Serif)","css":"'EB Garamond', Georgia, serif","family":"EB Garamond"},
    {"label":"Old Standard TT (1900s Manual)","css":"'Old Standard TT', Georgia, serif","family":"Old Standard TT"},
    {"label":"Alegreya Sans (Soft Humanist UI)","css":"'Alegreya Sans', Georgia, serif","family":"Alegreya Sans"}
  ];
  var PAIRINGS = [
    {"id":"default","name":"Cursus Default (1901 Unifraktur + 1592 EB Garamond + IBM Plex Sans)","group":"Site Default (Native Typography)","display":"","body":"","ui":"","note":"Restores the native Cursus Rubricated Liturgical Printing typography and Light/Dark palette."},
    {"id":"vespers_serenity","name":"Vespers Serenity (1540s Cormorant + Lora)","group":"Calm & Low-Strain Reading Flow (Modern)","display":"Cormorant Garamond (1540s Garamont)","body":"Lora (Soothing Low-Strain)","ui":"Cabin (1928 Gill Humanist)","note":"Graceful Renaissance headings over Lora’s softly brushed curves—effortless, soothing flow in low light."},
    {"id":"candlelit_flow","name":"Candlelit Flow (1592 EB Garamond + Newsreader)","group":"Calm & Low-Strain Reading Flow (Modern)","display":"EB Garamond (1592 Berner)","body":"Newsreader (Serene Optical)","ui":"Alegreya Sans (Soft Humanist UI)","note":"Classic Garamond titles paired with optical-sized Newsreader for silky, fatigue-free evening reading."},
    {"id":"quiet_scriptorium","name":"Quiet Scriptorium (15th-c. Quattrocento + Gentium Book)","group":"Calm & Low-Strain Reading Flow (Modern)","display":"Quattrocento (15th-c. Venetian)","body":"Gentium Book Plus (Restful Latin)","ui":"Cabin (1928 Gill Humanist)","note":"Humane, restful Latin and English scholarly typography engineered to eliminate eye strain across long treatises."},
    {"id":"velvet_letterpress","name":"Velvet Letterpress (Fondamento Revival + Vollkorn)","group":"Calm & Low-Strain Reading Flow (Modern)","display":"Fondamento (Foundational Hand Revival)","body":"Vollkorn (Warm Rag-Paper)","ui":"Cabin (1928 Gill Humanist)","note":"Calligraphic Foundational Hand revival headings over plush, sturdy book strokes for comfortable dark-mode reading."},
    {"id":"fireside_reading","name":"Fireside Reading (Alegreya + Literata)","group":"Calm & Low-Strain Reading Flow (Modern)","display":"Alegreya (Calligraphic Flow)","body":"Literata (Fatigue-Free E-Book)","ui":"Alegreya Sans (Soft Humanist UI)","note":"Warm calligraphic rhythm with Literata’s generous x-height for relaxed desktop and iPad sessions."},
    {"id":"cloister_evening","name":"Cloister Evening (Classical Marcellus + Spectral)","group":"Calm & Low-Strain Reading Flow (Modern)","display":"Marcellus (Classical Roman)","body":"Spectral (Calm Evening Flow)","ui":"Alegreya Sans (Soft Humanist UI)","note":"Softly flared Roman headings paired with Spectral’s poised, calm paragraph cadence."},
    {"id":"ditchling_calligraphy","name":"Foundational Calligraphic (Fondamento Revival + 1592 EB Garamond)","group":"Pre-1955 Catholic Presses (1890–1950)","display":"Fondamento (Foundational Hand Revival)","body":"EB Garamond (1592 Berner)","ui":"IM Fell English SC (1672 Small Caps)","note":"Modern revival inspired by Edward Johnston’s Foundational Hand paired with warm 1592 Garamond prose."},
    {"id":"lethielleux_manual","name":"Lethielleux & Marietti Manual (1900s Old Standard TT)","group":"Pre-1955 Catholic Presses (1890–1950)","display":"Old Standard TT (1900s Lethielleux)","body":"Old Standard TT (1900s Lethielleux)","ui":"Old Standard TT (1900s Manual)","note":"Authentic late-19th/early-20th c. Latin Scholastic textbook face used in Hugon’s Cursus, Marietti, and Denzinger."},
    {"id":"benziger_caslon","name":"Benziger & Douay-Rheims (1722 Libre Caslon)","group":"Pre-1955 Catholic Presses (1890–1950)","display":"Libre Caslon Display (1722 Caslon)","body":"Libre Caslon Text (1722 Caslon)","ui":"Cabin (1928 Gill Humanist)","note":"Workhorse of pre-1955 English Catholic books—Benziger Brothers, Burns Oates, and St. Andrew Daily Missals."},
    {"id":"sheed_ward_goudy","name":"Sheed & Ward Revival (1911–1915 Goudy Old Style)","group":"Pre-1955 Catholic Presses (1890–1950)","display":"Goudy Bookletter 1911 (1911 Goudy)","body":"Sorts Mill Goudy (1915 Goudy)","ui":"Cabin (1928 Gill Humanist)","note":"Warm, intimate 1911–1915 Frederic Goudy book typography favored by pre-1955 Catholic literary publishers and prayer books."},
    {"id":"solesmes_uncial","name":"Monastic Uncial (Uncial Antiqua Revival + 1915 Goudy)","group":"Liturgical & Monastic Presses (1495–1901)","display":"Uncial Antiqua (Medieval Uncial Revival)","body":"Sorts Mill Goudy (1915 Goudy)","ui":"IM Fell English SC (1672 Small Caps)","note":"Modern uncial revival inspired by medieval monastic manuscripts paired with softly inked Goudy old-style body text."},
    {"id":"plantin_scriptorium","name":"Plantin-Moretus Breviary (1540s Cormorant + 1592 EB Garamond)","group":"Liturgical & Monastic Presses (1495–1901)","display":"Cormorant Garamond (1540s Garamont)","body":"EB Garamond (1592 Berner)","ui":"IM Fell English SC (1672 Small Caps)","note":"Antwerp Tridentine Breviary warmth with luminous Renaissance italics and quiet old-style rhythm."},
    {"id":"oxford_aldine","name":"Oxford & Aldine Folio (1672 IM Fell SC + 1495 Cardo)","group":"Liturgical & Monastic Presses (1495–1901)","display":"IM Fell English SC (1672 Oxford)","body":"Cardo (1495 Aldine Bembo)","ui":"IM Fell English SC (1672 Small Caps)","note":"1672 Oxford letterpress small capitals over Aldus Manutius’s 1495 Bembo revival—built for Latin & medieval scholarship."},
    {"id":"vatican_bodoni","name":"Vatican Polyglot Press (1798 Bodoni + 1757 Baskerville)","group":"Roman & Classical Presses (1st c.–1798)","display":"Bodoni Moda (1798 Vatican/Bodoni)","body":"Libre Baskerville (1757 Baskerville)","ui":"Cinzel (Roman Inscriptional)","note":"Echoes Acta Apostolicae Sedis and 19th-century Roman decrees, softened for reading by 1757 Baskerville."},
    {"id":"roman_basilica","name":"Roman Basilica Inscription (Cinzel + 1495 Cardo)","group":"Roman & Classical Presses (1st c.–1798)","display":"Cinzel (Roman Lapidary)","body":"Cardo (1495 Aldine Bembo)","ui":"Cinzel (Roman Inscriptional)","note":"Classical Roman inscriptional feast headers with crisp, balanced Aldine book text for Ordotools."},
    {"id":"venetian_choir","name":"Venetian Choirbook (15th-c. Quattrocento + 1757 Baskervville)","group":"Roman & Classical Presses (1st c.–1798)","display":"Quattrocento (15th-c. Venetian)","body":"Baskervville (1757 Baskerville)","ui":"Marcellus (Classical Roman)","note":"Open 15th-century Venetian proportions paired with airy, unhurried 1757 treatise prose."}
  ];

  var loadedFonts = {};
  var DEFAULT_STATE = {
    palette: "default",
    mode: "dark",
    pairing: "default",
    display: "",
    body: "",
    ui: "",
    size: null,
    lh: null,
    collapsed: (typeof window !== "undefined" && window.innerWidth <= 680)
  };

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULT_STATE);
      var parsed = JSON.parse(raw);
      return Object.assign({}, DEFAULT_STATE, parsed);
    } catch (e) {
      return Object.assign({}, DEFAULT_STATE);
    }
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (e) {}
  }

  function ensureGoogleFont(family) {
    if (!family || loadedFonts[family] || !FONT_SPEC[family]) return;
    loadedFonts[family] = true;
    var id = "cx-gf-" + family.replace(/[^a-zA-Z0-9]/g, "-").toLowerCase();
    if (document.getElementById(id)) return;
    var link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=" + FONT_SPEC[family] + "&display=swap";
    (document.head || document.documentElement).appendChild(link);
  }

  function findBy(arr, key, val) {
    for (var i = 0; i < arr.length; i++) {
      if (arr[i][key] === val) return arr[i];
    }
    return null;
  }

  function resolvePairingId(st) {
    if (!st.display && !st.body && !st.ui) return "default";
    for (var i = 0; i < PAIRINGS.length; i++) {
      var p = PAIRINGS[i];
      if (p.display === st.display && p.body === st.body && p.ui === st.ui) {
        return p.id;
      }
    }
    return "custom";
  }

  
  var IFRAME_OVERRIDE_CSS = "/* Palette overrides: take precedence over Cursus's [data-theme=\"dark\"/\"light\"]\n   tokens and fixed dark/light button/panel rules without mutating data-theme. */\n:root[data-aes-palette],\n:root[data-theme=\"dark\"][data-aes-palette],\n:root[data-theme=\"light\"][data-aes-palette] {\n  --bg: var(--aes-page);\n  --panel: var(--aes-panel);\n  --panel-alt: var(--aes-card);\n  --panel-hover: var(--aes-subtle);\n  --tint: var(--aes-card);\n  --paper: var(--aes-panel);\n  --ink: var(--aes-ink);\n  --mute: var(--aes-muted);\n  --line: var(--aes-border-soft);\n  --rule: var(--aes-border-soft);\n  --rubric: var(--aes-rubric);\n  --rubric-hover: var(--aes-accent);\n  --rubric-soft: var(--aes-border-strong);\n  --rubric-bg: var(--aes-subtle);\n  --gilt: var(--aes-accent);\n  --gilt-bg: var(--aes-accent-soft);\n  --gold: var(--aes-rubric);\n  --cyan: var(--aes-accent);\n  --card: var(--aes-card);\n  --surface: var(--aes-panel);\n  --border: var(--aes-border-soft);\n  --border-brass: var(--aes-border-strong);\n  --text: var(--aes-ink);\n  --muted: var(--aes-muted);\n  --accent: var(--aes-rubric);\n  --track: var(--aes-subtle);\n  color-scheme: light;\n}\n:root[data-aes-palette][data-aes-mode=\"dark\"],\n:root[data-theme=\"dark\"][data-aes-palette][data-aes-mode=\"dark\"],\n:root[data-theme=\"light\"][data-aes-palette][data-aes-mode=\"dark\"] {\n  color-scheme: dark;\n}\n:root[data-aes-palette] html,\n:root[data-aes-palette] body,\n:root[data-theme=\"dark\"][data-aes-palette] body,\n:root[data-theme=\"light\"][data-aes-palette] body {\n  background: var(--bg) !important;\n  background-color: var(--bg) !important;\n  color: var(--ink) !important;\n}\n\n/* Override fixed light/dark headers, cards, and base controls first */\n:root[data-theme=\"dark\"][data-aes-palette] header,\n:root[data-theme=\"light\"][data-aes-palette] header {\n  background: var(--aes-panel) !important;\n  border-bottom-color: var(--aes-border-strong) !important;\n}\n\n:root[data-theme=\"light\"][data-aes-palette] .card,\n:root[data-theme=\"light\"][data-aes-palette] .ship-card {\n  background: var(--aes-card) !important;\n  border-color: var(--aes-border-soft) !important;\n}\n\n:root[data-theme=\"light\"][data-aes-palette] .title,\n:root[data-theme=\"light\"][data-aes-palette] h1,\n:root[data-theme=\"light\"][data-aes-palette] h2,\n:root[data-theme=\"light\"][data-aes-palette] select,\n:root[data-theme=\"light\"][data-aes-palette] input {\n  color: var(--aes-ink) !important;\n}\n\n:root[data-theme=\"light\"][data-aes-palette] button:not(.cursus-fab-btn):not(.cursus-fab-pop-item):not(.aes-btn):not(.open):not(.pri):not(.on):not(.is-active):not([aria-pressed=\"true\"]):not([aria-selected=\"true\"]),\n:root[data-theme=\"light\"][data-aes-palette] select {\n  background: var(--aes-panel) !important;\n  color: var(--aes-ink) !important;\n  border-color: var(--aes-border-soft) !important;\n}\n\n:root[data-theme=\"light\"][data-aes-palette] button:not(.cursus-fab-btn):not(.cursus-fab-pop-item):not(.aes-btn).active,\n:root[data-theme=\"light\"][data-aes-palette] button:not(.cursus-fab-btn):not(.cursus-fab-pop-item):not(.aes-btn):hover {\n  background: var(--aes-accent) !important;\n  border-color: var(--aes-accent) !important;\n  color: var(--aes-accent-ink) !important;\n}\n\n/* Override fixed dark/light primary buttons, tabs, and FABs (placed last to win cascade) */\n:root[data-aes-palette] .open:not(.alt),\n:root[data-theme=\"dark\"][data-aes-palette] .open:not(.alt),\n:root[data-theme=\"light\"][data-aes-palette] .open:not(.alt),\n:root[data-aes-palette] .tab-btn.is-active,\n:root[data-theme=\"dark\"][data-aes-palette] .tab-btn.is-active,\n:root[data-theme=\"light\"][data-aes-palette] .tab-btn.is-active,\n:root[data-aes-palette] .k-btn.pri,\n:root[data-theme=\"dark\"][data-aes-palette] .k-btn.pri,\n:root[data-theme=\"light\"][data-aes-palette] .k-btn.pri,\n:root[data-aes-palette] .k-btn.on,\n:root[data-theme=\"dark\"][data-aes-palette] .k-btn.on,\n:root[data-theme=\"light\"][data-aes-palette] .k-btn.on,\n:root[data-aes-palette] .k-chip.on,\n:root[data-theme=\"dark\"][data-aes-palette] .k-chip.on,\n:root[data-theme=\"light\"][data-aes-palette] .k-chip.on,\n:root[data-aes-palette] .k-btn[aria-pressed=\"true\"],\n:root[data-theme=\"dark\"][data-aes-palette] .k-btn[aria-pressed=\"true\"],\n:root[data-theme=\"light\"][data-aes-palette] .k-btn[aria-pressed=\"true\"],\n:root[data-aes-palette] .k-chip[aria-pressed=\"true\"],\n:root[data-theme=\"dark\"][data-aes-palette] .k-chip[aria-pressed=\"true\"],\n:root[data-theme=\"light\"][data-aes-palette] .k-chip[aria-pressed=\"true\"],\n:root[data-aes-palette] .btn.pri,\n:root[data-theme=\"dark\"][data-aes-palette] .btn.pri,\n:root[data-theme=\"light\"][data-aes-palette] .btn.pri,\n:root[data-aes-palette] .btn.on,\n:root[data-theme=\"dark\"][data-aes-palette] .btn.on,\n:root[data-theme=\"light\"][data-aes-palette] .btn.on,\n:root[data-aes-palette] .chip.on,\n:root[data-theme=\"dark\"][data-aes-palette] .chip.on,\n:root[data-theme=\"light\"][data-aes-palette] .chip.on,\n:root[data-aes-palette] .btn[aria-pressed=\"true\"],\n:root[data-theme=\"dark\"][data-aes-palette] .btn[aria-pressed=\"true\"],\n:root[data-theme=\"light\"][data-aes-palette] .btn[aria-pressed=\"true\"],\n:root[data-aes-palette] .chip[aria-pressed=\"true\"],\n:root[data-theme=\"dark\"][data-aes-palette] .chip[aria-pressed=\"true\"],\n:root[data-theme=\"light\"][data-aes-palette] .chip[aria-pressed=\"true\"],\n:root[data-aes-palette] .cursus-fab-top,\n:root[data-theme=\"dark\"][data-aes-palette] .cursus-fab-top,\n:root[data-theme=\"light\"][data-aes-palette] .cursus-fab-top,\n:root[data-aes-palette] .cursus-fab-menu[aria-expanded=\"true\"],\n:root[data-theme=\"dark\"][data-aes-palette] .cursus-fab-menu[aria-expanded=\"true\"],\n:root[data-theme=\"light\"][data-aes-palette] .cursus-fab-menu[aria-expanded=\"true\"] {\n  background: var(--aes-accent) !important;\n  border-color: var(--aes-accent) !important;\n  color: var(--aes-accent-ink) !important;\n}\n\n:root[data-aes-palette] .open:not(.alt):hover,\n:root[data-theme=\"dark\"][data-aes-palette] .open:not(.alt):hover,\n:root[data-theme=\"light\"][data-aes-palette] .open:not(.alt):hover,\n:root[data-aes-palette] .k-btn.pri:hover,\n:root[data-theme=\"dark\"][data-aes-palette] .k-btn.pri:hover,\n:root[data-theme=\"light\"][data-aes-palette] .k-btn.pri:hover,\n:root[data-aes-palette] .btn.pri:hover,\n:root[data-theme=\"dark\"][data-aes-palette] .btn.pri:hover,\n:root[data-theme=\"light\"][data-aes-palette] .btn.pri:hover,\n:root[data-aes-palette] .cursus-fab-top:hover,\n:root[data-theme=\"dark\"][data-aes-palette] .cursus-fab-top:hover,\n:root[data-theme=\"light\"][data-aes-palette] .cursus-fab-top:hover {\n  background: var(--aes-accent) !important;\n  border-color: var(--aes-accent) !important;\n  color: var(--aes-accent-ink) !important;\n  filter: brightness(1.08);\n}\n\n:root[data-aes-palette] .cursus-fab-menu,\n:root[data-theme=\"dark\"][data-aes-palette] .cursus-fab-menu,\n:root[data-theme=\"light\"][data-aes-palette] .cursus-fab-menu,\n:root[data-aes-palette] .cursus-fab-popover,\n:root[data-theme=\"dark\"][data-aes-palette] .cursus-fab-popover,\n:root[data-theme=\"light\"][data-aes-palette] .cursus-fab-popover {\n  background: var(--aes-panel) !important;\n  color: var(--aes-ink) !important;\n  border-color: var(--aes-border-strong) !important;\n}\n\n/* Independent Font Slots:\n   - Display: h1 / --fraktur only\n   - Body: prose & body copy (keeps UI controls on native/UI font)\n   - UI: controls, tabs, chips, labels ONLY (never mutates --sans so Logic body text stays untouched) */\n:root[data-aes-font-display] { --fraktur: var(--aes-font-display); }\n:root[data-aes-font-display] h1 { font-family: var(--fraktur) !important; }\n\n:root[data-aes-font-body] { --serif: var(--aes-font-body); }\n:root[data-aes-font-body] body,\n:root[data-aes-font-body] .lg,\n:root[data-aes-font-body] .lg p,\n:root[data-aes-font-body] .lg li,\n:root[data-aes-font-body] .k-read,\n:root[data-aes-font-body] .k-ebody,\n:root[data-aes-font-body] .k-kv,\n:root[data-aes-font-body] .k-kdd,\n:root[data-aes-font-body] .k-note,\n:root[data-aes-font-body] .k-sub,\n:root[data-aes-font-body] .k-vfb,\n:root[data-aes-font-body] .card-desc,\n:root[data-aes-font-body] blockquote,\n:root[data-aes-font-body] article,\n:root[data-aes-font-body] main p {\n  font-family: var(--aes-font-body) !important;\n}\n:root[data-aes-font-body]:not([data-aes-font-ui]) button,\n:root[data-aes-font-body]:not([data-aes-font-ui]) input,\n:root[data-aes-font-body]:not([data-aes-font-ui]) select,\n:root[data-aes-font-body]:not([data-aes-font-ui]) textarea {\n  font-family: var(--sans);\n}\n\n:root[data-aes-font-ui] button,\n:root[data-aes-font-ui] input,\n:root[data-aes-font-ui] select,\n:root[data-aes-font-ui] textarea,\n:root[data-aes-font-ui] label,\n:root[data-aes-font-ui] .tab-btn,\n:root[data-aes-font-ui] .open,\n:root[data-aes-font-ui] .btn,\n:root[data-aes-font-ui] .chip,\n:root[data-aes-font-ui] .k-btn,\n:root[data-aes-font-ui] .k-chip,\n:root[data-aes-font-ui] .k-hdr-toggle,\n:root[data-aes-font-ui] .k-tab-select,\n:root[data-aes-font-ui] .k-tabs button,\n:root[data-aes-font-ui] .k-tag,\n:root[data-aes-font-ui] .k-verif,\n:root[data-aes-font-ui] .k-legend,\n:root[data-aes-font-ui] .k-logmeta,\n:root[data-aes-font-ui] .k-dstat,\n:root[data-aes-font-ui] .k-rmark,\n:root[data-aes-font-ui] .lg .toggles button,\n:root[data-aes-font-ui] .lg .tabs button,\n:root[data-aes-font-ui] .lg .catchip,\n:root[data-aes-font-ui] .lg .pechips,\n:root[data-aes-font-ui] .lg .rel,\n:root[data-aes-font-ui] .lg .verif,\n:root[data-aes-font-ui] .lg .tname,\n:root[data-aes-font-ui] .lg details.la summary,\n:root[data-aes-font-ui] .lg .cite,\n:root[data-aes-font-ui] .lg .row .k,\n:root[data-aes-font-ui] .lg .row .col h4,\n:root[data-aes-font-ui] .cursus-fab-btn,\n:root[data-aes-font-ui] .cursus-fab-pop-item {\n  font-family: var(--aes-font-ui) !important;\n}\n\n/* Independent Size & Line-Height Overrides:\n   Dashboard (index.html) and Logic (pages/logic.html) scale via rem on :root/body.\n   Default is Native (unset), so compact dashboard layout never shifts unless adjusted. */\n:root[data-aes-size] {\n  font-size: var(--aes-body-size) !important;\n}\n:root[data-aes-size] body,\n:root[data-aes-size] .lg,\n:root[data-aes-size] .k-read,\n:root[data-aes-size] .card-desc {\n  font-size: var(--aes-body-size) !important;\n}\n:root[data-aes-lh] body,\n:root[data-aes-lh] .lg,\n:root[data-aes-lh] .lg p,\n:root[data-aes-lh] .lg li,\n:root[data-aes-lh] .k-read,\n:root[data-aes-lh] .k-ebody,\n:root[data-aes-lh] .k-kv,\n:root[data-aes-lh] .k-kdd,\n:root[data-aes-lh] .k-note,\n:root[data-aes-lh] .k-sub,\n:root[data-aes-lh] .k-vfb,\n:root[data-aes-lh] .card-desc,\n:root[data-aes-lh] p,\n:root[data-aes-lh] li,\n:root[data-aes-lh] blockquote {\n  line-height: var(--aes-body-lh) !important;\n}";

  function isShell() {
    return !!(document.getElementById("desk") && document.getElementById("room"));
  }

  function ensureIframeStyle() {
    if (isShell()) return;
    if (document.getElementById("cx-aes-iframe-css")) return;
    var s = document.createElement("style");
    s.id = "cx-aes-iframe-css";
    s.textContent = IFRAME_OVERRIDE_CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function broadcastToFrames(st) {
    if (!isShell()) return;
    var targetOrigin = (window.location && window.location.origin && window.location.origin !== "null")
      ? window.location.origin
      : "*";
    var frames = document.querySelectorAll("#stage iframe, iframe");
    for (var i = 0; i < frames.length; i++) {
      try {
        if (frames[i].contentWindow) {
          frames[i].contentWindow.postMessage({ type: "cursus-aesthetics", state: st }, targetOrigin);
        }
      } catch (e) {}
    }
  }
  

  function applyState(st) {
    ensureIframeStyle();
    var root = document.documentElement;
    var order = st.palette !== "default" ? findBy(ORDERS, "id", st.palette) : null;

    if (order) {
      var pal = st.mode === "light" ? order.light : order.dark;
      root.setAttribute("data-aes-palette", order.id);
      root.setAttribute("data-aes-mode", st.mode === "light" ? "light" : "dark");
      root.style.setProperty("--aes-page", pal.page);
      root.style.setProperty("--aes-panel", pal.panel);
      root.style.setProperty("--aes-card", pal.card);
      root.style.setProperty("--aes-subtle", pal.subtle);
      root.style.setProperty("--aes-border-soft", pal.borderSoft);
      root.style.setProperty("--aes-border-strong", pal.borderStrong);
      root.style.setProperty("--aes-ink", pal.ink);
      root.style.setProperty("--aes-ink2", pal.ink2);
      root.style.setProperty("--aes-muted", pal.muted);
      root.style.setProperty("--aes-rubric", pal.rubric);
      root.style.setProperty("--aes-accent", pal.accent);
      root.style.setProperty("--aes-accent-soft", pal.accentSoft);
      root.style.setProperty("--aes-accent-ink", pal.accentInk);
      root.style.setProperty("--aes-glow", pal.glow);

      root.style.setProperty("--aes-bar-bg", st.mode === "light" ? "rgba(250, 246, 238, 0.95)" : "rgba(20, 17, 14, 0.93)");
      root.style.setProperty("--aes-bar-card", pal.card);
      root.style.setProperty("--aes-bar-ink", pal.ink);
      root.style.setProperty("--aes-bar-border", pal.borderSoft);
      root.style.setProperty("--aes-bar-accent", pal.accent);
      root.style.setProperty("--aes-bar-accent-ink", pal.accentInk);
      root.style.setProperty("--aes-sw-60", pal.page);
      root.style.setProperty("--aes-sw-30", pal.card);
      root.style.setProperty("--aes-sw-10", pal.rubric);
    } else {
      root.removeAttribute("data-aes-palette");
      root.removeAttribute("data-aes-mode");
      ["--aes-page","--aes-panel","--aes-card","--aes-subtle","--aes-border-soft","--aes-border-strong",
       "--aes-ink","--aes-ink2","--aes-muted","--aes-rubric","--aes-accent","--aes-accent-soft",
       "--aes-accent-ink","--aes-glow","--aes-bar-bg","--aes-bar-card","--aes-bar-ink","--aes-bar-border",
       "--aes-bar-accent","--aes-bar-accent-ink","--aes-sw-60","--aes-sw-30","--aes-sw-10"].forEach(function (k) {
        root.style.removeProperty(k);
      });
    }

    // Independent font slots: setting one NEVER alters the other two
    var dFont = st.display ? findBy(DISPLAY_FONTS, "label", st.display) : null;
    if (dFont) {
      ensureGoogleFont(dFont.family);
      root.setAttribute("data-aes-font-display", dFont.family);
      root.style.setProperty("--aes-font-display", dFont.css);
    } else {
      root.removeAttribute("data-aes-font-display");
      root.style.removeProperty("--aes-font-display");
    }

    var bFont = st.body ? findBy(BODY_FONTS, "label", st.body) : null;
    if (bFont) {
      ensureGoogleFont(bFont.family);
      root.setAttribute("data-aes-font-body", bFont.family);
      root.style.setProperty("--aes-font-body", bFont.css);
    } else {
      root.removeAttribute("data-aes-font-body");
      root.style.removeProperty("--aes-font-body");
    }

    var uFont = st.ui ? findBy(UI_FONTS, "label", st.ui) : null;
    if (uFont) {
      ensureGoogleFont(uFont.family);
      root.setAttribute("data-aes-font-ui", uFont.family);
      root.style.setProperty("--aes-font-ui", uFont.css);
    } else {
      root.removeAttribute("data-aes-font-ui");
      root.style.removeProperty("--aes-font-ui");
    }

    // Independent Size & Line-Height controls: work even with native fonts
    if (typeof st.size === "number" && !isNaN(st.size)) {
      root.setAttribute("data-aes-size", String(st.size));
      root.style.setProperty("--aes-body-size", st.size + "px");
    } else {
      root.removeAttribute("data-aes-size");
      root.style.removeProperty("--aes-body-size");
    }

    if (typeof st.lh === "number" && !isNaN(st.lh)) {
      root.setAttribute("data-aes-lh", String(st.lh));
      root.style.setProperty("--aes-body-lh", String(st.lh));
    } else {
      root.removeAttribute("data-aes-lh");
      root.style.removeProperty("--aes-body-lh");
    }

    broadcastToFrames(st);
  }

  function buildGroupedOptions(selectEl, items, defaultLabel, includeCustom) {
    selectEl.innerHTML = "";
    if (defaultLabel) {
      var defOpt = document.createElement("option");
      defOpt.value = "default";
      defOpt.textContent = defaultLabel;
      selectEl.appendChild(defOpt);
    }
    var groups = {};
    var order = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var g = it.group || "Other";
      if (!groups[g]) {
        groups[g] = [];
        order.push(g);
      }
      groups[g].push(it);
    }
    for (var j = 0; j < order.length; j++) {
      var gName = order[j];
      var og = document.createElement("optgroup");
      og.label = gName;
      var list = groups[gName];
      for (var k = 0; k < list.length; k++) {
        var o = document.createElement("option");
        o.value = list[k].id;
        o.textContent = list[k].name;
        og.appendChild(o);
      }
      selectEl.appendChild(og);
    }
    if (includeCustom) {
      var custOpt = document.createElement("option");
      custOpt.value = "custom";
      custOpt.textContent = "Custom Selection";
      selectEl.appendChild(custOpt);
    }
  }

  function buildFontOptions(selectEl, fonts, emptyLabel) {
    selectEl.innerHTML = "";
    var eOpt = document.createElement("option");
    eOpt.value = "";
    eOpt.textContent = emptyLabel;
    selectEl.appendChild(eOpt);
    for (var i = 0; i < fonts.length; i++) {
      var o = document.createElement("option");
      o.value = fonts[i].label;
      o.textContent = fonts[i].label;
      selectEl.appendChild(o);
    }
  }

  function mountBar() {
    if (!isShell()) return;
    if (document.getElementById("cx-aes-bar")) return;

    var st = loadState();
    st.pairing = resolvePairingId(st);

    var bar = document.createElement("aside");
    bar.id = "cx-aes-bar";
    bar.setAttribute("aria-label", "Aesthetics and Typography Selector");
    if (st.collapsed) bar.classList.add("is-collapsed");

    bar.innerHTML =
      '<div class="aes-inner">' +
        '<div class="aes-head">' +
          '<div class="aes-brand">' +
            '<span class="aes-swatch-603010" title="60% Ground / 30% Surface / 10% Accent">' +
              '<span class="aes-sw-60"></span><span class="aes-sw-30"></span><span class="aes-sw-10"></span>' +
            '</span>' +
            '<span class="aes-brand-text">Aesthetics · Pre-1955 &amp; Low-Strain</span>' +
          '</div>' +
          '<div class="aes-actions">' +
            '<div class="aes-mode-group" role="group" aria-label="Lighting mode">' +
              '<button type="button" class="aes-btn aes-mode-btn" data-mode="dark">Candlelit Night</button>' +
              '<button type="button" class="aes-btn aes-mode-btn" data-mode="light">Cloister Parchment</button>' +
            '</div>' +
            '<button type="button" class="aes-btn aes-reset-btn">Reset Default</button>' +
            '<button type="button" class="aes-btn aes-toggle-btn">' + (st.collapsed ? "Aesthetics" : "Hide") + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="aes-body">' +
          '<div class="aes-row">' +
            '<div class="aes-field">' +
              '<label for="cx-aes-palette">Color Schema (Pre-1955 Vestments &amp; Orders · 60-30-10)</label>' +
              '<select id="cx-aes-palette"></select>' +
            '</div>' +
            '<div class="aes-field">' +
              '<label for="cx-aes-pairing">Curated Font Pairing</label>' +
              '<select id="cx-aes-pairing"></select>' +
            '</div>' +
          '</div>' +
          '<div class="aes-row-fine">' +
            '<span class="aes-field-inline"><label for="cx-aes-disp">Heading</label><select id="cx-aes-disp"></select></span>' +
            '<span class="aes-field-inline"><label for="cx-aes-body">Body</label><select id="cx-aes-body"></select></span>' +
            '<span class="aes-field-inline"><label for="cx-aes-ui">UI</label><select id="cx-aes-ui"></select></span>' +
            '<span class="aes-field-inline"><label for="cx-aes-size">Size</label><input id="cx-aes-size" type="range" min="14" max="23" step="1"><span id="cx-aes-size-v"></span></span>' +
            '<span class="aes-field-inline"><label for="cx-aes-lh">Line</label><input id="cx-aes-lh" type="range" min="1.40" max="2.05" step="0.03"><span id="cx-aes-lh-v"></span></span>' +
            '<span class="aes-note" id="cx-aes-note"></span>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(bar);

    var palSel = document.getElementById("cx-aes-palette");
    var pairSel = document.getElementById("cx-aes-pairing");
    var dispSel = document.getElementById("cx-aes-disp");
    var bodySel = document.getElementById("cx-aes-body");
    var uiSel = document.getElementById("cx-aes-ui");
    var sizeIn = document.getElementById("cx-aes-size");
    var lhIn = document.getElementById("cx-aes-lh");
    var sizeV = document.getElementById("cx-aes-size-v");
    var lhV = document.getElementById("cx-aes-lh-v");
    var noteEl = document.getElementById("cx-aes-note");
    var toggleBtn = bar.querySelector(".aes-toggle-btn");
    var resetBtn = bar.querySelector(".aes-reset-btn");
    var modeBtns = bar.querySelectorAll(".aes-mode-btn");

    buildGroupedOptions(palSel, ORDERS, "Cursus Default (Rubricated Liturgical Printing)", false);
    buildGroupedOptions(pairSel, PAIRINGS, null, true);
    buildFontOptions(dispSel, DISPLAY_FONTS, "Native Default");
    buildFontOptions(bodySel, BODY_FONTS, "Native Default");
    buildFontOptions(uiSel, UI_FONTS, "Native Default");

    function syncUI() {
      st.pairing = resolvePairingId(st);
      palSel.value = st.palette;
      pairSel.value = st.pairing;
      dispSel.value = st.display;
      bodySel.value = st.body;
      uiSel.value = st.ui;
      sizeIn.value = String(typeof st.size === "number" ? st.size : 16);
      lhIn.value = String(typeof st.lh === "number" ? st.lh : 1.5);
      sizeV.textContent = typeof st.size === "number" ? (st.size + "px") : "Native";
      lhV.textContent = typeof st.lh === "number" ? Number(st.lh).toFixed(2) : "Native";
      bar.classList.toggle("is-collapsed", !!st.collapsed);
      toggleBtn.textContent = st.collapsed ? "Aesthetics" : "Hide";
      for (var i = 0; i < modeBtns.length; i++) {
        modeBtns[i].classList.toggle("is-active", modeBtns[i].getAttribute("data-mode") === st.mode);
      }
      var pObj = findBy(PAIRINGS, "id", st.pairing);
      noteEl.textContent = pObj && pObj.note ? pObj.note : (st.pairing === "custom" ? "Custom per-slot font selection active." : "");
    }

    function commit() {
      st.pairing = resolvePairingId(st);
      saveState(st);
      applyState(st);
      syncUI();
    }

    palSel.addEventListener("change", function () { st.palette = palSel.value; commit(); });
    pairSel.addEventListener("change", function () {
      if (pairSel.value === "custom") return;
      st.pairing = pairSel.value;
      var p = findBy(PAIRINGS, "id", st.pairing);
      if (p) {
        st.display = p.display || "";
        st.body = p.body || "";
        st.ui = p.ui || "";
      }
      commit();
    });
    dispSel.addEventListener("change", function () { st.display = dispSel.value; commit(); });
    bodySel.addEventListener("change", function () { st.body = bodySel.value; commit(); });
    uiSel.addEventListener("change", function () { st.ui = uiSel.value; commit(); });
    sizeIn.addEventListener("input", function () { st.size = Number(sizeIn.value); commit(); });
    lhIn.addEventListener("input", function () { st.lh = Number(lhIn.value); commit(); });

    for (var i = 0; i < modeBtns.length; i++) {
      modeBtns[i].addEventListener("click", function () {
        st.mode = this.getAttribute("data-mode");
        commit();
      });
    }

    toggleBtn.addEventListener("click", function () {
      st.collapsed = !st.collapsed;
      commit();
    });

    resetBtn.addEventListener("click", function () {
      var keepCollapsed = st.collapsed;
      st = Object.assign({}, DEFAULT_STATE, { collapsed: keepCollapsed });
      commit();
    });

    syncUI();
    applyState(st);
  }

  
  /* Inside embedded Cursus iframes: verify sender is strictly window.parent and same origin */
  window.addEventListener("message", function (ev) {
    if (!ev || ev.source !== window.parent) return;
    if (window.location.origin && window.location.origin !== "null" && ev.origin !== window.location.origin) return;
    if (ev.data && ev.data.type === "cursus-aesthetics" && ev.data.state) {
      applyState(ev.data.state);
    }
  });
  window.addEventListener("storage", function (ev) {
    if (ev && ev.key === STORAGE_KEY) applyState(loadState());
  });
  

  function boot() {
    applyState(loadState());
    mountBar();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
