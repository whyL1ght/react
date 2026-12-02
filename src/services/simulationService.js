// Business logic of the mission simulation.
// Pure functions: no database and no React, so it is easy to test and explain.
// Events contain translation keys (not texts), so the saved log can be shown in any language.

const STAGES = ["Departure", "Cruise", "Approach"];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function calculateFuel(planet) {
  return Math.ceil(10 + planet.distanceLy / 10);
}

// chance of success depends on ship reliability, distance and planet temperature
export function calculateChance(ship, planet) {
  let chance = ship.reliability - planet.distanceLy / 3000;
  if (planet.temperatureK > 1000) chance -= 0.15;
  return Math.min(0.95, Math.max(0.05, chance));
}

/**
 * What happens if this ship flies to this planet (used by the flight planner on the star map).
 * Pure function, uses the same formulas as the real launch, so the planner never lies.
 * Returns { fuel, chance (0..1), years, canFly, reason }, reason: "" | "damaged" | "noFuel"
 */
export function evaluateFlight(ship, planet) {
  const fuel = calculateFuel(planet);
  let reason = "";
  if (ship.status !== "ready") reason = "damaged";
  else if (ship.fuel < fuel) reason = "noFuel";

  return {
    fuel,
    chance: calculateChance(ship, planet),
    years: Math.round((planet.distanceLy / ship.speed) * 10) / 10,
    canFly: reason === "",
    reason,
  };
}

// The longest distance (light years) the ship can fly with its fuel.
// From the fuel formula: fuel = 10 + distance / 10, so distance = (fuel - 10) * 10
export function maxRange(ship) {
  return ship.status === "ready" ? Math.max(0, (ship.fuel - 10) * 10) : 0;
}

// possible events for every stage; some of them depend on real ship and planet data
function buildEventKeys(ship, planet, crew) {
  const keys = {
    Departure: {
      ok: ["ev.dep.ok1", "ev.dep.ok2"],
      warning: ["ev.dep.warn1"],
      critical: ["ev.dep.crit1"],
    },
    Cruise: {
      ok: ["ev.cruise.ok1", "ev.cruise.ok2"],
      warning: ["ev.cruise.warn1", "ev.cruise.warn2"],
      critical: ["ev.cruise.crit1", "ev.cruise.crit2"],
    },
    Approach: {
      ok: ["ev.app.ok1"],
      warning: ["ev.app.warn1"],
      critical: ["ev.app.crit1"],
    },
  };

  if (ship.reliability < 0.85) keys.Cruise.warning.push("ev.cruise.warnEngine");
  if (crew > ship.maxCrew * 0.8) keys.Cruise.warning.push("ev.cruise.warnLife");
  if (planet.distanceLy > 400) keys.Approach.warning.push("ev.app.warnDelay");
  if (planet.temperatureK > 1000) keys.Approach.warning.push("ev.app.warnHeat");
  return keys;
}

/**
 * Simulates a mission and returns:
 * { success, chance (%), durationYears, events: [{ stage, type, key, params }] }
 * type: 'ok' | 'warning' | 'critical'. After a critical event the mission stops.
 */
export function simulateMission({ ship, planet, crew }) {
  const chance = calculateChance(ship, planet);
  const success = Math.random() < chance;
  const keys = buildEventKeys(ship, planet, crew);
  const params = { ship: ship.name, planet: planet.name, speed: ship.speed };

  const failIndex = success ? -1 : Math.floor(Math.random() * STAGES.length);
  const warningProbability = 1 - chance + 0.15;

  const events = [];
  for (let i = 0; i < STAGES.length; i++) {
    const stage = STAGES[i];
    let type = Math.random() < warningProbability ? "warning" : "ok";
    if (i === failIndex) type = "critical";

    events.push({ stage, type, key: pick(keys[stage][type]), params });
    if (type === "critical") break;
  }

  if (success) {
    events.push({ stage: "Arrival", type: "ok", key: "ev.arrival", params });
  }

  return {
    success,
    chance: Math.round(chance * 100),
    durationYears: Math.round((planet.distanceLy / ship.speed) * 10) / 10,
    events,
  };
}
