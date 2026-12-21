import type { Language } from "@/lib/language";
import enMessages from "@/messages/en.json";

export type AppMessages = typeof enMessages;

export { enMessages };

const messageCache = new Map<Language, AppMessages>([["en", enMessages]]);
const pendingMessages = new Map<Language, Promise<AppMessages>>();

const MESSAGE_LOADERS: Record<Language, () => Promise<AppMessages>> = {
  en: async () => enMessages,
  bn: async () => (await import("@/messages/bn.json")).default,
};

export function getLoadedMessages(locale: Language) {
  return messageCache.get(locale);
}

export function loadMessages(locale: Language): Promise<AppMessages> {
  const cached = messageCache.get(locale);

  if (cached) {
    return Promise.resolve(cached);
  }

  const pending = pendingMessages.get(locale);

  if (pending) {
    return pending;
  }

  const request = MESSAGE_LOADERS[locale]()
    .then((messages) => {
      messageCache.set(locale, messages);
      return messages;
    })
    .finally(() => {
      pendingMessages.delete(locale);
    });

  pendingMessages.set(locale, request);
  return request;
}

export function preloadMessages(locale: Language) {
  void loadMessages(locale).catch(() => {
    // A later explicit switch will retry loading the catalog.
  });
}
