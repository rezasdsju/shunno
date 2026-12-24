"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRightIcon, MenuIcon, SparklesIcon } from "lucide-react";
import { toast } from "sonner";
import { useShunnoAi } from "@/components/ai/shunno-ai-provider";
import { MobileNav } from "@/components/layout/mobile-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import {
  AUTH_ROUTES,
  getNavigationItems,
  isActiveRoute,
  type NavigationItemKey,
} from "@/config/navigation";
import { setStoredLanguage } from "@/lib/language";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import styles from "./site-header.module.css";

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("Navigation");
  const language = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: session, isPending } = authClient.useSession();
  const { openAi } = useShunnoAi();
  const user = session?.user ?? null;
  const navigationItems = getNavigationItems(user);
  const dockRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const navListRef = useRef<HTMLUListElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const frameRef = useRef<number | null>(null);
  const [navOverflowing, setNavOverflowing] = useState(false);

  const getItemLabel = (key: NavigationItemKey) => t(`items.${key}`);

  async function handleSignOut() {
    try {
      await authClient.signOut();
      toast.success(t("toast.signedOutTitle"), {
        description: t("toast.signedOutDescription"),
      });
      router.replace("/");
      router.refresh();
    } catch {
      toast.error(t("toast.signOutErrorTitle"), {
        description: t("toast.signOutErrorDescription"),
        duration: 5000,
      });
    }
  }

  useEffect(() => {
    const container = navRef.current;
    const list = navListRef.current;

    if (!container || !list) {
      return;
    }

    const update = () => {
      if (container.clientWidth === 0) {
        setNavOverflowing(false);
        return;
      }

      setNavOverflowing(list.scrollWidth > container.clientWidth + 1);
    };

    update();

    const observer = new ResizeObserver(update);
    observer.observe(container);
    observer.observe(list);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };

    if (frameRef.current !== null) {
      return;
    }

    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      const dock = dockRef.current;

      if (!dock) {
        return;
      }

      dock.style.setProperty("--spotlight-x", `${pointerRef.current.x}px`);
      dock.style.setProperty("--spotlight-y", `${pointerRef.current.y}px`);
    });
  };

  return (
    <>
      <div aria-hidden="true" className="lg:h-4" />
      <header
        lang={language}
        className="sticky top-0 z-50 lg:px-6"
      >
      <div
        ref={dockRef}
        onPointerMove={handlePointerMove}
        className={cn(
          styles.dock,
          "group/dock relative mx-auto flex h-[4.25rem] max-w-7xl items-center justify-between gap-4 overflow-hidden rounded-none md:rounded-none lg:rounded-[1.35rem] border border-border/70 bg-background/80 px-3 backdrop-blur-2xl supports-[backdrop-filter]:bg-background/70 sm:px-4 lg:h-[4.5rem] lg:px-5",
          language === "bn" && "font-bengali",
        )}
      >
        <div aria-hidden="true" className={styles.spotlight} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent"
        />

        <BrandLogo className="relative z-10" />

        <nav
          aria-label={t("labels.mainNavigation")}
          className="relative z-10 hidden min-w-0 flex-1 items-center justify-center md:flex"
        >
          <div
            ref={navRef}
            className={cn(
              "flex w-full min-w-0 items-center",
              navOverflowing
                ? "justify-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                : "justify-center overflow-visible",
            )}
          >
            <ul ref={navListRef} className="flex shrink-0 items-center gap-0.5">
              {navigationItems.map((item) => {
                const isActive = isActiveRoute(item.href, pathname);
                const label = getItemLabel(item.key);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "group/nav relative inline-flex h-10 items-center rounded-full px-3.5 text-[13.5px] font-medium outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                        isActive
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute inset-0 rounded-full transition-all duration-300 ease-out",
                          isActive
                            ? "scale-95 bg-muted/70 opacity-0"
                            : "scale-90 bg-muted/70 opacity-0 group-hover/nav:scale-100 group-hover/nav:opacity-100 group-focus-visible/nav:scale-100 group-focus-visible/nav:opacity-100",
                        )}
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          styles.activePill,
                          "absolute inset-0 overflow-hidden rounded-full transition-all duration-300 ease-out",
                          isActive ? "scale-100 opacity-100" : "scale-95 opacity-0",
                        )}
                      >
                        <span className={styles.activeSheen} />
                      </span>
                      <span className="relative z-10 whitespace-nowrap transition-transform duration-300 ease-out group-hover/nav:-translate-y-px">
                        {label}
                      </span>
                    </Link>
                  </li>
                );
              })}
              <li>
                <button
                  type="button"
                  onClick={() => openAi()}
                  className="group/nav relative inline-flex h-10 cursor-pointer items-center rounded-full px-3.5 text-[13.5px] font-medium text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 scale-90 rounded-full bg-muted/70 opacity-0 transition-all duration-300 ease-out group-hover/nav:scale-100 group-hover/nav:opacity-100 group-focus-visible/nav:scale-100 group-focus-visible/nav:opacity-100"
                  />
                  <SparklesIcon
                    aria-hidden="true"
                    className="relative z-10 mr-1.5 size-3.5 text-primary"
                  />
                  <span className="relative z-10 whitespace-nowrap transition-transform duration-300 ease-out group-hover/nav:-translate-y-px">
                    {t("items.ai")}
                  </span>
                </button>
              </li>
            </ul>
          </div>
        </nav>

        <div className="relative z-10 hidden shrink-0 items-center gap-1.5 md:flex">
          <LanguageToggle
            value={language}
            onChange={setStoredLanguage}
            label={t("labels.language")}
          />
          <ThemeToggle labels={{ toggle: t("actions.toggleTheme") }} />
          <span aria-hidden="true" className="mx-1.5 h-5 w-px bg-border/80" />
          {isPending ? (
            <span
              aria-hidden="true"
              className="size-9 animate-pulse rounded-full bg-muted/70"
            />
          ) : user ? (
            <UserMenu
              user={user}
              variant="desktop"
              onSignOut={handleSignOut}
            />
          ) : (
            <>
              <Link
                href={AUTH_ROUTES.login}
                className="group/login relative inline-flex h-9 items-center rounded-lg px-3 text-[13.5px] font-medium text-muted-foreground transition-colors duration-200 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <span>{t("auth.login")}</span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-1 h-px origin-left scale-x-0 rounded-full bg-primary transition-transform duration-300 group-hover/login:scale-x-100"
                />
              </Link>
              <Link
                href={AUTH_ROUTES.signUp}
                className={cn(
                  buttonVariants({
                    size: "lg",
                    className:
                      "group/cta relative h-10 gap-1.5 overflow-hidden rounded-xl px-4 text-[13px] font-semibold shadow-md shadow-primary/25 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/30",
                  }),
                  styles.signUpButton,
                )}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover/cta:translate-x-full"
                />
                <span className="relative">{t("auth.signUp")}</span>
                <ArrowRightIcon
                  aria-hidden="true"
                  className="relative size-3.5 transition-transform duration-300 group-hover/cta:translate-x-0.5"
                />
              </Link>
            </>
          )}
        </div>

        <div className="relative z-10 flex shrink-0 items-center gap-1.5 md:hidden">
          {isPending ? (
            <span
              aria-hidden="true"
              className="size-8 animate-pulse rounded-full bg-muted/70"
            />
          ) : user ? (
            <UserMenu
              user={user}
              variant="mobile"
              onSignOut={handleSignOut}
            />
          ) : null}

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              render={
                <button
                  type="button"
                  aria-label={t("menu.open")}
                  className="group/menu inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border/70 bg-background/70 p-2.5 shadow-sm transition-all duration-200 outline-none hover:border-primary/25 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                />
              }
            >
              <MenuIcon
                aria-hidden="true"
                className="size-4 transition-transform duration-300 group-hover/menu:scale-110"
              />
            </SheetTrigger>
            <MobileNav
              user={user}
              onSignOut={handleSignOut}
              onNavigate={() => setMenuOpen(false)}
            />
          </Sheet>
        </div>
      </div>
    </header>
    </>
  );
}
