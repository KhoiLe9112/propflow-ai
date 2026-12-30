import type {
  DashboardStats,
  Lead,
  LeadSource,
  LeadStatus,
  PipelineBreakdownItem,
  SourceBreakdownItem,
} from "@/domain/types";
import { readStoredLeads } from "@/services/adapters/mock/mockLeadAdapter";
import type { StatsService } from "@/services/contracts";

const PIPELINE_ORDER: LeadStatus[] = ["NEW", "CONTACTED", "SCHEDULED", "CLOSED"];
const SOURCE_ORDER: LeadSource[] = [
  "AI_SEARCH",
  "AI_CHATBOT",
  "ORGANIC_SEARCH",
  "MAP_PIN",
  "REFERRAL",
];

function pct(count: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((count / total) * 1000) / 10;
}

export function computeDashboardStats(leads: Lead[]): DashboardStats {
  const totalLeads = leads.length;
  const newLeads = leads.filter((l) => l.status === "NEW").length;
  const contactedLeads = leads.filter((l) => l.status === "CONTACTED").length;
  const scheduledLeads = leads.filter((l) => l.status === "SCHEDULED").length;
  const closedLeads = leads.filter((l) => l.status === "CLOSED").length;

  const pipelineBreakdown: PipelineBreakdownItem[] = PIPELINE_ORDER.map((status) => {
    const count = leads.filter((l) => l.status === status).length;
    return { status, count, percentage: pct(count, totalLeads) };
  });

  const sourceBreakdown: SourceBreakdownItem[] = SOURCE_ORDER.map((source) => {
    const count = leads.filter((l) => l.source === source).length;
    return { source, count, percentage: pct(count, totalLeads) };
  });

  return {
    totalLeads,
    newLeads,
    contactedLeads,
    scheduledLeads,
    closedLeads,
    conversionRate: pct(scheduledLeads + closedLeads, totalLeads),
    pipelineBreakdown,
    sourceBreakdown,
    generatedAt: new Date().toISOString(),
  };
}

export class MockStatsAdapter implements StatsService {
  async getDashboardStats(): Promise<DashboardStats> {
    return computeDashboardStats(readStoredLeads());
  }
}
