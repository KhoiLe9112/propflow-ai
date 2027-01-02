"use client";

import { Loader2, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { AppRole } from "@/domain/types";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { useAuth } from "@/components/auth/AuthContext";
import { DemoModeBadge } from "@/components/auth/DemoModeBadge";

const SANDBOX_ENABLED = process.env.NEXT_PUBLIC_ENABLE_SANDBOX_LOGIN === "true";
const SANDBOX_AGENT_EMAIL = process.env.NEXT_PUBLIC_SANDBOX_AGENT_EMAIL || "";
const SANDBOX_AGENT_PASSWORD = process.env.NEXT_PUBLIC_SANDBOX_AGENT_PASSWORD || "";
const AGENT_SANDBOX_READY = Boolean(
  SANDBOX_ENABLED && SANDBOX_AGENT_EMAIL && SANDBOX_AGENT_PASSWORD,
);

interface RoleGuardProps {
  allowed: AppRole[];
  children: React.ReactNode;
}

/**
 * RoleGuard wraps protected views such as /crm (Agent CRM).
 * - Phase 1 (mode: "demo"): intentionally non-blocking with Demo Mode notice.
 * - Phase 2 (mode: "jwt"): shows Login Card if signed out, and 403 Access Restricted
 *   if signed in without the required role (e.g. ROLE_BUYER visiting /crm).
 */
export function RoleGuard({ allowed, children }: RoleGuardProps) {
  const {
    mode,
    role,
    user,
    isAuthenticated,
    authLoading,
    hasRole,
    switchDemoRole,
    signOut,
  } = useAuth();
  const permitted = hasRole(allowed);
  const restrictedHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const [switchAgentRequested, setSwitchAgentRequested] = useState(false);

  useEffect(() => {
    if (mode === "jwt" && isAuthenticated && !permitted) {
      restrictedHeadingRef.current?.focus();
    }
  }, [mode, isAuthenticated, permitted]);

  if (mode === "jwt") {
    if (authLoading) {
      return (
        <div className="mx-auto flex max-w-[440px] flex-col items-center justify-center rounded-2xl border border-line bg-card p-10 text-center shadow-card">
          <Loader2 className="h-6 w-6 text-ink-secondary motion-safe:animate-spin" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-ink-secondary">Checking your session…</p>
        </div>
      );
    }

    if (!isAuthenticated) {
      return (
        <div className="flex justify-center py-6 sm:py-10">
          <AuthFormCard
            variant="page"
            reason={switchAgentRequested ? "switch_agent" : undefined}
            onSuccess={() => setSwitchAgentRequested(false)}
          />
        </div>
      );
    }

    if (!permitted) {
      const roleLabel = role === "ADMIN" ? "Admin" : role === "AGENT" ? "Agent" : "Buyer";
      return (
        <div
          role="alert"
          className="mx-auto max-w-lg rounded-2xl border border-line bg-card p-7 text-center shadow-card sm:p-9"
        >
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-danger-bg text-danger">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-4 inline-flex items-center rounded-full border border-[var(--error-border)] bg-danger-bg px-3 py-0.5 text-[11px] font-bold uppercase tracking-wide text-danger">
            403 · Restricted
          </p>
          <h2
            ref={restrictedHeadingRef}
            tabIndex={-1}
            className="mt-3 font-editorial text-[1.625rem] font-semibold leading-tight text-ink-primary outline-none"
          >
            Agent access required
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
            Your account ({user?.email ?? "current user"}) is signed in as{" "}
            <span className="inline-flex rounded-full border border-line bg-sunken px-2 py-0.5 text-xs font-semibold text-ink-primary">
              {roleLabel}
            </span>
            . Only Agent or Admin accounts can access the CRM workspace and buyer lead records.
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => {
                setSwitchAgentRequested(true);
                signOut();
              }}
              className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover sm:h-10"
            >
              Switch to Agent Account
            </button>
            <Link
              href="/buy"
              className="inline-flex h-11 items-center justify-center rounded-full border border-line-strong bg-card px-5 text-sm font-semibold text-ink-primary transition hover:bg-sunken sm:h-10"
            >
              Back to Search
            </Link>
          </div>

          {AGENT_SANDBOX_READY && (
            <p className="mt-5 text-[12px] text-ink-muted">
              Need to test the CRM quickly? Choose &ldquo;Try as Agent&rdquo; in the sign-in dialog
              for a local sandbox session.
            </p>
          )}
        </div>
      );
    }

    return <div>{children}</div>;
  }

  if (!permitted) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-line bg-card p-8 text-center shadow-card">
        <h2 className="font-display text-xl font-bold text-ink-primary">Agent access required</h2>
        <p className="mt-2 text-sm text-ink-secondary">
          Your current role (<span className="font-semibold">{role}</span>) does not have permission
          to view this workspace.
        </p>
        <button
          type="button"
          onClick={() => switchDemoRole("AGENT")}
          className="mt-5 h-10 rounded-full bg-primary px-5 text-sm font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover"
        >
          Switch to Agent Demo
        </button>
      </div>
    );
  }

  return (
    <div>
      {mode === "demo" && role !== "AGENT" && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning-border bg-warning-bg px-4 py-2.5 text-xs text-warning">
          <div className="flex items-center gap-2">
            <DemoModeBadge compact />
            <span>
              Viewing Agent CRM without login. RoleGuard allows instant exploration in Demo Mode
              (Spring Security + JWT ready for Phase 2).
            </span>
          </div>
          <button
            type="button"
            onClick={() => switchDemoRole("AGENT")}
            className="rounded-full bg-primary px-3 py-1 font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover"
          >
            Activate Agent View
          </button>
        </div>
      )}
      {children}
    </div>
  );
}
