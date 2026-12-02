import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { validateShip } from "../utils/validation";
import { AppError, toAppError } from "../utils/errors";
import { getCached, invalidatePrefix } from "./cache";

const shipsCol = (userId) => collection(db, "users", userId, "ships");
export const shipRef = (userId, shipId) =>
  doc(db, "users", userId, "ships", String(shipId));

async function getPlannedExpeditions(userId, shipId) {
  const q = query(
    collection(db, "users", userId, "expeditions"),
    where("shipId", "==", shipId),
    where("status", "==", "planned"),
  );
  return getDocs(q);
}

function checkShipData(data) {
  const errors = validateShip(data);
  const firstError = Object.values(errors)[0];
  if (firstError) throw toAppError(firstError);
}

export function getShips(userId) {
  return getCached(`ships:${userId}`, () => fetchShips(userId));
}

async function fetchShips(userId) {
  const snap = await getDocs(shipsCol(userId));
  return snap.docs.map((d) => d.data()).sort((a, b) => a.id - b.id);
}

export async function getShip(userId, shipId) {
  const snap = await getDoc(shipRef(userId, shipId));
  return snap.exists() ? snap.data() : null;
}

export async function createShip(userId, data) {
  checkShipData(data);
  const ship = {
    id: Date.now(),
    name: data.name.trim(),
    speed: Number(data.speed),
    maxCrew: Number(data.maxCrew),
    reliability: Number(data.reliability) / 100,
    fuel: 100,
    status: "ready",
  };
  await setDoc(shipRef(userId, ship.id), ship);
  invalidatePrefix(`ships:${userId}`);
  return ship;
}

export async function updateShip(userId, shipId, data) {
  checkShipData(data);
  const ship = await getShip(userId, shipId);
  if (!ship) throw new AppError("error.shipNotFound");

  const changes = {
    name: data.name.trim(),
    speed: Number(data.speed),
    maxCrew: Number(data.maxCrew),
    reliability: Number(data.reliability) / 100,
  };

  const planned = await getPlannedExpeditions(userId, shipId);
  const tooBig = planned.docs.find((d) => d.data().crew > changes.maxCrew);
  if (tooBig) {
    throw new AppError("error.crewTooBig", {
      name: tooBig.data().name,
      crew: tooBig.data().crew,
    });
  }

  const batch = writeBatch(db);
  batch.update(shipRef(userId, shipId), changes);
  planned.docs.forEach((d) => batch.update(d.ref, { shipName: changes.name }));
  await batch.commit();
  // the name of the ship is also saved inside planned expeditions
  invalidatePrefix(`ships:${userId}`);
  invalidatePrefix(`expeditions:${userId}`);

  return { ...ship, ...changes };
}

export async function deleteShip(userId, shipId) {
  const ship = await getShip(userId, shipId);
  if (!ship) throw new AppError("error.shipNotFound");

  const planned = await getPlannedExpeditions(userId, shipId);
  if (!planned.empty) {
    throw new AppError("error.shipInUse", {
      name: ship.name,
      count: planned.size,
    });
  }

  await deleteDoc(shipRef(userId, shipId));
  invalidatePrefix(`ships:${userId}`);
  return true;
}

export async function serviceShip(userId, shipId) {
  const ship = await getShip(userId, shipId);
  if (!ship) throw new AppError("error.shipNotFound");
  await updateDoc(shipRef(userId, shipId), { fuel: 100, status: "ready" });
  invalidatePrefix(`ships:${userId}`);
  return { ...ship, fuel: 100, status: "ready" };
}
