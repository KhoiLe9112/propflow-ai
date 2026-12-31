"use client";

import {
  AlertCircle,
  ArrowLeft,
  BriefcaseBusiness,
  Eye,
  EyeOff,
  FlaskConical,
  Loader2,
  Lock,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { LoginModalReason } from "@/services/contracts";
import { ApiStatusBadge } from "@/components/auth/ApiStatusBadge";
import { useAuth } from "@/components/auth/AuthContext";
import { useApp } from "@/components/layout/AppProviders";
import { cn } from "@/lib/formatters";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEMO_URL = process.env.NEXT_PUBLIC_DEMO_URL || "https://propflow-ai.pages.dev";
const SANDBOX_ENABLED = process.env.NEXT_PUBLIC_ENABLE_SANDBOX_LOGIN === "true";
const SANDBOX_BUYER_EMAIL = process.env.NEXT_PUBLIC_SANDBOX_BUYER_EMAIL || "";
const SANDBOX_BUYER_PASSWORD = process.env.NEXT_PUBLIC_SANDBOX_BUYER_PASSWORD || "";
const SANDBOX_AGENT_EMAIL = process.env.NEXT_PUBLIC_SANDBOX_AGENT_EMAIL || "";
const SANDBOX_AGENT_PASSWORD = process.env.NEXT_PUBLIC_SANDBOX_AGENT_PASSWORD || "";

interface AuthFormCardProps {
  variant: "page" | "modal";
  reason?: LoginModalReason;
  onClose?: () => void;
  onSuccess?: () => void;
  onSubmittingChange?: (submitting: boolean) => void;
  className?: string;
}

export function AuthFormCard({
  variant,
  reason = "default",
  onClose,
  onSuccess,
  onSubmittingChange,
  className,
}: AuthFormCardProps) {
  const { signIn, authError, clearAuthError } = useAuth();
  const { apiStatus } = useApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [submitTarget, setSubmitTarget] = useState<"manual" | "buyer" | "agent" | null>(null);

  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const shouldFocusPasswordRef = useRef(false);
  const isSubmitting = submitTarget !== null;

  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  useEffect(() => {
    if (!isSubmitting && shouldFocusPasswordRef.current) {
      shouldFocusPasswordRef.current = false;
      passwordRef.current?.focus();
      passwordRef.current?.select();
    }
  }, [isSubmitting]);

  const title = variant === "page" ? "Sign in to Agent CRM" : "Sign in to PropFlow AI";
  const subtitle =
    reason === "switch_agent"
      ? "Sign in with an Agent account to access the CRM workspace."
      : variant === "page"
        ? "Manage buyer leads, tour schedules, and pipeline conversion metrics."
        : "Sign in to manage tour requests or access the Agent CRM workspace.";

  const buyerSandboxReady = Boolean(SANDBOX_ENABLED && SANDBOX_BUYER_EMAIL && SANDBOX_BUYER_PASSWORD);
  const agentSandboxReady = Boolean(SANDBOX_ENABLED && SANDBOX_AGENT_EMAIL && SANDBOX_AGENT_PASSWORD);

  const validate = (nextEmail: string, nextPassword: string): boolean => {
    let ok = true;
    const trimmedEmail = nextEmail.trim();
    if (!trimmedEmail || !EMAIL_RE.test(trimmedEmail)) {
      setEmailError("Please enter a valid email address.");
      ok = false;
    } else {
      setEmailError(null);
    }
    if (!nextPassword || nextPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      ok = false;
    } else {
      setPasswordError(null);
    }
    return ok;
  };

  const performLogin = async (
    nextEmail: string,
    nextPassword: string,
    target: "manual" | "buyer" | "agent",
  ) => {
    clearAuthError();
    if (!validate(nextEmail, nextPassword)) return;

    setSubmitTarget(target);
    try {
      await signIn(nextEmail, nextPassword);
      onSuccess?.();
    } catch {
      // Keep email intact and focus/select password once re-enabled for fast retry
      shouldFocusPasswordRef.current = true;
    } finally {
      setSubmitTarget(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    void performLogin(email, password, "manual");
  };

  const handleSandboxLogin = (role: "buyer" | "agent") => {
    if (isSubmitting) return;
    const nextEmail = role === "buyer" ? SANDBOX_BUYER_EMAIL : SANDBOX_AGENT_EMAIL;
    const nextPassword = role === "buyer" ? SANDBOX_BUYER_PASSWORD : SANDBOX_AGENT_PASSWORD;
    if (!nextEmail || !nextPassword) return;
    setEmail(nextEmail);
    setPassword(nextPassword);
    void performLogin(nextEmail, nextPassword, role);
  };

  const isOfflineAlert = Boolean(authError && authError.toLowerCase().includes("unreachable"));

  return (
    <div
      className={cn(
        "w-full max-w-[440px] rounded-2xl border border-line bg-card p-6 shadow-card sm:p-8",
        variant === "modal" && "bg-elevated shadow-modal pf-panel-in",
        className,
      )}
    >
      {/* Top Row: Icon + Status Badge + Optional Modal Close */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sunken text-ink-primary">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
          <ApiStatusBadge status={apiStatus} />
        </div>
        {variant === "modal" && onClose && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-secondary transition hover:bg-sunken hover:text-ink-primary disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Heading */}
      <h2
        id={variant === "modal" ? "auth-modal-title" : undefined}
        className="mt-5 font-editorial text-2xl font-semibold leading-[1.2] tracking-[-0.02em] text-ink-primary sm:text-[1.75rem]"
      >
        {title}
      </h2>
      <p
        id={variant === "modal" ? "auth-modal-desc" : undefined}
        className="mt-2 font-body text-sm text-ink-secondary"
      >
        {subtitle}
      </p>

      {/* Session expired context banner */}
      {reason === "session_expired" && !authError && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex items-start gap-2 rounded-xl border border-warning-border bg-warning-bg px-3.5 py-2.5 text-xs text-warning"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Your session has expired. Please sign in again.</span>
        </div>
      )}

      {/* Auth error alert */}
      {authError && (
        <div
          role="alert"
          aria-live="assertive"
          className={cn(
            "mt-4 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs",
            isOfflineAlert
              ? "border-warning-border bg-warning-bg text-warning"
              : "border-[var(--error-border)] bg-danger-bg text-danger",
          )}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{authError}</p>
            {isOfflineAlert && (
              <a
                href={DEMO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-block font-semibold underline underline-offset-2"
              >
                Open Demo Mode
              </a>
            )}
          </div>
        </div>
      )}

      {/* Email / Password Form */}
      <form noValidate onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor={`${variant}-auth-email`}
            className="mb-1.5 block font-display text-[13px] font-semibold text-ink-primary"
          >
            Email address
          </label>
          <input
            ref={emailRef}
            id={`${variant}-auth-email`}
            type="email"
            autoComplete="email"
            disabled={isSubmitting}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(null);
            }}
            placeholder="name@propflow-ai.example"
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? `${variant}-auth-email-error` : undefined}
            className={cn(
              "h-11 w-full rounded-xl border bg-canvas px-3.5 text-base text-ink-primary outline-none transition placeholder:text-ink-muted focus:border-line-focus focus:shadow-[var(--shadow-focus-ring)] disabled:opacity-60 sm:text-sm",
              emailError ? "border-[var(--error)]" : "border-line-strong",
            )}
          />
          {emailError && (
            <p
              id={`${variant}-auth-email-error`}
              className="mt-1.5 flex items-center gap-1.5 text-xs text-danger"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{emailError}</span>
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${variant}-auth-password`}
            className="mb-1.5 block font-display text-[13px] font-semibold text-ink-primary"
          >
            Password
          </label>
          <div className="relative">
            <input
              ref={passwordRef}
              id={`${variant}-auth-password`}
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              disabled={isSubmitting}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError) setPasswordError(null);
              }}
              placeholder="Enter your password"
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? `${variant}-auth-password-error` : undefined}
              className={cn(
                "h-11 w-full rounded-xl border bg-canvas pl-3.5 pr-12 text-base text-ink-primary outline-none transition placeholder:text-ink-muted focus:border-line-focus focus:shadow-[var(--shadow-focus-ring)] disabled:opacity-60 sm:text-sm",
                passwordError ? "border-[var(--error)]" : "border-line-strong",
              )}
            />
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-0.5 top-0.5 inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-secondary transition hover:bg-sunken hover:text-ink-primary disabled:opacity-50"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {passwordError && (
            <p
              id={`${variant}-auth-password-error`}
              className="mt-1.5 flex items-center gap-1.5 text-xs text-danger"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{passwordError}</span>
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 font-display text-sm font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-line-focus disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitTarget === "manual" && (
            <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
          )}
          <span>{submitTarget === "manual" ? "Signing in..." : "Sign In"}</span>
        </button>
      </form>

      {/* Quick Sandbox Buttons (env-gated dev only) */}
      {SANDBOX_ENABLED && (
        <div className="mt-6">
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-line-subtle" />
            <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Quick sandbox
            </span>
            <span className="h-px flex-1 bg-line-subtle" />
          </div>

          <div className="mt-3.5 flex flex-col gap-2.5 min-[420px]:grid min-[420px]:grid-cols-2">
            <button
              type="button"
              disabled={isSubmitting || !buyerSandboxReady}
              title={
                buyerSandboxReady
                  ? "Sign in with the local Buyer sandbox account"
                  : "Set NEXT_PUBLIC_SANDBOX_BUYER_EMAIL & PASSWORD in .env to enable"
              }
              onClick={() => handleSandboxLogin("buyer")}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-line-strong bg-card px-3 font-display text-xs font-semibold text-ink-primary transition hover:bg-sunken disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitTarget === "buyer" ? (
                <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <User className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{submitTarget === "buyer" ? "Signing in as Buyer..." : "Try as Buyer"}</span>
            </button>

            <button
              type="button"
              disabled={isSubmitting || !agentSandboxReady}
              title={
                agentSandboxReady
                  ? "Sign in with the local Agent sandbox account"
                  : "Set NEXT_PUBLIC_SANDBOX_AGENT_EMAIL & PASSWORD in .env to enable"
              }
              onClick={() => handleSandboxLogin("agent")}
              className={cn(
                "inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-info-border bg-info-bg px-3 font-display text-xs font-semibold text-info transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:brightness-110",
                reason === "switch_agent" && "shadow-[var(--shadow-focus-ring)]",
              )}
            >
              {submitTarget === "agent" ? (
                <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <BriefcaseBusiness className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{submitTarget === "agent" ? "Signing in as Agent..." : "Try as Agent"}</span>
            </button>
          </div>

          <p className="mt-3 flex items-start gap-1.5 text-[12px] leading-relaxed text-ink-muted">
            <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              Sandbox accounts — pre-fills dev demo credentials for local review. Never use real
              passwords here.
            </span>
          </p>
        </div>
      )}

      {/* Back Link */}
      <div className="mt-6 border-t border-line-subtle pt-4">
        <Link
          href="/buy"
          onClick={() => onClose?.()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary transition hover:text-ink-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Home Search</span>
        </Link>
      </div>
    </div>
  );
}
