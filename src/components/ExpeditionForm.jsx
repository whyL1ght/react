import { useState } from "react";
import { useI18n } from "../context/I18nContext";
import { validateExpedition } from "../utils/validation";

// Form for creating and editing an expedition
export default function ExpeditionForm({
  planets,
  ships,
  initial,
  onSubmit,
  onCancel,
}) {
  const { t } = useI18n();
  const [values, setValues] = useState({
    name: initial.name || "",
    planetId: initial.planetId ? String(initial.planetId) : "",
    shipId: initial.shipId ? String(initial.shipId) : "",
    crew: initial.crew || 1,
    notes: initial.notes || "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    setValues({ ...values, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateExpedition(values, ships);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    await onSubmit(values);
    setSubmitting(false);
  }

  return (
    <form className="form card" onSubmit={handleSubmit} noValidate>
      <h3>{initial.id ? t("expForm.titleEdit") : t("expForm.titleNew")}</h3>

      <label>
        {t("expForm.name")}
        <input name="name" value={values.name} onChange={handleChange} />
        {errors.name && <span className="field-error">{t(errors.name)}</span>}
      </label>

      <label>
        {t("expForm.planet")}
        <select
          name="planetId"
          value={values.planetId}
          onChange={handleChange}
        >
          <option value="">{t("expForm.choosePlanet")}</option>
          {planets.map((p) => (
            <option key={p.id} value={p.id}>
              {t("expForm.planetOption", { name: p.name, distance: p.distanceLy })}
            </option>
          ))}
        </select>
        {errors.planetId && (
          <span className="field-error">{t(errors.planetId)}</span>
        )}
      </label>

      <label>
        {t("expForm.ship")}
        <select name="shipId" value={values.shipId} onChange={handleChange}>
          <option value="">{t("expForm.chooseShip")}</option>
          {ships.map((s) => (
            <option key={s.id} value={s.id}>
              {t("expForm.shipOption", { name: s.name, max: s.maxCrew })}
            </option>
          ))}
        </select>
        {errors.shipId && (
          <span className="field-error">{t(errors.shipId)}</span>
        )}
      </label>

      <label>
        {t("expForm.crew")}
        <input
          name="crew"
          type="number"
          min="1"
          value={values.crew}
          onChange={handleChange}
        />
        {errors.crew && <span className="field-error">{t(errors.crew)}</span>}
      </label>

      <label>
        {t("expForm.notes")}
        <textarea
          name="notes"
          rows="2"
          value={values.notes}
          onChange={handleChange}
        />
      </label>

      <div className="form-actions">
        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? t("common.saving") : t("common.save")}
        </button>
        <button className="btn btn-outline" type="button" onClick={onCancel}>
          {t("common.cancel")}
        </button>
      </div>
    </form>
  );
}
