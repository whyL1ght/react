import { useCallback } from "react";
import useFetch from "./useFetch";
import {
  getExpeditions,
  createExpedition,
  updateExpedition,
  deleteExpedition,
  launchExpedition,
} from "../services/expeditionsService";
import { getShips } from "../services/shipsService";
import { errorMessage } from "../utils/errors";

// Business logic of expeditions: loading + all actions.
// Every action returns { ok, message, data }. The message is a translation key,
// the page shows it with t(message).
export default function useExpeditions(userId, status) {
  const { data, loading, error, reload } = useFetch(
    () => Promise.all([getExpeditions(userId, status), getShips(userId)]),
    [userId, status],
  );

  const run = useCallback(
    async (action, successMessage) => {
      try {
        const result = await action();
        reload();
        return { ok: true, message: successMessage(result), data: result };
      } catch (err) {
        return { ok: false, message: errorMessage(err) };
      }
    },
    [reload],
  );

  const create = (values) =>
    run(
      () => createExpedition(userId, values),
      () => "exp.created",
    );
  const update = (id, values) =>
    run(
      () => updateExpedition(userId, id, values),
      () => "exp.updated",
    );
  const remove = (id) =>
    run(
      () => deleteExpedition(userId, id),
      () => "exp.deleted",
    );
  const launch = (id) =>
    run(
      () => launchExpedition(userId, id),
      (e) => [
        e.status === "completed" ? "exp.launchSuccess" : "exp.launchFail",
        { ship: e.shipName, planet: e.planetName },
      ],
    );

  return {
    expeditions: data ? data[0] : [],
    ships: data ? data[1] : [],
    loading,
    error,
    reload,
    create,
    update,
    remove,
    launch,
  };
}
