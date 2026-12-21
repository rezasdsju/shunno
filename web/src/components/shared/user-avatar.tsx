"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "cn";

type UserAvatarProps = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizes = {
  sm: "size-8",
  md: "size-9",
  lg: "size-11",
} as const;

const textSizes = {
  sm: "text-[11px]",
  md: "text-xs",
  lg: "text-sm",
} as const;

const pixelSizes = {
  sm: 32,
  md: 36,
  lg: 44,
} as const;

function getInitials(
  name?: string | null,
  email?: string | null,
): string {
  const source = name?.trim() || email?.split("@")[0]?.trim() || "U";
  const parts = source.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    const first = Array.from(parts[0] ?? "").slice(0, 1).join("");
    const second = Array.from(parts[1] ?? "").slice(0, 1).join("");
    if (first || second) {
      return `${first}${second}`.toUpperCase();
    }
  }

  return Array.from(source)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "U";
}

export function UserAvatar({
  name,
  email,
  image,
  size = "sm",
  className,
}: UserAvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const avatarSrc = image && !imageFailed ? image : null;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-gradient-to-br from-primary via-violet-500 to-sky-500 text-primary-foreground ring-ring/20 relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 select-none",
        sizes[size],
        className,
      )}
    >
      {avatarSrc ? (
        <Image
          src={avatarSrc}
          alt=""
          width={pixelSizes[size]}
          height={pixelSizes[size]}
          className="size-full object-cover"
          loading="lazy"
          unoptimized
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span
          className={cn(
            "font-semibold leading-none",
            textSizes[size],
          )}
        >
          {getInitials(name, email)}
        </span>
      )}
    </span>
  );
}