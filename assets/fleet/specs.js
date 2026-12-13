/* Cursus Fleet Canonical Specifications — Single Source of Truth
   Shared across Cosmos 3D Model (pages/cosmos.html), Fleet Preview (pages/ships.html),
   and Anatomy Isometric Technical Blueprint Plates (tools/anatomy/build_fleet_plates.mjs).
   27 vessels: 8 Stations/Carriers/Gates, 11 Interplanetary Spacecraft, 8 NASA-Scaled Satellites.
   Includes canonical Hull Berth Classes (S/M/L/XL) & Station Docking Zone clearance matrices. */
(function (root) {
  "use strict";

  const FLEET_SECTIONS = [
    {
      cat: "station",
      title: "Large-Scale Docking, Carrier Ferry & Hyperjump Stations (8)",
      sub: "Positioned outside planetary Roche Limits (d > 2.44 Rp) with class-rated docking zones & slipways"
    },
    {
      cat: "ship",
      title: "Interplanetary Spacecraft Fleet (11)",
      sub: "Modular torch, Hall-ion & orbital transfer craft rated by berth class (S/M/L/XL) along vis-viva trajectories"
    },
    {
      cat: "satellite",
      title: "Orbital Satellites & Deep-Space Observatories (8)",
      sub: "Keplerian elliptical orbits with 1:1 tidal locking (LPO) & 3:2 spin-orbit resonance (MEO/L2)"
    }
  ];

  const FLEET_SPECS = [
    /* ===================== 8 STATIONS, CARRIERS & GATES ===================== */
    {
      id: "carrier", cat: "station", fig: "01",
      name: "Sovereign Fleet Carrier Ferry",
      cls: "Locomoting Catamaran Carrier",
      badge: "Locomoting Station · Berths S–M",
      scalePct: 100, accent: 0x7cc4ff,
      lengthM: 1420, massKt: 680, crew: "420 + 6 Tenders",
      propulsion: "4x Gimbaled Magnetic-Nozzle Fusion",
      gravity: "Thrust + Zero-G Flight Deck",
      lineage: "Homeworld Through-Deck Carrier / Orbital Torch Barge",
      desc: "Twin-catamaran locomoting carrier-station ferrying between multi-directional term hubs with a 140 m internal through-deck bay for Class-S craft, 6 outboard magnetic mooring piers for Class S/M escorts & clippers, and a starboard command island.",
      dockingZones: [
        { zone: "Central Through-Deck Bay", classes: ["S"], ships: ["mote", "skiff", "lander_ferry"], clearanceM: "140 × 95 m", method: "Pressurized internal arresting runway & gantry rails" },
        { zone: "6 Outboard Mooring Piers (3P / 3S)", classes: ["S", "M"], ships: ["skiff", "lander_ferry", "vesper", "caravel", "lancer"], clearanceM: "240 m berth pitch", method: "Umbilical grapple piers outside catamaran flanks" }
      ],
      subsystems: [
        { id: "sponsons", label: "Twin Catamaran Hulls", spec: "Armored obsidian-titanium keels & Whipple prows" },
        { id: "deck", label: "Through-Deck Bay (Class S)", spec: "140 m pressurized runway, brass gantry arches & launch beacons" },
        { id: "island", label: "Command Island", spec: "Asymmetric bridge tower, cupola & phased-array dish" },
        { id: "berths", label: "Outboard Piers (Class S/M)", spec: "6 umbilical piers berthing tenders, corvettes & frigates" },
        { id: "drive", label: "Quad Torch Drives", spec: "4 gimbaled magnetic nozzles + articulated radiator wings" }
      ]
    },
    {
      id: "hyperjump", cat: "station", fig: "02",
      name: "Hyperjump Relay Station",
      cls: "Inter-Subsystem Aperture Gate",
      badge: "Inter-Subsystem Gate · Transit S–XL",
      scalePct: 100, accent: 0x5ee7ff,
      lengthM: 1850, massKt: 920, crew: "140 Gate Crew",
      propulsion: "Station-Keeping RCS + Flux Coils",
      gravity: "Zero-G Ring Operations",
      lineage: "Expanse Ring / Babylon 5 Jumpgate / Armillary Torus",
      desc: "Large-scale inter-subsystem jump gate with a 1,050 m Cherenkov transit aperture sized for every fleet class through Class-XL capitals, 6 radial stabilizer pylons, counter-rotating brass accelerator ring, and twin outer service piers for Class S/M tenders.",
      dockingZones: [
        { zone: "Cherenkov Transit Aperture", classes: ["S", "M", "L", "XL"], ships: ["archon", "bastion", "galleon", "astrolabe", "ion_cruiser", "lancer", "vesper", "caravel", "lander_ferry", "skiff", "mote"], clearanceM: "1,050 m clear dia.", method: "Axial field-guided jump transit corridor" },
        { zone: "Twin Outer Maintenance Piers", classes: ["S", "M"], ships: ["skiff", "lander_ferry", "mote", "ion_cruiser"], clearanceM: "210 m standoff", method: "External zero-G service clamps on accelerator rim" }
      ],
      subsystems: [
        { id: "torus", label: "Containment Torus", spec: "Armored structural ring + 12 interlocking chevron plates" },
        { id: "pylons", label: "Stabilizer Pylons (6)", spec: "6 radial field towers with induction coils & solar wings" },
        { id: "accel", label: "Accelerator & Service Piers", spec: "Counter-rotating brass ring + twin Class S/M tender berths" },
        { id: "aperture", label: "Cherenkov Aperture (S–XL)", spec: "1,050 m clear transit vortex for all fleet hulls" }
      ]
    },
    {
      id: "citadel", cat: "station", fig: "03",
      name: "Citadel Bastion",
      cls: "Spired Ward-Citadel",
      badge: "Transcendentals · Berths S–XL",
      scalePct: 100, accent: 0xdcefff,
      lengthM: 1280, massKt: 540, crew: "2,400 Scholars",
      propulsion: "Gyro-Stabilized Orbital Keep",
      gravity: "Centrifugal Ward Petals (0.45g)",
      lineage: "Mass Effect Citadel / Classical Armillary Spire",
      desc: "Spired capital ring-citadel stationed over Transcendental worlds with 3 sweeping rotating ward petals, central cloister core, canted meridian ring, 3 heavy capital umbilical piers (Class L/XL), 3 escort piers (Class S/M), and ventral VIP collar.",
      dockingZones: [
        { zone: "3 Heavy Capital Mooring Piers", classes: ["L", "XL"], ships: ["archon", "bastion", "galleon", "astrolabe"], clearanceM: "680 m clear radial arc", method: "Reinforced equatorial umbilical booms clear of ward sweep" },
        { zone: "3 Escort & Shuttle Piers + Ventral Collar", classes: ["S", "M"], ships: ["lancer", "vesper", "caravel", "lander_ferry", "skiff", "mote"], clearanceM: "240 m radial / 45 m axial", method: "Alternating equatorial piers & axial VIP airlock" }
      ],
      subsystems: [
        { id: "core", label: "Axial Spire & Core", spec: "Obsidian central spindle, cloister octahedron & cupola" },
        { id: "petals", label: "Ward Petals (3)", spec: "3 swept habitat arms with lit inner galleries & struts" },
        { id: "halo", label: "Meridian Ring", spec: "Canted antique-brass gyroscopic stabilizer halo" },
        { id: "piers", label: "Capital & Escort Piers (6)", spec: "3 Class L/XL heavy piers + 3 Class S/M piers & ventral dish" }
      ]
    },
    {
      id: "starport", cat: "station", fig: "04",
      name: "Grand Rotating Starport",
      cls: "Twin-Wheel Centrifuge Hub",
      badge: "Trunk Hub · Berths S–L",
      scalePct: 92, accent: 0x7cc4ff,
      lengthM: 1120, massKt: 460, crew: "3,200 Transit",
      propulsion: "Counter-Rotating Torque Balance",
      gravity: "1.0g Main Wheel / 0.6g Lower Ring",
      lineage: "2001 Space Station V / Von Braun Wheel",
      desc: "Twin counter-rotating centrifugal habitat wheels framed by 3 sweeping brass mooring pylons, featuring a de-spun axial docking hub for Class S/M passenger ferries and 6 outer radial piers clear of wheel rotation for Class M/L cruisers & bulk haulers.",
      dockingZones: [
        { zone: "Zero-G Axial Transfer Hub", classes: ["S", "M"], ships: ["lander_ferry", "skiff", "mote", "caravel"], clearanceM: "180 m polar approach", method: "De-spun polar hermaphroditic collar & elevator spindle" },
        { zone: "6 Outer Equatorial Piers", classes: ["M", "L"], ships: ["galleon", "astrolabe", "ion_cruiser", "lancer", "caravel", "vesper"], clearanceM: "480 m clear radial span", method: "Static outer mooring piers outside centrifuge wheel radius" }
      ],
      subsystems: [
        { id: "spindle", label: "Zero-G Axis Hub (Class S/M)", spec: "De-spun docking spindle, Kapton collar & cupola" },
        { id: "wheel", label: "Twin Habitat Wheels", spec: "Counter-rotating main & secondary centrifuge rings" },
        { id: "pylons", label: "Sweeping Pylons (3)", spec: "3 curved outer brass-obsidian mooring buttresses" },
        { id: "piers", label: "Outer Piers (Class M/L)", spec: "6 static cruiser/hauler piers, ventral dish & 4 radiator fins" }
      ]
    },
    {
      id: "oneill", cat: "station", fig: "05",
      name: "O'Neill Cylinder Habitat",
      cls: "Rotating Pressure Drum",
      badge: "Key Wings · Berths S–L",
      scalePct: 84, accent: 0xf3d49b,
      lengthM: 960, massKt: 390, crew: "4,800 Residents",
      propulsion: "Magnetic-Bearing Drum Drive",
      gravity: "0.95g Inner Hull Drum",
      lineage: "Gerard K. O'Neill Island Three / Rama Cylinder",
      desc: "Rotating cylindrical habitat drum with brass structural hoop ribs and valley windows, paired with a de-spun forward axial cargo/passenger hub for Class S/M ferries and axial Class-L bulk haulers plus a ventral utility collar.",
      dockingZones: [
        { zone: "Forward De-Spun Axial Hub", classes: ["S", "M", "L"], ships: ["galleon", "caravel", "lander_ferry", "skiff", "mote"], clearanceM: "460 m axial approach", method: "Magnetic-bearing zero-G nose hub transferring cargo drums into core" },
        { zone: "Aft Radial Service Collar", classes: ["S", "M"], ships: ["skiff", "ion_cruiser", "vesper"], clearanceM: "200 m radial", method: "Static aft maintenance ring beside thermal radiators" }
      ],
      subsystems: [
        { id: "drum", label: "Rotating Habitat Drum", spec: "Ribbed pressure cylinder with 3 illuminated valley strips" },
        { id: "dock", label: "Forward Axial Hub (S/M/L)", spec: "De-spun Kapton transfer hub & axial cargo-drum receiver" },
        { id: "mirrors", label: "Collector Mirrors (3)", spec: "3 angled photovoltaic / solar-reflection wings on trusses" },
        { id: "radiators", label: "Aft Collar & Radiators", spec: "Static utility docking ring & dual heat-rejection fins" }
      ]
    },
    {
      id: "spire", cat: "station", fig: "06",
      name: "Observatory Spire",
      cls: "Deep-Space Sensor Tower",
      badge: "Differences · Berths S–M",
      scalePct: 74, accent: 0x9fd8ff,
      lengthM: 740, massKt: 210, crew: "380 Observers",
      propulsion: "Reaction Wheels + RCS Quads",
      gravity: "Microgravity Instrument Deck",
      lineage: "Orbital Meridian Observatory / Deep-Space Listening Spire",
      desc: "Inverted tapered obsidian-brass observatory spire topped by a panoramic observation saucer and 4 interferometer masts, with a dedicated ventral docking collar and twin umbilical booms kept clear of the upper optical field for Class S/M survey & dispatch craft.",
      dockingZones: [
        { zone: "Ventral Survey & Courier Collar", classes: ["S", "M"], ships: ["astrolabe", "ion_cruiser", "vesper", "lander_ferry", "skiff", "mote"], clearanceM: "340 m ventral cone", method: "Twin ventral umbilical booms below saucer optical exclusion zone" }
      ],
      subsystems: [
        { id: "keel", label: "Inverted Reactor Keel", spec: "Tapered lower cone housing cryocooler & core beacon" },
        { id: "saucer", label: "Observation Saucer", spec: "Panoramic viewport deck encircled by telemetry ring" },
        { id: "dome", label: "Optical Dome & Masts", spec: "Brass observatory cupola + 4 interferometer sensor masts" },
        { id: "dock", label: "Ventral Dock Zone (S/M)", spec: "Lower umbilical ring, standoff clamps & thermal fins" }
      ]
    },
    {
      id: "ringyard", cat: "station", fig: "07",
      name: "Orbital Ringyard",
      cls: "Octagonal Modular Drydock",
      badge: "Outer Wings · Slipway S–L",
      scalePct: 80, accent: 0xa7e8c4,
      lengthM: 880, massKt: 310, crew: "640 Shipwrights",
      propulsion: "Station-Keeping Ion Pods",
      gravity: "Zero-G Fabrication Bay",
      lineage: "Tycho Station / Utopia Planitia Orbital Slipway",
      desc: "Octagonal modular drydock ring with a 460 m open zero-G keel-lock fabrication slipway sized to cradle Class M/L cruisers, haulers, and frigates under refit, plus 6 peripheral mooring piers for Class-S yard tugs and courier tenders.",
      dockingZones: [
        { zone: "Central Octagonal Drydock Slipway", classes: ["M", "L"], ships: ["galleon", "astrolabe", "ion_cruiser", "lancer", "vesper", "caravel"], clearanceM: "460 × 260 m cage", method: "Magnetic keel-lock cradle & rotating cross-truss gantry" },
        { zone: "6 Peripheral Tug & Tender Piers", classes: ["S"], ships: ["skiff", "lander_ferry", "mote"], clearanceM: "85 m perimeter berths", method: "Exterior work-tug mooring clamps on octagonal faces" }
      ],
      subsystems: [
        { id: "ring", label: "Octagonal Dock Frame", spec: "Heavy 8-segment truss ring with gilded alignment rail" },
        { id: "bay", label: "Drydock Slipway (Class M/L)", spec: "460 m keel-lock bay + rotating overhead crane gantry" },
        { id: "towers", label: "Yard Towers & Wings", spec: "Twin bridge towers + outboard photovoltaic power wings" },
        { id: "piers", label: "Tug Piers (Class S) & Dish", spec: "6 perimeter utility piers, berthed tugs & ventral dish" }
      ]
    },
    {
      id: "outpost", cat: "station", fig: "08",
      name: "Frontier Outpost",
      cls: "Modular Truss Science Hub",
      badge: "Roots · Berths S & Light M",
      scalePct: 62, accent: 0xe6b89c,
      lengthM: 420, massKt: 85, crew: "48 Researchers",
      propulsion: "Bi-Propellant Reboost Pods",
      gravity: "Zero-G Modular Labs",
      lineage: "International Space Station (ISS) / Lunar Gateway",
      desc: "Cross-truss deep-space science hub stationed over Individual root worlds, uniting a Kapton-gold central node, fore/aft axial hermaphroditic ports for Class-S capsules & tugs, and a nadir standoff boom for Class-M light survey cruisers.",
      dockingZones: [
        { zone: "Fore & Aft Axial Airlocks", classes: ["S"], ships: ["lander_ferry", "skiff", "mote"], clearanceM: "60 m axial clear of solar span", method: "Standard hermaphroditic nose/dorsal capture collars" },
        { zone: "Nadir Standoff Survey Port", classes: ["S", "M"], ships: ["ion_cruiser", "vesper", "caravel", "lander_ferry"], clearanceM: "200 m nadir clearance", method: "Ventral radial adapter below solar wing plane" }
      ],
      subsystems: [
        { id: "truss", label: "Integrated Cross-Truss", spec: "Primary brass backbone & perpendicular docking spine" },
        { id: "node", label: "Central Kapton Node", spec: "Spherical 6-port thermal-wrapped berthing junction" },
        { id: "labs", label: "Labs & Axial Ports (Class S)", spec: "Fore & aft pressurized modules with capture collars" },
        { id: "arrays", label: "Solar Arrays & Nadir Port", spec: "4 photovoltaic wings + ventral standoff berth (S/M)" }
      ]
    },

    /* ===================== 11 INTERPLANETARY SPACECRAFT ===================== */
    {
      id: "archon", cat: "ship", fig: "09",
      name: "Archon Ark",
      cls: "Capital Ring-Cathedral Ark",
      badge: "Class XL · 640 m · Capital",
      scalePct: 100, accent: 0x7cc4ff,
      berthClass: "XL",
      dockingProfile: {
        hardpoint: "Twin flank umbilical hangars + ventral capital mooring spine",
        compatibleStations: ["citadel", "hyperjump"],
        fitNote: "Mooring requires Class-XL radial piers (Citadel Bastion) or 1,050 m Hyperjump aperture; transfers crew via onboard Skiff shuttles elsewhere."
      },
      lengthM: 640, massKt: 185, crew: "320 Crew",
      propulsion: "4x Capital Magnetic-Nozzle Fusion",
      gravity: "Dual Canted Centrifuge Rings (0.7g)",
      lineage: "Lighthugger Ark / Ring-Cathedral Flagship",
      desc: "Capital ring-cathedral ark built around a ribbed obsidian spine, armored hex prow, dual canted brass astrolabe gyro-rings encircling a luminous cloister core, twin flank shuttle hangars, and aft observatory spire.",
      subsystems: [
        { id: "keel", label: "Obsidian Keel & Prow", spec: "Armored dorsal spine, hex Whipple prow & bow sensor mast" },
        { id: "rings", label: "Astrolabe Gyro-Rings", spec: "Dual canted brass centrifuge & harmonic flux rings" },
        { id: "core", label: "Cloister Core & Spire", spec: "Luminous central archive chamber & aft observatory spire" },
        { id: "hangars", label: "Flank Hangar Sponsons", spec: "Port/starboard recessed shuttle bays & radiator louvers" },
        { id: "drive", label: "Quad Fusion Drives", spec: "4 capital magnetic nozzles, manifold drums & RCS pods" }
      ]
    },
    {
      id: "bastion", cat: "ship", fig: "10",
      name: "Bastion Monitor",
      cls: "Armored Astrolabe Dreadnought",
      badge: "Class XL · 510 m · Heavy",
      scalePct: 89, accent: 0xf3d49b,
      berthClass: "XL",
      dockingProfile: {
        hardpoint: "Armored ventral transfer lock + heavy flank mooring lugs",
        compatibleStations: ["citadel", "hyperjump"],
        fitNote: "Berths on Citadel Bastion heavy capital piers and transits Hyperjump Relay gates; too massive for Starport wheels or Outpost trusses."
      },
      lengthM: 510, massKt: 162, crew: "210 Crew",
      propulsion: "3x High-Thrust Plasma Bells",
      gravity: "Brachistochrone Thrust Decks",
      lineage: "Expanse Donnager / Armored Orbital Monitor",
      desc: "Heavy armored planetary defense monitor with faceted composite hex-prow, gilded dorsal structural ribs, low recessed command citadel with sensor halo, shielded flank capacitor sponsons, and triple main thrusters.",
      subsystems: [
        { id: "armor", label: "Faceted Armored Hull", spec: "Composite obsidian hull, hex ram-prow & 5 brass ribs" },
        { id: "citadel", label: "Recessed CIC Bridge", spec: "Armored aft command block, slit gallery & sensor halo" },
        { id: "sponsons", label: "Flank Battery Pods", spec: "Twin armored capacitor sponsons with emissive rails" },
        { id: "thermal", label: "Armored Louver Bank", spec: "Flush dorsal/ventral heat-rejection radiators & RCS" },
        { id: "drive", label: "Triple Plasma Array", spec: "3 heavy amber-plume magnetic nozzles & cooling collars" }
      ]
    },
    {
      id: "galleon", cat: "ship", fig: "11",
      name: "Galleon Bulk Hauler",
      cls: "Modular Spaceframe Freighter",
      badge: "Class L · 430 m · Bulk Hauler",
      scalePct: 70, accent: 0x9fd8ff,
      berthClass: "L",
      dockingProfile: {
        hardpoint: "Forward axial nose collar + standardized cargo-drum transfer cradles",
        compatibleStations: ["citadel", "starport", "oneill", "ringyard", "hyperjump"],
        fitNote: "Fits Ringyard's 460 m octagonal drydock slipway, Starport outer piers, Citadel heavy piers, and docks nose-first into O'Neill axial cargo hubs."
      },
      lengthM: 430, massKt: 215, crew: "42 Crew",
      propulsion: "4x Quad Cargo Torch Thrusters",
      gravity: "Thrust Decks + Forward Cupola",
      lineage: "Expanse Canterbury / Nostromo / Truss Freighter",
      desc: "Long-range modular bulk hauler built on twin open spaceframe spines carrying 6 octagonal Kapton-gold and titanium cargo drums in brass cradles, with forward cupola bridge, aft reactor deck, and ventral cooling sails.",
      subsystems: [
        { id: "spine", label: "Twin Spaceframe Spines", spec: "Open double-girder backbone with cross-bracing trusses" },
        { id: "cargo", label: "Cargo Drum Cradles (6)", spec: "6 octagonal Kapton/titanium containers in brass rings" },
        { id: "bridge", label: "Forward Cupola & Aft Deck", spec: "Armored bow command cupola + aft engineering bridge" },
        { id: "radiators", label: "Ventral Cooling Sails", spec: "Twin canted thermal radiator panels aft of cargo rack" },
        { id: "drive", label: "2x2 Quad Torch Block", spec: "4 high-efficiency cargo thrusters with propellant tanks" }
      ]
    },
    {
      id: "astrolabe", cat: "ship", fig: "12",
      name: "Astrolabe Explorer",
      cls: "Deep-Space Harmonic Survey Cruiser",
      badge: "Class L · 320 m · Survey",
      scalePct: 59, accent: 0xa7e8c4,
      berthClass: "L",
      dockingProfile: {
        hardpoint: "Ventral central airlock collar (clear of equatorial ring & outriggers)",
        compatibleStations: ["citadel", "starport", "spire", "ringyard", "hyperjump"],
        fitNote: "Wide outrigger span berths cleanly at Starport outer piers, Observatory Spire ventral booms, Ringyard slipway, and Citadel piers."
      },
      lengthM: 320, massKt: 64, crew: "68 Scientists",
      propulsion: "2x Outrigger Ion-Plasma Nacelles",
      gravity: "Microgravity Survey / Low Thrust",
      lineage: "Scientific Lens Cruiser / Relativistic Survey Vessel",
      desc: "Deep-space harmonic survey cruiser uniting an elongated brass-rimmed lenticular lab hull, luminous crystal optical dome, forward interferometer mast, and twin swept ion-drive outrigger nacelles.",
      subsystems: [
        { id: "lens", label: "Lenticular Lab Hull", spec: "Flattened titanium hull encircled by rotating brass rim" },
        { id: "optic", label: "Optical Crystal Core", spec: "Dorsal sapphire spectrometer dome + forward lidar mast" },
        { id: "spars", label: "Swept Outrigger Spars", spec: "Structural pylons isolating drive flux from sensors" },
        { id: "nacelles", label: "Twin Ion Nacelles", spec: "Outboard plasma engines with luminous field rails" }
      ]
    },
    {
      id: "ion_cruiser", cat: "ship", fig: "13",
      name: "Ion Cruiser (Dawn/Psyche)",
      cls: "Solar-Electric Hall-Ion Cruiser",
      badge: "Class M · 185 m · Hall-Ion",
      scalePct: 51, accent: 0x5ee7ff,
      berthClass: "M",
      dockingProfile: {
        hardpoint: "Forward bus adapter ring (solar wings feather parallel for berthing)",
        compatibleStations: ["starport", "oneill", "spire", "ringyard", "outpost", "hyperjump"],
        fitNote: "Feathers wide photovoltaic wings to berth at Outpost nadir standoff, Observatory Spire ventral collar, O'Neill aft collar, Starport piers, and Ringyard."
      },
      lengthM: 185, massKt: 12, crew: "6 Crew / Autonomous",
      propulsion: "3x Clustered Xenon Hall Thrusters",
      gravity: "Zero-G Continuous Low Thrust",
      lineage: "NASA Dawn / Psyche Solar-Electric Interplanetary Bus",
      desc: "Ultra-high-Isp solar-electric interplanetary cruiser with Kapton-shielded avionics bus, dorsal Ka-band parabolic dish, twin wide-span photovoltaic solar wings on brass spars, xenon tanks, and Hall-effect ion cluster.",
      subsystems: [
        { id: "bus", label: "Octagonal Core Bus", spec: "Thermal-shielded titanium & Kapton electronics hull" },
        { id: "comms", label: "High-Gain Dish & Mast", spec: "Dorsal parabolic telemetry dish & star-tracker suite" },
        { id: "wings", label: "Twin Solar Wings", spec: "Ultra-wide segmented photovoltaic arrays on brass spars" },
        { id: "ion", label: "Xenon Tanks & Hall Drive", spec: "Spherical xenon reservoirs + triple Hall-effect cluster" }
      ]
    },
    {
      id: "lancer", cat: "ship", fig: "14",
      name: "Lancer Frigate",
      cls: "Twin-Keel Escort Frigate",
      badge: "Class M · 215 m · Escort",
      scalePct: 46, accent: 0x7cc4ff,
      berthClass: "M",
      dockingProfile: {
        hardpoint: "Ventral center-hull docking collar between twin needle keels",
        compatibleStations: ["carrier", "citadel", "starport", "ringyard", "hyperjump"],
        fitNote: "Sized for Carrier Ferry outboard escort piers, Citadel escort piers, Starport outer piers, and Ringyard drydock slipways."
      },
      lengthM: 215, massKt: 38, crew: "34 Crew",
      propulsion: "2x High-Impulse Keel Torch Drives",
      gravity: "High-G Torch Transfer",
      lineage: "Homeworld Frigate / Twin-Boom Fast Escort",
      desc: "Sleek twin-keel escort frigate optimized for vis-viva transfer lanes, pairing twin faceted needle hulls with a recessed sapphire bridge visor, mid-ship brass gyro-collar, outboard radiator vanes, and twin keel drives.",
      subsystems: [
        { id: "keels", label: "Twin Needle Keels", spec: "Parallel armored catamaran booms with conical sensor prows" },
        { id: "bridge", label: "Central Hull & Visor", spec: "Low-profile armored core with flush sapphire bridge canopy" },
        { id: "collar", label: "Brass Gyro-Collar", spec: "Mid-ship structural torque ring & dorsal conduit stripe" },
        { id: "drive", label: "Twin Keel Drives & Vanes", spec: "Dual gimbaled torch bells + outboard heat-sink vanes" }
      ]
    },
    {
      id: "vesper", cat: "ship", fig: "15",
      name: "Vesper Corvette",
      cls: "Harmonic Ring-Drive Patrol Cutter",
      badge: "Class M · 145 m · Patrol",
      scalePct: 39, accent: 0xf3d49b,
      berthClass: "M",
      dockingProfile: {
        hardpoint: "Ventral hull airlock forward of stern harmonic ring",
        compatibleStations: ["carrier", "citadel", "starport", "oneill", "spire", "ringyard", "outpost", "hyperjump"],
        fitNote: "Compact 145 m footprint docks cleanly at Carrier outboard piers, Outpost nadir boom, Spire collar, Starport piers, and Ringyard."
      },
      lengthM: 145, massKt: 19, crew: "16 Crew",
      propulsion: "1x Vector Torch + Harmonic Ring",
      gravity: "Thrust Decks",
      lineage: "Fast Orbital Picket / Ring-Drive Cutter",
      desc: "Agile Hill-sphere patrol corvette with gilded Kapton-faceted arrowhead hull, flush cockpit canopy, swept crescent radiator wings with glowing leading edges, and dual-hoop harmonic stern drive ring.",
      subsystems: [
        { id: "hull", label: "Faceted Arrowhead Hull", spec: "Gilded foil-clad streamlined wedge & dorsal stabilizer fin" },
        { id: "canopy", label: "Flush Flight Canopy", spec: "Armored sapphire bridge visor & forward sensor nose" },
        { id: "wings", label: "Swept Crescent Wings", spec: "Angled thermal-dissipation winglets with conductor edges" },
        { id: "ring", label: "Harmonic Drive Ring", spec: "Dual brass/accent magnetic focus hoops around main bell" }
      ]
    },
    {
      id: "caravel", cat: "ship", fig: "16",
      name: "Caravel Clipper",
      cls: "Mid-Bulk Interplanetary Clipper",
      badge: "Class M · 160 m · Fast Cargo",
      scalePct: 33, accent: 0xd8b46e,
      berthClass: "M",
      dockingProfile: {
        hardpoint: "Ventral pressurized cargo transfer hatch & dorsal rail hook",
        compatibleStations: ["carrier", "citadel", "starport", "oneill", "ringyard", "outpost", "hyperjump"],
        fitNote: "Purpose-built packet freighter fitting Starport axial & outer piers, O'Neill forward hub, Carrier outboard piers, and Outpost nadir port."
      },
      lengthM: 160, massKt: 29, crew: "18 Crew",
      propulsion: "2x Pod Thrusters + Amber Fusion Core",
      gravity: "Pressurized Cargo Hold",
      lineage: "Fast Pressurized Clipper / Interplanetary Packet",
      desc: "Streamlined pressurized packet freighter carrying logical axioms across Hohmann arcs, with curved armored hold, forward lantern bridge, gilded dorsal spine, twin thermal sails, and amber aft plasma core.",
      subsystems: [
        { id: "hold", label: "Pressurized Cargo Hull", spec: "Curved armored cargo shell with dorsal brass rail" },
        { id: "bridge", label: "Forward Lantern Bridge", spec: "Illuminated bow command gallery & ventral airlock" },
        { id: "sails", label: "Twin Dorsal Sails", spec: "Canted solar/thermal collector panels above engine pods" },
        { id: "drive", label: "Pod Drives & Amber Core", spec: "Outboard engine nacelles + central magnetic plasma sphere" }
      ]
    },
    {
      id: "lander_ferry", cat: "ship", fig: "17",
      name: "Lander Ferry (Orion)",
      cls: "Crew & Cargo Transfer Capsule",
      badge: "Class S · 36 m · Crew",
      scalePct: 30, accent: 0x9fd8ff,
      berthClass: "S",
      dockingProfile: {
        hardpoint: "Forward axial hermaphroditic nose docking collar",
        compatibleStations: ["carrier", "hyperjump", "citadel", "starport", "oneill", "spire", "ringyard", "outpost"],
        fitNote: "Universal Class-S crew ferry: fits inside Carrier through-deck bay, Outpost axial ports, Starport/O'Neill polar hubs, and every station collar."
      },
      lengthM: 36, massKt: 4.2, crew: "6 Astronauts",
      propulsion: "1x Gimbaled OMS Bell + 4x RCS",
      gravity: "Zero-G / Ballistic Entry",
      lineage: "NASA Orion / Artemis ESM Crew Vehicle",
      desc: "Conical crew and cargo transfer capsule with forward docking ring and heat-shield collar, cylindrical service module packed with propellant tanks and RCS quads, cruciform X-wing solar arrays, and single OMS engine.",
      subsystems: [
        { id: "capsule", label: "Conical Crew Capsule", spec: "Pressurized reentry module, docking collar & windows" },
        { id: "sm", label: "Service Module", spec: "Cylindrical propellant/avionics bay + 4 RCS quad pods" },
        { id: "arrays", label: "X-Wing Solar Blades (4)", spec: "Cruciform hinged photovoltaic arrays on brass yokes" },
        { id: "oms", label: "Orbital Maneuver Bell", spec: "Single gimbaled main engine + thermal radiator band" }
      ]
    },
    {
      id: "skiff", cat: "ship", fig: "18",
      name: "Skiff Utility Tug",
      cls: "Orbital Dockyard Tug & Shuttle",
      badge: "Class S · 28 m · Tug/Shuttle",
      scalePct: 23, accent: 0xa7e8c4,
      berthClass: "S",
      dockingProfile: {
        hardpoint: "Dorsal universal berthing collar + twin forward magnetic grapples",
        compatibleStations: ["carrier", "hyperjump", "citadel", "starport", "oneill", "spire", "ringyard", "outpost"],
        fitNote: "Universal Class-S dockyard tender: berths inside Carrier through-deck, Ringyard tug piers, Outpost airlocks, and Archon flank hangars."
      },
      lengthM: 28, massKt: 3.1, crew: "2 Operators",
      propulsion: "1x High-Torque Bell + 4x RCS",
      gravity: "Zero-G Work Pod",
      lineage: "2001 EVA Pod / Orbital Work Tug",
      desc: "Compact orbital utility tug ferrying crews and shifting cargo between stations, built with a brass-caged octagonal chassis, panoramic work cockpit, twin Kapton propellant spheres, and magnetic grapple prongs.",
      subsystems: [
        { id: "chassis", label: "Caged Utility Chassis", spec: "Chamfered octagonal frame with tubular brass roll-cage" },
        { id: "cockpit", label: "Panoramic Work Pod", spec: "Wide glass observation bubble & forward work lights" },
        { id: "tanks", label: "Kapton Propellant Spheres", spec: "Twin outboard foil-wrapped spherical fuel/oxidizer tanks" },
        { id: "grapple", label: "Magnetic Grapple Arms", spec: "Articulated forward manipulator booms & clamp jaws" }
      ]
    },
    {
      id: "mote", cat: "ship", fig: "19",
      name: "Mote Messenger Dart",
      cls: "High-Impulse Courier Dart",
      badge: "Class S · 24 m · Courier",
      scalePct: 16, accent: 0xffa852,
      berthClass: "S",
      dockingProfile: {
        hardpoint: "Ventral flush courier hatch + tri-fin magnetic arresting skids",
        compatibleStations: ["carrier", "hyperjump", "citadel", "starport", "oneill", "spire", "ringyard", "outpost"],
        fitNote: "Smallest Class-S dispatch hull: lands inside Carrier through-deck bays, Citadel/Spire dispatch slots, and Outpost courier locks."
      },
      lengthM: 24, massKt: 1.4, crew: "1 Pilot / Drone",
      propulsion: "1x High-Impulse Axial Ion Torch",
      gravity: "High-Acceleration Sprint",
      lineage: "Relativistic Dispatch Dart / Expanse Racing Pinnace",
      desc: "Razor-faceted hexagonal needle-hull courier dart with recessed sapphire avionics canopy, forward laser-comms needle, three 120-degree radial radiator-stabilizer fins, and streaking amber ion wake.",
      subsystems: [
        { id: "needle", label: "Faceted Needle Hull", spec: "Hexagonal aerodynamic-profile sprint fuselage & laser mast" },
        { id: "visor", label: "Avionics Canopy", spec: "Flush sapphire cockpit blister & star-tracker ports" },
        { id: "trifin", label: "120-Deg Tri-Fins (3)", spec: "Three swept radiator-stabilizer blades with glowing tips" },
        { id: "drive", label: "Axial Sprint Engine", spec: "High-thrust single bell + long streaking ion wake" }
      ]
    },

    /* ===================== 8 ORBITAL SATELLITES & OBSERVATORIES ===================== */
    {
      id: "telescope", cat: "satellite", fig: "20",
      name: "Webb-Class Telescope",
      cls: "L2 Cryogenic Infrared Observatory",
      badge: "L2 Halo · 3:2 Res",
      scalePct: 95, accent: 0x9fd8ff,
      lengthM: 21, massKt: 0.0065, crew: "Uncrewed",
      propulsion: "Hydrazine Halo Station-Keeping",
      gravity: "Zero-G L2 Halo",
      lineage: "NASA/ESA James Webb Space Telescope (JWST)",
      desc: "Segmented golden hexagonal beryllium primary mirror with 3-strut secondary mirror tripod, aft cryogenic instrument bus, and multi-layer tensioned silver kite sunshield keeping optics at 40 K.",
      subsystems: [
        { id: "mirror", label: "Hex Primary Mirror", spec: "Gold-coated beryllium mirror array + dark backplane rim" },
        { id: "tripod", label: "Secondary Mirror Tripod", spec: "3-boom folding optical spider & secondary housing" },
        { id: "shield", label: "Kite Sunshield Layers", spec: "Multi-layer silver-Kapton tensioned thermal membranes" },
        { id: "bus", label: "Aft Bus & Solar Flap", spec: "Spacecraft avionics vault, comms dish & momentum flap" }
      ]
    },
    {
      id: "roman", cat: "satellite", fig: "21",
      name: "Roman Wide-Field Telescope",
      cls: "Wide-Field Infrared Surveyor",
      badge: "L2 Halo · 3:2 Res",
      scalePct: 86, accent: 0x7cc4ff,
      lengthM: 13, massKt: 0.0042, crew: "Uncrewed",
      propulsion: "Monopropellant Reaction Wheels",
      gravity: "Zero-G L2 Halo",
      lineage: "NASA Nancy Grace Roman Space Telescope",
      desc: "Wide-field infrared observatory with ribbed cylindrical optical barrel, beveled aperture hood and primary mirror, aft hexagonal spacecraft bus, high-gain dish, and angled flat-panel solar sunshield.",
      subsystems: [
        { id: "barrel", label: "Optical Telescope Barrel", spec: "Ribbed titanium tube, beveled hood & primary aperture" },
        { id: "bus", label: "Hexagonal Service Bus", spec: "Aft avionics/propulsion drum & Ka-band telemetry dish" },
        { id: "shield", label: "Solar Aperture Sunshield", spec: "Wide angled photovoltaic & thermal-blocking wing" }
      ]
    },
    {
      id: "helios", cat: "satellite", fig: "22",
      name: "Helios / Parker Probe",
      cls: "Periapsis Solar Corona Probe",
      badge: "Periapsis · 3:2 Res",
      scalePct: 80, accent: 0xffd27a,
      lengthM: 4.5, massKt: 0.0007, crew: "Uncrewed",
      propulsion: "Hydrazine Trajectory Trim",
      gravity: "Deep Gravity-Well Dive",
      lineage: "NASA Parker Solar Probe / Helios",
      desc: "Deep gravitational-well corona probe protected by a hexagonal carbon-composite thermal shield on truss standoffs, with Kapton-gold hexagonal bus, retractable swept solar wings, and FIELDS electric-field booms.",
      subsystems: [
        { id: "tps", label: "Carbon Thermal Shield", spec: "Hexagonal carbon-carbon heat shield + truss standoffs" },
        { id: "bus", label: "Umbra Avionics Bus", spec: "Kapton-gold hexagonal core tucked in shield shadow" },
        { id: "arrays", label: "Retractable Solar Wings", spec: "Actively cooled swept photovoltaic panels + radiator" },
        { id: "fields", label: "FIELDS & Mag Booms", spec: "4 electric-field whip probes + aft magnetometer mast" }
      ]
    },
    {
      id: "kepler_craft", cat: "satellite", fig: "23",
      name: "Kepler Photometer",
      cls: "Transit Photometry Surveyor",
      badge: "MEO · 3:2 Res",
      scalePct: 76, accent: 0xa7e8c4,
      lengthM: 4.7, massKt: 0.0011, crew: "Uncrewed",
      propulsion: "Reaction Wheels + RCS",
      gravity: "Zero-G Precision Pointing",
      lineage: "NASA Kepler / ESA Euclid Photometer",
      desc: "Precision transit photometer pairing a tapered Schmidt optical barrel and angled brass sunshade hood with a hexagonal spacecraft bus and wide angled solar-array wing.",
      subsystems: [
        { id: "barrel", label: "Schmidt Optical Barrel", spec: "Tapered dark baffle cylinder & angled brass sun-hood" },
        { id: "bus", label: "Photometer Bus", spec: "Hexagonal CCD focal-plane cryostat & reaction wheels" },
        { id: "wing", label: "Solar Wing & Dish", spec: "Wide 4-panel solar array + aft high-gain comms dish" }
      ]
    },
    {
      id: "cassini", cat: "satellite", fig: "24",
      name: "Cassini-Huygens Orbiter",
      cls: "Outer-System Nuclear Orbiter",
      badge: "MEO · 3:2 Res",
      scalePct: 88, accent: 0xffb86b,
      lengthM: 6.7, massKt: 0.0057, crew: "Uncrewed",
      propulsion: "Dual Bi-Propellant Main Engines",
      gravity: "Zero-G Planetary Tour",
      lineage: "NASA/ESA Cassini-Huygens Flagship",
      desc: "Flagship outer-system orbiter featuring a tall Kapton-wrapped bus, wide parabolic high-gain dish with tripod feed, side-mounted conical Huygens descent probe, triple RTG nuclear booms, and long magnetometer mast.",
      subsystems: [
        { id: "bus", label: "12-Sided Kapton Bus", spec: "Tall gold-foil body + twin aft bi-propellant nozzles" },
        { id: "dish", label: "High-Gain Dish Assembly", spec: "Wide white-titanium parabola with 3-strut feed horn" },
        { id: "huygens", label: "Huygens Entry Probe", spec: "Conical brass-shielded atmospheric lander on side mount" },
        { id: "booms", label: "RTGs & Mag Boom", spec: "3 finned nuclear RTG canisters + long magnetometer truss" }
      ]
    },
    {
      id: "relay", cat: "satellite", fig: "25",
      name: "Voyager Comm Relay",
      cls: "Deep-Space Telemetry Relay",
      badge: "MEO/GSO · 3:2 Res",
      scalePct: 84, accent: 0x7cc4ff,
      lengthM: 13.0, massKt: 0.0008, crew: "Uncrewed",
      propulsion: "Hydrazine Attitude Thrusters",
      gravity: "Zero-G Relay Orbit",
      lineage: "NASA Voyager / Deep-Space Optical Relay",
      desc: "Long-range deep-space communications relay combining a wide white-titanium parabolic dish with tripod subreflector, Kapton instrument bus, twin solar wings, articulated optics boom, and lattice magnetometer mast.",
      subsystems: [
        { id: "dish", label: "Parabolic High-Gain Dish", spec: "Large deep-space reflector + 3-strut feed subreflector" },
        { id: "bus", label: "Decagonal Foil Bus", spec: "10-bay Kapton-gold electronics & transponder ring" },
        { id: "wings", label: "Twin Solar Wings", spec: "Dual gridded photovoltaic collector arrays" },
        { id: "booms", label: "Mag & Scan Booms", spec: "Long aft lattice magnetometer boom + optics scan arm" }
      ]
    },
    {
      id: "probe", cat: "satellite", fig: "26",
      name: "Juno Tri-Blade Probe",
      cls: "Spin-Stabilized Polar Orbiter",
      badge: "LPO Polar · 1:1 Lock",
      scalePct: 92, accent: 0xffe09a,
      lengthM: 20.0, massKt: 0.0036, crew: "Uncrewed",
      propulsion: "Spin-Stabilized Main Engine",
      gravity: "2 RPM Spin-Stabilized",
      lineage: "NASA Juno Polar Magnetospheric Orbiter",
      desc: "Spin-stabilized polar orbiter with radiation-vaulted octagonal Kapton hub, central dorsal high-gain dish cap, and three wide 120-degree hinged pinwheel solar blades carrying a magnetometer tip boom.",
      subsystems: [
        { id: "hub", label: "Armored Radiation Hub", spec: "Octagonal Kapton-gold vault + dorsal high-gain dish cap" },
        { id: "blades", label: "Tri-Blade Solar Pinwheel", spec: "3 symmetrical 120-deg hinged photovoltaic wings" },
        { id: "mag", label: "Magnetometer Tip Suite", spec: "Extended fluxgate sensor boom & polar strobe beacon" }
      ]
    },
    {
      id: "beacon", cat: "satellite", fig: "27",
      name: "Nav Beacon Buoy",
      cls: "Roche-Corridor Transponder Buoy",
      badge: "LPO · 1:1 Lock",
      scalePct: 55, accent: 0xf3d49b,
      lengthM: 6.2, massKt: 0.0005, crew: "Uncrewed",
      propulsion: "Cold-Gas Attitude Micro-Jets",
      gravity: "Gravity-Gradient Stabilized",
      lineage: "Orbital Navigation Transponder / Geodesic Buoy",
      desc: "Compact obsidian-brass octahedral transponder buoy marking Roche-safe orbital corridors, equipped with a Kapton power-cell lower cone, equatorial harmonic ring on radial struts, dipole whips, and polar strobe.",
      subsystems: [
        { id: "spire", label: "Octahedral Spire & Base", spec: "Faceted obsidian upper mast + Kapton gold power cone" },
        { id: "ring", label: "Harmonic Transponder Ring", spec: "Equatorial luminous ring braced by 4 radial brass struts" },
        { id: "antennas", label: "Dipole Whips & Strobe", spec: "4 telemetry dipole masts + polar optical navigation beacon" }
      ]
    }
  ];

  const FLEET_BY_ID = {};
  FLEET_SPECS.forEach(function (s) { FLEET_BY_ID[s.id] = s; });

  const api = {
    SECTIONS: FLEET_SECTIONS,
    SPECS: FLEET_SPECS,
    BY_ID: FLEET_BY_ID
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CursusFleetSpecs = api;
  }
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
