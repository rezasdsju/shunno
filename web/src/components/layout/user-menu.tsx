"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronDownIcon, LogOutIcon, UserRoundIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { getProfileRoute } from "@/lib/roles";
import {
  Popover,
  PopoverDescription,
  PopoverPopup,
  PopoverPositioner,
  PopoverPortal,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "cn";

export type UserMenuUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
};

type UserMenuProps = {
  user: UserMenuUser | null;
  variant?: "desktop" | "mobile";
  onSignOut: () => void | Promise<void>;
  labels?: {
    signOut?: string;
    role?: string;
    openMenu?: string;
    profile?: string;
  };
};

export function getUserRole(role?: string | null) {
  return role === "admin" || role === "administrator"
    ? "Administrator"
    : "Student";
}

export function UserMenu({
  user,
  variant = "desktop",
  onSignOut,
  labels,
}: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const tProfile = useTranslations("Profile");

  if (!user) {
    return null;
  }

  const isMobile = variant === "mobile";

  async function handleSignOut() {
    setOpen(false);
    await onSignOut();
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<button
            type="button"
            aria-label={
              labels?.openMenu ??
              `Open account menu for ${user.name ?? "account"}`
            }
            className={cn(
              "group/user relative inline-flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              isMobile
                ? "hover:bg-muted/70"
                : "border-border/70 bg-background/60 shadow-sm hover:border-primary/25 hover:bg-muted/70",
            )}
          />
        }
      >
        <UserAvatar
          name={user.name}
          email={user.email}
          image={user.image}
          size="sm"
        />
        {!isMobile ? (
          <ChevronDownIcon
            aria-hidden="true"
            className="size-3.5 text-muted-foreground"
          />
        ) : null}
      </PopoverTrigger>
        <PopoverPortal>
          <PopoverPositioner sideOffset={10} align="end">
            <PopoverPopup>
              <div className="flex items-start gap-3 px-2 py-2">
                <UserAvatar
                  name={user.name}
                  email={user.email}
                  image={user.image}
                  size="lg"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <PopoverTitle className="truncate text-sm">
                    {user.name ?? "User"}
                  </PopoverTitle>
                  <PopoverDescription className="truncate">
                    {user.email ?? "No email available"}
                  </PopoverDescription>
                  <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-primary uppercase">
                    {labels?.role ?? getUserRole(user.role)}
                  </span>
                </div>
              </div>
              <div className="my-1 h-px bg-border/70" />
              <Link
                href={getProfileRoute(user.role)}
                onClick={() => setOpen(false)}
                className="flex h-9 w-full items-center gap-2 rounded-xl px-2.5 text-sm font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <UserRoundIcon aria-hidden="true" className="size-4 text-primary" />
                {labels?.profile ?? tProfile("menuLabel")}
              </Link>
              <Button
                type="button"
                variant="ghost"
                className="h-9 w-full justify-start gap-2 rounded-xl px-2.5 text-sm font-medium"
                onClick={handleSignOut}
              >
                <LogOutIcon className="size-4" />
                {labels?.signOut ?? "Sign out"}
              </Button>
            </PopoverPopup>
          </PopoverPositioner>
        </PopoverPortal>
    </Popover>
  );
}