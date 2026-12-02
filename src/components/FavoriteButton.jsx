import { useFavorites } from "../context/FavoritesContext";
import { useI18n } from "../context/I18nContext";

export default function FavoriteButton({ planetId }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { t } = useI18n();
  const active = isFavorite(planetId);

  return (
    <button
      className={`fav-btn ${active ? "active" : ""}`}
      onClick={() => toggleFavorite(planetId)}
      aria-pressed={active}
      aria-label={active ? t("favorite.remove") : t("favorite.add")}
    >
      {active ? "★" : "☆"}
    </button>
  );
}
