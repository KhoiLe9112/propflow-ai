"use client";

import { useEffect, useRef, useState } from "react";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { useAuth } from "@/components/auth/AuthContext";

export function LoginModal() {
  const { mode, loginModalOpen, loginModalReason, closeLoginModal } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!loginModalOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [loginModalOpen]);

  useEffect(() => {
    if (!loginModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (!submitting) {
          closeLoginModal();
        }
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [loginModalOpen, submitting, closeLoginModal]);

  if (mode !== "jwt" || !loginModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[72] flex items-center justify-center bg-[var(--bg-overlay)] p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          closeLoginModal();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        aria-describedby="auth-modal-desc"
        className="w-full max-w-[440px]"
      >
        <AuthFormCard
          variant="modal"
          reason={loginModalReason}
          onClose={closeLoginModal}
          onSubmittingChange={setSubmitting}
        />
      </div>
    </div>
  );
}
