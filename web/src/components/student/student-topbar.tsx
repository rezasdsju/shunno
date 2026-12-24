"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  BellIcon,
  HouseIcon,
  MenuIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
} from "lucide-react";
import { UserMenu, type UserMenuUser } from "@/components/layout/user-menu";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { SheetTrigger } from "@/components/ui/sheet";
import { getStudentNavItem } from "@/config/student-navigation";
import { setStoredLanguage } from "@/lib/language";

type StudentTopbarProps = {
  user: UserMenuUser;
  unreadCount: number;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onSignOut: () => void | Promise<void>;
};

export function StudentTopbar({
  user,
  unreadCount,
  collapsed,
  onToggleCollapsed,
  onSignOut,
}: StudentTopbarProps) {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("Student.topbar");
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
          <Link
            href="/"
            aria-label={t("home")}
            title={t("home")}
            className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <HouseIcon aria-hidden="true" className="size-4" />
          </Link>
          <Link
            href="/dashboard/student/notifications"
            aria-label={
              unreadCount > 0
                ? `${t("notifications")}, ${unreadCount} ${t("unread")}`
                : t("notifications")
            }
            className="relative inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <BellIcon aria-hidden="true" className="size-4" />
            {unreadCount > 0 ? (
              <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-primary ring-2 ring-background">
                <span className="sr-only">{unreadCount}</span>
              </span>
            ) : null}
          </Link>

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