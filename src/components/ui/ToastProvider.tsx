"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { createContext, useCallback, useContext, useState } from "react";
import { cn } from "@/lib/formatters";

export type ToastTone = "success" | "info" | "error";

export interface ToastOptions {
  title: string;
  description?: string;
  tone?: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

interface ToastItem extends ToastOptions {
  id: string;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (options: ToastOptions) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { ...options, id }]);
      const duration = options.durationMs ?? 5200;
      window.setTimeout(() => dismiss(id), duration);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-20 left-1/2 z-[85] flex w-[calc(100%-24px)] max-w-md -translate-x-1/2 flex-col gap-2 sm:bottom-20 sm:left-auto sm:right-5 sm:translate-x-0"
      >
        {toasts.map((toast) => {
          const tone = toast.tone ?? "info";
          return (
            <div
              key={toast.id}
              role="status"
              className={cn(
                "pf-panel-in pointer-events-auto flex items-start gap-3 rounded-xl border bg-elevated p-3.5 shadow-popover",
                tone === "success" && "border-positive-border",
                tone === "error" && "border-[var(--error-border)]",
                tone === "info" && "border-line-strong",
              )}
            >
              <span className="mt-0.5 shrink-0">
                {tone === "success" && <CheckCircle2 className="h-5 w-5 text-positive" />}
                {tone === "error" && <AlertCircle className="h-5 w-5 text-danger" />}
                {tone === "info" && <Info className="h-5 w-5 text-info" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink-primary">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-ink-secondary">{toast.description}</p>
                )}
                {toast.actionLabel && toast.onAction && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.onAction?.();
                      dismiss(toast.id);
                    }}
                    className="mt-2 inline-flex items-center rounded-full bg-primary px-3 py-1 text-xs font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover"
                  >
                    {toast.actionLabel}
                  </button>
                )}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(toast.id)}
                className="rounded-lg p-1 text-ink-muted transition hover:bg-sunken hover:text-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
