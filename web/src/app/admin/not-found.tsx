"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeftIcon, CompassIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function AdminNotFound() {
  const t = useTranslations("Admin.notFound");

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-12 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <CompassIcon aria-hidden="true" className="size-6" />
      </span>
      <h1 className="mt-4 text-lg font-semibold tracking-tight">
        {t("title")}
      </h1>
      <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
        {t("description")}
      </p>
      <Link
        href="/admin"
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "mt-5 h-9 gap-1.5",
        })}
      >
        <ArrowLeftIcon aria-hidden="true" />
        {t("back")}
      </Link>
    </div>
  );
}
