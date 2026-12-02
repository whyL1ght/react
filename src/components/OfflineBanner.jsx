import useOnlineStatus from "../hooks/useOnlineStatus";
import { useI18n } from "../context/I18nContext";

// The bar is shown only when there is no connection
export default function OfflineBanner() {
  const online = useOnlineStatus();
  const { t } = useI18n();

  if (online) return null;

  return (
    <div className="status-bar status-offline" role="status">
      {t("offline.banner")}
    </div>
  );
}
