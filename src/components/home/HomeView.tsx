"use client";

import { ArrowRight, Calculator, LayoutDashboard, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { PropertyType, ListingStatus } from "@/domain/types";
import { cn } from "@/lib/formatters";
import { useAuth } from "@/components/auth/AuthContext";
import { useApp } from "@/components/layout/AppProviders";
import { AiSearchBar } from "@/components/search/AiSearchBar";
import { ListingCard } from "@/components/ui/ListingCard";
import { SafeImage } from "@/components/ui/SafeImage";

type HeroTab = "buy" | "ai" | "crm";

interface BrowseCategory {
  title: string;
  subtitle: string;
  image: string;
  filter: {
    status?: ListingStatus;
    propertyTypes?: PropertyType[];
    amenities?: string[];
    minPrice?: number;
    minBeds?: number;
  };
}

const BROWSE_CATEGORIES: BrowseCategory[] = [
  {
    title: "New listings",
    subtitle: "Freshly added homes",
    image: "/images/listings/ext-01.jpg",
    filter: { status: "NEW_LISTING" },
  },
  {
    title: "Price reduced",
    subtitle: "Recent value drops",
    image: "/images/listings/ext-08.jpg",
    filter: { status: "PRICE_REDUCED" },
  },
  {
    title: "Condos",
    subtitle: "Low-maintenance urban living",
    image: "/images/listings/ext-12.jpg",
    filter: { propertyTypes: ["CONDO"] },
  },
  {
    title: "Pool homes",
    subtitle: "Resort-style backyards",
    image: "/images/listings/int-pool-1.jpg",
    filter: { amenities: ["pool"] },
  },
  {
    title: "With backyard",
    subtitle: "Private outdoor space",
    image: "/images/listings/ext-04.jpg",
    filter: { amenities: ["backyard"] },
  },
  {
    title: "Townhouses",
    subtitle: "Modern multi-level homes",
    image: "/images/listings/ext-14.jpg",
    filter: { propertyTypes: ["TOWNHOUSE"] },
  },
  {
    title: "Family homes",
    subtitle: "3+ bedrooms & room to grow",
    image: "/images/listings/ext-09.jpg",
    filter: { minBeds: 3 },
  },
  {
    title: "Luxury estates",
    subtitle: "$800K+ architectural picks",
    image: "/images/listings/ext-05.jpg",
    filter: { minPrice: 800000 },
  },
];

export function HomeView() {
  const router = useRouter();
  const { mode, switchDemoRole } = useAuth();
  const {
    allListings,
    savedIds,
    toggleSaved,
    applyAiResult,
    setFilters,
    setAiResult,
    openListing,
  } = useApp();
  const [heroTab, setHeroTab] = useState<HeroTab>("buy");

  const popularHomes = useMemo(() => allListings.slice(0, 4), [allListings]);

  const handleBrowseCategory = (cat: BrowseCategory) => {
    setAiResult(null);
    setFilters({
      sortBy: "featured",
      ...cat.filter,
    });
    router.push("/buy");
  };

  const handleTabClick = (tab: HeroTab) => {
    setHeroTab(tab);
    if (tab === "crm") {
      switchDemoRole("AGENT");
      router.push("/crm");
    }
  };

  const handleTryCalculator = () => {
    if (allListings[0]) {
      openListing(allListings[0], "ORGANIC_SEARCH", true);
    }
  };

  return (
    <div className="bg-page">
      {/* Full-bleed Warm Editorial Hero */}
      <section className="relative flex min-h-[450px] w-full items-center justify-center overflow-hidden sm:min-h-[500px]">
        <SafeImage
          src="/images/listings/ext-02.jpg"
          alt="Contemporary sunlit residence at dusk"
          loading="eager"
          className="absolute inset-0 h-full w-full"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(20,18,16,0.58) 0%, rgba(20,18,16,0.42) 52%, rgba(20,18,16,0.74) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-14 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/30 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-[#F07167]" />
            Austin · Seattle · Denver · Raleigh
          </span>

          <h1
            className="mt-4 font-editorial font-semibold tracking-tight text-white"
            style={{ fontSize: "clamp(2rem, 4.2vw, 3.35rem)", lineHeight: 1.12 }}
          >
            Find a home that fits your life, powered by AI.
          </h1>
          <p className="mt-3 max-w-xl text-sm text-white/90 sm:text-base">
            Describe your ideal home in plain English, explore real interactive maps, model monthly
            payments, and manage buyer tours inside one unified workspace.
          </p>

          {/* Hero Tabs */}
          <div
            role="tablist"
            aria-label="Search modes"
            className="mt-6 inline-flex items-center gap-1 rounded-full bg-black/35 p-1 backdrop-blur-md"
          >
            {[
              { id: "buy" as const, label: "Buy" },
              { id: "ai" as const, label: "AI Search" },
              { id: "crm" as const, label: "Agent CRM" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={heroTab === tab.id}
                onClick={() => handleTabClick(tab.id)}
                className={cn(
                  "h-9 rounded-full px-4 text-xs font-semibold transition sm:text-sm",
                  heroTab === tab.id
                    ? "bg-white text-[#1A1816] shadow-sm"
                    : "text-white/90 hover:bg-white/15",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Centered Pill AI Search Bar */}
          <div className="mt-5 w-full max-w-2xl">
            <AiSearchBar
              variant="hero"
              showPrompts
              onParsed={(result) => applyAiResult(result, true)}
            />
          </div>
        </div>
      </section>

      {/* Popular Homes */}
      <section className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
              Popular homes across the U.S.
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Hand-picked fictional listings with verified inland coordinates and clean photography.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAiResult(null);
              setFilters({ sortBy: "featured" });
              router.push("/buy");
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong bg-card px-4 text-sm font-semibold text-ink-primary transition hover:bg-sunken"
          >
            <span>View all {allListings.length || 14} homes</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {popularHomes.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              isSaved={savedIds.includes(listing.id)}
              onToggleSave={toggleSaved}
              onSelect={(item) => openListing(item, "ORGANIC_SEARCH")}
            />
          ))}
        </div>
      </section>

      {/* Browse Homes by Category */}
      <section className="mx-auto max-w-[1320px] px-4 pb-12 sm:px-6 sm:pb-16">
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
          Browse homes
        </h2>
        <p className="mt-1 text-sm text-ink-secondary">
          Jump straight into split-screen search with curated filters applied.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {BROWSE_CATEGORIES.map((cat) => (
            <button
              key={cat.title}
              type="button"
              onClick={() => handleBrowseCategory(cat)}
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-line-subtle bg-sunken text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
            >
              <SafeImage
                src={cat.image}
                alt={cat.title}
                className="h-full w-full transition duration-300 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
              />
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <p className="font-display text-sm font-bold sm:text-base">{cat.title}</p>
                <p className="text-[11px] text-white/85">{cat.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 2 Editorial Split Banners */}
      <section className="mx-auto grid max-w-[1320px] gap-6 px-4 pb-16 sm:px-6 lg:grid-cols-2">
        <div className="grid overflow-hidden rounded-3xl border border-line bg-card shadow-card sm:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col justify-center p-6 sm:p-8">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-positive-bg px-2.5 py-1 text-[11px] font-bold text-positive">
              <Calculator className="h-3.5 w-3.5" /> Interactive Modeling
            </span>
            <h3 className="mt-3 font-editorial text-2xl font-semibold text-ink-primary">
              Know your real monthly payment
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Adjust down payment (0%–90%), APR (0%–15%), term, tax, and insurance with an instant
              donut chart breakdown inside every property modal.
            </p>
            <button
              type="button"
              onClick={handleTryCalculator}
              className="mt-5 inline-flex h-10 w-fit items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover"
            >
              Try Mortgage Calculator
            </button>
          </div>
          <div className="relative min-h-[200px]">
            <SafeImage
              src="/images/listings/editorial-mortgage.jpg"
              alt="House keys resting beside architectural home model"
              className="h-full w-full"
            />
          </div>
        </div>

        <div className="grid overflow-hidden rounded-3xl border border-line bg-card shadow-card sm:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col justify-center p-6 sm:p-8">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent-text">
              <LayoutDashboard className="h-3.5 w-3.5" />{" "}
              {mode === "demo" ? "Demo Mode Workspace" : "Protected Agent Workspace"}
            </span>
            <h3 className="mt-3 font-editorial text-2xl font-semibold text-ink-primary">
              Built for both home buyers and agents
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Book a tour via form or PropFlow Assist chatbot and watch the lead appear in real time
              inside the Agent CRM pipeline with conversion metrics.
            </p>
            <button
              type="button"
              onClick={() => {
                switchDemoRole("AGENT");
                router.push("/crm");
              }}
              className="mt-5 inline-flex h-10 w-fit items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-[var(--on-accent)] transition hover:bg-accent-hover"
            >
              <span>Open Agent CRM</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="relative min-h-[200px]">
            <SafeImage
              src="/images/listings/int-office-1.jpg"
              alt="Modern bright workspace for real estate agent management"
              className="h-full w-full"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
