import { Link } from "react-router-dom";
import { useI18n } from "../context/I18nContext";

export default function Home() {
  const { t } = useI18n();

  return (
    <div>
      <section className="hero">
        <h1>{t("home.title")}</h1>
        <p>{t("home.subtitle")}</p>
        <div className="hero-actions">
          <Link to="/planets" className="btn">
            {t("home.browse")}
          </Link>
          <Link to="/signup" className="btn btn-outline">
            {t("home.create")}
          </Link>
        </div>
      </section>

      <section className="grid grid-features">
        {["f1", "f2", "f3", "f4"].map((id) => (
          <div key={id} className="card">
            <h3>{t(`home.${id}.title`)}</h3>
            <p>{t(`home.${id}.text`)}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
