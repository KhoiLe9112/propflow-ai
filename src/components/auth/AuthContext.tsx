"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { AppRole } from "@/domain/types";
import type { AuthContextValue } from "@/services/contracts";

const ROLE_STORAGE_KEY = "propflow_demo_role";

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Phase 1 Auth stub (Option A):
 * - Runs in Demo Mode with 1-click Buyer <-> Agent switching (no real login wall).
 * - Preserves the exact AuthContextValue / RoleGuard contract so Phase 2 can swap in
 *   Spring Security + JWT (ROLE_BUYER / ROLE_AGENT / ROLE_ADMIN) without rewriting UI.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const mode: "demo" | "jwt" = process.env.NEXT_PUBLIC_AUTH_MODE === "jwt" ? "jwt" : "demo";
  const [role, setRole] = useState<AppRole>("BUYER");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ROLE_STORAGE_KEY);
      if (saved === "BUYER" || saved === "AGENT") {
        setRole(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const switchDemoRole = useCallback((nextRole: Exclude<AppRole, "ADMIN">) => {
    setRole(nextRole);
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, nextRole);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const hasRole = useCallback(
    (allowed: AppRole[]) => {
      if (mode === "demo") {
        // Non-blocking in Demo Mode so portfolio reviewers can explore both views immediately
        return true;
      }
      return allowed.includes(role);
    },
    [mode, role],
  );

  const userLabel = role === "AGENT" ? "Hannah Brooks (Demo Agent)" : "Alex Chen (Demo Buyer)";

  return (
    <AuthContext.Provider
      value={{
        mode,
        role,
        userLabel,
        isAuthenticated: mode === "demo",
        switchDemoRole,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
