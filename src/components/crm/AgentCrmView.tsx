"use client";

import { Loader2, RefreshCw, RotateCcw, Search, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import type { LeadSource, LeadStatus } from "@/domain/types";
import {
  cn,
  formatShortDate,
  LEAD_SOURCE_LABELS,
  LEAD_STATUS_LABELS,
  TIME_SLOT_LABELS,
} from "@/lib/formatters";
import { ApiStatusBadge } from "@/components/auth/ApiStatusBadge";
import { useAuth } from "@/components/auth/AuthContext";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { DemoModeBadge } from "@/components/auth/DemoModeBadge";
import { useApp } from "@/components/layout/AppProviders";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { CrmSkeleton } from "@/components/ui/Skeletons";
import { useToast } from "@/components/ui/ToastProvider";

const PIPELINE_STATUSES: LeadStatus[] = ["NEW", "CONTACTED", "SCHEDULED", "CLOSED"];
const LEAD_SOURCES: LeadSource[] = [
  "AI_SEARCH",
  "AI_CHATBOT",
  "ORGANIC_SEARCH",
  "MAP_PIN",
  "REFERRAL",
];

const STATUS_BAR_COLORS: Record<LeadStatus, string> = {
  NEW: "var(--status-new-bar)",
  CONTACTED: "var(--status-contacted-bar)",
  SCHEDULED: "var(--status-scheduled-bar)",
  CLOSED: "var(--status-closed-bar)",
};

const SOURCE_COLORS: Record<LeadSource, string> = {
  AI_SEARCH: "var(--src-ai)",
  AI_CHATBOT: "var(--src-chatbot)",
  ORGANIC_SEARCH: "var(--src-organic)",
  MAP_PIN: "var(--src-map)",
  REFERRAL: "var(--src-referral)",
};

const STATUS_BADGE_STYLES: Record<LeadStatus, string> = {
  NEW: "bg-[var(--status-new-bg)] text-[var(--status-new-fg)] border-[var(--status-new-bd)]",
  CONTACTED:
    "bg-[var(--status-contacted-bg)] text-[var(--status-contacted-fg)] border-[var(--status-contacted-bd)]",
  SCHEDULED:
    "bg-[var(--status-scheduled-bg)] text-[var(--status-scheduled-fg)] border-[var(--status-scheduled-bd)]",
  CLOSED:
    "bg-[var(--status-closed-bg)] text-[var(--status-closed-fg)] border-[var(--status-closed-bd)]",
};

export function AgentCrmView() {
  const { mode: authMode } = useAuth();
  const { leads, stats, leadsReady, apiStatus, updateLeadStatus, resetDemoData, retryConnection } =
    useApp();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState<LeadStatus | "ALL">("ALL");
  const [sourceFilter, setSourceFilter] = useState<LeadSource | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const handleRetryConnection = async () => {
    setRetrying(true);
    try {
      await retryConnection();
    } finally {
      setRetrying(false);
    }
  };

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== "ALL" && lead.status !== statusFilter) return false;
      if (sourceFilter !== "ALL" && lead.source !== sourceFilter) return false;
      if (q) {
        const hay = `${lead.buyerName} ${lead.buyerEmail} ${lead.listingTitle} ${lead.aiQueryUsed ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, statusFilter, sourceFilter, searchQuery]);

  const handleStatusChange = async (id: string, nextStatus: LeadStatus) => {
    try {
      await updateLeadStatus(id, nextStatus);
      showToast({
        title: `Status updated to ${LEAD_STATUS_LABELS[nextStatus]}`,
        tone: "success",
        durationMs: 2800,
      });
    } catch (err) {
      showToast({
        title: "Failed to update lead status",
        description: err instanceof Error ? err.message : "Please try again.",
        tone: "error",
      });
    }
  };

  const handleResetConfirm = async () => {
    setConfirmOpen(false);
    await resetDemoData();
    setStatusFilter("ALL");
    setSourceFilter("ALL");
    setSearchQuery("");
  };

  const maxSourceCount = Math.max(
    1,
    ...stats.sourceBreakdown.map((item) => item.count),
  );

  return (
    <div className="min-h-[calc(100vh-64px)] bg-page">
      <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6">
        <RoleGuard allowed={["AGENT", "ADMIN"]}>
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-editorial text-3xl font-semibold text-ink-primary">
                  Agent CRM Workspace
                </h1>
                {authMode === "demo" && apiStatus === "mock" ? (
                  <DemoModeBadge />
                ) : (
                  <ApiStatusBadge status={apiStatus} />
                )}
              </div>
              <p className="mt-1 text-sm text-ink-secondary">
                Track buyer tour requests from AI Search, PropFlow Assist (AI Chatbot), and map
                pins in real time.
              </p>
            </div>
            {apiStatus === "mock" && (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-card px-4 text-sm font-semibold text-ink-primary transition hover:bg-sunken"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Demo Data
              </button>
            )}
          </div>

          {!leadsReady ? (
            <div className="mt-6">
              <CrmSkeleton />
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
                  <p className="text-xs font-semibold text-ink-muted">Total Leads</p>
                  <p className="mt-2 font-display text-3xl font-extrabold text-ink-primary tabular-nums-lining">
                    {stats.totalLeads}
                  </p>
                </div>
                <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
                  <p className="text-xs font-semibold text-ink-muted">New Leads</p>
                  <p className="mt-2 font-display text-3xl font-extrabold text-accent tabular-nums-lining">
                    {stats.newLeads}
                  </p>
                </div>
                <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
                  <p className="text-xs font-semibold text-ink-muted">Scheduled Tours</p>
                  <p className="mt-2 font-display text-3xl font-extrabold text-warning tabular-nums-lining">
                    {stats.scheduledLeads}
                  </p>
                </div>
                <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
                  <p className="text-xs font-semibold text-ink-muted">Conversion Rate</p>
                  <p className="mt-2 font-display text-3xl font-extrabold text-positive tabular-nums-lining">
                    {stats.conversionRate.toFixed(1)}%
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">(Scheduled + Closed) / Total</p>
                </div>
              </div>

              {/* Analytics 2-column grid */}
              <div className="grid gap-5 lg:grid-cols-2">
                {/* Clickable Pipeline Bar */}
                <section className="rounded-2xl border border-line bg-card p-5 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-ink-primary">
                      Lead Pipeline
                    </h2>
                    {statusFilter !== "ALL" && (
                      <button
                        type="button"
                        onClick={() => setStatusFilter("ALL")}
                        className="text-xs font-semibold text-accent-text hover:underline"
                      >
                        Show all
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Click any stage below to filter leads immediately.
                  </p>

                  {/* Stacked bar */}
                  <div className="mt-4 flex h-4 w-full overflow-hidden rounded-full bg-sunken">
                    {stats.pipelineBreakdown.map((item) =>
                      item.count > 0 ? (
                        <button
                          key={item.status}
                          type="button"
                          aria-label={`Filter by ${LEAD_STATUS_LABELS[item.status]} (${item.count})`}
                          onClick={() =>
                            setStatusFilter((prev) => (prev === item.status ? "ALL" : item.status))
                          }
                          style={{
                            width: `${item.percentage}%`,
                            backgroundColor: STATUS_BAR_COLORS[item.status],
                          }}
                          className="h-full transition hover:opacity-85"
                        />
                      ) : null,
                    )}
                  </div>

                  {/* Stage pills */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {stats.pipelineBreakdown.map((item) => {
                      const active = statusFilter === item.status;
                      return (
                        <button
                          key={item.status}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setStatusFilter((prev) => (prev === item.status ? "ALL" : item.status))
                          }
                          className={cn(
                            "rounded-xl border p-3 text-left transition",
                            active
                              ? "border-2 border-primary bg-primary-soft"
                              : "border-line bg-page hover:border-line-strong",
                          )}
                        >
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-secondary">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: STATUS_BAR_COLORS[item.status] }}
                            />
                            {LEAD_STATUS_LABELS[item.status]}
                          </div>
                          <p className="mt-1 font-display text-xl font-bold text-ink-primary tabular-nums-lining">
                            {item.count}
                          </p>
                          <p className="text-[11px] text-ink-muted tabular-nums-lining">
                            {item.percentage.toFixed(1)}%
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Lead Sources Chart */}
                <section className="rounded-2xl border border-line bg-card p-5 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-ink-primary">
                      Lead Sources
                    </h2>
                    {sourceFilter !== "ALL" && (
                      <button
                        type="button"
                        onClick={() => setSourceFilter("ALL")}
                        className="text-xs font-semibold text-accent-text hover:underline"
                      >
                        Show all
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Attribution across AI Search, AI Chatbot, Map Pins, and Organic discovery.
                  </p>

                  <div className="mt-4 space-y-3">
                    {stats.sourceBreakdown.map((item) => {
                      const active = sourceFilter === item.source;
                      const widthPct = item.count > 0 ? Math.max(6, (item.count / maxSourceCount) * 100) : 0;
                      return (
                        <button
                          key={item.source}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setSourceFilter((prev) => (prev === item.source ? "ALL" : item.source))
                          }
                          className={cn(
                            "block w-full rounded-xl border p-2 text-left transition",
                            active
                              ? "border-primary bg-primary-soft"
                              : "border-transparent hover:bg-page",
                          )}
                        >
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="text-ink-primary">
                              {LEAD_SOURCE_LABELS[item.source]}
                            </span>
                            <span className="text-ink-secondary tabular-nums-lining">
                              {item.count} ({item.percentage.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-sunken">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${widthPct}%`,
                                backgroundColor: SOURCE_COLORS[item.source],
                              }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Filter Toolbar + Table / Mobile Stacked Cards */}
              <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
                <div className="flex flex-col gap-3 border-b border-line-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1 sm:max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                    <input
                      id="crm-search"
                      name="crmSearch"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search buyer, email, or home..."
                      aria-label="Search CRM leads"
                      className="h-10 w-full rounded-full border border-line-strong bg-page pl-9 pr-3 text-xs text-ink-primary placeholder:text-ink-muted focus:border-line-focus focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      id="crm-status-filter"
                      name="statusFilter"
                      aria-label="Filter leads by status"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as LeadStatus | "ALL")}
                      className="h-9 rounded-full border border-line-strong bg-page px-3 text-xs font-semibold text-ink-primary"
                    >
                      <option value="ALL">All Statuses</option>
                      {PIPELINE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {LEAD_STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                    <select
                      id="crm-source-filter"
                      name="sourceFilter"
                      aria-label="Filter leads by source"
                      value={sourceFilter}
                      onChange={(e) => setSourceFilter(e.target.value as LeadSource | "ALL")}
                      className="h-9 rounded-full border border-line-strong bg-page px-3 text-xs font-semibold text-ink-primary"
                    >
                      <option value="ALL">All Sources</option>
                      {LEAD_SOURCES.map((src) => (
                        <option key={src} value={src}>
                          {LEAD_SOURCE_LABELS[src]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {filteredLeads.length === 0 ? (
                  apiStatus === "offline" || apiStatus === "degraded" ? (
                    <div
                      role="alert"
                      className="flex flex-col items-center justify-center px-6 py-12 text-center"
                    >
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
                        <WifiOff className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <p className="mt-3 text-sm font-semibold text-ink-primary">
                        {apiStatus === "degraded"
                          ? "Database temporarily unavailable"
                          : "Unable to load leads"}
                      </p>
                      <p className="mt-1 max-w-md text-xs text-ink-secondary">
                        {apiStatus === "degraded"
                          ? "The server responded, but PostgreSQL is currently down. Data operations may fail."
                          : "Could not reach the Backend API to fetch CRM leads. Check that the server is running and try again."}
                      </p>
                      <button
                        type="button"
                        disabled={retrying}
                        onClick={() => void handleRetryConnection()}
                        className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover disabled:opacity-60"
                      >
                        {retrying ? (
                          <Loader2
                            className="h-3.5 w-3.5 motion-safe:animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{retrying ? "Checking…" : "Retry Connection"}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="px-6 py-12 text-center text-sm text-ink-secondary">
                      No leads match this status.
                    </div>
                  )
                ) : (
                  <>
                    {/* Desktop Table */}
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full min-w-[780px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-line-subtle bg-page text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                            <th className="px-4 py-3">Buyer</th>
                            <th className="px-4 py-3">Property</th>
                            <th className="px-4 py-3">Tour Schedule</th>
                            <th className="px-4 py-3">Source</th>
                            <th className="px-4 py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line-subtle">
                          {filteredLeads.map((lead) => (
                            <tr key={lead.id} className="transition hover:bg-page/60">
                              <td className="px-4 py-3.5 align-top">
                                <p className="font-semibold text-ink-primary">{lead.buyerName}</p>
                                <p className="text-xs text-ink-muted">{lead.buyerEmail}</p>
                              </td>
                              <td className="max-w-[240px] px-4 py-3.5 align-top">
                                <p className="truncate font-medium text-ink-primary">
                                  {lead.listingTitle}
                                </p>
                                {lead.aiQueryUsed && (
                                  <p className="truncate text-[11px] text-ink-muted">
                                    Query: &ldquo;{lead.aiQueryUsed}&rdquo;
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3.5 align-top text-xs text-ink-secondary tabular-nums-lining">
                                <p className="font-semibold text-ink-primary">
                                  {formatShortDate(lead.preferredDate)}
                                </p>
                                <p>{TIME_SLOT_LABELS[lead.preferredTimeSlot]}</p>
                              </td>
                              <td className="px-4 py-3.5 align-top">
                                <span
                                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-page px-2.5 py-1 text-[11px] font-semibold text-ink-primary"
                                >
                                  <span
                                    className="h-2 w-2 rounded-full"
                                    style={{ backgroundColor: SOURCE_COLORS[lead.source] }}
                                  />
                                  {LEAD_SOURCE_LABELS[lead.source]}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 align-top">
                                <select
                                  id={`crm-lead-status-desktop-${lead.id}`}
                                  name={`status-${lead.id}`}
                                  aria-label={`Change status for ${lead.buyerName}`}
                                  value={lead.status}
                                  onChange={(e) =>
                                    void handleStatusChange(lead.id, e.target.value as LeadStatus)
                                  }
                                  className={cn(
                                    "h-8 rounded-full border px-2.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-ink-primary/20",
                                    STATUS_BADGE_STYLES[lead.status],
                                  )}
                                >
                                  {PIPELINE_STATUSES.map((s) => (
                                    <option
                                      key={s}
                                      value={s}
                                      className="bg-card text-ink-primary"
                                    >
                                      {LEAD_STATUS_LABELS[s]}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Stacked Cards */}
                    <div className="divide-y divide-line-subtle md:hidden">
                      {filteredLeads.map((lead) => (
                        <article key={lead.id} className="space-y-2.5 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink-primary">
                                {lead.buyerName}
                              </p>
                              <p className="truncate text-xs text-ink-muted">{lead.buyerEmail}</p>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-page px-2 py-0.5 text-[10px] font-semibold text-ink-primary">
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: SOURCE_COLORS[lead.source] }}
                              />
                              {LEAD_SOURCE_LABELS[lead.source]}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-ink-primary">
                            {lead.listingTitle}
                          </p>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="text-[11px] text-ink-secondary tabular-nums-lining">
                              {formatShortDate(lead.preferredDate)} ·{" "}
                              {lead.preferredTimeSlot.toLowerCase()}
                            </span>
                            <select
                              id={`crm-lead-status-mobile-${lead.id}`}
                              name={`status-mobile-${lead.id}`}
                              aria-label={`Change status for ${lead.buyerName}`}
                              value={lead.status}
                              onChange={(e) =>
                                void handleStatusChange(lead.id, e.target.value as LeadStatus)
                              }
                              className={cn(
                                "h-9 rounded-full border px-3 text-xs font-bold",
                                STATUS_BADGE_STYLES[lead.status],
                              )}
                            >
                              {PIPELINE_STATUSES.map((s) => (
                                <option key={s} value={s} className="bg-card text-ink-primary">
                                  {LEAD_STATUS_LABELS[s]}
                                </option>
                              ))}
                            </select>
                          </div>
                        </article>
                      ))}
                    </div>
                  </>
                )}
              </section>
            </div>
          )}
        </RoleGuard>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Reset demo data?"
        description="This will restore the Agent CRM back to the 8 default sample leads and clear any custom tour requests stored in this browser."
        confirmLabel="Reset Data"
        onConfirm={() => void handleResetConfirm()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
