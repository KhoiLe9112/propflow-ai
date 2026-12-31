import { createHttpServiceRegistry } from "@/services/adapters/http/httpAdapters";
import { HttpApiError } from "@/services/adapters/http/httpClient";
import { MockLeadAdapter } from "@/services/adapters/mock/mockLeadAdapter";
import { MockListingAdapter } from "@/services/adapters/mock/mockListingAdapter";
import { MockStatsAdapter } from "@/services/adapters/mock/mockStatsAdapter";
import { RuleBasedAiSearchAdapter } from "@/services/adapters/mock/ruleBasedAiParser";
import type { ServiceRegistry } from "@/services/contracts";

function createMockRegistry(): ServiceRegistry {
  return {
    mode: "mock",
    system: {
      getHealth: async () => ({
        status: "ok",
        version: "1.1.0",
        adapterMode: "mock",
        timestamp: new Date().toISOString(),
      }),
    },
    auth: {
      login: async () => {
        throw new HttpApiError(
          "API unreachable — try Demo Mode",
          503,
          "INTERNAL_ERROR",
          undefined,
          { isNetworkError: true },
        );
      },
      me: async () => {
        throw new HttpApiError("Authentication is required to access this resource.", 401, "UNAUTHORIZED");
      },
    },
    listings: new MockListingAdapter(),
    aiSearch: new RuleBasedAiSearchAdapter(),
    leads: new MockLeadAdapter(),
    stats: new MockStatsAdapter(),
  };
}

let singleton: ServiceRegistry | null = null;

export function getServices(): ServiceRegistry {
  if (singleton) return singleton;
  const source = process.env.NEXT_PUBLIC_DATA_SOURCE === "api" ? "api" : "mock";
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";
  singleton = source === "api" ? createHttpServiceRegistry(baseUrl) : createMockRegistry();
  return singleton;
}
