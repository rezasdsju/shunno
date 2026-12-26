import type { Metadata, Viewport } from "next";
import { Geist, Noto_Serif_Bengali } from "next/font/google";
import { IntlProvider } from "@/components/providers/intl-provider";
import { BengaliFont } from "@/components/providers/bengali-font";
import { ShunnoAiProvider } from "@/components/ai/shunno-ai-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { PwaManager } from "@/components/pwa/pwa-manager";
import { SkipLink } from "@/components/shared/skip-link";
import { Toaster } from "@/components/providers/toaster";
import { getSiteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const notoSerifBengali = Noto_Serif_Bengali({
  subsets: ["bengali"],
  variable: "--font-noto-bengali",
  display: "swap",
  preload: false,
});

const SITE_TITLE = "SHUNNO — Learn Smarter. Prepare Better. Achieve More.";
const SITE_DESCRIPTION =
  "Access quality study materials, practice questions, online examinations, and essential learning resources—all in one place.";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: SITE_TITLE,
    template: "%s | SHUNNO",
  },
  description: SITE_DESCRIPTION,
  applicationName: "SHUNNO",
  keywords: [
    "SHUNNO",
    "question bank",
    "online examinations",
    "study materials",
    "practice tests",
    "education",
    "assessment",
  ],
  authors: [{ name: "SHUNNO" }],
  creator: "SHUNNO",
  publisher: "SHUNNO",
  category: "education",
  openGraph: {
    type: "website",
    siteName: "SHUNNO",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_US",
    alternateLocale: ["bn_BD"],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  formatDetection: {
    telephone: false,
  },
  appleWebApp: {
    capable: true,
    title: "SHUNNO",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={cn("font-sans", geist.variable, notoSerifBengali.variable)}
    >
      <body>
        <ThemeProvider>
<IntlProvider>
          <BengaliFont />
          <SkipLink />
            <ShunnoAiProvider>{children}</ShunnoAiProvider>
            <PwaManager />
          </IntlProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
