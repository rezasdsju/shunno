"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { DownloadIcon, WifiOffIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { isLocalHostname } from "@/lib/site";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const INSTALL_DISMISSED_KEY = "shunno-pwa-install-dismissed";

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getServerOnlineSnapshot() {
  return true;
}

export function PwaManager() {
  const t = useTranslations("Pwa");
  const online = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getServerOnlineSnapshot,
  );
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(
    null,
  );
  const [dismissed, setDismissed] = useState(() => {
    try {
      return (
        typeof window !== "undefined" &&
        window.localStorage.getItem(INSTALL_DISMISSED_KEY) === "1"
      );
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }

    const runningLocally = isLocalHostname(window.location.hostname);

    // Never register a service worker on localhost (even during local `next start`),
    // so an installed PWA is never bound to a local dev server that can be stopped.
    if (process.env.NODE_ENV !== "production" || runningLocally) {
      if (runningLocally) {
        void navigator.serviceWorker
          .getRegistrations()
          .then((registrations) =>
            Promise.all(
              registrations.map((registration) => registration.unregister()),
            ),
          )
          .catch(() => undefined);
        if ("caches" in window) {
          void window.caches
            .keys()
            .then((keys) =>
              Promise.all(
                keys
                  .filter((key) => key.startsWith("shunno-"))
                  .map((key) => window.caches.delete(key)),
              ),
            )
            .catch(() => undefined);
        }
      }
      return;
    }

    let cancelled = false;
    let activeRegistration: ServiceWorkerRegistration | undefined;
    const hadController = Boolean(navigator.serviceWorker.controller);

    const handleControllerChange = () => {
      // Only reload when an existing worker is replaced, not on first install.
      if (hadController) {
        window.location.reload();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && activeRegistration) {
        void activeRegistration.update().catch(() => undefined);
      }
    };

    const promptUpdate = (worker: ServiceWorker) => {
      toast(t("updateTitle"), {
        description: t("updateDescription"),
        duration: Number.POSITIVE_INFINITY,
        action: {
          label: t("reload"),
          onClick: () => worker.postMessage({ type: "SKIP_WAITING" }),
        },
      });
    };

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      handleControllerChange,
    );
    document.addEventListener("visibilitychange", handleVisibilityChange);

    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((registration) => {
        if (cancelled) {
          return;
        }
        activeRegistration = registration;
        void registration.update().catch(() => undefined);
        if (registration.waiting) {
          promptUpdate(registration.waiting);
        }
        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          if (!installing) {
            return;
          }
          installing.addEventListener("statechange", () => {
            if (
              installing.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              promptUpdate(installing);
            }
          });
        });
      })
      .catch(() => {
        // PWA registration is progressive enhancement; ignore unsupported setups.
      });

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        handleControllerChange,
      );
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [t]);

  useEffect(() => {
    if (isLocalHostname(window.location.hostname)) {
      return;
    }

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallEvent(null);
      setDismissed(true);
      try {
        window.localStorage.setItem(INSTALL_DISMISSED_KEY, "1");
      } catch {
        // Storage can be unavailable in private browsing.
      }
      toast.success(t("installedTitle"), {
        description: t("installedDescription"),
      });
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, [t]);

  const dismissInstall = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(INSTALL_DISMISSED_KEY, "1");
    } catch {
      // Ignore unavailable storage.
    }
  };

  const install = async () => {
    if (!installEvent) {
      return;
    }
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") {
      setInstallEvent(null);
    }
  };

  return (
    <>
      {!online ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-3 bottom-3 z-[90] mx-auto flex w-fit max-w-full items-center gap-2 rounded-full border border-amber-500/30 bg-background/95 px-4 py-2.5 text-xs font-medium text-foreground shadow-lg shadow-black/10 backdrop-blur-xl"
        >
          <WifiOffIcon aria-hidden="true" className="size-3.5 text-amber-500" />
          <span>{t("offline")}</span>
        </div>
      ) : null}

      {online && installEvent && !dismissed ? (
        <div
          role="region"
          aria-label={t("installLabel")}
          className="fixed inset-x-3 bottom-3 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-border/70 bg-background/95 p-3 pr-2 shadow-2xl shadow-black/15 backdrop-blur-xl sm:inset-x-auto sm:right-5 sm:bottom-5"
        >
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <DownloadIcon aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{t("installTitle")}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {t("installDescription")}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            className="h-8 shrink-0"
            onClick={() => void install()}
          >
            {t("installAction")}
          </Button>
          <button
            type="button"
            onClick={dismissInstall}
            aria-label={t("dismiss")}
            className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <XIcon aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : null}
    </>
  );
}
