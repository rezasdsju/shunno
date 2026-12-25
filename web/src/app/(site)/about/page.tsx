import type { Metadata } from "next";
import { AboutContent } from "@/components/about/about-content";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about SHUNNO's mission, vision, live learning features, and database-driven engineering principles.",
};

export default function AboutPage() {
  return <AboutContent />;
}
