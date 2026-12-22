"use client";

import { useLocale } from "next-intl";
import { formatRelative } from "@/lib/admin/format";

export function TimeAgo({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  const locale = useLocale();
  return (
    <time
      dateTime={value}
      suppressHydrationWarning
      className={className}
    >
      {formatRelative(value, locale)}
    </time>
  );
}
