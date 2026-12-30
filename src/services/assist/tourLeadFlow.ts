import type { CreateLeadRequest, Lead, TourTimeSlot } from "@/domain/types";
import type { LeadService } from "@/services/contracts";

export interface AssistTourPayload {
  listingId: string;
  buyerName: string;
  buyerEmail: string;
  preferredDate: string;
  preferredTimeSlot: TourTimeSlot;
  note?: string;
}

export async function submitAssistTourLead(
  leadService: LeadService,
  payload: AssistTourPayload,
): Promise<Lead> {
  const request: CreateLeadRequest = {
    listingId: payload.listingId,
    buyerName: payload.buyerName,
    buyerEmail: payload.buyerEmail,
    preferredDate: payload.preferredDate,
    preferredTimeSlot: payload.preferredTimeSlot,
    message: payload.note?.trim() || "Tour scheduled directly via PropFlow Assist chatbot.",
    source: "AI_CHATBOT",
    aiQueryUsed: `PropFlow Assist tour request (${payload.listingId})`,
  };
  return leadService.create(request);
}
