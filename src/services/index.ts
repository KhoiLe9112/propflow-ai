import { createHttpServiceRegistry } from "@/services/adapters/http/httpAdapters";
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
