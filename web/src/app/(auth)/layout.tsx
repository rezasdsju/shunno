import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/layout/site-header";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className="bg-background flex min-h-[calc(100svh-4.5rem)] items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </>
  );
}
