import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useFavorites } from "../context/FavoritesContext";
import { useI18n } from "../context/I18nContext";
import useFetch from "../hooks/useFetch";
import { getPlanetsByIds } from "../services/planetsService";
import { getExpeditions } from "../services/expeditionsService";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";

export default function Profile() {
  const { user } = useAuth();
  const { ids, toggleFavorite } = useFavorites();
  const { t, locale } = useI18n();
  const idsKey = ids.join(",");

  const { data, loading, error, reload } = useFetch(
    () => Promise.all([getPlanetsByIds(ids), getExpeditions(user.uid)]),
    [idsKey, user.uid],
  );

  const created = user.metadata?.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString(locale)
    : "—";

  return (
    <div>
      <h1>{t("profile.title")}</h1>

      <div className="card">
        <h3>{t("profile.account")}</h3>
        <p>{t("profile.email", { email: user.email })}</p>
        <p>{t("profile.registered", { date: created })}</p>
      </div>

      {error && <ErrorMessage message={error} onRetry={reload} />}
      {loading && !data && <Loader />}

      {data && (
        <>
          <h2>{t("profile.favorites", { count: data[0].length })}</h2>
          {data[0].length === 0 ? (
            <p className="empty">
              {t("profile.noFavorites")}{" "}
              <Link to="/planets">{t("profile.findPlanets")}</Link>
            </p>
          ) : (
            <div className="grid">
              {data[0].map((planet) => (
                <div key={planet.id} className="card">
                  <h3>
                    <Link to={`/planets/${planet.id}`}>{planet.name}</Link>
                  </h3>
                  <p>
                    {t(`type.${planet.type}`)} · {planet.distanceLy}{" "}
                    {t("unit.ly")}
                  </p>
                  <button
                    className="btn btn-small btn-danger"
                    onClick={() => toggleFavorite(planet.id)}
                  >
                    {t("profile.remove")}
                  </button>
                </div>
              ))}
            </div>
          )}

          <h2>{t("profile.expeditions", { count: data[1].length })}</h2>
          {data[1].length === 0 ? (
            <p className="empty">
              {t("profile.noExpeditions")}{" "}
              <Link to="/expeditions">{t("profile.planOne")}</Link>
            </p>
          ) : (
            <ul className="simple-list">
              {data[1].slice(0, 5).map((e) => (
                <li key={e.id}>
                  {e.name} → {e.planetName}{" "}
                  <span className={`tag tag-${e.status}`}>
                    {t(`status.${e.status}`)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
