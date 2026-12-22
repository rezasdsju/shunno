import type { Language } from "@/lib/language";
import baseEnMessages from "@/messages/en.json";
import adminEnMessages from "@/messages/admin/en.json";
import studentEnMessages from "@/messages/student/en.json";

export type AppMessages = typeof baseEnMessages & {
  Admin: typeof adminEnMessages;
  Student: typeof studentEnMessages.Student;
};

export const enMessages: AppMessages = {
  ...baseEnMessages,
  Admin: adminEnMessages,
  Student: studentEnMessages.Student,
};

const messageCache = new Map<Language, AppMessages>([["en", enMessages]]);
const pendingMessages = new Map<Language, Promise<AppMessages>>();

async function loadBanglaMessages(): Promise<AppMessages> {
  const [base, admin, student] = await Promise.all([
    import("@/messages/bn.json"),
    import("@/messages/admin/bn.json"),
    import("@/messages/student/bn.json"),
  ]);
  return {
    ...base.default,
    Admin: admin.default,
    Student: student.default.Student,
  } as AppMessages;
}

const MESSAGE_LOADERS: Record<Language, () => Promise<AppMessages>> = {
  en: async () => enMessages,
  bn: loadBanglaMessages,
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
