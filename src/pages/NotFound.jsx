import { Link } from "react-router-dom";
import { useI18n } from "../context/I18nContext";

export default function NotFound() {
  const { t } = useI18n();

  return (
    <div className="center-page">
      <h1>404</h1>
      <p>{t("notFound.text")}</p>
      <Link to="/" className="btn">
        {t("notFound.back")}
      </Link>
    </div>
  );
}
