export type Language = "en" | "bn";

const LANGUAGE_STORAGE_KEY = "neerav-language";
const LANGUAGE_CHANGE_EVENT = "neerav-language-change";

export function getStoredLanguage(): Language {
  try {
    const storedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return storedLanguage === "bn" ? "bn" : "en";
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
    if (event.key === LANGUAGE_STORAGE_KEY || event.key === null) {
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
