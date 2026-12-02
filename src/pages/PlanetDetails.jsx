import { lazy, Suspense } from "react";
import { Link, useParams } from "react-router-dom";
import { useI18n } from "../context/I18nContext";
import useFetch from "../hooks/useFetch";
import { getPlanetById } from "../services/planetsService";
import FavoriteButton from "../components/FavoriteButton";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";

// three.js is big, so the 3D viewer is loaded only on this page
const PlanetViewer3D = lazy(() => import("../components/PlanetViewer3D"));

export default function PlanetDetails() {
  const { id } = useParams();
  const { t } = useI18n();
  const {
    data: planet,
    loading,
    error,
  } = useFetch(() => getPlanetById(id), [id]);

  if (loading) return <Loader text={t("planet.loadingOne")} />;
  if (error) {
    return (
      <div>
        <ErrorMessage message={error} />
        <Link to="/planets" className="btn">
          {t("planet.backButton")}
        </Link>
      </div>
    );
  }

  const rows = [
    [t("planet.star"), planet.starName],
    [t("planet.type"), t(`type.${planet.type}`)],
    [t("planet.distance"), `${planet.distanceLy} ${t("unit.ly")}`],
    [t("planet.temperature"), `${planet.temperatureK} K`],
    [t("planet.radius"), `${planet.radiusEarth} R⊕`],
    [t("planet.mass"), `${planet.massEarth} M⊕`],
    [t("planet.orbit"), `${planet.orbitalPeriodDays} ${t("unit.days")}`],
    [t("planet.atmosphere"), t(`atmosphere.${planet.atmosphere}`)],
    [t("planet.moons"), planet.moons],
    [
      t("planet.discovered"),
      `${planet.discoveryYear} (${t(`method.${planet.discoveryMethod}`)})`,
    ],
    [t("planet.habitable"), planet.habitable ? t("common.yes") : t("common.no")],
  ];

  const description = `${t("planet.description", {
    name: planet.name,
    star: planet.starName,
    type: t(`type.${planet.type}`),
  })} ${planet.habitable ? t("planet.descHabitable") : t("planet.descNot")}`;

  return (
    <div className="page-narrow">
      <Link to="/planets">{t("planet.back")}</Link>
      <div className="card-top">
        <h1 style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span
            className={`orb orb-${planet.type.split(" ")[0]}`}
            style={{ width: 34, height: 34 }}
          />
          {planet.name}
        </h1>
        <FavoriteButton planetId={planet.id} />
      </div>
      <p>{description}</p>

      <Suspense fallback={<Loader text={t("viewer.loading")} />}>
        <PlanetViewer3D planet={planet} />
      </Suspense>

      <table className="details-table">
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <th>{label}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <Link to={`/expeditions?planetId=${planet.id}`} className="btn">
        {t("planet.plan")}
      </Link>
    </div>
  );
}
