import { Link } from "react-router-dom";
import { useCompare } from "../context/CompareContext";
import { useI18n } from "../context/I18nContext";
import { MAX_COMPARE } from "../utils/compare";

// Bar at the bottom of the screen, visible when at least one planet is selected
export default function CompareBar() {
  const { ids, clear } = useCompare();
  const { t } = useI18n();

  if (ids.length === 0) return null;

  return (
    <div className="compare-bar" role="region" aria-label={t("compare.title")}>
      <span>{t("compare.bar", { n: ids.length, max: MAX_COMPARE })}</span>
      {ids.length >= 2 ? (
        <Link to={`/compare?ids=${ids.join(",")}`} className="btn btn-small">
          {t("compare.go")}
        </Link>
      ) : (
        <small>{t("compare.chooseOne")}</small>
      )}
      <button className="btn btn-small btn-outline" onClick={clear}>
        {t("compare.clear")}
      </button>
    </div>
  );
}
