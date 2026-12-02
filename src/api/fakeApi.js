import { API_CONFIG, CATALOG_URL } from "./settings.js";
import { AppError } from "../utils/errors.js";

/**
 * Fake API of the primary entity: Planets (120 records in public/api/planets.json)
 *
 * Planet {
 *   id: number,
 *   name: string,                 "Kepler-12 b"
 *   starName: string,
 *   type: "Terrestrial" | "Super-Earth" | "Neptune-like" | "Gas giant",
 *   distanceLy: number,           distance from Earth, light years
 *   temperatureK: number,
 *   radiusEarth: number,
 *   massEarth: number,
 *   orbitalPeriodDays: number,
 *   discoveryYear: number,
 *   discoveryMethod: "Transit" | "Radial Velocity" | "Direct Imaging" | "Microlensing",
 *   atmosphere: "None" | "Thin" | "Nitrogen-Oxygen" | "CO2" | "Hydrogen-Helium",
 *   moons: number,
 *   habitable: boolean
 * }
 *
 * Every function here is like an endpoint: it returns a Promise, waits a random time
 * and can fail with a random error. The list endpoint gets its parameters as a query
 * string (like in a URL): "q=kepler&type=Gas giant&sortBy=distanceLy&page=2&pageSize=12".
 */

// Simulates a request to a server: delay + random error
function fakeRequest(operation) {
  return new Promise((resolve, reject) => {
    const delay =
      Math.floor(Math.random() * (API_CONFIG.maxDelay - API_CONFIG.minDelay + 1)) +
      API_CONFIG.minDelay;

    setTimeout(() => {
      if (Math.random() < API_CONFIG.errorChance) {
        reject(new AppError("error.loadFailed"));
        return;
      }
      try {
        resolve(operation());
      } catch (error) {
        reject(error);
      }
    }, delay);
  });
}

// The catalog is a real HTTP request. It is loaded once and kept in memory.
// The service worker caches the answer (network-first), so it also works offline.
let catalogPromise = null;

function loadCatalog() {
  if (!catalogPromise) {
    catalogPromise = fetch(CATALOG_URL)
      .then((response) => {
        if (!response.ok) throw new Error("Bad response");
        return response.json();
      })
      .catch(() => {
        catalogPromise = null; // try again next time
        throw new AppError("error.loadFailed");
      });
  }
  return catalogPromise;
}

const SORT_FIELDS = ["name", "distanceLy", "radiusEarth", "discoveryYear"];

/** GET /planets?q=&type=&method=&atmosphere=&habitable=&maxDistance=&minYear=&sortBy=&order=&page=&pageSize= */
export async function getPlanetsList(query = "") {
  const catalog = await loadCatalog();

  return fakeRequest(() => {
    const params = new URLSearchParams(query);
    const q = (params.get("q") || "").toLowerCase();
    const type = params.get("type") || "";
    const method = params.get("method") || "";
    const atmosphere = params.get("atmosphere") || "";
    const habitable = params.get("habitable") || "";
    const maxDistance = params.get("maxDistance") || "";
    const minYear = params.get("minYear") || "";
    const sortBy = params.get("sortBy") || "name";
    const order = params.get("order") || "asc";
    const pageSize = Math.max(1, Number(params.get("pageSize")) || 12);

    let result = catalog.filter((p) => {
      if (q && !`${p.name} ${p.starName}`.toLowerCase().includes(q)) return false;
      if (type && p.type !== type) return false;
      if (method && p.discoveryMethod !== method) return false;
      if (atmosphere && p.atmosphere !== atmosphere) return false;
      if (habitable === "true" && !p.habitable) return false;
      if (maxDistance && p.distanceLy > Number(maxDistance)) return false;
      if (minYear && p.discoveryYear < Number(minYear)) return false;
      return true;
    });

    const field = SORT_FIELDS.includes(sortBy) ? sortBy : "name";
    const dir = order === "desc" ? -1 : 1;
    result = [...result].sort((a, b) =>
      typeof a[field] === "string"
        ? a[field].localeCompare(b[field]) * dir
        : (a[field] - b[field]) * dir,
    );

    const total = result.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(Math.max(1, Number(params.get("page")) || 1), totalPages);
    const items = result.slice((page - 1) * pageSize, page * pageSize);

    return { items, total, page, pageSize, totalPages };
  });
}

/** GET /planets/:id */
export async function getPlanet(id) {
  const catalog = await loadCatalog();
  return fakeRequest(() => {
    const planet = catalog.find((p) => p.id === Number(id));
    if (!planet) throw new AppError("error.planetNotFound", { id });
    return planet;
  });
}

/** GET /planets?ids=1,2,3 — for favorites and comparison */
export async function getPlanetsByIds(ids) {
  const catalog = await loadCatalog();
  return fakeRequest(() => catalog.filter((p) => ids.includes(p.id)));
}

/** GET /planets/options — short list for the select in the expedition form */
export async function getPlanetOptions() {
  const catalog = await loadCatalog();
  return fakeRequest(() =>
    catalog.map((p) => ({ id: p.id, name: p.name, distanceLy: p.distanceLy })),
  );
}

/** GET /planets/stats — numbers for the dashboard */
export async function getPlanetStats() {
  const catalog = await loadCatalog();
  return fakeRequest(() => {
    const byType = {};
    catalog.forEach((p) => {
      byType[p.type] = (byType[p.type] || 0) + 1;
    });
    return {
      total: catalog.length,
      habitable: catalog.filter((p) => p.habitable).length,
      byType,
    };
  });
}

/**
 * GET /planets/map — small version of every planet for the star map.
 * The planets have no real coordinates, so the direction is taken from the name of the star:
 * the same star always gives the same angle.
 */
export async function getMapPoints() {
  const catalog = await loadCatalog();
  return fakeRequest(() =>
    catalog.map((p) => {
      let hash = 0;
      for (const char of p.starName) hash = (hash * 31 + char.charCodeAt(0)) % 3600;
      return {
        id: p.id,
        name: p.name,
        type: p.type,
        distanceLy: p.distanceLy,
        temperatureK: p.temperatureK,
        radiusEarth: p.radiusEarth,
        habitable: p.habitable,
        angle: (hash / 3600) * Math.PI * 2,
      };
    }),
  );
}
