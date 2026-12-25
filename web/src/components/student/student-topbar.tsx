"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  HouseIcon,
  MenuIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  SearchIcon,
} from "lucide-react";
import { StudentNotificationsBell } from "@/components/student/student-notifications-bell";
import { UserMenu, type UserMenuUser } from "@/components/layout/user-menu";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { SheetTrigger } from "@/components/ui/sheet";
import { getStudentNavItem } from "@/config/student-navigation";
import { setStoredLanguage } from "@/lib/language";

type StudentTopbarProps = {
  user: UserMenuUser;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onOpenSearch: () => void;
  onSignOut: () => void | Promise<void>;
};

export function StudentTopbar({
  user,
  collapsed,
  onToggleCollapsed,
  onOpenSearch,
  onSignOut,
}: StudentTopbarProps) {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("Student.topbar");
  const tSearch = useTranslations("Student.search");
  const tNav = useTranslations("Student.nav");
  const tActions = useTranslations("Student.actions");
  const tRoles = useTranslations("Student.roles");
  const active = getStudentNavItem(pathname);
  const pageLabel = active ? tNav(active.labelKey) : t("dashboard");
  const isAdmin = user.role === "admin" || user.role === "administrator";

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="hidden lg:inline-flex"
          onClick={onToggleCollapsed}
          aria-label={
            collapsed ? t("expandSidebar") : t("collapseSidebar")
          }
          title={collapsed ? t("expandSidebar") : t("collapseSidebar")}
        >
          {collapsed ? (
            <PanelLeftOpenIcon aria-hidden="true" className="size-4" />
          ) : (
            <PanelLeftCloseIcon aria-hidden="true" className="size-4" />
          )}
        </Button>

        <SheetTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="lg:hidden"
              aria-label={t("menu")}
            />
          }
        >
          <MenuIcon aria-hidden="true" className="size-4" />
        </SheetTrigger>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            {t("brand")}
          </p>
          <p className="truncate text-sm font-semibold">{pageLabel}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={tSearch("title")}
            className="hidden h-9 w-44 cursor-pointer items-center gap-2 rounded-lg border border-border/70 bg-background/70 px-2.5 text-left text-xs text-muted-foreground shadow-xs transition-colors outline-none hover:border-primary/25 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex xl:w-56"
          >
            <SearchIcon aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">
              {tSearch("placeholderShort")}
            </span>
            <kbd className="hidden shrink-0 rounded border border-border/70 bg-muted/60 px-1.5 py-0.5 font-sans text-[10px] text-muted-foreground xl:inline-block">
              {tSearch("shortcut")}
            </kbd>
          </button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="lg:hidden"
            aria-label={tSearch("title")}
            onClick={onOpenSearch}
          >
            <SearchIcon aria-hidden="true" className="size-4" />
          </Button>

          <Link
            href="/"
            aria-label={t("home")}
            title={t("home")}
            className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <HouseIcon aria-hidden="true" className="size-4" />
          </Link>

          <StudentNotificationsBell />

          <LanguageToggle
            value={locale}
            onChange={setStoredLanguage}
            label={tActions("language")}
            className="hidden sm:inline-flex"
          />
          <ThemeToggle labels={{ toggle: tActions("toggleTheme") }} />
          <UserMenu
            user={user}
            variant="desktop"
            onSignOut={onSignOut}
            labels={{
              signOut: tActions("signOut"),
              openMenu: t("openAccount"),
              role: tRoles(isAdmin ? "admin" : "student"),
            }}
          />
        </div>
      </div>
    </header>
  );
}
