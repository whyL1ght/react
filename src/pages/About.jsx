import { useI18n } from "../context/I18nContext";

export default function About() {
  const { t } = useI18n();

  return (
    <div className="page-narrow">
      <h1>{t("about.title")}</h1>
      <p>{t("about.text")}</p>
      <h3>{t("about.inside")}</h3>
      <ul>
        {["i1", "i2", "i3", "i4", "i5", "i6"].map((id) => (
          <li key={id}>{t(`about.${id}`)}</li>
        ))}
      </ul>
    </div>
  );
}
