import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { bn } from "@/i18n/bn";
import { en, type MessageKey } from "@/i18n/en";
import type { Language } from "@/i18n/types";

const LANGUAGE_STORAGE_KEY = "shunno-mobile-language";
const catalogs: Record<Language, Record<MessageKey, string>> = { en, bn };

type TranslationVars = Record<string, string | number>;

type I18nContextValue = {
  language: Language;
  isBangla: boolean;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
  t: (key: MessageKey, vars?: TranslationVars) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
      .then((stored) => {
        if (!cancelled && (stored === "en" || stored === "bn")) {
          setLanguageState(stored);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next).catch(() => undefined);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((current) => {
      const next: Language = current === "en" ? "bn" : "en";
      AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next).catch(() => undefined);
      return next;
    });
  }, []);

  const value = useMemo<I18nContextValue>(() => {
    const catalog = catalogs[language];
    return {
      language,
      isBangla: language === "bn",
      setLanguage,
      toggleLanguage,
      t: (key, vars) => {
        let message = catalog[key] ?? en[key] ?? key;
        if (vars) {
          for (const [name, replacement] of Object.entries(vars)) {
            message = message.replace(new RegExp(`\\{${name}\\}`, "g"), String(replacement));
          }
        }
        return message;
      },
    };
  }, [language, setLanguage, toggleLanguage]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used inside I18nProvider.");
  }
  return context;
}
