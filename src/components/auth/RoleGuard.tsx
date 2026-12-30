"use client";

import { Lock } from "lucide-react";
import type { AppRole } from "@/domain/types";
import { useAuth } from "@/components/auth/AuthContext";
import { DemoModeBadge } from "@/components/auth/DemoModeBadge";

interface RoleGuardProps {
  allowed: AppRole[];
  children: React.ReactNode;
}

/**
 * RoleGuard wraps protected views such as /crm (Agent CRM).
 * In Phase 1 (mode: "demo") access is intentionally non-blocking and annotated with a Demo Mode notice.
 * In Phase 2 (mode: "jwt") this enforces authenticated RBAC before rendering workspace data.
 */
export function RoleGuard({ allowed, children }: RoleGuardProps) {
  const { mode, role, hasRole, switchDemoRole } = useAuth();
  const permitted = hasRole(allowed);

  if (!permitted) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-line bg-card p-8 text-center shadow-card">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sunken text-ink-primary">
          <Lock className="h-5 w-5" />
        </span>
        <h2 className="mt-4 font-display text-xl font-bold text-ink-primary">
          Agent access required
        </h2>
        <p className="mt-2 text-sm text-ink-secondary">
          Your current role (<span className="font-semibold">{role}</span>) does not have permission
          to view this workspace.
        </p>
        {mode === "demo" && (
          <button
            type="button"
            onClick={() => switchDemoRole("AGENT")}
            className="mt-5 h-10 rounded-full bg-primary px-5 text-sm font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover"
          >
            Switch to Agent Demo
          </button>
        )}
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
