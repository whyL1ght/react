import { useI18n } from "../context/I18nContext";

// List of ships: every ship has buttons for refuel, edit and delete
export default function ShipPanel({ ships, busyId, onRefuel, onEdit, onDelete }) {
  const { t } = useI18n();

  return (
    <div className="ships">
      {ships.map((ship) => (
        <div key={ship.id} className="card ship">
          <div className="card-top">
            <h3>{ship.name}</h3>
            <span
              className={`tag ${ship.status === "ready" ? "tag-green" : "tag-failed"}`}
            >
              {t(`shipStatus.${ship.status}`)}
            </span>
          </div>

          <div className="fuel" aria-label={t("ship.fuel", { fuel: ship.fuel })}>
            <div className="fuel-fill" style={{ width: `${ship.fuel}%` }} />
          </div>
          <p>{t("ship.fuel", { fuel: ship.fuel })}</p>

          <ul className="card-info">
            <li>{t("ship.speed", { speed: ship.speed })}</li>
            <li>{t("ship.maxCrew", { count: ship.maxCrew })}</li>
            <li>
              {t("ship.reliability", { value: Math.round(ship.reliability * 100) })}
            </li>
          </ul>

          <div className="form-actions">
            <button
              className="btn btn-small"
              disabled={
                busyId === ship.id ||
                (ship.fuel === 100 && ship.status === "ready")
              }
              onClick={() => onRefuel(ship.id)}
            >
              {t("ship.refuel")}
            </button>
            <button
              className="btn btn-small btn-outline"
              onClick={() => onEdit(ship)}
            >
              {t("common.edit")}
            </button>
            <button
              className="btn btn-small btn-danger"
              disabled={busyId === ship.id}
              onClick={() => onDelete(ship)}
            >
              {t("common.delete")}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
