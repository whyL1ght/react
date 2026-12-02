import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { readJson, writeJson } from "./storage";

const isGuest = (ownerId) => ownerId === "guest";
const guestKey = "favorites:guest";
const favoriteRef = (ownerId, planetId) =>
  doc(db, "users", ownerId, "favorites", String(planetId));

export async function getFavorites(ownerId) {
  if (isGuest(ownerId)) return readJson(guestKey, []);

  const snap = await getDocs(collection(db, "users", ownerId, "favorites"));
  return snap.docs.map((d) => Number(d.id));
}

export async function addFavorite(ownerId, planetId) {
  if (isGuest(ownerId)) {
    const list = readJson(guestKey, []);
    if (!list.includes(planetId)) writeJson(guestKey, [...list, planetId]);
    return readJson(guestKey, []);
  }

  await setDoc(favoriteRef(ownerId, planetId), {
    planetId,
    createdAt: new Date().toISOString(),
  });
  return getFavorites(ownerId);
}

export async function removeFavorite(ownerId, planetId) {
  if (isGuest(ownerId)) {
    writeJson(
      guestKey,
      readJson(guestKey, []).filter((id) => id !== planetId),
    );
    return readJson(guestKey, []);
  }

  await deleteDoc(favoriteRef(ownerId, planetId));
  return getFavorites(ownerId);
}
