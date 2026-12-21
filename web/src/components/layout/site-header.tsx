"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon } from "lucide-react";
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
      className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="NEERAV"
          className="flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold tracking-tight text-primary-foreground"
          >
            N
          </span>
          <span className="text-lg font-semibold tracking-tight">NEERAV</span>
        </Link>

        <nav
          aria-label={copy.mainNavigation}
          className="hidden items-center gap-0.5 xl:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = isActiveRoute(item.href, pathname);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "rounded-lg px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                {copy[item.key]}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 xl:flex">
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
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />
          <Link
            href={AUTH_ROUTES.login}
            className={buttonVariants({
              variant: "ghost",
              size: "lg",
              className: "px-3",
            })}
          >
            {copy.login}
          </Link>
          <Link
            href={AUTH_ROUTES.signUp}
            className={buttonVariants({
              size: "lg",
              className: "px-3.5",
            })}
          >
            {copy.signUp}
          </Link>
        </div>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className="xl:hidden"
                aria-label={copy.openMenu}
              />
            }
          >
            <MenuIcon aria-hidden="true" />
          </SheetTrigger>
          <MobileNav
            copy={copy}
            language={language}
            onLanguageChange={setStoredLanguage}
            onNavigate={() => setMenuOpen(false)}
          />
        </Sheet>
      </div>
    </header>
  );
}
