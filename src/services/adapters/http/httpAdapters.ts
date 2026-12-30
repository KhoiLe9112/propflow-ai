import type {
  AIParseRequest,
  AIParseResult,
  CreateLeadRequest,
  DashboardStats,
  HealthResponse,
  Lead,
  LeadQueryParams,
  Listing,
  ListingQueryParams,
  PaginatedResponse,
  UpdateLeadRequest,
} from "@/domain/types";
import { createHttpClient } from "@/services/adapters/http/httpClient";
import type {
  AiSearchService,
  LeadService,
  ListingService,
  ServiceRegistry,
  StatsService,
  SystemService,
} from "@/services/contracts";

/**
 * Phase 2 REST adapters aligned 1-to-1 with docs/02-openapi.yaml (v1.1.0).
 * Enable with NEXT_PUBLIC_DATA_SOURCE=api and NEXT_PUBLIC_API_BASE_URL=<spring-boot-url>/api/v1.
 */
function toQueryString(params: Record<string, unknown>): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null && item !== "") {
          sp.append(key, String(item));
        }
      }
    } else {
      sp.set(key, String(value));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export function createHttpServiceRegistry(baseUrl: string): ServiceRegistry {
  const client = createHttpClient({
    baseUrl,
    getAuthToken: () => {
      if (typeof window === "undefined") return null;
      return window.localStorage.getItem("propflow_jwt_token");
    },
  });

  const system: SystemService = {
    getHealth: () => client.request<HealthResponse>("/health"),
  };

  const listings: ListingService = {
    list: (params: ListingQueryParams = {}) =>
      client.request<PaginatedResponse<Listing>>(
        `/listings${toQueryString(params as Record<string, unknown>)}`,
      ),
    getById: (id: string) => client.request<Listing>(`/listings/${encodeURIComponent(id)}`),
  };

  const aiSearch: AiSearchService = {
    parseQuery: (input: AIParseRequest) =>
      client.request<AIParseResult>("/search/ai-parse", {
        method: "POST",
        body: JSON.stringify(input),
      }),
  };

  const leads: LeadService = {
    list: (params: LeadQueryParams = {}) =>
      client.request<PaginatedResponse<Lead>>(
        `/leads${toQueryString(params as Record<string, unknown>)}`,
      ),
    create: (payload: CreateLeadRequest) =>
      client.request<Lead>("/leads", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    updateStatus: (id: string, payload: UpdateLeadRequest) =>
      client.request<Lead>(`/leads/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
  };

  const stats: StatsService = {
    getDashboardStats: () => client.request<DashboardStats>("/dashboard/stats"),
  };

  return {
    mode: "api",
    system,
    listings,
    aiSearch,
    leads,
    stats,
  };
}
