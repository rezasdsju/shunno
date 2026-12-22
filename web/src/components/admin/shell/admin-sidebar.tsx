"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ExternalLinkIcon, SparklesIcon } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import {
  ADMIN_NAV_SECTIONS,
  isAdminNavActive,
} from "@/config/admin-navigation";
import { cn } from "@/lib/utils";

export function AdminSidebarNav({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const t = useTranslations("Admin.shell");

  return (
    <nav
      aria-label={t("console")}
      className={cn(
        "flex-1 overflow-y-auto overflow-x-hidden py-3 [scrollbar-width:thin]",
        collapsed ? "px-2" : "px-3",
      )}
    >
      {ADMIN_NAV_SECTIONS.map((section) => (
        <div key={section.id} className={cn("pb-2", collapsed && "pt-1")}>
          {collapsed ? (
            <div aria-hidden="true" className="mx-auto my-2 h-px w-6 bg-sidebar-border" />
          ) : (
            <p className="px-2.5 pt-2 pb-1.5 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground/80 uppercase">
              {t(`sections.${section.id}`)}
            </p>
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const active = isAdminNavActive(item.href, pathname);
              const Icon = item.icon;
              const label = t(`nav.${item.key}`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex items-center rounded-lg text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                      collapsed ? "justify-center px-0 py-2" : "gap-2.5 px-2.5 py-2",
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    )}
                  >
                    {active ? (
                      <span
                        aria-hidden="true"
                        className="absolute top-1/2 left-0 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary"
                      />
                    ) : null}
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "size-4 shrink-0",
                        active
                          ? "text-primary"
                          : "text-muted-foreground group-hover:text-foreground",
                      )}
                    />
                    {collapsed ? (
                      <span className="sr-only">{label}</span>
                    ) : (
                      <>
                        <span className="min-w-0 flex-1 truncate">{label}</span>
                        {active ? (
                          <span className="size-1.5 rounded-full bg-primary" />
                        ) : null}
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {!collapsed ? (
        <div className="mt-2 rounded-xl border border-border/70 bg-background/60 p-3">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-foreground">
            <SparklesIcon aria-hidden="true" className="size-3.5 text-primary" />
            {t("previewData")}
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            {t("previewHint")}
          </p>
        </div>
      ) : null}
    </nav>
  );
}

export function AdminSidebarBrand({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const t = useTranslations("Admin.shell");
  return (
    <div
      className={cn(
        "flex h-14 shrink-0 items-center border-b border-sidebar-border",
        collapsed ? "justify-center px-2" : "justify-between gap-2 px-4",
      )}
    >
      <BrandLogo
        onClick={onNavigate}
        markClassName="size-8 rounded-[0.65rem]"
        wordmarkClassName={cn("text-[15px]", collapsed && "sr-only")}
        className={cn(collapsed && "justify-center")}
      />
      {!collapsed ? (
        <span className="shrink-0 rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-primary uppercase">
          {t("console")}
        </span>
      ) : null}
    </div>
  );
}

export function AdminSidebarFooter({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const t = useTranslations("Admin.shell");
  const locale = useLocale();
  return (
    <div
      className={cn(
        "shrink-0 border-t border-sidebar-border p-2.5",
        collapsed && "flex flex-col items-center gap-1",
      )}
    >
      <Link
        href="/"
        onClick={onNavigate}
        title={collapsed ? t("backToSite") : undefined}
        className={cn(
          "inline-flex items-center rounded-lg text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
          collapsed ? "size-9 justify-center" : "w-full gap-2 px-2.5 py-2",
          locale === "bn" && "font-bengali",
        )}
      >
        <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
        {collapsed ? null : <span>{t("backToSite")}</span>}
      </Link>
    </div>
  );
}
