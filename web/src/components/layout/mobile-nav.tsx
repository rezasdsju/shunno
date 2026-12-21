"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { XIcon } from "lucide-react";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AUTH_ROUTES,
  isActiveRoute,
  NAV_ITEMS,
  type NavigationCopy,
} from "@/config/navigation";
import type { Language } from "@/lib/language";
import { cn } from "@/lib/utils";

type MobileNavProps = {
  copy: NavigationCopy;
  language: Language;
  onLanguageChange: (language: Language) => void;
  onNavigate: () => void;
};

export function MobileNav({
  copy,
  language,
  onLanguageChange,
  onNavigate,
}: MobileNavProps) {
  const pathname = usePathname();

  return (
    <SheetContent
      side="right"
      showCloseButton={false}
      className="w-[min(20rem,85vw)] gap-0 sm:max-w-xs"
    >
      <SheetHeader className="flex-row items-start justify-between gap-4 border-b p-4">
        <div className="space-y-1">
          <SheetTitle>{copy.menuTitle}</SheetTitle>
          <SheetDescription>{copy.menuDescription}</SheetDescription>
        </div>
        <SheetClose
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={copy.closeMenu}
            />
          }
        >
          <XIcon aria-hidden="true" />
        </SheetClose>
      </SheetHeader>

      <nav
        aria-label={copy.mobileNavigation}
        className="flex-1 overflow-y-auto p-3"
      >
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = isActiveRoute(item.href, pathname);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  {copy[item.key]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-3 border-t p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-muted-foreground">
            {copy.language}
          </span>
          <LanguageToggle
            value={language}
            onChange={onLanguageChange}
            label={copy.language}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-muted-foreground">
            {copy.theme}
          </span>
          <ThemeToggle
            labels={{
              light: copy.light,
              dark: copy.dark,
              toggle: copy.toggleTheme,
            }}
            className="h-9"
          />
        </div>
      </div>

      <SheetFooter className="border-t p-4">
        <Link
          href={AUTH_ROUTES.login}
          onClick={onNavigate}
          className={buttonVariants({
            variant: "outline",
            size: "lg",
            className: "w-full",
          })}
        >
          {copy.login}
        </Link>
        <Link
          href={AUTH_ROUTES.signUp}
          onClick={onNavigate}
          className={buttonVariants({
            size: "lg",
            className: "w-full",
          })}
        >
          {copy.signUp}
        </Link>
      </SheetFooter>
    </SheetContent>
  );
}
