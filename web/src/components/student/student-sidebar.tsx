"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { HouseIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { BrandMark } from "@/components/shared/brand-logo";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import {
  STUDENT_NAV_GROUPS,
  type StudentNavItem,
} from "@/config/student-navigation";
import { isActiveRoute } from "@/config/navigation";

type StudentSidebarProps = {
  onNavigate?: () => void;
  collapsed?: boolean;
};

function NavItem({
  item,
  pathname,
  onNavigate,
  collapsed,
}: {
  item: StudentNavItem;
  pathname: string;
  onNavigate?: () => void;
  collapsed: boolean;
}) {
  const t = useTranslations("Student.nav");
  const label = t(item.labelKey);
  const active = isActiveRoute(item.href, pathname);

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      className={cn(
        "group relative flex items-center rounded-xl text-[13px] font-medium outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        collapsed ? "justify-center px-2 py-2" : "gap-3 px-3 py-2",
        active
          ? "bg-primary/10 text-primary shadow-[inset_0_1px_0_0_rgba(255,255,255,0.5)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
          : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
      )}
    >
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-lg transition-colors",
          collapsed ? "size-9" : "size-8",
          active
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground group-hover:bg-background group-hover:text-foreground",
        )}
      >
        <item.icon
          aria-hidden="true"
          className={collapsed ? "size-5" : "size-4"}
        />
      </span>
      {!collapsed ? <span className="flex-1 truncate">{label}</span> : null}
      {active ? (
        <span
          aria-hidden="true"
          className={cn(
            "size-1.5 rounded-full bg-primary",
            collapsed && "absolute right-1",
          )}
        />
      ) : null}
    </Link>
  );
}

export function StudentSidebar({
  onNavigate,
  collapsed = false,
}: StudentSidebarProps) {
  const pathname = usePathname();
  const t = useTranslations("Student.sidebar");
  const tGroups = useTranslations("Student.sidebar.groups") as (
    key: string,
  ) => string;
  const tRoles = useTranslations("Student.roles");
  const { data: session } = authClient.useSession();
  const user = session?.user ?? null;

  return (
    <div className="flex h-full flex-col">
      <div className={cn("border-b border-border/70", collapsed ? "px-2 py-4" : "px-4 py-4")}>
        <Link
          href="/dashboard/student"
          onClick={onNavigate}
          className={cn(
            "flex items-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            collapsed ? "justify-center" : "gap-2.5",
          )}
        >
          <BrandMark className="size-8 rounded-[0.65rem]" />
          {!collapsed ? (
            <span className="min-w-0">
              <span className="block text-[10px] font-semibold tracking-[0.18em] text-primary uppercase">
                SHUNNO
              </span>
              <span className="block truncate text-sm font-semibold">
                {t("title")}
              </span>
            </span>
          ) : null}
        </Link>
      </div>

      <nav
        aria-label={t("navigationLabel")}
        className={cn(
          "flex-1 overflow-y-auto",
          collapsed ? "px-2 py-3" : "px-3 py-4",
          collapsed ? "space-y-3" : "space-y-5",
        )}
      >
        {STUDENT_NAV_GROUPS.map((group) => (
          <div key={group.key} className="space-y-1.5">
            {!collapsed ? (
              <p className="px-3 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {tGroups(group.labelKey)}
              </p>
            ) : null}
            {group.items.map((item) => (
              <NavItem
                key={item.key}
                item={item}
                pathname={pathname}
                onNavigate={onNavigate}
                collapsed={collapsed}
              />
            ))}
          </div>
        ))}
      </nav>

      <div className={cn("space-y-2 border-t border-border/70", collapsed ? "p-2" : "p-3")}>
        <Link
          href="/"
          onClick={onNavigate}
          title={collapsed ? t("backHome") : undefined}
          className={cn(
            "inline-flex items-center rounded-lg text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            collapsed ? "size-9 justify-center" : "w-full gap-2 px-2.5 py-2",
          )}
        >
          <HouseIcon aria-hidden="true" className="size-3.5 shrink-0" />
          {collapsed ? null : <span>{t("backHome")}</span>}
        </Link>
        <div
          className={cn(
            "flex items-center rounded-xl border border-border/70 bg-muted/30",
            collapsed ? "justify-center p-1.5" : "gap-3 p-2.5",
          )}
        >
          <span title={user?.name ?? undefined}>
            <UserAvatar
              name={user?.name}
              email={user?.email}
              image={user?.image}
              size="sm"
            />
          </span>
          {!collapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold">
                {user?.name ?? tRoles("student")}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {user?.email ?? ""}
              </p>
              <p className="mt-1 text-[10px] font-medium text-primary">
                {tRoles("student")}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}