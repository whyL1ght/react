import { Link } from "react-router-dom";
import { useI18n } from "../context/I18nContext";
import FavoriteButton from "./FavoriteButton";
import CompareButton from "./CompareButton";

export default function PlanetCard({ planet }) {
  const { t } = useI18n();

  return (
    <div className="card planet-card">
      <div className="card-top">
        <h3>
          <span className={`orb orb-${planet.type.split(" ")[0]}`} />
          <Link to={`/planets/${planet.id}`}>{planet.name}</Link>
        </h3>
        <FavoriteButton planetId={planet.id} />
      </div>
      <span className="tag">{t(`type.${planet.type}`)}</span>
      {planet.habitable && (
        <span className="tag tag-green">{t("planet.habitable")}</span>
      )}
      <ul className="card-info">
        <li>
          {t("planet.distance")}: {planet.distanceLy} {t("unit.ly")}
        </li>
        <li>
          {t("planet.temperature")}: {planet.temperatureK} K
        </li>
        <li>
          {t("planet.radius")}: {planet.radiusEarth} R⊕
        </li>
        <li>
          {t("planet.discovered")}: {planet.discoveryYear}
        </li>
      </ul>
      <CompareButton planetId={planet.id} />
    </div>
  );
}
