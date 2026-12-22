"use client";

import { useEffect } from "react";
import { useLocale } from "next-intl";

export function BengaliFont() {
  const locale = useLocale();

  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.classList.toggle("font-bengali", locale === "bn");
  }, [locale]);

  return null;
}