import { useEffect } from "react";
import useEventPlayback from "../hooks/useEventPlayback";
import { useI18n } from "../context/I18nContext";

const ICONS = { ok: "✔", warning: "⚠", critical: "✖" };

// Window with the mission log. A fresh launch is played event by event,
// a saved mission (instant) shows the whole log at once.
export default function MissionSimulation({ expedition, instant, onClose }) {
  const { t } = useI18n();
  const { result } = expedition;
  const events = result.events;
  const { count, done, skip } = useEventPlayback(events.length, 1200, instant);

  // close with Escape
  useEffect(() => {
    function handleKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const failed = expedition.status === "failed";
  // the rocket moves while events appear; after a failure it stops where it broke
  const progress = failed
    ? (count / (events.length + 1)) * 100
    : (count / events.length) * 100;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sim-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="sim-title">{expedition.name}</h2>
        <p className="muted-text">
          {t("sim.subtitle", {
            ship: expedition.shipName,
            planet: expedition.planetName,
            chance: result.chance ?? "?",
          })}
        </p>

        <div className="route">
          <span>🌍</span>
          <div className="route-track">
            <span className="route-rocket" style={{ left: `${progress}%` }}>
              🚀
            </span>
          </div>
          <span>🪐</span>
        </div>

        <ol className="sim-log" aria-live="polite">
          {events.slice(0, count).map((event, index) => (
            <li key={index} className={`sim-event sim-${event.type}`}>
              <span className="sim-icon">{ICONS[event.type]}</span>
              <div>
                <strong>{t(`sim.stage.${event.stage}`)}</strong>
                <div>{event.key ? t(event.key, event.params) : event.text}</div>
              </div>
            </li>
          ))}
        </ol>

        {done ? (
          <div className={`sim-result ${failed ? "sim-result-fail" : "sim-result-ok"}`}>
            <strong>{failed ? t("sim.failed") : t("sim.completed")}</strong>
            <div>
              {t("exp.result", {
                fuel: result.fuelUsed,
                years: result.durationYears,
              })}
            </div>
          </div>
        ) : (
          <p className="muted-text">{t("sim.progress")}</p>
        )}

        <div className="form-actions">
          {!done && (
            <button className="btn btn-outline" onClick={skip}>
              {t("common.skip")}
            </button>
          )}
          <button className="btn" onClick={onClose}>
            {t("common.close")}
          </button>
        </div>
      </div>
    </div>
  );
}
