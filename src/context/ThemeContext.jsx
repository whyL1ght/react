import { createContext, useContext, useState, useEffect, useMemo } from "react";
import { getPreferences, savePreference } from "../services/preferencesService";

const ThemeContext = createContext(null);

function detectTheme() {
  const saved = getPreferences().theme;
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(detectTheme);

  // CSS reads the theme from the data-theme attribute of <html>
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      toggleTheme: () => {
        const next = theme === "dark" ? "light" : "dark";
        savePreference("theme", next);
        setTheme(next);
      },
    }),
    [theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
