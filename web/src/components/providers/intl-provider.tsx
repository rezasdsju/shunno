"use client";

import { useEffect, useState, type ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { useLanguage } from "@/hooks/use-language";
import {
  enMessages,
  getLoadedMessages,
  loadMessages,
  type AppMessages,
} from "@/lib/i18n-messages";
import type { Language } from "@/lib/language";

const DEFAULT_CATALOG = {
  locale: "en" as const,
  messages: enMessages,
};

type LoadedCatalog = {
  locale: Language;
  messages: AppMessages;
};

type IntlProviderProps = {
  children: ReactNode;
};

export function IntlProvider({ children }: IntlProviderProps) {
  const language = useLanguage();
  const [fallbackCatalog, setFallbackCatalog] =
    useState<LoadedCatalog>(DEFAULT_CATALOG);
  const availableMessages = getLoadedMessages(language);

  useEffect(() => {
    if (availableMessages) {
      return;
    }

    let cancelled = false;

    loadMessages(language)
      .then((messages) => {
        if (!cancelled) {
          setFallbackCatalog({ locale: language, messages });
        }
      })
      .catch(() => {
        // Keep the previous catalog available if a chunk fails to load.
      });

    return () => {
      cancelled = true;
    };
  }, [availableMessages, language]);

  const activeCatalog = availableMessages
    ? { locale: language, messages: availableMessages }
    : fallbackCatalog;

  useEffect(() => {
    document.documentElement.lang = activeCatalog.locale;
  }, [activeCatalog.locale]);

  return (
    <NextIntlClientProvider
      locale={activeCatalog.locale}
      messages={activeCatalog.messages}
      timeZone="Asia/Dhaka"
    >
      {children}
    </NextIntlClientProvider>
  );
}
