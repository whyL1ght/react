import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useFavorites } from "../context/FavoritesContext";
import { useI18n } from "../context/I18nContext";
import useFetch from "../hooks/useFetch";
import { getPlanetStats } from "../services/planetsService";
import { getExpeditions } from "../services/expeditionsService";
import { getShips } from "../services/shipsService";
import StatCard from "../components/StatCard";
import BarList from "../components/BarList";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";

export default function Dashboard() {
  const { user } = useAuth();
  const { ids: favoriteIds } = useFavorites();
  const { t } = useI18n();
  const navigate = useNavigate();

  const { data, loading, error, reload } = useFetch(
    () =>
      Promise.all([
        getPlanetStats(),
        getExpeditions(user.uid),
        getShips(user.uid),
      ]),
    [user.uid],
  );

  // numbers are calculated from the real data (ids stay in English, labels are translated later)
  const stats = useMemo(() => {
    if (!data) return null;
    const [planetStats, expeditions, ships] = data;
    const finished = expeditions.filter((e) => e.status !== "planned");
    const completed = finished.filter((e) => e.status === "completed");
    const avgFuel = ships.length
      ? Math.round(ships.reduce((sum, s) => sum + s.fuel, 0) / ships.length)
      : 0;

    return {
      totalPlanets: planetStats.total,
      habitable: planetStats.habitable,
      expeditionCount: expeditions.length,
      successRate: finished.length
        ? `${Math.round((completed.length / finished.length) * 100)}%`
        : "—",
      avgFuel: `${avgFuel}%`,
      typeCounts: Object.entries(planetStats.byType),
      statusCounts: ["planned", "completed", "failed"].map((status) => [
        status,
        expeditions.filter((e) => e.status === status).length,
      ]),
    };
  }, [data]);

  if (loading && !data) return <Loader text={t("dash.loading")} />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  const typeRows = stats.typeCounts.map(([id, value]) => ({
    id,
    label: t(`type.${id}`),
    value,
  }));
  const statusRows = stats.statusCounts.map(([id, value]) => ({
    id,
    label: t(`status.${id}`),
    value,
  }));

  return (
    <div>
      <h1>{t("dash.title")}</h1>

      <div className="grid grid-stats">
        <StatCard label={t("dash.totalPlanets")} value={stats.totalPlanets} />
        <StatCard label={t("dash.habitable")} value={stats.habitable} />
        <StatCard label={t("dash.expeditions")} value={stats.expeditionCount} />
        <StatCard label={t("dash.success")} value={stats.successRate} />
        <StatCard label={t("dash.fuel")} value={stats.avgFuel} />
        <StatCard label={t("dash.favorites")} value={favoriteIds.length} />
      </div>

      <div className="grid grid-two">
        <BarList
          title={t("dash.typeTitle")}
          rows={typeRows}
          onSelect={(type) =>
            navigate(`/planets?type=${encodeURIComponent(type)}`)
          }
        />
        <BarList
          title={t("dash.statusTitle")}
          rows={statusRows}
          onSelect={(status) => navigate(`/expeditions?status=${status}`)}
        />
      </div>
    </div>
  );
}
