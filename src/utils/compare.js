// Metrics that we compare, used both by the table and by the radar chart.
// labelKey is a translation key, unit is a translation key too (or empty)
export const METRICS = [
  { key: "radiusEarth", labelKey: "metric.radius", unit: "R⊕" },
  { key: "massEarth", labelKey: "metric.mass", unit: "M⊕" },
  { key: "temperatureK", labelKey: "metric.temperature", unit: "K" },
  { key: "distanceLy", labelKey: "metric.distance", unitKey: "unit.ly" },
  { key: "orbitalPeriodDays", labelKey: "metric.orbit", unitKey: "unit.days" },
  { key: "moons", labelKey: "metric.moons", unit: "" },
];

export const MAX_COMPARE = 3;

// Value from 0 to 1: how big the value is compared with the biggest one in the group
export function normalize(planets, key, value) {
  const max = Math.max(...planets.map((p) => p[key]));
  return max > 0 ? value / max : 0;
}

// Reads "?ids=1,2,3" from the URL: only numbers, no duplicates, at most 3
export function parseIds(text) {
  const ids = (text || "")
    .split(",")
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0);
  return [...new Set(ids)].slice(0, MAX_COMPARE);
}
