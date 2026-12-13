/* Cursus Fleet Unified Modular Entrypoint
   Wires specs.js, materials.js, parts.js, ships.js, stations.js, and satellites.js
   into a single consistent factory shared by pages/cosmos.html and pages/ships.html. */
(function (root) {
  "use strict";

  function create(THREE, opts) {
    const o = opts || {};
    const specs = root.CursusFleetSpecs;
    const M = root.CursusFleetMaterials.createMaterials(THREE, o);
    const P = root.CursusFleetParts.createParts(THREE, M, o);
    const ships = root.CursusFleetShips.createShipBuilders(THREE, M, P);
    const stations = root.CursusFleetStations.createStationBuilders(THREE, M, P, ships.shipModel);
    const satellites = root.CursusFleetSatellites.createSatelliteBuilders(THREE, M, P);

    return {
      SPECS: specs ? specs.SPECS : [],
      SECTIONS: specs ? specs.SECTIONS : [],
      BY_ID: specs ? specs.BY_ID : {},
      materials: M,
      parts: P,
      stationKindForNode: stations.stationKindForNode,
      stationModel: stations.stationModel,
      hyperjumpGateModel: stations.hyperjumpGateModel,
      carrierFerryModel: stations.carrierFerryModel,
      shipModel: ships.shipModel,
      satelliteModel: satellites.satelliteModel
    };
  }

  const api = { create: create };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CursusFleet = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
