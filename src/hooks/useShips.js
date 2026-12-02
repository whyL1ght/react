import { useCallback } from "react";
import useFetch from "./useFetch";
import {
  getShips,
  createShip,
  updateShip,
  deleteShip,
  serviceShip,
} from "../services/shipsService";
import { errorMessage } from "../utils/errors";

// Business logic of ships: loading + actions.
// Every action returns { ok, message }, the message is a translation key.
export default function useShips(userId) {
  const { data, loading, error, reload } = useFetch(
    () => getShips(userId),
    [userId],
  );

  const run = useCallback(
    async (action, successMessage) => {
      try {
        const result = await action();
        reload();
        return { ok: true, message: successMessage(result) };
      } catch (err) {
        return { ok: false, message: errorMessage(err) };
      }
    },
    [reload],
  );

  const create = (values) =>
    run(
      () => createShip(userId, values),
      (s) => ["ships.added", { name: s.name }],
    );
  const update = (id, values) =>
    run(
      () => updateShip(userId, id, values),
      (s) => ["ships.updated", { name: s.name }],
    );
  const remove = (id) =>
    run(
      () => deleteShip(userId, id),
      () => "ships.deleted",
    );
  const refuel = (id) =>
    run(
      () => serviceShip(userId, id),
      (s) => ["ships.refueled", { name: s.name }],
    );

  return {
    ships: data || [],
    loading,
    error,
    reload,
    create,
    update,
    remove,
    refuel,
  };
}
