"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { PanelLeftCloseIcon, PanelLeftOpenIcon, XIcon } from "lucide-react";
import { AdminSearch } from "@/components/admin/shell/admin-search";
import {
  AdminSidebarBrand,
  AdminSidebarFooter,
  AdminSidebarNav,
} from "@/components/admin/shell/admin-sidebar";
import { AdminTopbar } from "@/components/admin/shell/admin-topbar";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const SIDEBAR_STORAGE_KEY = "shunno-admin-sidebar-collapsed-v1";

export function AdminShell({ children }: { children: ReactNode }) {
  const t = useTranslations("Admin.shell");
  const tCommon = useTranslations("Admin.common");
  const tNav = useTranslations("Navigation");
  const locale = useLocale();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchNonce, setSearchNonce] = useState(0);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Sidebar width preference is non-critical.
      }
      return next;
    });
  }, []);

  const openSearch = useCallback(() => {
    setSearchNonce((current) => current + 1);
    setSearchOpen(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div
      lang={locale}
      className={cn(
        "min-h-svh bg-background text-foreground",
        locale === "bn" && "font-bengali",
      )}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        {tNav("actions.skipToContent")}
      </a>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex",
          collapsed ? "w-[68px]" : "w-64",
        )}
      >
        <AdminSidebarBrand collapsed={collapsed} />
        <AdminSidebarNav collapsed={collapsed} />
        <div className="shrink-0 border-t border-sidebar-border p-2">
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? t("expandSidebar") : t("collapseSidebar")}
            title={collapsed ? t("expandSidebar") : t("collapseSidebar")}
            className={cn(
              "inline-flex w-full cursor-pointer items-center rounded-lg text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              collapsed ? "size-9 justify-center" : "gap-2 px-2.5 py-2",
            )}
          >
            {collapsed ? (
              <PanelLeftOpenIcon aria-hidden="true" className="size-4" />
            ) : (
              <>
                <PanelLeftCloseIcon aria-hidden="true" className="size-4" />
                <span>{t("collapseSidebar")}</span>
              </>
            )}
          </button>
        </div>
        <AdminSidebarFooter collapsed={collapsed} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-72 max-w-[85vw] gap-0 bg-sidebar p-0"
        >
          <SheetHeader className="flex h-14 shrink-0 flex-row items-center justify-between gap-2 space-y-0 border-b border-sidebar-border px-4 py-0">
            <SheetTitle className="sr-only">{t("console")}</SheetTitle>
            <SheetDescription className="sr-only">
              {t("previewHint")}
            </SheetDescription>
            <BrandLogo
              onClick={() => setMobileOpen(false)}
              markClassName="size-8 rounded-[0.65rem]"
              wordmarkClassName="text-[15px]"
            />
            <SheetClose
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("closeMenu")}
                />
              }
            >
              <XIcon aria-hidden="true" />
            </SheetClose>
          </SheetHeader>
          <AdminSidebarNav onNavigate={() => setMobileOpen(false)} />
          <AdminSidebarFooter onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div
        className={cn(
          "flex min-h-svh flex-col transition-[padding] duration-200",
          collapsed ? "lg:pl-[68px]" : "lg:pl-64",
        )}
      >
        <AdminTopbar
          onOpenNav={() => setMobileOpen(true)}
          onOpenSearch={openSearch}
        />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1480px] flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8"
        >
          {children}
        </main>
        <footer className="border-t border-border/60 px-4 py-3 text-[11px] text-muted-foreground sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <span>{tCommon("demoNotice")}</span>
            <span>{t("previewHint")}</span>
          </div>
        </footer>
      </div>

      <AdminSearch
        key={searchNonce}
        open={searchOpen}
        onOpenChange={setSearchOpen}
      />
    </div>
  );
}

export function AdminShellLoading() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-background">
      <span
        role="status"
        aria-label="Loading admin console"
        className="size-6 animate-spin rounded-full border-2 border-border border-t-primary"
      />
    </div>
  );
}
