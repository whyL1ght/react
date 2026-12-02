import { wait } from "./storage";
import { AppError } from "../utils/errors";

function createRandom(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STAR_PREFIXES = [
  "Kepler",
  "Gliese",
  "TRAPPIST",
  "HD",
  "Wolf",
  "Luyten",
  "Tau Ceti",
  "Ross",
  "Teegarden",
  "LHS",
];
const LETTERS = ["b", "c", "d", "e", "f"];
const METHODS = [
  "Transit",
  "Radial Velocity",
  "Direct Imaging",
  "Microlensing",
];

function generatePlanets(count) {
  const rand = createRandom(2024);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const between = (a, b) => a + rand() * (b - a);
  const list = [];

  for (let i = 1; i <= count; i++) {
    const roll = rand();
    let type, radius, atmosphere;
    if (roll < 0.3) {
      type = "Terrestrial";
      radius = between(0.5, 1.5);
      atmosphere = pick(["None", "Thin", "Nitrogen-Oxygen", "CO2"]);
    } else if (roll < 0.55) {
      type = "Super-Earth";
      radius = between(1.6, 2.4);
      atmosphere = pick(["None", "Thin", "Nitrogen-Oxygen", "CO2"]);
    } else if (roll < 0.8) {
      type = "Neptune-like";
      radius = between(2.5, 6);
      atmosphere = "Hydrogen-Helium";
    } else {
      type = "Gas giant";
      radius = between(6, 14);
      atmosphere = "Hydrogen-Helium";
    }

    const rocky = type === "Terrestrial" || type === "Super-Earth";
    const temperature =
      rocky && rand() < 0.35 ? between(235, 315) : between(80, 1800);
    const habitable =
      rocky &&
      temperature >= 230 &&
      temperature <= 320 &&
      atmosphere !== "None";

    const star = `${pick(STAR_PREFIXES)}-${Math.floor(between(10, 999))}`;
    const name = `${star} ${pick(LETTERS)}`;

    list.push({
      id: i,
      name,
      starName: star,
      type,
      distanceLy: Math.round(between(4, 800) * 10) / 10,
      temperatureK: Math.round(temperature),
      radiusEarth: Math.round(radius * 100) / 100,
      massEarth: Math.round(radius ** 2.5 * 100) / 100,
      orbitalPeriodDays: Math.round(between(1, 700) * 10) / 10,
      discoveryYear: Math.floor(between(1995, 2025)),
      discoveryMethod: pick(METHODS),
      atmosphere,
      moons:
        type === "Gas giant"
          ? Math.floor(between(2, 9))
          : Math.floor(between(0, 3)),
      habitable,
      description: `${name} is a ${type.toLowerCase()} orbiting the star ${star}. ${
        habitable
          ? "Conditions here could be suitable for life."
          : "It is not considered habitable."
      }`,
    });
  }
  return list;
}

const PLANETS = generatePlanets(120);

const SORT_FIELDS = ["name", "distanceLy", "radiusEarth", "discoveryYear"];

export async function getPlanets(params = {}) {
  await wait();

  const {
    q = "",
    type = "",
    method = "",
    atmosphere = "",
    habitable = "",
    maxDistance = "",
    minYear = "",
    sortBy = "name",
    order = "asc",
    page = 1,
    pageSize = 12,
  } = params;

  let result = PLANETS.filter((p) => {
    if (q && !`${p.name} ${p.starName}`.toLowerCase().includes(q.toLowerCase()))
      return false;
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
  result = [...result].sort((a, b) => {
    if (typeof a[field] === "string")
      return a[field].localeCompare(b[field]) * dir;
    return (a[field] - b[field]) * dir;
  });

  const size = Math.max(1, Number(pageSize) || 12);
  const total = result.length;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const items = result.slice((current - 1) * size, current * size);

  return { items, total, page: current, pageSize: size, totalPages };
}

export async function getPlanetById(id) {
  await wait();
  const planet = PLANETS.find((p) => p.id === Number(id));
  if (!planet) {
    throw new AppError("error.planetNotFound", { id });
  }
  return planet;
}

export async function getPlanetsByIds(ids) {
  await wait();
  return PLANETS.filter((p) => ids.includes(p.id));
}

export async function getPlanetOptions() {
  await wait(150, 300);
  return PLANETS.map((p) => ({
    id: p.id,
    name: p.name,
    distanceLy: p.distanceLy,
  }));
}

export async function getPlanetStats() {
  await wait();
  const byType = {};
  PLANETS.forEach((p) => {
    byType[p.type] = (byType[p.type] || 0) + 1;
  });
  return {
    total: PLANETS.length,
    habitable: PLANETS.filter((p) => p.habitable).length,
    byType,
  };
}

// Small version of every planet for the star map.
// The planets have no real coordinates, so the direction is taken from the name of the star:
// the same star always gives the same angle.
export async function getMapPoints() {
  await wait();
  return PLANETS.map((p) => {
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
  });
}

export const PLANET_TYPES = [
  "Terrestrial",
  "Super-Earth",
  "Neptune-like",
  "Gas giant",
];
export const DISCOVERY_METHODS = METHODS;
export const ATMOSPHERES = [
  "None",
  "Thin",
  "Nitrogen-Oxygen",
  "CO2",
  "Hydrogen-Helium",
];
