"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ChevronDownIcon,
  MenuIcon,
  PlusIcon,
  SearchIcon,
} from "lucide-react";
import { AdminNotifications } from "@/components/admin/shell/admin-notifications";
import { UserMenu } from "@/components/layout/user-menu";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverPopup,
  PopoverPositioner,
  PopoverPortal,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  ADMIN_QUICK_CREATE,
  findActiveAdminNav,
} from "@/config/admin-navigation";
import { authClient } from "@/lib/auth-client";
import { CURRENT_ADMIN } from "@/lib/admin/seed";
import { setStoredLanguage } from "@/lib/language";

export function AdminTopbar({
  onOpenNav,
  onOpenSearch,
}: {
  onOpenNav: () => void;
  onOpenSearch: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("Admin.shell");
  const tNav = useTranslations("Navigation");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const { data: session } = authClient.useSession();
  const [createOpen, setCreateOpen] = useState(false);

  const activeItem = findActiveAdminNav(pathname);
  const pageTitle = activeItem ? t(`nav.${activeItem.key}`) : t("console");
  const pageDescription = activeItem
    ? t(`navDescriptions.${activeItem.key}`)
    : undefined;

  const sessionUser = session?.user;
  const user = sessionUser
    ? {
        name: sessionUser.name,
        email: sessionUser.email,
        image: sessionUser.image,
        role: "admin",
      }
    : {
        name: CURRENT_ADMIN.name,
        email: CURRENT_ADMIN.email,
        role: "admin",
      };
  const roleLabel = sessionUser
    ? tEnums("role.admin")
    : tEnums(`role.${CURRENT_ADMIN.role}`);

  async function handleSignOut() {
    if (sessionUser) {
      try {
        await authClient.signOut();
        router.replace("/");
        router.refresh();
      } catch {
        // Ignore network errors in the preview; the user can retry.
      }
      return;
    }
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-20 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="flex h-14 items-center gap-2 px-3 sm:px-5 lg:px-6">
        <Button
          variant="ghost"
          size="icon-sm"
          className="lg:hidden"
          aria-label={t("openMenu")}
          onClick={onOpenNav}
        >
          <MenuIcon aria-hidden="true" />
        </Button>

        <div className="hidden min-w-0 sm:block">
          <p className="truncate text-sm leading-tight font-semibold">
            {pageTitle}
          </p>
          {pageDescription ? (
            <p className="hidden truncate text-[10px] leading-tight text-muted-foreground lg:block">
              {pageDescription}
            </p>
          ) : null}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={t("searchPlaceholder")}
            className="hidden h-9 w-52 cursor-pointer items-center gap-2 rounded-lg border border-border/70 bg-background/70 px-2.5 text-left text-xs text-muted-foreground shadow-xs transition-colors outline-none hover:border-primary/25 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:inline-flex xl:w-64"
          >
            <SearchIcon aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{t("searchPlaceholder")}</span>
            <kbd className="hidden shrink-0 rounded border border-border/70 bg-muted/60 px-1.5 py-0.5 font-sans text-[10px] text-muted-foreground lg:inline-block">
              {t("shortcut")}
            </kbd>
          </button>
          <Button
            variant="outline"
            size="icon-sm"
            className="md:hidden"
            aria-label={t("searchPlaceholder")}
            onClick={onOpenSearch}
          >
            <SearchIcon aria-hidden="true" />
          </Button>

          <Popover open={createOpen} onOpenChange={setCreateOpen}>
            <PopoverTrigger
              render={
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 rounded-lg px-2.5"
                  aria-label={t("quickCreate")}
                />
              }
            >
              <PlusIcon aria-hidden="true" />
              <span className="hidden sm:inline">{t("quickCreate")}</span>
              <ChevronDownIcon
                aria-hidden="true"
                className="hidden size-3 opacity-60 sm:inline"
              />
            </PopoverTrigger>
            <PopoverPortal>
              <PopoverPositioner sideOffset={8} align="end">
                <PopoverPopup className="w-56 gap-0.5 p-1.5">
                  {ADMIN_QUICK_CREATE.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.key}
                        href={item.href}
                        onClick={() => setCreateOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none transition-colors hover:bg-muted focus-visible:bg-muted"
                      >
                        <Icon
                          aria-hidden="true"
                          className="size-4 shrink-0 text-muted-foreground"
                        />
                        <span className="truncate">{tActions(item.key)}</span>
                      </Link>
                    );
                  })}
                </PopoverPopup>
              </PopoverPositioner>
            </PopoverPortal>
          </Popover>

          <AdminNotifications />

          <LanguageToggle
            value={locale}
            onChange={setStoredLanguage}
            label={tNav("labels.language")}
            className="hidden md:inline-flex"
          />
          <ThemeToggle labels={{ toggle: tNav("actions.toggleTheme") }} />

          <span aria-hidden="true" className="mx-0.5 hidden h-5 w-px bg-border/80 sm:block" />

          <UserMenu
            user={user}
            variant="desktop"
            onSignOut={handleSignOut}
            labels={{
              signOut: t("signOut"),
              role: roleLabel,
              openMenu: `${t("signedInAs")} ${user.name ?? ""}`.trim(),
            }}
          />
        </div>
      </div>
    </header>
  );
}
