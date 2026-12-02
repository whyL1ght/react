import { useI18n } from "../context/I18nContext";

// type: 'success' | 'error'; message: translation key, [key, params] or a plain text
export default function Alert({ type, message, onClose }) {
  const { t } = useI18n();

  if (!message) return null;
  return (
    <div
      className={`alert alert-${type}`}
      role={type === "error" ? "alert" : "status"}
    >
      <span>{t(message)}</span>
      {onClose && (
        <button
          className="alert-close"
          onClick={onClose}
          aria-label={t("common.close")}
        >
          ×
        </button>
      )}
    </div>
  );
}
