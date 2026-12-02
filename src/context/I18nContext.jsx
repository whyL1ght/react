import { createContext, useContext, useState, useEffect, useMemo } from "react";
import { translations } from "../i18n/translations";
import { getPreferences, savePreference } from "../services/preferencesService";

const I18nContext = createContext(null);

function detectLanguage() {
  const saved = getPreferences().lang;
  if (saved === "en" || saved === "ru") return saved;
  return navigator.language && navigator.language.startsWith("ru") ? "ru" : "en";
}

// key: "nav.home", or [key, params], or a plain text that has no translation (it is returned as it is)
function translate(lang, input, params) {
  let key = input;
  let values = params;
  if (Array.isArray(input)) [key, values] = input;
  if (!key) return "";

  const text = translations[lang][key] ?? translations.en[key] ?? key;
  if (!values) return text;
  return text.replace(/\{(\w+)\}/g, (_, name) => (values[name] ?? `{${name}}`));
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(detectLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      locale: lang === "ru" ? "ru-RU" : "en-US", // for dates and numbers
      t: (key, params) => translate(lang, key, params),
      setLang: (newLang) => {
        savePreference("lang", newLang);
        setLangState(newLang);
      },
    }),
    [lang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
