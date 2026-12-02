import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../context/I18nContext";
import SettingsControls from "./SettingsControls";

export default function Header() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <header className="header">
      <NavLink to="/" className="logo">
        <span className="logo-icon">🪐</span>{" "}
        <span className="logo-text">Exoplanet Expeditions</span>
      </NavLink>
      <nav className="nav">
        <NavLink to="/" end>
          {t("nav.home")}
        </NavLink>
        <NavLink to="/planets">{t("nav.planets")}</NavLink>
        <NavLink to="/map">{t("nav.map")}</NavLink>
        {user && <NavLink to="/dashboard">{t("nav.dashboard")}</NavLink>}
        {user && <NavLink to="/expeditions">{t("nav.expeditions")}</NavLink>}
        {user && <NavLink to="/ships">{t("nav.ships")}</NavLink>}
        {user && <NavLink to="/profile">{t("nav.profile")}</NavLink>}
        <NavLink to="/about">{t("nav.about")}</NavLink>
      </nav>
      <div className="auth-links">
        <SettingsControls />
        {user ? (
          <>
            <span className="user-email">{user.email}</span>
            <button className="btn btn-small" onClick={handleLogout}>
              {t("nav.logout")}
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login">{t("nav.login")}</NavLink>
            <NavLink to="/signup" className="btn btn-small">
              {t("nav.signup")}
            </NavLink>
          </>
        )}
      </div>
    </header>
  );
}
