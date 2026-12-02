import { useState } from "react";
import { useI18n } from "../context/I18nContext";
import { validateShip } from "../utils/validation";

// Form for creating and editing a ship. initial is an empty object or an existing ship
export default function ShipForm({ initial, onSubmit, onCancel }) {
  const { t } = useI18n();
  const [values, setValues] = useState({
    name: initial.name || "",
    speed: initial.speed || 20,
    maxCrew: initial.maxCrew || 5,
    reliability: initial.reliability ? Math.round(initial.reliability * 100) : 85,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    setValues({ ...values, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateShip(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    await onSubmit(values);
    setSubmitting(false);
  }

  return (
    <form className="form card" onSubmit={handleSubmit} noValidate>
      <h3>{initial.id ? t("shipForm.titleEdit") : t("shipForm.titleNew")}</h3>

      <label>
        {t("shipForm.name")}
        <input
          name="name"
          value={values.name}
          onChange={handleChange}
          aria-invalid={!!errors.name}
        />
        {errors.name && <span className="field-error">{t(errors.name)}</span>}
      </label>

      <label>
        {t("shipForm.speed")}
        <input
          name="speed"
          type="number"
          min="1"
          max="100"
          value={values.speed}
          onChange={handleChange}
        />
        {errors.speed && <span className="field-error">{t(errors.speed)}</span>}
      </label>

      <label>
        {t("shipForm.maxCrew")}
        <input
          name="maxCrew"
          type="number"
          min="1"
          max="20"
          value={values.maxCrew}
          onChange={handleChange}
        />
        {errors.maxCrew && (
          <span className="field-error">{t(errors.maxCrew)}</span>
        )}
      </label>

      <label>
        {t("shipForm.reliability")}
        <input
          name="reliability"
          type="number"
          min="50"
          max="99"
          value={values.reliability}
          onChange={handleChange}
        />
        <small>{t("shipForm.reliabilityHint")}</small>
        {errors.reliability && (
          <span className="field-error">{t(errors.reliability)}</span>
        )}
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
