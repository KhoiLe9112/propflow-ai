"use client";

import { Heart, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ApiStatusBadge } from "@/components/auth/ApiStatusBadge";
import { useAuth } from "@/components/auth/AuthContext";
import { AuthMenu } from "@/components/auth/AuthMenu";
import { DemoModeBadge } from "@/components/auth/DemoModeBadge";
import { useApp } from "@/components/layout/AppProviders";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/formatters";

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, role, isAuthenticated, switchDemoRole } = useAuth();
  const { theme, toggleTheme, savedIds, stats, setFilters, apiStatus } = useApp();

  const isHome = pathname === "/";
  const isBuy = pathname?.startsWith("/buy") ?? false;
  const isCrm = pathname?.startsWith("/crm") ?? false;
  const showLeadBadge =
    mode === "demo"
      ? stats.newLeads > 0
      : isAuthenticated && (role === "AGENT" || role === "ADMIN") && stats.newLeads > 0;

  const handleOpenSaved = () => {
    setFilters((prev) => ({ ...prev, savedOnly: true }));
    router.push("/buy");
  };

  const handleRoleSwitch = (nextRole: "BUYER" | "AGENT") => {
    switchDemoRole(nextRole);
    if (nextRole === "AGENT") {
      router.push("/crm");
    } else if (isCrm) {
      router.push("/buy");
    }
  };

  return (
    <header className="sticky top-0 z-40 h-16 w-full border-b border-line-subtle bg-[var(--bg-header)] backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-5">
        {/* Left: Brand Logo + Mode/Connection Badge */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/"
            onClick={() => {
              if (mode === "demo") switchDemoRole("BUYER");
            }}
            className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
            aria-label="PropFlow AI Home"
          >
            <Logo />
          </Link>
          {mode === "demo" ? (
            <DemoModeBadge className="hidden lg:inline-flex" />
          ) : (
            <ApiStatusBadge status={apiStatus} className="hidden lg:inline-flex" />
          )}
        </div>

        {/* Center: Primary Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          <Link
            href="/"
            onClick={() => {
              if (mode === "demo") switchDemoRole("BUYER");
            }}
            className={cn(
              "rounded-full px-3.5 py-2 text-sm font-semibold transition",
              isHome
                ? "bg-sunken text-ink-primary"
                : "text-ink-secondary hover:bg-sunken hover:text-ink-primary",
            )}
          >
            Home
          </Link>
          <Link
            href="/buy"
            onClick={() => {
              if (mode === "demo") switchDemoRole("BUYER");
            }}
            className={cn(
              "rounded-full px-3.5 py-2 text-sm font-semibold transition",
              isBuy
                ? "bg-sunken text-ink-primary"
                : "text-ink-secondary hover:bg-sunken hover:text-ink-primary",
            )}
          >
            Buy
          </Link>
          {mode === "jwt" && (
            <Link
              href="/crm"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition",
                isCrm
                  ? "bg-sunken text-ink-primary"
                  : "text-ink-secondary hover:bg-sunken hover:text-ink-primary",
              )}
            >
              <span>Agent CRM</span>
              {showLeadBadge && (
                <span className="rounded-full bg-accent px-1.5 text-[10px] font-bold text-[var(--on-accent)] tabular-nums-lining">
                  {stats.newLeads}
                </span>
              )}
            </Link>
          )}
        </nav>

        {/* Right: Mode Controls + Saved + Theme */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {mode === "demo" ? (
            <>
              {/* Phase 1 Demo Mode: 1-Click Buyer <-> Agent CRM segmented toggle (preserved 100%) */}
              <div
                role="group"
                aria-label="Workspace mode switcher"
                className="hidden items-center rounded-full border border-line bg-sunken p-0.5 sm:inline-flex"
              >
                <button
                  type="button"
                  aria-pressed={!isCrm && role === "BUYER"}
                  onClick={() => handleRoleSwitch("BUYER")}
                  className={cn(
                    "h-8 rounded-full px-3 text-xs font-semibold transition",
                    !isCrm
                      ? "bg-primary text-[var(--on-primary)] shadow-sm"
                      : "text-ink-secondary hover:text-ink-primary",
                  )}
                >
                  Buyer
                </button>
                <button
                  type="button"
                  aria-pressed={isCrm || role === "AGENT"}
                  onClick={() => handleRoleSwitch("AGENT")}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition",
                    isCrm
                      ? "bg-primary text-[var(--on-primary)] shadow-sm"
                      : "text-ink-secondary hover:text-ink-primary",
                  )}
                >
                  <span>Agent CRM</span>
                  {stats.newLeads > 0 && (
                    <span className="rounded-full bg-accent px-1.5 text-[10px] font-bold text-[var(--on-accent)] tabular-nums-lining">
                      {stats.newLeads}
                    </span>
                  )}
                </button>
              </div>

              {/* Mobile compact nav pills (Demo Mode) */}
              <div className="flex items-center gap-1 sm:hidden">
                <Link
                  href="/buy"
                  onClick={() => switchDemoRole("BUYER")}
                  className={cn(
                    "inline-flex h-9 items-center rounded-full px-2.5 text-xs font-semibold transition",
                    isBuy ? "bg-primary text-[var(--on-primary)]" : "bg-sunken text-ink-secondary",
                  )}
                >
                  Buy
                </Link>
                <Link
                  href="/crm"
                  onClick={() => switchDemoRole("AGENT")}
                  className={cn(
                    "inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-semibold transition",
                    isCrm ? "bg-primary text-[var(--on-primary)]" : "bg-sunken text-ink-secondary",
                  )}
                >
                  <span>CRM</span>
                  <span className="rounded-full bg-accent px-1.5 text-[10px] font-bold text-[var(--on-accent)] tabular-nums-lining">
                    {stats.newLeads}
                  </span>
                </Link>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/buy"
                className={cn(
                  "inline-flex h-9 items-center rounded-full px-2.5 text-xs font-semibold transition sm:hidden",
                  isBuy ? "bg-primary text-[var(--on-primary)]" : "bg-sunken text-ink-secondary",
                )}
              >
                Buy
              </Link>
              <AuthMenu />
            </>
          )}

          <button
            type="button"
            onClick={handleOpenSaved}
            aria-label={`Saved homes (${savedIds.length})`}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-2.5 text-xs font-semibold text-ink-primary transition hover:bg-sunken sm:px-3",
              mode === "jwt" && !isAuthenticated && "hidden sm:inline-flex",
            )}
          >
            <Heart
              className={cn(
                "h-4 w-4",
                savedIds.length > 0 ? "fill-accent text-accent" : "text-ink-secondary",
              )}
            />
            <span className="tabular-nums-lining">{savedIds.length}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-card text-ink-primary transition hover:bg-sunken"
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
