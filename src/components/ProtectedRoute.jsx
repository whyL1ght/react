import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../context/I18nContext";
import Loader from "./Loader";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const location = useLocation();

  if (loading) return <Loader text={t("auth.checking")} />;

  if (!user) {
    // remember where the user wanted to go, to return them after login
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
