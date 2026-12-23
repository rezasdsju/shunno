export type Language = "en" | "bn";

const LANGUAGE_STORAGE_KEY = "shunno-language";
const LEGACY_LANGUAGE_STORAGE_KEY = "neerav-language";
const LANGUAGE_CHANGE_EVENT = "shunno-language-change";

export function getStoredLanguage(): Language {
  try {
    const storedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);

    if (storedLanguage === "bn" || storedLanguage === "en") {
      return storedLanguage;
    }

    const legacyLanguage = window.localStorage.getItem(
      LEGACY_LANGUAGE_STORAGE_KEY,
    );

    if (legacyLanguage === "bn" || legacyLanguage === "en") {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, legacyLanguage);
      window.localStorage.removeItem(LEGACY_LANGUAGE_STORAGE_KEY);
      return legacyLanguage;
    }

    return "en";
  } catch {
    return "en";
  }
}

export function getServerLanguage(): Language {
  return "en";
}

export function setStoredLanguage(language: Language) {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Storage may be unavailable in restricted browser modes.
  }

  window.dispatchEvent(new Event(LANGUAGE_CHANGE_EVENT));
}

export function subscribeToLanguage(callback: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === LANGUAGE_STORAGE_KEY ||
      event.key === LEGACY_LANGUAGE_STORAGE_KEY ||
      event.key === null
    ) {
      callback();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(LANGUAGE_CHANGE_EVENT, callback);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(LANGUAGE_CHANGE_EVENT, callback);
  };
}
