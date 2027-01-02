"use client";

import { AlertTriangle, ExternalLink, Loader2, RefreshCw, WifiOff, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthContext";
import { useApp } from "@/components/layout/AppProviders";
import { cn } from "@/lib/formatters";

const DEMO_URL = process.env.NEXT_PUBLIC_DEMO_URL?.trim() || "";
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080/api/v1";

export function ConnectionBanner() {
  const { mode, sessionExpired, openLoginModal, dismissSessionExpired } = useAuth();
  const { apiStatus, retryConnection } = useApp();
  const [offlineDismissed, setOfflineDismissed] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const showSessionExpired = mode === "jwt" && sessionExpired;
  const showOfflineBanner =
    (apiStatus === "offline" || apiStatus === "degraded") && !offlineDismissed;

  if (!showSessionExpired && !showOfflineBanner) return null;

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const recovered = await retryConnection();
      if (recovered) {
        setOfflineDismissed(false);
      }
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-2.5 px-3 pt-3 sm:px-5">
      {showSessionExpired && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-3 rounded-xl border border-warning-border bg-warning-bg px-4 py-3 text-warning sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5 text-xs sm:text-sm">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              <span className="font-semibold">Session expired</span> · Your login session has ended.
              Sign in again to keep managing leads without losing your filters.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => openLoginModal("session_expired")}
              className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-xs font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover"
            >
              Sign In Again
            </button>
            <button
              type="button"
              onClick={dismissSessionExpired}
              aria-label="Dismiss session expired notice"
              className="inline-flex h-9 items-center rounded-full border border-warning-border px-3 text-xs font-semibold transition hover:brightness-95"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {showOfflineBanner && (
        <div
          role="alert"
          aria-live="assertive"
          className={cn(
            "flex flex-col gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between",
            apiStatus === "degraded"
              ? "border-warning-border bg-warning-bg text-warning"
              : "border-[var(--error-border)] bg-danger-bg text-danger",
          )}
        >
          <div className="flex items-start gap-2.5 text-xs sm:text-sm">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              <span className="font-semibold">
                {apiStatus === "degraded"
                  ? "API database is temporarily unavailable"
                  : "Backend API is offline"}
              </span>{" "}
              ·{" "}
              {apiStatus === "degraded" ? (
                "The server responded, but PostgreSQL is currently down. Data operations may fail."
              ) : (
                <>
                  Unable to reach the server at{" "}
                  <span className="font-mono text-[11px]">{API_BASE_URL}</span>. Your current view
                  may be incomplete.
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={retrying}
              onClick={() => void handleRetry()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover disabled:opacity-60"
            >
              {retrying ? (
                <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{retrying ? "Checking…" : "Retry Connection"}</span>
            </button>
            {DEMO_URL && (
              <a
                href={DEMO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1 rounded-full border border-current/25 px-3 text-xs font-semibold transition hover:bg-card/40"
              >
                <span>Use Demo Mode</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={() => setOfflineDismissed(true)}
              aria-label="Dismiss offline banner"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-card/40"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
