"use client";

import { ArrowRight, CalendarCheck, Loader2, Send, Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { AIParseResult, TourTimeSlot } from "@/domain/types";
import { getFutureDateISO, getLocalTodayISO, type LeadFormErrors, validateLeadForm } from "@/domain/validators";
import { formatCurrency } from "@/lib/formatters";
import { getServices } from "@/services";
import { assistService } from "@/services/assist";
import { useAuth } from "@/components/auth/AuthContext";
import { useApp } from "@/components/layout/AppProviders";
import { useToast } from "@/components/ui/ToastProvider";

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  parsed?: AIParseResult;
  showTourForm?: boolean;
  targetListingId?: string;
}

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  text: "Hi! I'm PropFlow Assist (rule-based demo, $0 API cost). I can:\n1. Find homes from plain English\n2. Analyze the home you're viewing\n3. Schedule a tour straight into Agent CRM (AI Chatbot source)",
};

export function PropFlowAssist() {
  const router = useRouter();
  const { switchDemoRole } = useAuth();
  const { showToast } = useToast();
  const {
    assistOpen,
    setAssistOpen,
    allListings,
    activeListing,
    applyAiResult,
    createLead,
    closeListing,
  } = useApp();

  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  // Embedded tour lead form state
  const [tourListingId, setTourListingId] = useState("");
  const [tourName, setTourName] = useState("");
  const [tourEmail, setTourEmail] = useState("");
  const [tourDate, setTourDate] = useState(getFutureDateISO(1));
  const [tourSlot, setTourSlot] = useState<TourTimeSlot>("AFTERNOON");
  const [tourErrors, setTourErrors] = useState<LeadFormErrors>({});
  const [tourSubmitting, setTourSubmitting] = useState(false);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const tourSubmittingRef = useRef(false);

  useEffect(() => {
    if (assistOpen) {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, assistOpen]);

  useEffect(() => {
    if (!assistOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAssistOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [assistOpen, setAssistOpen]);

  useEffect(() => {
    if (activeListing?.id) {
      setTourListingId(activeListing.id);
    } else if (!tourListingId && allListings[0]?.id) {
      setTourListingId(allListings[0].id);
    }
  }, [activeListing, allListings, tourListingId]);

  const sendPrompt = async (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed || busy) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setBusy(true);

    try {
      const services = getServices();
      const response =
        services.mode === "api" && services.assist
          ? await services.assist
              .chat({ message: trimmed, activeListingId: activeListing?.id ?? null })
              .then((apiRes) => ({
                intent: apiRes.intent,
                reply: apiRes.reply,
                parsed: apiRes.parsed ?? undefined,
                openTourForm: apiRes.openTourForm,
                suggestedListingId: apiRes.suggestedListingId ?? undefined,
                parserMode: apiRes.parserMode,
              }))
          : await assistService.handleMessage({
              message: trimmed,
              activeListing,
              allListings,
            });

      if (response.suggestedListingId) {
        setTourListingId(response.suggestedListingId);
      }

      const botMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: "assistant",
        text: response.reply,
        parsed: response.parsed,
        showTourForm: response.openTourForm,
        targetListingId: response.suggestedListingId,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      const fallback = await assistService.handleMessage({
        message: trimmed,
        activeListing,
        allListings,
      });
      if (fallback.suggestedListingId) {
        setTourListingId(fallback.suggestedListingId);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now() + 1}`,
          role: "assistant",
          text: `${fallback.reply}\n(Note: Live API unreachable — replied with local rule-based fallback.)`,
          parsed: fallback.parsed,
          showTourForm: fallback.openTourForm,
          targetListingId: fallback.suggestedListingId,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleApplyFilters = (parsed: AIParseResult) => {
    applyAiResult(parsed, true);
    closeListing();
    setAssistOpen(false);
  };

  const handleTourSubmit = async (e: React.FormEvent, messageId: string) => {
    e.preventDefault();
    if (tourSubmittingRef.current || tourSubmitting) return;

    const errs = validateLeadForm({
      buyerName: tourName,
      buyerEmail: tourEmail,
      preferredDate: tourDate,
    });
    if (Object.keys(errs).length > 0) {
      setTourErrors(errs);
      return;
    }

    const chosenId = tourListingId || activeListing?.id || allListings[0]?.id;
    if (!chosenId) return;

    tourSubmittingRef.current = true;
    setTourErrors({});
    setTourSubmitting(true);
    try {
      const created = await createLead({
        listingId: chosenId,
        buyerName: tourName,
        buyerEmail: tourEmail,
        preferredDate: tourDate,
        preferredTimeSlot: tourSlot,
        message: "Booked directly through PropFlow Assist chat flow.",
        source: "AI_CHATBOT",
        aiQueryUsed: "PropFlow Assist — Schedule a tour",
      });

      setMessages((prev) => [
        ...prev.map((m) => (m.id === messageId ? { ...m, showTourForm: false } : m)),
        {
          id: `done-${Date.now()}`,
          role: "assistant",
          text: `Done! Your tour for "${created.listingTitle}" on ${created.preferredDate} is now in Agent CRM (source: AI Chatbot).`,
        },
      ]);

      setTourName("");
      setTourEmail("");

      showToast({
        title: "Lead sent to Agent CRM (Source: AI Chatbot)",
        description: `${created.buyerName} · ${created.listingTitle}`,
        tone: "success",
        actionLabel: "View in Agent CRM →",
        onAction: () => {
          closeListing();
          setAssistOpen(false);
          switchDemoRole("AGENT");
          router.push("/crm");
        },
      });
    } catch (err) {
      showToast({
        title: "Failed to send tour request",
        description: err instanceof Error ? err.message : "Please try again.",
        tone: "error",
      });
    } finally {
      tourSubmittingRef.current = false;
      setTourSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating Sparkle FAB */}
      {!assistOpen && (
        <button
          type="button"
          onClick={() => setAssistOpen(true)}
          aria-label="Open PropFlow Assist"
          className="fixed bottom-5 right-5 z-[55] inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-br from-[var(--ai-grad-from)] to-[var(--ai-grad-to)] px-4 text-sm font-bold text-white shadow-popover transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2"
        >
          <Sparkles className="h-5 w-5" />
          <span className="hidden sm:inline">PropFlow Assist</span>
        </button>
      )}

      {/* Drawer */}
      {assistOpen && (
        <div
          role="dialog"
          aria-label="PropFlow Assist Chatbot"
          className="pf-panel-in fixed bottom-3 right-3 z-[80] flex h-[min(580px,calc(100vh-88px))] w-[calc(100vw-24px)] max-w-[380px] flex-col overflow-hidden rounded-2xl border border-line bg-elevated shadow-modal sm:bottom-5 sm:right-5"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-line-subtle bg-gradient-to-r from-[var(--ai-grad-from)] to-[var(--ai-grad-to)] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="font-display text-sm font-bold leading-tight">PropFlow Assist</p>
                <p className="text-[11px] text-white/85">Rule-based Assistant (Demo)</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close PropFlow Assist"
              onClick={() => setAssistOpen(false)}
              className="rounded-full p-1.5 text-white/85 transition hover:bg-white/20 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 3 Quick Action Chips */}
          <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto border-b border-line-subtle bg-page px-3 py-2">
            <button
              type="button"
              onClick={() => void sendPrompt("3 bed house with pool in Austin")}
              className="shrink-0 rounded-full border border-line-strong bg-card px-2.5 py-1 text-[11px] font-semibold text-ink-primary transition hover:bg-sunken"
            >
              Find homes
            </button>
            <button
              type="button"
              onClick={() => void sendPrompt("Analyze this home")}
              className="shrink-0 rounded-full border border-line-strong bg-card px-2.5 py-1 text-[11px] font-semibold text-ink-primary transition hover:bg-sunken"
            >
              Analyze this home
            </button>
            <button
              type="button"
              onClick={() => void sendPrompt("Schedule a tour")}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line-strong bg-card px-2.5 py-1 text-[11px] font-semibold text-ink-primary transition hover:bg-sunken"
            >
              <CalendarCheck className="h-3 w-3 text-accent" />
              Schedule a tour
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-sm">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={msg.role === "user" ? "flex justify-end" : "flex justify-start"}
              >
                <div
                  className={
                    msg.role === "user"
                      ? "max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-3.5 py-2 text-xs leading-relaxed text-[var(--on-primary)]"
                      : "max-w-[92%] space-y-2 rounded-2xl rounded-tl-sm border border-line-subtle bg-page px-3.5 py-2.5 text-xs leading-relaxed text-ink-primary"
                  }
                >
                  <p className="whitespace-pre-line">{msg.text}</p>

                  {msg.parsed && msg.parsed.chips.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap gap-1">
                        {msg.parsed.chips.map((chip) => (
                          <span
                            key={`${chip.key}-${chip.value}`}
                            className="rounded-full bg-card px-2 py-0.5 text-[10px] font-semibold text-ink-secondary border border-line"
                          >
                            {chip.label}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleApplyFilters(msg.parsed!)}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-accent px-3 text-[11px] font-semibold text-[var(--on-accent)] transition hover:bg-accent-hover"
                      >
                        Apply filters in Buy
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  )}

                  {msg.showTourForm && (
                    <form
                      onSubmit={(e) => void handleTourSubmit(e, msg.id)}
                      noValidate
                      className="mt-2 space-y-2 rounded-xl border border-line bg-card p-3"
                    >
                      <div>
                        <label
                          htmlFor={`assist-tour-listing-${msg.id}`}
                          className="block text-[10px] font-semibold text-ink-secondary"
                        >
                          Home
                        </label>
                        <select
                          id={`assist-tour-listing-${msg.id}`}
                          name="listingId"
                          aria-label="Select home for tour"
                          value={tourListingId}
                          onChange={(e) => setTourListingId(e.target.value)}
                          className="mt-0.5 h-8 w-full rounded-lg border border-line-strong bg-page px-2 text-[11px] text-ink-primary"
                        >
                          {allListings.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.title} ({formatCurrency(item.price)})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <input
                          id={`assist-tour-name-${msg.id}`}
                          name="buyerName"
                          type="text"
                          value={tourName}
                          onChange={(e) => {
                            setTourName(e.target.value);
                            if (tourErrors.buyerName)
                              setTourErrors((p) => ({ ...p, buyerName: undefined }));
                          }}
                          placeholder="Full Name *"
                          aria-label="Your full name"
                          className="h-8 w-full rounded-lg border border-line-strong bg-page px-2.5 text-[11px] text-ink-primary placeholder:text-ink-muted"
                        />
                        {tourErrors.buyerName && (
                          <p className="mt-0.5 text-[10px] font-medium text-danger">
                            {tourErrors.buyerName}
                          </p>
                        )}
                      </div>
                      <div>
                        <input
                          id={`assist-tour-email-${msg.id}`}
                          name="buyerEmail"
                          type="email"
                          value={tourEmail}
                          onChange={(e) => {
                            setTourEmail(e.target.value);
                            if (tourErrors.buyerEmail)
                              setTourErrors((p) => ({ ...p, buyerEmail: undefined }));
                          }}
                          placeholder="Email Address *"
                          aria-label="Your email address"
                          className="h-8 w-full rounded-lg border border-line-strong bg-page px-2.5 text-[11px] text-ink-primary placeholder:text-ink-muted"
                        />
                        {tourErrors.buyerEmail && (
                          <p className="mt-0.5 text-[10px] font-medium text-danger">
                            {tourErrors.buyerEmail}
                          </p>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          id={`assist-tour-date-${msg.id}`}
                          name="preferredDate"
                          type="date"
                          min={getLocalTodayISO()}
                          value={tourDate}
                          onChange={(e) => {
                            setTourDate(e.target.value);
                            if (tourErrors.preferredDate)
                              setTourErrors((p) => ({ ...p, preferredDate: undefined }));
                          }}
                          aria-label="Preferred tour date"
                          className="h-8 w-full rounded-lg border border-line-strong bg-page px-2 text-[11px] text-ink-primary"
                        />
                        <select
                          id={`assist-tour-slot-${msg.id}`}
                          name="preferredTimeSlot"
                          value={tourSlot}
                          onChange={(e) => setTourSlot(e.target.value as TourTimeSlot)}
                          aria-label="Preferred time slot"
                          className="h-8 w-full rounded-lg border border-line-strong bg-page px-2 text-[11px] text-ink-primary"
                        >
                          <option value="MORNING">Morning</option>
                          <option value="AFTERNOON">Afternoon</option>
                          <option value="EVENING">Evening</option>
                        </select>
                      </div>
                      {tourErrors.preferredDate && (
                        <p className="text-[10px] font-medium text-danger">
                          {tourErrors.preferredDate}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={tourSubmitting}
                        className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-full bg-accent text-[11px] font-bold text-[var(--on-accent)] transition hover:bg-accent-hover disabled:opacity-60"
                      >
                        {tourSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>Send Tour Request</span>
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ))}
            <div ref={listEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendPrompt(input);
            }}
            className="flex shrink-0 items-center gap-2 border-t border-line-subtle bg-card p-3"
          >
            <input
              id="assist-chat-input"
              name="assistMessage"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask to search, analyze, or book..."
              aria-label="Message PropFlow Assist"
              className="h-10 min-w-0 flex-1 rounded-full border border-line-strong bg-page px-3.5 text-xs text-ink-primary placeholder:text-ink-muted focus:border-line-focus focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-[var(--on-primary)] transition hover:bg-primary-hover disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
