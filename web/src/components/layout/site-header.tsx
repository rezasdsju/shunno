"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRightIcon, BookOpenIcon, MenuIcon } from "lucide-react";
import { MobileNav } from "@/components/layout/mobile-nav";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import {
  AUTH_ROUTES,
  isActiveRoute,
  NAVIGATION_COPY,
  NAV_ITEMS,
} from "@/config/navigation";
import {
  getServerLanguage,
  getStoredLanguage,
  setStoredLanguage,
  subscribeToLanguage,
} from "@/lib/language";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const language = useSyncExternalStore(
    subscribeToLanguage,
    getStoredLanguage,
    getServerLanguage,
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const copy = NAVIGATION_COPY[language];

  return (
    <header
      lang={language}
      className={cn(
        "sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70",
        language === "bn" && "font-bengali",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-[4.5rem] lg:px-8">
        <Link
          href="/"
          aria-label="NEERAV"
          className="group flex shrink-0 items-center gap-2.5 rounded-xl font-sans outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/25 ring-1 ring-primary/15 transition-transform duration-200 group-hover:scale-[1.03]"
          >
            <BookOpenIcon className="size-[18px]" />
          </span>
          <span className="text-[1.0625rem] leading-none font-semibold tracking-[-0.025em] text-foreground">
            NEERAV
          </span>
        </Link>

        <nav
          aria-label={copy.mainNavigation}
          className="hidden flex-1 items-center justify-center xl:flex"
        >
          <div className="inline-flex items-center gap-0.5 rounded-full border border-border/70 bg-muted/40 p-1">
            {NAV_ITEMS.map((item) => {
              const isActive = isActiveRoute(item.href, pathname);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "inline-flex h-8 items-center justify-center rounded-full px-3.5 text-sm leading-none font-medium whitespace-nowrap transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    isActive
                      ? "bg-background text-primary shadow-sm ring-1 ring-border/60"
                      : "text-muted-foreground hover:bg-background/70 hover:text-foreground",
                  )}
                >
                  {copy[item.key]}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="hidden shrink-0 items-center gap-2 xl:flex">
          <LanguageToggle
            value={language}
            onChange={setStoredLanguage}
            label={copy.language}
          />
          <ThemeToggle
            labels={{
              light: copy.light,
              dark: copy.dark,
              toggle: copy.toggleTheme,
            }}
          />
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-border/80" />
          <Link
            href={AUTH_ROUTES.login}
            className={buttonVariants({
              variant: "ghost",
              size: "lg",
              className: "rounded-full px-3.5 text-muted-foreground hover:text-foreground",
            })}
          >
            {copy.login}
          </Link>
          <Link
            href={AUTH_ROUTES.signUp}
            className={buttonVariants({
              size: "lg",
              className: "group/cta gap-1.5 rounded-full px-4 shadow-sm shadow-primary/25",
            })}
          >
            {copy.signUp}
            <ArrowRightIcon
              aria-hidden="true"
              className="size-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5"
            />
          </Link>
        </div>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                className="size-10 shrink-0 rounded-xl border-border/70 bg-background/70 shadow-sm hover:bg-muted xl:hidden"
                aria-label={copy.openMenu}
              />
            }
          >
            <MenuIcon aria-hidden="true" className="size-5" />
          </SheetTrigger>
          <MobileNav
            copy={copy}
            language={language}
            onLanguageChange={setStoredLanguage}
            onNavigate={() => setMenuOpen(false)}
          />
        </Sheet>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-primary/35 to-transparent"
      />
    </header>
  );
}
