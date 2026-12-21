import type { Metadata } from "next";
import { HeroSection } from "@/components/home/hero-section";
import { getSiteUrl } from "@/lib/site";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const siteUrl = getSiteUrl();

const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "NEERAV",
  url: siteUrl,
  description:
    "Access quality study materials, practice questions, online examinations, and essential learning resources—all in one place.",
  inLanguage: ["en", "bn"],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <main id="main-content" tabIndex={-1} className="outline-none">
        <HeroSection />
      </main>
    </>
  );
}
