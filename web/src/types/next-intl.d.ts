import type { AppMessages } from "@/lib/i18n-messages";
import type { Language } from "@/lib/language";

declare module "next-intl" {
  interface AppConfig {
    Locale: Language;
    Messages: AppMessages;
  }
}

export {};
