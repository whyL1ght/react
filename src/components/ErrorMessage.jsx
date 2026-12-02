import { useI18n } from "../context/I18nContext";

// message: translation key, [key, params] or a plain text
export default function ErrorMessage({ message, onRetry }) {
  const { t } = useI18n();

  return (
    <div className="error-box" role="alert">
      <p>{t(message)}</p>
      {onRetry && (
        <button className="btn" onClick={onRetry}>
          {t("common.tryAgain")}
        </button>
      )}
    </div>
  );
}
