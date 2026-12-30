import { SEED_LEADS } from "@/data/seedLeads";
import { SEED_LISTINGS } from "@/data/seedListings";
import type {
  CreateLeadRequest,
  Lead,
  LeadQueryParams,
  PaginatedResponse,
  UpdateLeadRequest,
} from "@/domain/types";
import { validateLeadForm } from "@/domain/validators";
import type { LeadService } from "@/services/contracts";

export const LEADS_STORAGE_KEY = "propflow_leads_v1";

let inMemoryLeads: Lead[] | null = null;

function cloneSeed(): Lead[] {
  return SEED_LEADS.map((lead) => ({ ...lead }));
}

export function readStoredLeads(): Lead[] {
  if (typeof window === "undefined") {
    return inMemoryLeads ?? cloneSeed();
  }
  try {
    const raw = window.localStorage.getItem(LEADS_STORAGE_KEY);
    if (!raw) {
      const seeded = cloneSeed();
      window.localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(seeded));
      inMemoryLeads = seeded;
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = cloneSeed();
      window.localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(seeded));
      inMemoryLeads = seeded;
      return seeded;
    }
    inMemoryLeads = parsed as Lead[];
    return inMemoryLeads;
  } catch {
    if (!inMemoryLeads) inMemoryLeads = cloneSeed();
    return inMemoryLeads;
  }
}

function writeStoredLeads(leads: Lead[]): void {
  inMemoryLeads = leads;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(leads));
  } catch {
    // Graceful fallback: keep in-memory state when localStorage is blocked or full
  }
}

export class MockLeadAdapter implements LeadService {
  async list(params: LeadQueryParams = {}): Promise<PaginatedResponse<Lead>> {
    const leads = [...readStoredLeads()].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    const q = params.q?.trim().toLowerCase() ?? "";

    const filtered = leads.filter((lead) => {
      if (params.status && lead.status !== params.status) return false;
      if (params.source && lead.source !== params.source) return false;
      if (q) {
        const hay = `${lead.buyerName} ${lead.buyerEmail} ${lead.listingTitle} ${lead.aiQueryUsed ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 50));
    const totalItems = filtered.length;
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
    const start = (page - 1) * pageSize;

    return {
      items: filtered.slice(start, start + pageSize),
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
      },
    };
  }

  async create(payload: CreateLeadRequest): Promise<Lead> {
    const errors = validateLeadForm({
      buyerName: payload.buyerName,
      buyerEmail: payload.buyerEmail,
      buyerPhone: payload.buyerPhone ?? "",
      preferredDate: payload.preferredDate,
      message: payload.message ?? "",
    });
    const firstError = Object.values(errors)[0];
    if (firstError) {
      throw new Error(firstError);
    }

    const listing = SEED_LISTINGS.find((l) => l.id === payload.listingId);
    if (!listing) {
      throw new Error(`Listing '${payload.listingId}' was not found.`);
    }

    const now = new Date().toISOString();
    const existing = readStoredLeads();
    const nextLead: Lead = {
      id: `lead-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      listingId: listing.id,
      listingTitle: listing.title,
      buyerName: payload.buyerName.trim(),
      buyerEmail: payload.buyerEmail.trim().toLowerCase(),
      buyerPhone: payload.buyerPhone?.trim() ? payload.buyerPhone.trim() : null,
      preferredDate: payload.preferredDate,
      preferredTimeSlot: payload.preferredTimeSlot,
      message: payload.message?.trim() ? payload.message.trim() : null,
      status: "NEW",
      source: payload.source,
      aiQueryUsed: payload.aiQueryUsed?.trim() ? payload.aiQueryUsed.trim() : null,
      createdAt: now,
      updatedAt: now,
    };

    writeStoredLeads([nextLead, ...existing]);
    return nextLead;
  }

  async updateStatus(id: string, payload: UpdateLeadRequest): Promise<Lead> {
    const existing = readStoredLeads();
    const idx = existing.findIndex((item) => item.id === id);
    if (idx === -1) {
      throw new Error(`Lead '${id}' was not found.`);
    }
    const current = existing[idx];
    const updated: Lead = {
      ...current,
      ...(payload.status ? { status: payload.status } : {}),
      ...(payload.preferredDate ? { preferredDate: payload.preferredDate } : {}),
      ...(payload.preferredTimeSlot ? { preferredTimeSlot: payload.preferredTimeSlot } : {}),
      ...(payload.message !== undefined ? { message: payload.message } : {}),
      updatedAt: new Date().toISOString(),
    };
    const next = [...existing];
    next[idx] = updated;
    writeStoredLeads(next);
    return updated;
  }

  async resetDemoData(): Promise<void> {
    writeStoredLeads(cloneSeed());
  }
}
