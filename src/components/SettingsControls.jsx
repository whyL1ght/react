import { useI18n } from "../context/I18nContext";
import { useTheme } from "../context/ThemeContext";

// Language switch and theme switch in the header
export default function SettingsControls() {
  const { lang, setLang, t } = useI18n();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="settings">
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        aria-label={t("settings.language")}
      >
        <option value="en">EN</option>
        <option value="ru">RU</option>
      </select>
      <button
        className="icon-btn"
        onClick={toggleTheme}
        aria-label={theme === "dark" ? t("settings.toLight") : t("settings.toDark")}
        title={theme === "dark" ? t("settings.toLight") : t("settings.toDark")}
      >
        {theme === "dark" ? "☀️" : "🌙"}
      </button>
    </div>
  );
}
