import { Link, useSearchParams } from "react-router-dom";
import { useCompare } from "../context/CompareContext";
import { useI18n } from "../context/I18nContext";
import useFetch from "../hooks/useFetch";
import { getPlanetsByIds } from "../services/planetsService";
import { METRICS, parseIds } from "../utils/compare";
import RadarChart, { COMPARE_COLORS } from "../components/RadarChart";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";

export default function Compare() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isSelected, toggle } = useCompare();

  const idsText = searchParams.get("ids") || "";
  const ids = parseIds(idsText);

  const { data, loading, error, reload } = useFetch(
    () => getPlanetsByIds(ids),
    [idsText],
  );

  function handleRemove(planetId) {
    const rest = ids.filter((id) => id !== planetId);
    setSearchParams(rest.length ? { ids: rest.join(",") } : {});
    if (isSelected(planetId)) toggle(planetId);
  }

  if (ids.length === 0) {
    return (
      <div>
        <h1>{t("compare.title")}</h1>
        <p className="empty">{t("compare.none")}</p>
        <Link to="/planets" className="btn">
          {t("compare.openCatalog")}
        </Link>
      </div>
    );
  }

  if (error) return <ErrorMessage message={error} onRetry={reload} />;
  if (loading && !data) return <Loader />;

  // keep the same order as in the URL
  const planets = ids
    .map((id) => data.find((p) => p.id === id))
    .filter(Boolean);

  if (planets.length < 2) {
    return (
      <div>
        <h1>{t("compare.title")}</h1>
        <p className="empty">{t("compare.atLeastTwo")}</p>
        <Link to="/planets" className="btn">
          {t("compare.openCatalog")}
        </Link>
      </div>
    );
  }

  const textRows = [
    { label: t("planet.type"), get: (p) => t(`type.${p.type}`) },
    { label: t("planet.atmosphere"), get: (p) => t(`atmosphere.${p.atmosphere}`) },
    {
      label: t("planet.habitable"),
      get: (p) => (p.habitable ? t("common.yes") : t("common.no")),
    },
  ];

  return (
    <div>
      <h1>{t("compare.title")}</h1>

      <div className="grid grid-two">
        <div className="card">
          <RadarChart planets={planets} />
          <ul className="legend">
            {planets.map((planet, index) => (
              <li key={planet.id}>
                <span
                  className="legend-dot"
                  style={{ background: COMPARE_COLORS[index] }}
                />
                {planet.name}
              </li>
            ))}
          </ul>
          <small>{t("compare.axisNote")}</small>
        </div>

        <div className="card table-wrap">
          <table className="compare-table">
            <thead>
              <tr>
                <th />
                {planets.map((planet, index) => (
                  <th
                    key={planet.id}
                    style={{ borderBottomColor: COMPARE_COLORS[index] }}
                  >
                    <Link to={`/planets/${planet.id}`}>{planet.name}</Link>
                    <button
                      className="link-button"
                      onClick={() => handleRemove(planet.id)}
                      aria-label={t("compare.remove", { name: planet.name })}
                    >
                      ✕
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {textRows.map((row) => (
                <tr key={row.label}>
                  <th>{row.label}</th>
                  {planets.map((p) => (
                    <td key={p.id}>{row.get(p)}</td>
                  ))}
                </tr>
              ))}

              {METRICS.map((metric) => {
                const max = Math.max(...planets.map((p) => p[metric.key]));
                const unit = metric.unitKey ? t(metric.unitKey) : metric.unit;
                return (
                  <tr key={metric.key}>
                    <th>{t(metric.labelKey)}</th>
                    {planets.map((p) => (
                      <td
                        key={p.id}
                        className={p[metric.key] === max ? "cell-max" : ""}
                      >
                        {p[metric.key]} {unit}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <small>{t("compare.maxNote")}</small>
        </div>
      </div>
    </div>
  );
}
