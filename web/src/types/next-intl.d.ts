import type { Language } from "@/lib/language";
import type enMessages from "@/messages/en.json";

declare module "next-intl" {
  interface AppConfig {
    Locale: Language;
    Messages: typeof enMessages;
  }
}

export {};
