"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRightIcon,
  BookOpenIcon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  FileTextIcon,
  HouseIcon,
  LanguagesIcon,
  LayoutDashboardIcon,
  LibraryBigIcon,
  LogOutIcon,
  ShieldCheckIcon,
  SparklesIcon,
  SunMoonIcon,
  XIcon,
} from "lucide-react";
import { useShunnoAi } from "@/components/ai/shunno-ai-provider";
import { BrandMark } from "@/components/shared/brand-logo";
import { UserAvatar } from "@/components/shared/user-avatar";
import {
  getUserRole,
  type UserMenuUser,
} from "@/components/layout/user-menu";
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
  getNavigationItems,
  isActiveRoute,
  type NavigationItemKey,
} from "@/config/navigation";
import { setStoredLanguage } from "@/lib/language";
import { getProfileRoute } from "@/lib/roles";
import { cn } from "@/lib/utils";

const NAV_ICONS = {
  home: HouseIcon,
  questionBank: LibraryBigIcon,
  examinations: ClipboardCheckIcon,
  practice: BookOpenIcon,
  notes: FileTextIcon,
  dashboard: LayoutDashboardIcon,
  adminDashboard: ShieldCheckIcon,
} as const;

type MobileNavProps = {
  onNavigate: () => void;
  user: UserMenuUser | null;
  onSignOut: () => void | Promise<void>;
};

export function MobileNav({
  onNavigate,
  user,
  onSignOut,
}: MobileNavProps) {
  const pathname = usePathname();
  const t = useTranslations("Navigation");
  const language = useLocale();
  const { openAi } = useShunnoAi();
  const navigationItems = getNavigationItems(user);

  const getItemLabel = (key: NavigationItemKey) => t(`items.${key}`);

  return (
    <SheetContent
      side="right"
      lang={language}
      showCloseButton={false}
      className={cn(
        "w-[min(23rem,90vw)] gap-0 rounded-l-[1.75rem] border-border/70 bg-popover p-0 shadow-2xl sm:max-w-sm",
        language === "bn" && "font-bengali",
      )}
    >
      <SheetHeader className="relative overflow-hidden border-b border-border/60 p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-12 size-44 rounded-full bg-primary/15 blur-3xl"
        />
        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-3">
            <div className="flex items-center gap-2.5">
              <BrandMark className="size-8 rounded-[0.65rem]" />
<span className="font-sans text-[10px] font-semibold tracking-[-0.04em] text-primary uppercase">
  SHUNNO
</span>
            </div>
            <div className="space-y-1">
              <SheetTitle className="text-xl font-semibold tracking-tight">
                {t("menu.title")}
              </SheetTitle>
              <SheetDescription className="text-[13px] leading-relaxed">
                {t("menu.description")}
              </SheetDescription>
            </div>
          </div>
          <SheetClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 shrink-0 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label={t("menu.close")}
              />
            }
          >
            <XIcon aria-hidden="true" className="size-4" />
          </SheetClose>
        </div>
      </SheetHeader>

      <nav
        aria-label={t("labels.mobileNavigation")}
        className="flex-1 overflow-y-auto px-4 py-5"
      >
        <ul className="flex flex-col gap-1.5">
          {navigationItems.map((item, index) => {
            const isActive = isActiveRoute(item.href, pathname);
            const Icon = NAV_ICONS[item.key];

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 overflow-hidden rounded-2xl border px-3 py-2.5 transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover",
                    isActive
                      ? "border-primary/25 bg-gradient-to-r from-primary/15 via-primary/[0.07] to-violet-500/10 text-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.55),0_12px_26px_-20px_var(--primary)] ring-1 ring-primary/10 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_12px_28px_-18px_var(--primary)]"
                      : "border-transparent text-muted-foreground hover:border-border/70 hover:bg-muted/40 hover:text-foreground",
                  )}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-gradient-to-b from-primary via-violet-500 to-sky-500"
                    />
                  )}
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-xl transition-all duration-200",
                      isActive
                        ? "bg-gradient-to-br from-primary to-violet-500 text-primary-foreground shadow-sm shadow-primary/25 dark:to-violet-300"
                        : "bg-muted/70 text-muted-foreground group-hover:bg-muted group-hover:text-foreground",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-[18px]" />
                  </span>
                  <span className="flex-1 text-[15px] leading-none font-medium">
                    {getItemLabel(item.key)}
                  </span>
                  <span
                    aria-hidden="true"
                    className="font-sans text-[10px] font-medium tracking-wider text-muted-foreground/45 tabular-nums"
                  >
                    0{index + 1}
                  </span>
                  <ChevronRightIcon
                    aria-hidden="true"
                    className="size-4 text-muted-foreground/50 transition-transform duration-200 group-hover:translate-x-0.5"
                  />
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => {
                onNavigate();
                openAi();
              }}
              className="group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-transparent px-3 py-2.5 text-left text-muted-foreground transition-all duration-200 outline-none hover:border-primary/25 hover:bg-primary/[0.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-violet-500/15 text-primary transition-transform group-hover:scale-105">
                <SparklesIcon aria-hidden="true" className="size-[18px]" />
              </span>
              <span className="flex-1">
                <span className="block text-[15px] leading-none font-medium">
                  {t("items.ai")}
                </span>
                <span className="mt-1 block text-[11px] leading-snug text-muted-foreground">
                  {t("items.aiHint")}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="font-sans text-[10px] font-medium tracking-wider text-muted-foreground/45 tabular-nums"
              >
                0{navigationItems.length + 1}
              </span>
              <ChevronRightIcon
                aria-hidden="true"
                className="size-4 text-muted-foreground/50 transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </button>
          </li>
        </ul>
      </nav>

      <div className="border-t border-border/60 p-4">
        <div className="rounded-2xl border border-border/60 bg-muted/30 p-1.5">
          <div className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2">
            <span className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <LanguagesIcon aria-hidden="true" className="size-4" />
              {t("labels.language")}
            </span>
            <LanguageToggle
              value={language}
              onChange={setStoredLanguage}
              label={t("labels.language")}
            />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2">
            <span className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <SunMoonIcon aria-hidden="true" className="size-4" />
              {t("labels.theme")}
            </span>
            <ThemeToggle labels={{ toggle: t("actions.toggleTheme") }} />
          </div>
        </div>
      </div>

      <SheetFooter className="gap-2.5 border-t border-border/60 bg-background/40 p-4">
        {user ? (
          <div className="grid gap-2.5">
            <Link
              href={getProfileRoute(user.role)}
              onClick={onNavigate}
              className="flex items-center gap-3 rounded-2xl border border-border/60 bg-background/50 p-3 outline-none transition-colors hover:border-primary/25 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <UserAvatar
                name={user.name}
                email={user.email}
                image={user.image}
                size="lg"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {user.name ?? "User"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {user.email ?? "No email available"}
                </p>
                <p className="mt-1 text-[10px] font-semibold tracking-wide text-primary uppercase">
                  {getUserRole(user.role)}
                </p>
              </div>
              <ChevronRightIcon
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground"
              />
            </Link>
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full"
              onClick={() => void onSignOut()}
            >
              <LogOutIcon className="size-4" />
              Sign out
            </Button>
          </div>
        ) : (
          <>
            <Link
              href={AUTH_ROUTES.login}
              onClick={onNavigate}
              className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-border/70 bg-background/60 text-sm font-medium text-foreground shadow-sm outline-none transition-all duration-200 hover:border-primary/25 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:bg-background/40 dark:hover:bg-muted/50"
            >
              {t("auth.login")}
            </Link>
            <Link
              href={AUTH_ROUTES.signUp}
              onClick={onNavigate}
              className={cn(
                buttonVariants({
                  size: "lg",
                  className:
                    "group/cta relative h-11 w-full gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-primary via-primary to-violet-600 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/25 dark:to-violet-300",
                }),
              )}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover/cta:translate-x-full"
              />
              <span className="relative">{t("auth.signUp")}</span>
              <ArrowRightIcon
                aria-hidden="true"
                className="relative size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5"
              />
            </Link>
          </>
        )}
      </SheetFooter>
    </SheetContent>
  );
}
