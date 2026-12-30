"use client";

import { Heart, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthContext";
import { DemoModeBadge } from "@/components/auth/DemoModeBadge";
import { useApp } from "@/components/layout/AppProviders";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/formatters";

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { role, switchDemoRole } = useAuth();
  const { theme, toggleTheme, savedIds, stats, setFilters } = useApp();

  const isHome = pathname === "/";
  const isBuy = pathname?.startsWith("/buy") ?? false;
  const isCrm = pathname?.startsWith("/crm") ?? false;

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
        {/* Left: Brand Logo */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/"
            onClick={() => switchDemoRole("BUYER")}
            className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
            aria-label="PropFlow AI Home"
          >
            <Logo />
          </Link>
          <DemoModeBadge className="hidden lg:inline-flex" />
        </div>

        {/* Center: Primary Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          <Link
            href="/"
            onClick={() => switchDemoRole("BUYER")}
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
            onClick={() => switchDemoRole("BUYER")}
            className={cn(
              "rounded-full px-3.5 py-2 text-sm font-semibold transition",
              isBuy
                ? "bg-sunken text-ink-primary"
                : "text-ink-secondary hover:bg-sunken hover:text-ink-primary",
            )}
          >
            Buy
          </Link>
          <Link
            href="/crm"
            onClick={() => switchDemoRole("AGENT")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition",
              isCrm
                ? "bg-sunken text-ink-primary"
                : "text-ink-secondary hover:bg-sunken hover:text-ink-primary",
            )}
          >
            <span>Agent CRM</span>
            <span
              className={cn(
                "inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums-lining",
                stats.newLeads > 0
                  ? "bg-accent text-[var(--on-accent)]"
                  : "bg-sunken text-ink-muted",
              )}
              aria-label={`${stats.newLeads} new leads`}
            >
              {stats.newLeads}
            </span>
          </Link>
        </nav>

        {/* Right: Switcher + Saved + Theme */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* 1-Click Buyer <-> Agent CRM segmented toggle */}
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

          {/* Mobile compact nav pills */}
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

          <button
            type="button"
            onClick={handleOpenSaved}
            aria-label={`Saved homes (${savedIds.length})`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-2.5 text-xs font-semibold text-ink-primary transition hover:bg-sunken sm:px-3"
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
