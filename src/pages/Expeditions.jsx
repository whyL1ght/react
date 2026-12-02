import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../context/I18nContext";
import useExpeditions from "../hooks/useExpeditions";
import useFetch from "../hooks/useFetch";
import { getPlanetOptions } from "../services/planetsService";
import ExpeditionForm from "../components/ExpeditionForm";
import MissionSimulation from "../components/MissionSimulation";
import Alert from "../components/Alert";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";

const STATUSES = ["planned", "completed", "failed"];

export default function Expeditions() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") || "";
  const presetPlanetId = searchParams.get("planetId") || "";
  const presetShipId = searchParams.get("shipId") || ""; // comes from the flight planner

  const {
    expeditions,
    ships,
    loading,
    error,
    reload,
    create,
    update,
    remove,
    launch,
  } = useExpeditions(user.uid, status);
  const { data: planets } = useFetch(getPlanetOptions, []);

  // formState: null (form is closed) or an object (empty = new expedition)
  const [formState, setFormState] = useState(
    presetPlanetId ? { planetId: presetPlanetId, shipId: presetShipId } : null,
  );
  const [feedback, setFeedback] = useState(null);
  const [busyId, setBusyId] = useState(null);
  // simulation window: { expedition, instant, result }
  const [simulation, setSimulation] = useState(null);

  function showResult(result) {
    setFeedback({
      type: result.ok ? "success" : "error",
      message: result.message,
    });
  }

  async function handleSave(values) {
    const result = formState.id
      ? await update(formState.id, values)
      : await create(values);
    showResult(result);
    if (result.ok) closeForm();
  }

  function closeForm() {
    setFormState(null);
    if (presetPlanetId) {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.delete("planetId");
        next.delete("shipId");
        return next;
      });
    }
  }

  async function handleAction(id, action) {
    setBusyId(id);
    showResult(await action(id));
    setBusyId(null);
  }

  async function handleLaunch(id) {
    setBusyId(id);
    const result = await launch(id);
    setBusyId(null);
    if (result.ok) {
      // the result message is shown after the simulation is closed
      setSimulation({ expedition: result.data, instant: false, result });
    } else {
      showResult(result);
    }
  }

  function closeSimulation() {
    if (simulation.result) showResult(simulation.result);
    setSimulation(null);
  }

  function handleDelete(expedition) {
    if (window.confirm(t("exp.confirmDelete", { name: expedition.name }))) {
      handleAction(expedition.id, remove);
    }
  }

  function handleStatusChange(value) {
    setSearchParams(value ? { status: value } : {});
  }

  return (
    <div>
      <div className="page-head">
        <h1>{t("exp.title")}</h1>
        {!formState && (
          <button className="btn" onClick={() => setFormState({})}>
            {t("exp.new")}
          </button>
        )}
      </div>

      <Alert
        type={feedback?.type}
        message={feedback?.message}
        onClose={() => setFeedback(null)}
      />

      <p className="muted-text">
        {t("exp.shipsInfo", { count: ships.length })}{" "}
        <Link to="/ships">{t("nav.ships")}</Link>
      </p>
      {!loading && ships.length === 0 && (
        <p className="empty">
          {t("exp.needShip")} <Link to="/ships">{t("exp.addShip")}</Link>
        </p>
      )}

      {formState && planets && ships.length > 0 && (
        <ExpeditionForm
          key={formState.id || "new"}
          planets={planets}
          ships={ships}
          initial={formState}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      <div className="page-head">
        <h2>{t("exp.missions")}</h2>
        <select
          value={status}
          onChange={(e) => handleStatusChange(e.target.value)}
          aria-label={t("exp.filterAria")}
        >
          <option value="">{t("exp.allStatuses")}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`status.${s}`)}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorMessage message={error} onRetry={reload} />}
      {loading && expeditions.length === 0 && (
        <Loader text={t("exp.loading")} />
      )}
      {!loading && !error && expeditions.length === 0 && (
        <p className="empty">{t("exp.none")}</p>
      )}

      <div className="grid">
        {expeditions.map((e) => (
          <div key={e.id} className="card">
            <h3>{e.name}</h3>
            <span className={`tag tag-${e.status}`}>{t(`status.${e.status}`)}</span>
            <ul className="card-info">
              <li>{t("exp.planet", { name: e.planetName })}</li>
              <li>{t("exp.ship", { name: e.shipName })}</li>
              <li>{t("exp.crew", { count: e.crew })}</li>
              {e.notes && <li>{t("exp.notes", { text: e.notes })}</li>}
            </ul>
            {e.result && (
              <p className="result-box">
                {t("exp.result", {
                  fuel: e.result.fuelUsed,
                  years: e.result.durationYears,
                })}
              </p>
            )}
            {e.status === "planned" && (
              <div className="form-actions">
                <button
                  className="btn btn-small"
                  disabled={busyId === e.id}
                  onClick={() => handleLaunch(e.id)}
                >
                  {busyId === e.id ? t("exp.working") : t("exp.launch")}
                </button>
                <button
                  className="btn btn-small btn-outline"
                  onClick={() => setFormState(e)}
                >
                  {t("common.edit")}
                </button>
                <button
                  className="btn btn-small btn-danger"
                  onClick={() => handleDelete(e)}
                >
                  {t("common.delete")}
                </button>
              </div>
            )}
            {e.status !== "planned" && (
              <div className="form-actions">
                {e.result?.events && (
                  <button
                    className="btn btn-small btn-outline"
                    onClick={() => setSimulation({ expedition: e, instant: true })}
                  >
                    {t("exp.log")}
                  </button>
                )}
                <button
                  className="btn btn-small btn-danger"
                  onClick={() => handleDelete(e)}
                >
                  {t("common.delete")}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {simulation && (
        <MissionSimulation
          expedition={simulation.expedition}
          instant={simulation.instant}
          onClose={closeSimulation}
        />
      )}
    </div>
  );
}
