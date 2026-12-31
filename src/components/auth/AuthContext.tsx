"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AppRole, BackendRole, UserProfile } from "@/domain/types";
import { getServices } from "@/services";
import { readStoredJwtToken, writeStoredJwtToken } from "@/services/adapters/http/httpAdapters";
import { HttpApiError, subscribeApiEvents } from "@/services/adapters/http/httpClient";
import type { AuthContextValue, LoginModalReason } from "@/services/contracts";

const ROLE_STORAGE_KEY = "propflow_demo_role";

const AuthContext = createContext<AuthContextValue | null>(null);

function mapBackendRole(backendRole: BackendRole): AppRole {
  switch (backendRole) {
    case "ROLE_ADMIN":
      return "ADMIN";
    case "ROLE_AGENT":
      return "AGENT";
    case "ROLE_BUYER":
    default:
      return "BUYER";
  }
}

function getFriendlyLoginError(err: unknown): string {
  if (err instanceof HttpApiError) {
    if (err.isUnauthorized) return "Invalid email or password";
    if (err.isOffline) return "API unreachable — try Demo Mode";
    if (err.status === 429) return "Too many sign-in attempts. Please wait a moment and try again.";
    return "Something went wrong while signing in. Please try again.";
  }
  return "API unreachable — try Demo Mode";
}

/**
 * AuthProvider supports both:
 * - Phase 1 (mode: "demo"): 1-click Buyer <-> Agent switching (preserved 100% for Cloudflare Pages).
 * - Phase 2 (mode: "jwt"): Stateless JWT auth backed by POST /auth/login & GET /auth/me.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const mode: "demo" | "jwt" = process.env.NEXT_PUBLIC_AUTH_MODE === "jwt" ? "jwt" : "demo";
  const services = useMemo(() => getServices(), []);

  const [role, setRole] = useState<AppRole>("BUYER");
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(mode === "jwt");
  const [authError, setAuthError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginModalReason, setLoginModalReason] = useState<LoginModalReason>("default");

  // Demo mode hydration (unchanged from Phase 1)
  useEffect(() => {
    if (mode !== "demo") return;
    try {
      const saved = window.localStorage.getItem(ROLE_STORAGE_KEY);
      if (saved === "BUYER" || saved === "AGENT") {
        setRole(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, [mode]);

  // JWT mode hydration via GET /auth/me when a stored token exists
  useEffect(() => {
    if (mode !== "jwt") {
      setAuthLoading(false);
      return;
    }

    let active = true;
    const token = readStoredJwtToken();
    if (!token) {
      setUser(null);
      setRole("BUYER");
      setAuthLoading(false);
      return;
    }

    services.auth
      .me()
      .then((profile) => {
        if (!active) return;
        setUser(profile);
        setRole(mapBackendRole(profile.role));
        setSessionExpired(false);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof HttpApiError && err.isUnauthorized) {
          writeStoredJwtToken(null);
          setUser(null);
          setRole("BUYER");
          setSessionExpired(true);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, [mode, services]);

  // Listen for 401 unauthorized events from httpClient in JWT mode
  useEffect(() => {
    if (mode !== "jwt") return;
    return subscribeApiEvents((event) => {
      if (event.type === "unauthorized") {
        const hadToken = Boolean(readStoredJwtToken());
        writeStoredJwtToken(null);
        setUser(null);
        setRole("BUYER");
        if (hadToken) {
          setSessionExpired(true);
        }
      }
    });
  }, [mode]);

  const switchDemoRole = useCallback(
    (nextRole: Exclude<AppRole, "ADMIN">) => {
      if (mode !== "demo") return;
      setRole(nextRole);
      try {
        window.localStorage.setItem(ROLE_STORAGE_KEY, nextRole);
      } catch {
        // Ignore storage errors
      }
    },
    [mode],
  );

  const hasRole = useCallback(
    (allowed: AppRole[]) => {
      if (mode === "demo") {
        // Non-blocking in Demo Mode so portfolio reviewers can explore both views immediately
        return true;
      }
      if (!user) return false;
      return allowed.includes(role);
    },
    [mode, role, user],
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<UserProfile> => {
      setAuthError(null);
      try {
        const res = await services.auth.login({ email: email.trim(), password });
        writeStoredJwtToken(res.accessToken);
        setUser(res.user);
        setRole(mapBackendRole(res.user.role));
        setSessionExpired(false);
        setLoginModalOpen(false);
        setLoginModalReason("default");
        return res.user;
      } catch (err) {
        const msg = getFriendlyLoginError(err);
        setAuthError(msg);
        throw new Error(msg);
      }
    },
    [services],
  );

  const signOut = useCallback(() => {
    writeStoredJwtToken(null);
    setUser(null);
    setRole("BUYER");
    setAuthError(null);
    setSessionExpired(false);
  }, []);

  const openLoginModal = useCallback((reason: LoginModalReason = "default") => {
    setAuthError(null);
    setLoginModalReason(reason);
    setLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setLoginModalOpen(false);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const dismissSessionExpired = useCallback(() => setSessionExpired(false), []);

  const userLabel =
    mode === "demo"
      ? role === "AGENT"
        ? "Hannah Brooks (Demo Agent)"
        : "Alex Chen (Demo Buyer)"
      : user
        ? user.fullName
        : "Guest";

  const isAuthenticated = mode === "demo" ? true : Boolean(user);

  return (
    <AuthContext.Provider
      value={{
        mode,
        role,
        userLabel,
        user,
        isAuthenticated,
        authLoading,
        authError,
        sessionExpired,
        loginModalOpen,
        loginModalReason,
        switchDemoRole,
        hasRole,
        signIn,
        signOut,
        openLoginModal,
        closeLoginModal,
        clearAuthError,
        dismissSessionExpired,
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
