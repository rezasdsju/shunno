"use client";

import { useSyncExternalStore } from "react";
import {
  getServerLanguage,
  getStoredLanguage,
  subscribeToLanguage,
  type Language,
} from "@/lib/language";

export function useLanguage(): Language {
  return useSyncExternalStore(
    subscribeToLanguage,
    getStoredLanguage,
    getServerLanguage,
  );
}
