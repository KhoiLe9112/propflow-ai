"use client";

import { ArrowRight, ChevronDown, Heart, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ApiStatusBadge } from "@/components/auth/ApiStatusBadge";
import { useAuth } from "@/components/auth/AuthContext";
import { useApp } from "@/components/layout/AppProviders";
import { useToast } from "@/components/ui/ToastProvider";
import { cn } from "@/lib/formatters";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AuthMenu() {
  const router = useRouter();
  const { showToast } = useToast();
  const { user, role, isAuthenticated, openLoginModal, signOut } = useAuth();
  const { apiStatus, savedIds, setFilters } = useApp();

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (!isAuthenticated || !user) {
    return (
      <button
        type="button"
        onClick={() => openLoginModal("default")}
        className="inline-flex h-9 shrink-0 items-center rounded-full bg-primary px-3.5 font-display text-xs font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-line-focus sm:px-4"
      >
        Sign In
      </button>
    );
  }

  const roleLabel = role === "ADMIN" ? "Admin" : role === "AGENT" ? "Agent" : "Buyer";
  const isAgentOrAdmin = role === "AGENT" || role === "ADMIN";
  const initials = getInitials(user.fullName);

  const handleOpenSaved = () => {
    setOpen(false);
    setFilters((prev) => ({ ...prev, savedOnly: true }));
    router.push("/buy");
  };

  const handleSignOut = () => {
    setOpen(false);
    signOut();
    showToast({ title: "Signed out", tone: "info", durationMs: 2600 });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="auth-profile-menu"
        aria-label={`Account menu (${user.fullName}, ${roleLabel})`}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-card pl-1 pr-2 text-xs font-semibold text-ink-primary transition hover:bg-sunken focus:outline-none focus-visible:ring-2 focus-visible:ring-line-focus sm:gap-2 sm:pl-1.5 sm:pr-2.5"
      >
        <span
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-full border font-display text-[11px] font-bold sm:h-6 sm:w-6",
            isAgentOrAdmin
              ? "border-info-border bg-info-bg text-info"
              : "border-line bg-sunken text-ink-primary",
          )}
        >
          {initials}
        </span>
        <span className="hidden sm:inline">{roleLabel}</span>
        <ChevronDown
          className={cn("h-3.5 w-3.5 text-ink-secondary transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id="auth-profile-menu"
          role="menu"
          className="pf-panel-in absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-line bg-elevated p-2 shadow-popover"
        >
          <div className="px-3 py-2.5">
            <p className="font-display text-sm font-bold text-ink-primary">{user.fullName}</p>
            <p className="truncate text-xs text-ink-muted">{user.email}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                  isAgentOrAdmin
                    ? "border-info-border bg-info-bg text-info"
                    : "border-line bg-sunken text-ink-primary",
                )}
              >
                {roleLabel}
              </span>
              <ApiStatusBadge status={apiStatus} compact />
            </div>
          </div>

          <div className="my-1 border-t border-line-subtle" />

          <div className="space-y-0.5">
            {isAgentOrAdmin && (
              <Link
                href="/crm"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex min-h-[40px] items-center justify-between rounded-xl px-3 text-sm font-medium text-ink-primary transition hover:bg-sunken"
              >
                <span>Open Agent CRM</span>
                <ArrowRight className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
              </Link>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={handleOpenSaved}
              className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-ink-primary transition hover:bg-sunken"
            >
              <Heart className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
              <span>Saved Homes ({savedIds.length})</span>
            </button>
            <div className="my-1 border-t border-line-subtle" />
            <div className="grid grid-cols-2 gap-1 px-2 py-1 sm:hidden">
              <Link
                href="/"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="rounded-lg bg-sunken px-2.5 py-1.5 text-center text-xs font-semibold text-ink-primary"
              >
                Home
              </Link>
              <Link
                href="/buy"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="rounded-lg bg-sunken px-2.5 py-1.5 text-center text-xs font-semibold text-ink-primary"
              >
                Buy
              </Link>
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={handleSignOut}
              className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-danger transition hover:bg-danger-bg"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
