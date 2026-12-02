import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import { AppError } from "../utils/errors";
import { getCached, invalidatePrefix } from "./cache";
import { getPlanetById } from "./planetsService";
import { getShip, shipRef } from "./shipsService";
import { calculateFuel, simulateMission } from "./simulationService";

const expeditionsCol = (userId) =>
  collection(db, "users", userId, "expeditions");
const expeditionRef = (userId, id) =>
  doc(db, "users", userId, "expeditions", id);

function checkData(data, ship) {
  if (!data.name || data.name.trim().length < 3)
    throw new AppError("v.nameShort");
  if (!data.planetId) throw new AppError("v.choosePlanet");
  if (!ship) throw new AppError("v.chooseShip");
  const crew = Number(data.crew);
  if (!crew || crew < 1) throw new AppError("v.crewMin");
  if (crew > ship.maxCrew)
    throw new AppError("v.crewMax", { name: ship.name, max: ship.maxCrew });
}

async function loadExpedition(userId, id) {
  const snap = await getDoc(expeditionRef(userId, id));
  if (!snap.exists()) throw new AppError("error.expeditionNotFound");
  return { id: snap.id, ...snap.data() };
}

// the list is cached for a minute; every change below removes it from the cache
export function getExpeditions(userId, status = "") {
  return getCached(`expeditions:${userId}:${status}`, () =>
    fetchExpeditions(userId, status),
  );
}

async function fetchExpeditions(userId, status) {
  const q = status
    ? query(expeditionsCol(userId), where("status", "==", status))
    : expeditionsCol(userId);
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createExpedition(userId, data) {
  const ship = await getShip(userId, Number(data.shipId));
  checkData(data, ship);
  const planet = await getPlanetById(data.planetId);

  const expedition = {
    name: data.name.trim(),
    planetId: planet.id,
    planetName: planet.name,
    shipId: ship.id,
    shipName: ship.name,
    crew: Number(data.crew),
    notes: data.notes || "",
    status: "planned",
    result: null,
    createdAt: new Date().toISOString(),
  };
  const docRef = await addDoc(expeditionsCol(userId), expedition);
  invalidatePrefix(`expeditions:${userId}`);
  return { id: docRef.id, ...expedition };
}

export async function updateExpedition(userId, id, data) {
  const old = await loadExpedition(userId, id);
  if (old.status !== "planned")
    throw new AppError("error.onlyPlannedEdit");

  const ship = await getShip(userId, Number(data.shipId));
  checkData(data, ship);
  const planet = await getPlanetById(data.planetId);

  const changes = {
    name: data.name.trim(),
    planetId: planet.id,
    planetName: planet.name,
    shipId: ship.id,
    shipName: ship.name,
    crew: Number(data.crew),
    notes: data.notes || "",
  };
  await updateDoc(expeditionRef(userId, id), changes);
  invalidatePrefix(`expeditions:${userId}`);
  return { ...old, ...changes };
}

export async function deleteExpedition(userId, id) {
  await loadExpedition(userId, id);
  await deleteDoc(expeditionRef(userId, id));
  invalidatePrefix(`expeditions:${userId}`);
  return true;
}

export async function launchExpedition(userId, id) {
  const expedition = await loadExpedition(userId, id);
  if (expedition.status !== "planned")
    throw new AppError("error.alreadyLaunched");

  const planet = await getPlanetById(expedition.planetId);
  const ship = await getShip(userId, expedition.shipId);
  if (!ship) throw new AppError("error.shipNotFound");
  if (ship.status !== "ready")
    throw new AppError("error.shipDamaged", { name: ship.name });

  const fuelUsed = calculateFuel(planet);
  if (ship.fuel < fuelUsed) {
    throw new AppError("error.noFuel", {
      need: fuelUsed,
      name: ship.name,
      have: ship.fuel,
    });
  }

  // the simulation returns the outcome and the event log of the flight
  const mission = simulateMission({ ship, planet, crew: expedition.crew });
  const success = mission.success;

  const result = {
    fuelUsed,
    durationYears: mission.durationYears,
    chance: mission.chance,
    events: mission.events,
  };
  const status = success ? "completed" : "failed";

  const batch = writeBatch(db);
  batch.update(expeditionRef(userId, id), { status, result });
  batch.update(shipRef(userId, ship.id), {
    fuel: ship.fuel - fuelUsed,
    status: success ? "ready" : "damaged",
  });
  await batch.commit();

  // the expedition and the ship were changed
  invalidatePrefix(`expeditions:${userId}`);
  invalidatePrefix(`ships:${userId}`);
  return { ...expedition, status, result };
}
