import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../context/I18nContext";
import useShips from "../hooks/useShips";
import ShipForm from "../components/ShipForm";
import ShipPanel from "../components/ShipPanel";
import Alert from "../components/Alert";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";

export default function Ships() {
  const { user } = useAuth();
  const { t } = useI18n();
  const { ships, loading, error, reload, create, update, remove, refuel } =
    useShips(user.uid);

  // formState: null (form is closed), {} (new ship) or a ship to edit
  const [formState, setFormState] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [busyId, setBusyId] = useState(null);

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
    if (result.ok) setFormState(null);
  }

  async function handleAction(id, action) {
    setBusyId(id);
    showResult(await action(id));
    setBusyId(null);
  }

  function handleDelete(ship) {
    if (window.confirm(t("ships.confirmDelete", { name: ship.name }))) {
      handleAction(ship.id, remove);
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1>{t("ships.title")}</h1>
        {!formState && (
          <button className="btn" onClick={() => setFormState({})}>
            {t("ships.new")}
          </button>
        )}
      </div>
      <p className="muted-text">
        {t("ships.intro")} <Link to="/expeditions">{t("nav.expeditions")}</Link>
      </p>

      <Alert
        type={feedback?.type}
        message={feedback?.message}
        onClose={() => setFeedback(null)}
      />

      {formState && (
        <ShipForm
          key={formState.id || "new"}
          initial={formState}
          onSubmit={handleSave}
          onCancel={() => setFormState(null)}
        />
      )}

      {error && <ErrorMessage message={error} onRetry={reload} />}
      {loading && ships.length === 0 && <Loader text={t("ships.loading")} />}
      {!loading && !error && ships.length === 0 && (
        <p className="empty">{t("ships.none")}</p>
      )}

      <ShipPanel
        ships={ships}
        busyId={busyId}
        onRefuel={(id) => handleAction(id, refuel)}
        onEdit={setFormState}
        onDelete={handleDelete}
      />
    </div>
  );
}
