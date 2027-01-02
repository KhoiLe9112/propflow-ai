import type { Metadata } from "next";
import localFont from "next/font/local";
import { PropFlowAssist } from "@/components/assist/PropFlowAssist";
import { ConnectionBanner } from "@/components/auth/ConnectionBanner";
import { LoginModal } from "@/components/auth/LoginModal";
import { PropertyDetailModal } from "@/components/detail/PropertyDetailModal";
import { AppFooter } from "@/components/layout/AppFooter";
import { AppHeader } from "@/components/layout/AppHeader";
import { AppProviders } from "@/components/layout/AppProviders";
import "./globals.css";

const lora = localFont({
  src: "./fonts/lora-latin.woff2",
  weight: "500 700",
  style: "normal",
  variable: "--font-lora",
  display: "swap",
});

const plusJakarta = localFont({
  src: "./fonts/plus-jakarta-sans-latin.woff2",
  weight: "500 800",
  style: "normal",
  variable: "--font-jakarta",
  display: "swap",
});

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PropFlow AI — Real Estate Search, Interactive Map & Agent CRM",
  description:
    "Modern real estate marketplace featuring natural-language AI search, Leaflet/OpenStreetMap interactive maps, mortgage modeling, and an Agent CRM pipeline.",
  icons: {
    icon: "/favicon.svg",
  },
};

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var saved = localStorage.getItem('propflow_theme');
    var t = (saved === 'light' || saved === 'dark')
      ? saved
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${lora.variable} ${plusJakarta.variable} ${inter.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col font-body antialiased">
        <AppProviders>
          <AppHeader />
          <ConnectionBanner />
          <main className="flex-1">{children}</main>
          <AppFooter />
          <PropertyDetailModal />
          <LoginModal />
          <PropFlowAssist />
        </AppProviders>
      </body>
    </html>
  );
}
