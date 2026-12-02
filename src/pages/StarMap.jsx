import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useFavorites } from "../context/FavoritesContext";
import { useI18n } from "../context/I18nContext";
import useFetch from "../hooks/useFetch";
import { getMapPoints, PLANET_TYPES } from "../services/planetsService";
import { getShips } from "../services/shipsService";
import { evaluateFlight, maxRange } from "../services/simulationService";
import StarMapCanvas, {
  TYPE_COLORS,
  CHANCE_COLORS,
  chanceLevel,
} from "../components/StarMapCanvas";
import FavoriteButton from "../components/FavoriteButton";
import CompareButton from "../components/CompareButton";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";

export default function StarMap() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { ids: favoriteIds } = useFavorites();
  const { data, loading, error, reload } = useFetch(getMapPoints, []);

  // ships are needed only for the flight planner; a guest has no ships
  const { data: shipsData } = useFetch(
    () => (user ? getShips(user.uid) : Promise.resolve([])),
    [user?.uid],
  );
  const ships = shipsData || [];

  const [activeTypes, setActiveTypes] = useState(PLANET_TYPES);
  const [habitableOnly, setHabitableOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [shipId, setShipId] = useState("");

  const visible = useMemo(
    () =>
      (data || []).filter(
        (p) =>
          activeTypes.includes(p.type) &&
          (!habitableOnly || p.habitable) &&
          (!favoritesOnly || favoriteIds.includes(p.id)),
      ),
    [data, activeTypes, habitableOnly, favoritesOnly, favoriteIds],
  );

  // the selected planet is shown only while it is visible on the map
  const selected = visible.find((p) => p.id === selectedId);

  // Flight planner: for the chosen ship we calculate the flight to every visible planet
  const ship = ships.find((s) => String(s.id) === shipId);
  const range = ship ? maxRange(ship) : null;
  const flights = useMemo(
    () =>
      ship ? new Map(visible.map((p) => [p.id, evaluateFlight(ship, p)])) : null,
    [ship, visible],
  );
  const reachableCount = flights
    ? [...flights.values()].filter((f) => f.canFly).length
    : 0;
  const flight = flights && selected ? flights.get(selected.id) : null;

  function toggleType(type) {
    setActiveTypes((prev) =>
      prev.includes(type) ? prev.filter((x) => x !== type) : [...prev, type],
    );
  }

  if (error) return <ErrorMessage message={error} onRetry={reload} />;
  if (loading && !data) return <Loader text={t("map.loading")} />;

  return (
    <div>
      <h1>{t("map.title")}</h1>
      <p className="muted-text">{t("map.subtitle")}</p>

      <div className="filters">
        {PLANET_TYPES.map((type) => (
          <button
            key={type}
            className={`chip ${activeTypes.includes(type) ? "chip-on" : ""}`}
            onClick={() => toggleType(type)}
            aria-pressed={activeTypes.includes(type)}
          >
            <span
              className="legend-dot"
              style={{ background: TYPE_COLORS[type] }}
            />
            {t(`type.${type}`)}
          </button>
        ))}
        <label className="checkbox">
          <input
            type="checkbox"
            checked={habitableOnly}
            onChange={(e) => setHabitableOnly(e.target.checked)}
          />
          {t("filters.habitableOnly")}
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={favoritesOnly}
            onChange={(e) => setFavoritesOnly(e.target.checked)}
          />
          {t("map.favorite")}
        </label>
      </div>

      <div className="filters planner">
        {!user && <p className="muted-text">{t("planner.login")}</p>}

        {user && ships.length === 0 && (
          <p className="muted-text">
            {t("planner.noShips")}{" "}
            <Link to="/ships">{t("planner.addShip")}</Link>
          </p>
        )}

        {user && ships.length > 0 && (
          <>
            <label>
              {t("planner.title")}
              <select value={shipId} onChange={(e) => setShipId(e.target.value)}>
                <option value="">{t("planner.none")}</option>
                {ships.map((s) => (
                  <option key={s.id} value={s.id}>
                    {t("planner.option", {
                      name: s.name,
                      fuel: s.fuel,
                      range: maxRange(s),
                    })}
                  </option>
                ))}
              </select>
            </label>

            {ship && (
              <div className="planner-info" aria-live="polite">
                {ship.status !== "ready" ? (
                  <span className="flight-low">{t("planner.damaged")}</span>
                ) : (
                  <>
                    <span>{t("planner.range", { range })}</span>
                    <span>
                      {t("planner.reachable", {
                        count: reachableCount,
                        total: visible.length,
                      })}
                    </span>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <div className="map-layout">
        <div>
          <StarMapCanvas
            points={visible}
            selectedId={selected?.id}
            favoriteIds={favoriteIds}
            onSelect={setSelectedId}
            rangeLy={range}
            flights={flights}
          />
          <p className="muted-text map-note">
            {t("map.showing", { count: visible.length, total: data.length })} ·{" "}
            {t("map.hint")}
          </p>
          <ul className="legend">
            {ship &&
              ["high", "mid", "low", "far"].map((level) => (
                <li key={level}>
                  <span
                    className="legend-dot"
                    style={{ background: CHANCE_COLORS[level] }}
                  />
                  {t(`planner.${level}`)}
                </li>
              ))}
            {ship && (
              <li>
                <span
                  className="ring-sample"
                  style={{ borderColor: "#3ecf8e", borderStyle: "dashed" }}
                />
                {t("planner.rangeCircle")}
              </li>
            )}
            <li>
              <span className="ring-sample" style={{ borderColor: "#3ecf8e" }} />
              {t("planet.habitable")}
            </li>
            <li>
              <span className="ring-sample" style={{ borderColor: "#ffd34e" }} />
              {t("map.favorite")}
            </li>
          </ul>
        </div>

        <aside className="card map-panel" aria-live="polite">
          {selected ? (
            <>
              <div className="card-top">
                <h3>
                  <span className={`orb orb-${selected.type.split(" ")[0]}`} />
                  {selected.name}
                </h3>
                <FavoriteButton planetId={selected.id} />
              </div>
              <span className="tag">{t(`type.${selected.type}`)}</span>
              {selected.habitable && (
                <span className="tag tag-green">{t("planet.habitable")}</span>
              )}
              <ul className="card-info">
                <li>
                  {t("planet.distance")}: {selected.distanceLy} {t("unit.ly")}
                </li>
                <li>
                  {t("planet.temperature")}: {selected.temperatureK} K
                </li>
                <li>
                  {t("planet.radius")}: {selected.radiusEarth} R⊕
                </li>
              </ul>

              {flight && (
                <ul className="card-info flight-info">
                  <li className={`flight-${chanceLevel(flight)}`}>
                    {flight.canFly ? t("flight.ok") : t(`flight.${flight.reason}`)}
                  </li>
                  <li>
                    {t("flight.chance", { chance: Math.round(flight.chance * 100) })}
                  </li>
                  <li>
                    {t("flight.fuel", { fuel: flight.fuel, have: ship.fuel })}
                  </li>
                  <li>{t("flight.years", { years: flight.years })}</li>
                </ul>
              )}

              <div className="form-actions">
                <Link to={`/planets/${selected.id}`} className="btn btn-small">
                  {t("map.open")}
                </Link>
                <Link
                  to={`/expeditions?planetId=${selected.id}${ship ? `&shipId=${ship.id}` : ""}`}
                  className="btn btn-small btn-outline"
                >
                  {ship
                    ? t("planner.planWith", { name: ship.name })
                    : t("map.planExpedition")}
                </Link>
              </div>
              <CompareButton planetId={selected.id} />
            </>
          ) : (
            <p className="muted-text">{t("map.select")}</p>
          )}
        </aside>
      </div>
    </div>
  );
}
