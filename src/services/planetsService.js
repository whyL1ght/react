import {
  getPlanetsList,
  getPlanet,
  getPlanetsByIds as requestPlanetsByIds,
  getPlanetOptions as requestPlanetOptions,
  getPlanetStats as requestPlanetStats,
  getMapPoints as requestMapPoints,
} from "../api/fakeApi";
import { getCached } from "./cache";

// Planets are read-only, so this service only adds caching to the fake API:
// the same request inside one minute is not sent again.

// {q: "kepler", page: 1} -> "page=1&q=kepler". Empty values are skipped and the order is always
// the same, so the same search always gives the same cache key.
function toQueryString(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      search.set(key, value);
    }
  });
  search.sort();
  return search.toString();
}

export function getPlanets(params = {}) {
  const query = toQueryString(params);
  return getCached(`planets:${query}`, () => getPlanetsList(query));
}

export function getPlanetById(id) {
  return getCached(`planet:${id}`, () => getPlanet(id));
}

export function getPlanetsByIds(ids) {
  return getCached(`planets-by-ids:${[...ids].sort().join(",")}`, () =>
    requestPlanetsByIds(ids),
  );
}

export function getPlanetOptions() {
  return getCached("planet-options", requestPlanetOptions);
}

export function getPlanetStats() {
  return getCached("planet-stats", requestPlanetStats);
}

export function getMapPoints() {
  return getCached("planet-map", requestMapPoints);
}

// values of the filters (they stay in English, because they are used in the URL and in the API)
export const PLANET_TYPES = [
  "Terrestrial",
  "Super-Earth",
  "Neptune-like",
  "Gas giant",
];
export const DISCOVERY_METHODS = [
  "Transit",
  "Radial Velocity",
  "Direct Imaging",
  "Microlensing",
];
export const ATMOSPHERES = [
  "None",
  "Thin",
  "Nitrogen-Oxygen",
  "CO2",
  "Hydrogen-Helium",
];
