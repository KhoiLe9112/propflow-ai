"use client";

import Link from "next/link";
import { ApiStatusBadge } from "@/components/auth/ApiStatusBadge";
import { useAuth } from "@/components/auth/AuthContext";
import { DemoModeBadge } from "@/components/auth/DemoModeBadge";
import { useApp } from "@/components/layout/AppProviders";
import { Logo } from "@/components/ui/Logo";

export function AppFooter() {
  const { mode } = useAuth();
  const { apiStatus } = useApp();
  const isMockDemo = mode === "demo" && apiStatus === "mock";

  return (
    <footer className="border-t border-line bg-card">
      <div className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-secondary">
              Modern real estate marketplace portfolio showcasing natural-language property search,
              interactive Leaflet maps, real-time mortgage modeling, and an Agent CRM pipeline.
            </p>
            <div className="mt-3">
              {isMockDemo ? <DemoModeBadge /> : <ApiStatusBadge status={apiStatus} />}
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-ink-primary">Explore</h3>
            <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
              <li>
                <Link href="/" className="transition hover:text-ink-primary">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/buy" className="transition hover:text-ink-primary">
                  Buy Homes &amp; Map Search
                </Link>
              </li>
              <li>
                <Link href="/crm" className="transition hover:text-ink-primary">
                  Agent CRM Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-ink-primary">Architecture Notes</h3>
            <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
              <li>Next.js 15 App Router · React 19 · TypeScript</li>
              <li>Leaflet + OpenStreetMap basemaps</li>
              <li>
                {isMockDemo
                  ? "Adapter-ready for Spring Boot 3 + PostgreSQL"
                  : "Spring Boot 3 + PostgreSQL backend (REST / JWT)"}
              </li>
              <li>Rule-based AI parser (LLM API upgrade-ready)</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-line-subtle pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} PropFlow AI. Independent portfolio project built with
            fictional U.S. property &amp; agent data.
          </p>
          <p>
            Photography via Unsplash License · Map tiles &copy; OpenStreetMap contributors
          </p>
        </div>
      </div>
    </footer>
  );
}
