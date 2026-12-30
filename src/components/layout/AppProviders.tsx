"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type {
  AIParseResult,
  CreateLeadRequest,
  DashboardStats,
  Lead,
  LeadSource,
  LeadStatus,
  Listing,
  ListingSortBy,
  ListingStatus,
  PropertyType,
} from "@/domain/types";
import { getServices } from "@/services";
import { computeDashboardStats } from "@/services/adapters/mock/mockStatsAdapter";
import { AuthProvider } from "@/components/auth/AuthContext";
import { ToastProvider, useToast } from "@/components/ui/ToastProvider";

const THEME_STORAGE_KEY = "propflow_theme";
const SAVED_STORAGE_KEY = "propflow_saved_ids";

export interface SearchFilterState {
  q?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
  minBaths?: number;
  minSqft?: number;
  propertyTypes?: PropertyType[];
  amenities?: string[];
  status?: ListingStatus;
  savedOnly?: boolean;
  sortBy: ListingSortBy;
}

export const DEFAULT_FILTERS: SearchFilterState = {
  sortBy: "featured",
};

interface AppContextValue {
  theme: "light" | "dark";
  toggleTheme: () => void;
  allListings: Listing[];
  savedIds: string[];
  toggleSaved: (id: string) => void;
  leads: Lead[];
  stats: DashboardStats;
  leadsReady: boolean;
  createLead: (payload: CreateLeadRequest) => Promise<Lead>;
  updateLeadStatus: (id: string, status: LeadStatus) => Promise<Lead>;
  resetDemoData: () => Promise<void>;
  filters: SearchFilterState;
  setFilters: React.Dispatch<React.SetStateAction<SearchFilterState>>;
  clearFilters: () => void;
  aiResult: AIParseResult | null;
  setAiResult: React.Dispatch<React.SetStateAction<AIParseResult | null>>;
  applyAiResult: (result: AIParseResult, navigateToBuy?: boolean) => void;
  activeListing: Listing | null;
  activeListingSource: LeadSource;
  focusCalculatorOnOpen: boolean;
  openListing: (listing: Listing, source?: LeadSource, scrollToCalculator?: boolean) => void;
  closeListing: () => void;
  assistOpen: boolean;
  setAssistOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const AppContext = createContext<AppContextValue | null>(null);

const EMPTY_STATS: DashboardStats = {
  totalLeads: 0,
  newLeads: 0,
  contactedLeads: 0,
  scheduledLeads: 0,
  closedLeads: 0,
  conversionRate: 0,
  pipelineBreakdown: [],
  sourceBreakdown: [],
  generatedAt: new Date(0).toISOString(),
};

function AppStateInner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { showToast } = useToast();
  const services = useMemo(() => getServices(), []);

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [allListings, setAllListings] = useState<Listing[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);
  const [leadsReady, setLeadsReady] = useState(false);

  const [filters, setFilters] = useState<SearchFilterState>(DEFAULT_FILTERS);
  const [aiResult, setAiResult] = useState<AIParseResult | null>(null);

  const [activeListing, setActiveListing] = useState<Listing | null>(null);
  const [activeListingSource, setActiveListingSource] = useState<LeadSource>("ORGANIC_SEARCH");
  const [focusCalculatorOnOpen, setFocusCalculatorOnOpen] = useState(false);
  const [assistOpen, setAssistOpen] = useState(false);

  // Hydrate theme
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        setTheme(saved);
        document.documentElement.setAttribute("data-theme", saved);
        return;
      }
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const initial = prefersDark ? "dark" : "light";
      setTheme(initial);
      document.documentElement.setAttribute("data-theme", initial);
    } catch {
      document.documentElement.setAttribute("data-theme", "light");
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  // Hydrate saved IDs
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedIds(parsed.filter((v) => typeof v === "string"));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleSaved = useCallback((id: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  // Load listings + leads + stats via service adapters
  const refreshLeadsAndStats = useCallback(async () => {
    const [leadRes, nextStats] = await Promise.all([
      services.leads.list({ page: 1, pageSize: 100 }),
      services.stats.getDashboardStats(),
    ]);
    setLeads(leadRes.items);
    setStats(nextStats);
    setLeadsReady(true);
  }, [services]);

  useEffect(() => {
    let active = true;
    services.listings.list({ page: 1, pageSize: 50 }).then((res) => {
      if (active) setAllListings(res.items);
    });
    refreshLeadsAndStats();
    return () => {
      active = false;
    };
  }, [services, refreshLeadsAndStats]);

  const createLead = useCallback(
    async (payload: CreateLeadRequest) => {
      const created = await services.leads.create(payload);
      await refreshLeadsAndStats();
      return created;
    },
    [services, refreshLeadsAndStats],
  );

  const updateLeadStatus = useCallback(
    async (id: string, status: LeadStatus) => {
      const updated = await services.leads.updateStatus(id, { status });
      setLeads((prev) => {
        const next = prev.map((item) => (item.id === id ? updated : item));
        setStats(computeDashboardStats(next));
        return next;
      });
      // Re-sync from adapter in case API mode returns server stats
      if (services.mode === "api") {
        await refreshLeadsAndStats();
      }
      return updated;
    },
    [services, refreshLeadsAndStats],
  );

  const resetDemoData = useCallback(async () => {
    if (services.leads.resetDemoData) {
      await services.leads.resetDemoData();
      await refreshLeadsAndStats();
      showToast({
        title: "Demo data restored",
        description: "Agent CRM has been reset to the 8 default sample leads.",
        tone: "info",
      });
    }
  }, [services, refreshLeadsAndStats, showToast]);

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setAiResult(null);
  }, []);

  const applyAiResult = useCallback(
    (result: AIParseResult, navigateToBuy = false) => {
      setAiResult(result);
      const pf = result.parsedFilters;
      setFilters({
        q: pf.q,
        city: pf.city,
        minPrice: pf.minPrice,
        maxPrice: pf.maxPrice,
        minBeds: pf.minBeds,
        minBaths: pf.minBaths,
        minSqft: pf.minSqft,
        propertyTypes: pf.propertyTypes,
        amenities: pf.amenities,
        savedOnly: false,
        sortBy: "featured",
      });
      if (navigateToBuy) {
        router.push("/buy");
      }
    },
    [router],
  );

  const openListing = useCallback(
    (listing: Listing, source?: LeadSource, scrollToCalculator = false) => {
      const resolvedSource: LeadSource =
        source ?? (aiResult && aiResult.originalQuery ? "AI_SEARCH" : "ORGANIC_SEARCH");
      setActiveListing(listing);
      setActiveListingSource(resolvedSource);
      setFocusCalculatorOnOpen(scrollToCalculator);
    },
    [aiResult],
  );

  const closeListing = useCallback(() => {
    setActiveListing(null);
    setFocusCalculatorOnOpen(false);
  }, []);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        allListings,
        savedIds,
        toggleSaved,
        leads,
        stats,
        leadsReady,
        createLead,
        updateLeadStatus,
        resetDemoData,
        filters,
        setFilters,
        clearFilters,
        aiResult,
        setAiResult,
        applyAiResult,
        activeListing,
        activeListingSource,
        focusCalculatorOnOpen,
        openListing,
        closeListing,
        assistOpen,
        setAssistOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppStateInner>{children}</AppStateInner>
      </ToastProvider>
    </AuthProvider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used within AppProviders");
  }
  return ctx;
}
