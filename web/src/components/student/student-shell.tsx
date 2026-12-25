"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import {
  Sheet,
  SheetContent,
} from "@/components/ui/sheet";
import { buttonVariants } from "@/components/ui/button";
import { StudentSearch } from "@/components/student/student-search";
import { StudentSidebar } from "@/components/student/student-sidebar";
import { StudentTopbar } from "@/components/student/student-topbar";
import { cn } from "@/lib/utils";
import { GraduationCapIcon } from "lucide-react";

const SIDEBAR_STORAGE_KEY = "shunno-student-sidebar-collapsed";

export function StudentShell({ children }: { children: ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchNonce, setSearchNonce] = useState(0);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const t = useTranslations("Student.shell");
  const tActions = useTranslations("Student.actions");
  const locale = useLocale();
  const user = session?.user ?? null;
  const fontClassName = locale === "bn" ? "font-bengali" : "";

  const toggleCollapsed = () => {
    setCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(
          SIDEBAR_STORAGE_KEY,
          next ? "1" : "0",
        );
      } catch {
        // Sidebar width preference is non-critical.
      }
      return next;
    });
  };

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

  async function handleSignOut() {
    try {
      await authClient.signOut();
      toast.success(tActions("signOutSuccess"));
      router.replace("/");
      router.refresh();
    } catch {
      toast.error(tActions("signOutError"), {
        description: tActions("signOutErrorHint"),
      });
    }
  }

  if (isPending) {
    return (
      <div
        className={cn(
          "flex min-h-svh flex-col items-center justify-center gap-3 bg-background px-6",
          fontClassName,
        )}
      >
        <span
          aria-hidden="true"
          className="size-7 animate-spin rounded-full border-2 border-border border-t-primary"
        />
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div
        className={cn(
          "flex min-h-svh items-center justify-center bg-muted/20 px-4 py-10",
          fontClassName,
        )}
      >
        <div className="w-full max-w-md rounded-2xl border border-border/70 bg-card p-8 text-center shadow-sm">
          <span className="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-2xl">
            <GraduationCapIcon aria-hidden="true" className="size-6" />
          </span>
          <h1 className="mt-4 text-xl font-semibold tracking-tight">
            {t("signInTitle")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {t("signInDescription")}
          </p>
          <Link
            href="/login"
            className={buttonVariants({
              size: "lg",
              className:
                "mt-6 h-10 w-full rounded-xl text-sm font-semibold",
            })}
          >
            {t("signInCta")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <div
          className={cn(
            "min-h-svh bg-muted/20",
            fontClassName,
          )}
        >
          <aside
            className={cn(
              "fixed inset-y-0 left-0 z-30 hidden border-r border-border/70 bg-background lg:block",
              collapsed ? "w-16" : "w-64",
            )}
          >
            <StudentSidebar collapsed={collapsed} />
          </aside>

          <div className={collapsed ? "lg:pl-16" : "lg:pl-64"}>
            <StudentTopbar
              user={user}
              collapsed={collapsed}
              onToggleCollapsed={toggleCollapsed}
              onOpenSearch={openSearch}
              onSignOut={handleSignOut}
            />
            <main
              id="main-content"
              className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
            >
              {children}
            </main>
          </div>

          <SheetContent
            side="left"
            className="w-[min(22rem,90vw)] border-r p-0"
          >
            <StudentSidebar
              onNavigate={() => setMobileOpen(false)}
              collapsed={false}
            />
          </SheetContent>
        </div>
      </Sheet>

      <StudentSearch
        key={searchNonce}
        open={searchOpen}
        onOpenChange={setSearchOpen}
      />
    </>
  );
}
