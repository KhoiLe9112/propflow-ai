"use client";

import {
  Bath,
  BedDouble,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Loader2,
  MapPin,
  Maximize2,
  Sparkles,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { estimateDefaultMonthlyPayment } from "@/domain/mortgage";
import type { TourTimeSlot } from "@/domain/types";
import { getFutureDateISO, getLocalTodayISO, type LeadFormErrors, validateLeadForm } from "@/domain/validators";
import {
  cn,
  formatAmenity,
  formatCurrency,
  formatNumber,
  LISTING_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  TIME_SLOT_LABELS,
} from "@/lib/formatters";
import { useAuth } from "@/components/auth/AuthContext";
import { MortgageCalculator } from "@/components/calculator/MortgageCalculator";
import { useApp } from "@/components/layout/AppProviders";
import { SafeImage } from "@/components/ui/SafeImage";
import { useToast } from "@/components/ui/ToastProvider";

const TIME_SLOTS: TourTimeSlot[] = ["MORNING", "AFTERNOON", "EVENING"];

export function PropertyDetailModal() {
  const router = useRouter();
  const { switchDemoRole } = useAuth();
  const { showToast } = useToast();
  const {
    activeListing,
    activeListingSource,
    focusCalculatorOnOpen,
    aiResult,
    savedIds,
    toggleSaved,
    createLead,
    closeListing,
    assistOpen,
    setAssistOpen,
  } = useApp();

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const submittingRef = useRef(false);
  const [photoIndex, setPhotoIndex] = useState(0);

  // Tour form state
  const dateCards = useMemo(() => {
    return Array.from({ length: 5 }).map((_, i) => {
      const iso = getFutureDateISO(i + 1);
      const d = new Date(`${iso}T12:00:00`);
      return {
        iso,
        weekday: new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(d),
        day: d.getDate(),
        month: new Intl.DateTimeFormat("en-US", { month: "short" }).format(d),
      };
    });
  }, []);

  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [preferredDate, setPreferredDate] = useState(dateCards[0]?.iso ?? getFutureDateISO(1));
  const [preferredTimeSlot, setPreferredTimeSlot] = useState<TourTimeSlot>("AFTERNOON");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<LeadFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Reset modal state on listing change
  useEffect(() => {
    if (!activeListing) return;
    setPhotoIndex(0);
    setErrors({});
    setSubmitted(false);
    setSubmitting(false);
    submittingRef.current = false;
    setMessage("");
    setPreferredDate(dateCards[0]?.iso ?? getFutureDateISO(1));
    if (scrollRef.current) scrollRef.current.scrollTop = 0;

    if (focusCalculatorOnOpen) {
      window.setTimeout(() => {
        const el = document.getElementById("mortgage-calculator");
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
    }
  }, [activeListing, focusCalculatorOnOpen, dateCards]);

  // Body scroll lock & keyboard navigation
  useEffect(() => {
    if (!activeListing) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (assistOpen) return;
      if (e.key === "Escape") {
        closeListing();
      } else if (e.key === "ArrowRight") {
        setPhotoIndex((prev) => (prev + 1) % activeListing.images.length);
      } else if (e.key === "ArrowLeft") {
        setPhotoIndex((prev) => (prev - 1 + activeListing.images.length) % activeListing.images.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeListing, assistOpen, closeListing]);

  if (!activeListing) return null;

  const isSaved = savedIds.includes(activeListing.id);
  const totalPhotos = activeListing.images.length;
  const estMonthly = estimateDefaultMonthlyPayment(activeListing);
  const pricePerSqft = activeListing.sqft > 0 ? activeListing.price / activeListing.sqft : 0;

  const handleSubmitTour = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || submitting) return;

    const validationErrors = validateLeadForm({
      buyerName,
      buyerEmail,
      buyerPhone,
      preferredDate,
      message,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    submittingRef.current = true;
    setErrors({});
    setSubmitting(true);
    try {
      await createLead({
        listingId: activeListing.id,
        buyerName,
        buyerEmail,
        buyerPhone: buyerPhone || null,
        preferredDate,
        preferredTimeSlot,
        message: message || null,
        source: activeListingSource,
        aiQueryUsed: aiResult?.originalQuery || null,
      });
      setSubmitted(true);
      showToast({
        title: "Tour request sent!",
        description: `${activeListing.title} scheduled for ${preferredDate}.`,
        tone: "success",
        actionLabel: "View in Agent CRM →",
        onAction: () => {
          closeListing();
          switchDemoRole("AGENT");
          router.push("/crm");
        },
      });
    } catch (err) {
      showToast({
        title: "Could not submit request",
        description: err instanceof Error ? err.message : "Please review your details and try again.",
        tone: "error",
      });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[var(--bg-overlay)] p-0 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={closeListing}
    >
      <div
        className="pf-panel-in relative flex h-full w-full max-w-[1120px] flex-col overflow-hidden bg-card shadow-modal sm:h-auto sm:max-h-[92vh] sm:rounded-3xl sm:border sm:border-line"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line-subtle px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sunken px-2.5 py-1 text-[11px] font-bold text-ink-primary">
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  activeListing.status === "PRICE_REDUCED"
                    ? "bg-warning"
                    : activeListing.status === "PENDING"
                      ? "bg-ink-muted"
                      : "bg-positive",
                )}
              />
              {LISTING_STATUS_LABELS[activeListing.status]}
            </span>
            <span className="truncate text-xs font-medium text-ink-secondary">
              {activeListing.address}, {activeListing.city}, {activeListing.state}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAssistOpen(true)}
              aria-label="Ask PropFlow Assist about this home"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-line-strong bg-card text-xs font-semibold text-ink-primary transition hover:bg-sunken sm:w-auto sm:px-3"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              <span className="hidden sm:inline">Ask Assist</span>
            </button>
            <button
              type="button"
              aria-pressed={isSaved}
              aria-label={isSaved ? "Remove from saved homes" : "Save home"}
              onClick={() => toggleSaved(activeListing.id)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line-strong bg-card text-ink-primary transition hover:bg-sunken"
            >
              <Heart className={cn("h-4 w-4", isSaved ? "fill-accent text-accent" : "")} />
            </button>
            <button
              type="button"
              aria-label="Close property details"
              onClick={closeListing}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line-strong bg-card text-ink-primary transition hover:bg-sunken"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable 2-Column Body */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            {/* Left Column: Gallery, Specs, Mortgage Calculator */}
            <div className="min-w-0 space-y-6">
              {/* Carousel */}
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-sunken">
                  <SafeImage
                    src={activeListing.images[photoIndex]}
                    alt={`${activeListing.title} photo ${photoIndex + 1}`}
                    loading="eager"
                    className="h-full w-full"
                  />
                  {totalPhotos > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous photo"
                        onClick={() => setPhotoIndex((p) => (p - 1 + totalPhotos) % totalPhotos)}
                        className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#1A1816] shadow-md transition hover:bg-white"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next photo"
                        onClick={() => setPhotoIndex((p) => (p + 1) % totalPhotos)}
                        className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#1A1816] shadow-md transition hover:bg-white"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}
                  <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white tabular-nums-lining backdrop-blur-sm">
                    {photoIndex + 1} / {totalPhotos}
                  </span>
                </div>

                {/* Thumbnails */}
                <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto pb-1">
                  {activeListing.images.map((img, i) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => setPhotoIndex(i)}
                      aria-label={`View photo ${i + 1}`}
                      className={cn(
                        "relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition",
                        i === photoIndex
                          ? "border-primary opacity-100"
                          : "border-transparent opacity-70 hover:opacity-100",
                      )}
                    >
                      <SafeImage src={img} alt="" className="h-full w-full" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Price & Header Facts */}
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="font-display text-3xl font-extrabold tracking-tight text-ink-primary tabular-nums-lining">
                      {formatCurrency(activeListing.price)}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-ink-secondary tabular-nums-lining">
                      Est. {formatCurrency(estMonthly)}/mo · {formatCurrency(pricePerSqft)}/sqft
                    </p>
                  </div>
                  <span className="rounded-full border border-line bg-page px-3 py-1 text-xs font-semibold text-ink-secondary">
                    {PROPERTY_TYPE_LABELS[activeListing.propertyType]}
                  </span>
                </div>

                <h2
                  id="detail-modal-title"
                  className="mt-3 font-editorial text-2xl font-semibold text-ink-primary"
                >
                  {activeListing.title}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-secondary">
                  <MapPin className="h-4 w-4 shrink-0 text-accent" />
                  <span>
                    {activeListing.address}, {activeListing.city}, {activeListing.state}{" "}
                    {activeListing.zipCode}
                  </span>
                </p>

                {/* Specs strip */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-line-subtle bg-page p-3">
                    <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                      <BedDouble className="h-3.5 w-3.5" /> Beds
                    </div>
                    <p className="mt-1 font-display text-lg font-bold text-ink-primary tabular-nums-lining">
                      {activeListing.beds}
                    </p>
                  </div>
                  <div className="rounded-xl border border-line-subtle bg-page p-3">
                    <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                      <Bath className="h-3.5 w-3.5" /> Baths
                    </div>
                    <p className="mt-1 font-display text-lg font-bold text-ink-primary tabular-nums-lining">
                      {activeListing.baths}
                    </p>
                  </div>
                  <div className="rounded-xl border border-line-subtle bg-page p-3">
                    <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                      <Maximize2 className="h-3.5 w-3.5" /> Sq ft
                    </div>
                    <p className="mt-1 font-display text-lg font-bold text-ink-primary tabular-nums-lining">
                      {formatNumber(activeListing.sqft)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-line-subtle bg-page p-3">
                    <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                      <Calendar className="h-3.5 w-3.5" /> Built
                    </div>
                    <p className="mt-1 font-display text-lg font-bold text-ink-primary tabular-nums-lining">
                      {activeListing.yearBuilt}
                    </p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <h3 className="font-display text-base font-bold text-ink-primary">About this home</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {activeListing.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-muted tabular-nums-lining">
                  <span>
                    HOA:{" "}
                    <strong className="text-ink-primary">
                      {activeListing.hoaFeeMonthly > 0
                        ? `${formatCurrency(activeListing.hoaFeeMonthly)}/mo`
                        : "None ($0/mo)"}
                    </strong>
                  </span>
                  <span>
                    Est. Tax:{" "}
                    <strong className="text-ink-primary">
                      {formatCurrency(activeListing.annualPropertyTax)}/yr
                    </strong>
                  </span>
                  {activeListing.lotSizeSqft && (
                    <span>
                      Lot:{" "}
                      <strong className="text-ink-primary">
                        {formatNumber(activeListing.lotSizeSqft)} sqft
                      </strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Amenities */}
              <div>
                <h3 className="font-display text-base font-bold text-ink-primary">
                  Key amenities
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {activeListing.amenities.map((code) => (
                    <span
                      key={code}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-page px-3 py-1.5 text-xs font-medium text-ink-primary"
                    >
                      <Check className="h-3.5 w-3.5 text-positive" />
                      {formatAmenity(code)}
                    </span>
                  ))}
                </div>
              </div>

              {/* Interactive Mortgage Calculator */}
              <MortgageCalculator listing={activeListing} />
            </div>

            {/* Right Column: Sticky Schedule a Tour Form */}
            <aside className="lg:sticky lg:top-0 lg:self-start">
              <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
                <h3 className="font-display text-lg font-bold text-ink-primary">
                  Schedule a Tour
                </h3>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  with {activeListing.agent.name} · {activeListing.agent.title}
                </p>

                {submitted ? (
                  <div className="mt-5 rounded-xl border border-positive-border bg-positive-bg p-4 text-center">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-positive text-white">
                      <Check className="h-5 w-5" />
                    </div>
                    <p className="mt-3 font-display text-sm font-bold text-positive">
                      Tour request confirmed
                    </p>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Saved locally to Agent CRM for {preferredDate} (
                      {TIME_SLOT_LABELS[preferredTimeSlot]}).
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        closeListing();
                        switchDemoRole("AGENT");
                        router.push("/crm");
                      }}
                      className="mt-4 h-10 w-full rounded-full bg-primary text-xs font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover"
                    >
                      View in Agent CRM →
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitTour} noValidate className="mt-4 space-y-3.5">
                    {/* 5 Date Picker Cards */}
                    <div>
                      <p className="text-xs font-semibold text-ink-primary">Select a day</p>
                      <div className="mt-2 grid grid-cols-5 gap-1.5">
                        {dateCards.map((card) => (
                          <button
                            key={card.iso}
                            type="button"
                            aria-pressed={preferredDate === card.iso}
                            onClick={() => {
                              setPreferredDate(card.iso);
                              if (errors.preferredDate) {
                                setErrors((prev) => ({ ...prev, preferredDate: undefined }));
                              }
                            }}
                            className={cn(
                              "flex flex-col items-center rounded-xl border py-2 text-center transition",
                              preferredDate === card.iso
                                ? "border-2 border-primary bg-primary-soft text-ink-primary"
                                : "border-line bg-page text-ink-secondary hover:border-line-strong",
                            )}
                          >
                            <span className="text-[10px] font-semibold uppercase">{card.weekday}</span>
                            <span className="font-display text-base font-bold tabular-nums-lining">
                              {card.day}
                            </span>
                            <span className="text-[10px]">{card.month}</span>
                          </button>
                        ))}
                      </div>
                      <input
                        id="tour-date"
                        name="preferredDate"
                        type="date"
                        aria-label="Preferred tour date"
                        min={getLocalTodayISO()}
                        value={preferredDate}
                        onChange={(e) => {
                          setPreferredDate(e.target.value);
                          if (errors.preferredDate) {
                            setErrors((prev) => ({ ...prev, preferredDate: undefined }));
                          }
                        }}
                        className="mt-2 h-9 w-full rounded-lg border border-line-strong bg-page px-3 text-xs text-ink-primary focus:border-line-focus focus:outline-none"
                      />
                      {errors.preferredDate && (
                        <p className="mt-1 text-[11px] font-medium text-danger">
                          {errors.preferredDate}
                        </p>
                      )}
                    </div>

                    {/* Time slots */}
                    <div>
                      <p className="text-xs font-semibold text-ink-primary">Time slot</p>
                      <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                        {TIME_SLOTS.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            aria-pressed={preferredTimeSlot === slot}
                            onClick={() => setPreferredTimeSlot(slot)}
                            className={cn(
                              "h-9 rounded-full border text-[11px] font-semibold transition",
                              preferredTimeSlot === slot
                                ? "border-primary bg-primary text-[var(--on-primary)]"
                                : "border-line-strong bg-card text-ink-primary hover:bg-sunken",
                            )}
                          >
                            {slot.charAt(0) + slot.slice(1).toLowerCase()}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="tour-name" className="text-xs font-semibold text-ink-primary">
                        Full Name *
                      </label>
                      <input
                        id="tour-name"
                        name="buyerName"
                        type="text"
                        value={buyerName}
                        onChange={(e) => {
                          setBuyerName(e.target.value);
                          if (errors.buyerName) setErrors((p) => ({ ...p, buyerName: undefined }));
                        }}
                        placeholder="Alex Chen"
                        className="mt-1 h-10 w-full rounded-lg border border-line-strong bg-page px-3 text-sm text-ink-primary placeholder:text-ink-muted focus:border-line-focus focus:outline-none"
                      />
                      {errors.buyerName && (
                        <p className="mt-1 text-[11px] font-medium text-danger">
                          {errors.buyerName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="tour-email" className="text-xs font-semibold text-ink-primary">
                        Email *
                      </label>
                      <input
                        id="tour-email"
                        name="buyerEmail"
                        type="email"
                        value={buyerEmail}
                        onChange={(e) => {
                          setBuyerEmail(e.target.value);
                          if (errors.buyerEmail) setErrors((p) => ({ ...p, buyerEmail: undefined }));
                        }}
                        placeholder="alex.chen@example.com"
                        className="mt-1 h-10 w-full rounded-lg border border-line-strong bg-page px-3 text-sm text-ink-primary placeholder:text-ink-muted focus:border-line-focus focus:outline-none"
                      />
                      {errors.buyerEmail && (
                        <p className="mt-1 text-[11px] font-medium text-danger">
                          {errors.buyerEmail}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="tour-phone" className="text-xs font-semibold text-ink-primary">
                        Phone (optional)
                      </label>
                      <input
                        id="tour-phone"
                        name="buyerPhone"
                        type="tel"
                        value={buyerPhone}
                        onChange={(e) => {
                          setBuyerPhone(e.target.value);
                          if (errors.buyerPhone) setErrors((p) => ({ ...p, buyerPhone: undefined }));
                        }}
                        placeholder="+1-512-555-0199"
                        className="mt-1 h-10 w-full rounded-lg border border-line-strong bg-page px-3 text-sm text-ink-primary placeholder:text-ink-muted focus:border-line-focus focus:outline-none"
                      />
                      {errors.buyerPhone && (
                        <p className="mt-1 text-[11px] font-medium text-danger">
                          {errors.buyerPhone}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="tour-note" className="text-xs font-semibold text-ink-primary">
                        Notes (optional)
                      </label>
                      <textarea
                        id="tour-note"
                        name="message"
                        rows={2}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Any questions for the agent?"
                        className="mt-1 w-full rounded-lg border border-line-strong bg-page px-3 py-2 text-sm text-ink-primary placeholder:text-ink-muted focus:border-line-focus focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent text-sm font-bold text-[var(--on-accent)] transition hover:bg-accent-hover disabled:opacity-70"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>{submitting ? "Submitting..." : "Request a Tour"}</span>
                    </button>

                    <p className="text-center text-[11px] text-ink-muted">
                      Saved locally to Agent CRM · Source:{" "}
                      <span className="font-semibold text-ink-secondary">{activeListingSource}</span>
                    </p>
                  </form>
                )}
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
