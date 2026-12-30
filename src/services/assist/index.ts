import { SEED_LISTINGS } from "@/data/seedListings";
import type { Listing } from "@/domain/types";
import { filterAndSortListings } from "@/services/adapters/mock/mockListingAdapter";
import { parseNaturalLanguageQuery } from "@/services/adapters/mock/ruleBasedAiParser";
import { adviseOnListing } from "@/services/assist/listingAdvisor";
import type { AssistReply, AssistService } from "@/services/contracts";

const TOUR_INTENT_RE = /\b(tour|visit|viewing|schedule|book|walkthrough|see\s+this|appointment)\b/i;
const ADVISE_INTENT_RE =
  /\b(advise|analyze|analysis|mortgage|payment|monthly|afford|price\s*per\s*sq|sqft|worth|value|compare|hoa|tax|about\s+this\s+home)\b/i;

export class RuleBasedAssistService implements AssistService {
  async handleMessage(input: {
    message: string;
    activeListing?: Listing | null;
    allListings?: Listing[];
  }): Promise<AssistReply> {
    const text = input.message.trim();
    const dataset = input.allListings?.length ? input.allListings : SEED_LISTINGS;

    if (!text) {
      return {
        intent: "FALLBACK",
        reply:
          "Ask me to find homes (e.g., \"3 bed house with pool in Austin\"), analyze the home you are viewing, or schedule a tour.",
      };
    }

    // Task 3: Schedule a tour lead capture (source: AI_CHATBOT)
    if (TOUR_INTENT_RE.test(text)) {
      const target = input.activeListing ?? null;
      return {
        intent: "SCHEDULE_TOUR",
        reply: target
          ? `Happy to help book a tour for ${target.title}. Enter your name, email, and preferred date below — I will send it straight to Agent CRM (source: AI Chatbot).`
          : "I can schedule a private tour right here in chat. Pick a home and fill out your details below — it goes directly to Agent CRM (source: AI Chatbot).",
        openTourForm: true,
        suggestedListingId: target?.id ?? dataset[0]?.id,
      };
    }

    // Task 2: Advise on active listing
    if (ADVISE_INTENT_RE.test(text)) {
      if (!input.activeListing) {
        return {
          intent: "ADVISE_LISTING",
          reply:
            "Open any home's Property Detail modal first, then tap \"Analyze this home\" to see its estimated monthly payment, price/sqft vs. the city average, and amenity summary.",
        };
      }
      return {
        intent: "ADVISE_LISTING",
        reply: adviseOnListing(input.activeListing, dataset),
        suggestedListingId: input.activeListing.id,
      };
    }

    // Task 1: Natural-language home search -> /buy
    const parsed = parseNaturalLanguageQuery(text);
    const matches = filterAndSortListings(dataset, {
      q: parsed.parsedFilters.q,
      city: parsed.parsedFilters.city,
      minPrice: parsed.parsedFilters.minPrice,
      maxPrice: parsed.parsedFilters.maxPrice,
      minBeds: parsed.parsedFilters.minBeds,
      minBaths: parsed.parsedFilters.minBaths,
      minSqft: parsed.parsedFilters.minSqft,
      propertyType: parsed.parsedFilters.propertyTypes,
      amenities: parsed.parsedFilters.amenities,
    });

    if (parsed.fallbackUsed && parsed.chips.length === 0) {
      return {
        intent: "FALLBACK",
        reply:
          "I couldn't detect specific search filters from that phrase. Try \"2-bed under $650k with backyard\", ask \"Analyze this home\", or say \"Schedule a tour\".",
        parsed,
      };
    }

    const chipText = parsed.chips.map((c) => c.label).join(" · ");
    const warningLine = parsed.warnings.length ? `\nNote: ${parsed.warnings[0]}` : "";
    return {
      intent: "SEARCH",
      reply: `I found ${matches.length} ${matches.length === 1 ? "home" : "homes"} matching: ${chipText}.${warningLine}`,
      parsed,
    };
  }
}

export const assistService: AssistService = new RuleBasedAssistService();
