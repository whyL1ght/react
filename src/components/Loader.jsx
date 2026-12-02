import { useI18n } from "../context/I18nContext";

// text is an already translated text; without it we show the default "Loading..."
export default function Loader({ text }) {
  const { t } = useI18n();

  return (
    <div className="loader" role="status">
      <div className="spinner" />
      <span>{text || t("common.loading")}</span>
    </div>
  );
}
