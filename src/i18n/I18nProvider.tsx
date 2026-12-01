import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";

import { Language, TRANSLATIONS, Translations } from "./translations";

const LANGUAGE_KEY = "flyuger:language";

// Language of the phone, if we support it; otherwise English
function detectDeviceLanguage(): Language {
  const code = getLocales()[0]?.languageCode;
  return code === "ru" || code === "ro" ? code : "en";
}

type I18n = {
  language: Language;
  t: Translations; // texts in the current language: t.retry, t.feelsLike("−5°"), ...
  setLanguage: (language: Language) => void;
};

// Context passes a value down to every component inside the Provider
// without handing it through props at every level.
const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  // undefined = not read from storage yet
  const [language, setLanguageState] = useState<Language | undefined>(undefined);

  // On startup: the language picked earlier in the app, otherwise the phone's language
  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_KEY)
      .then((saved) => {
        const valid = saved === "ru" || saved === "en" || saved === "ro";
        setLanguageState(valid ? saved : detectDeviceLanguage());
      })
      .catch(() => setLanguageState(detectDeviceLanguage()));
  }, []);

  function setLanguage(next: Language) {
    setLanguageState(next);
    AsyncStorage.setItem(LANGUAGE_KEY, next).catch(() => {});
  }

  // Render nothing for the split second while storage is read,
  // so the screen doesn't flash in the wrong language (the splash screen covers it)
  if (language === undefined) return null;

  return (
    <I18nContext.Provider value={{ language, t: TRANSLATIONS[language], setLanguage }}>
      {children}
    </I18nContext.Provider>
  );
}

// Hook for components: const { t } = useI18n();
export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) {
    throw new Error("useI18n must be used inside <I18nProvider>");
  }
  return value;
}
