import { CITY_COORDINATE_MAP } from "@/data/seedListings";
import type {
  AIParseRequest,
  AIParseResult,
  FilterChip,
  ParsedFilters,
  PropertyType,
} from "@/domain/types";
import { AI_QUERY_MAX_LENGTH } from "@/domain/validators";
import {
  formatAmenity,
  formatCompactPrice,
  formatCurrency,
  formatNumber,
  PROPERTY_TYPE_LABELS,
} from "@/lib/formatters";
import type { AiSearchService } from "@/services/contracts";

const WORD_NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
};

const AMENITY_SYNONYMS: Array<{ code: string; patterns: RegExp[] }> = [
  { code: "backyard", patterns: [/\bback\s*yard\b/, /\byard\b/, /\bgarden\b/] },
  { code: "pool", patterns: [/\bpools?\b/, /\bswimming\b/] },
  { code: "garage", patterns: [/\bgarages?\b/, /\bparking\b/] },
  { code: "home_office", patterns: [/\bhome\s*office\b/, /\boffice\b/, /\bstudy\b/, /\bworkspace\b/] },
  { code: "patio", patterns: [/\bpatios?\b/, /\bdecks?\b/, /\bbalcon(?:y|ies)\b/, /\bterrace\b/] },
  { code: "solar_panels", patterns: [/\bsolar(?:\s*panels?)?\b/] },
  { code: "ev_charger", patterns: [/\bev\s*charger\b/, /\bev\b/, /\belectric\s*vehicle\b/] },
  { code: "fireplace", patterns: [/\bfireplaces?\b/] },
];

const PROPERTY_TYPE_PATTERNS: Array<{ type: PropertyType; pattern: RegExp }> = [
  { type: "CONDO", pattern: /\b(condos?|apartments?|lofts?)\b/ },
  { type: "TOWNHOUSE", pattern: /\b(townhouse|townhouses|townhome|townhomes|rowhouse)\b/ },
  { type: "MULTI_FAMILY", pattern: /\b(duplex|multi[\s-]?family|triplex)\b/ },
  { type: "SINGLE_FAMILY", pattern: /\b(single[\s-]?family|houses?|homes?|craftsman|bungalow|villa|estate)\b/ },
];

const STOP_WORDS = new Set([
  "a", "an", "the", "in", "at", "on", "for", "with", "and", "or", "to", "of",
  "near", "under", "below", "over", "above", "between", "max", "min", "up",
  "less", "more", "than", "least", "looking", "find", "me", "show", "want",
  "need", "search", "modern", "bright", "spacious", "cozy", "nice", "good",
  "family", "luxury", "updated", "beautiful", "please", "by", "from", "my",
]);

function parseMoneyToken(rawNumber: string, suffix?: string): number {
  const numeric = parseFloat(rawNumber.replace(/,/g, ""));
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  const s = (suffix ?? "").toLowerCase();
  if (s === "m" || s === "mil" || s === "million") return Math.round(numeric * 1_000_000);
  if (s === "k" || s === "grand") return Math.round(numeric * 1_000);
  if (numeric < 100) return Math.round(numeric * 1_000_000);
  if (numeric < 5000) return Math.round(numeric * 1_000);
  return Math.round(numeric);
}

function isLikelyNonsense(raw: string): boolean {
  const lettersOnly = raw.replace(/[^a-z]/gi, "");
  if (lettersOnly.length < 2) return true;
  if (/[^a-z0-9\s$,.+\-']/i.test(raw) && raw.replace(/[^a-z0-9]/gi, "").length < 4) return true;
  // Detect random consonant mash like "asdfghjkl" or "zxcvbnm"
  if (/^[bcdfghjklmnpqrstvwxz]{6,}$/i.test(lettersOnly)) return true;
  if (/asdf|qwerty|zxcv|hjkl/i.test(lettersOnly)) return true;
  return false;
}

export function parseNaturalLanguageQuery(rawQuery: string): AIParseResult {
  const originalQuery = (rawQuery ?? "").trim();
  const warnings: string[] = [];
  const parsedFilters: ParsedFilters = {};
  const chips: FilterChip[] = [];

  if (!originalQuery) {
    return {
      originalQuery: "",
      parsedFilters: {},
      chips: [],
      confidence: 0,
      parserMode: "RULE_BASED",
      fallbackUsed: true,
      summary: "Try describing bedrooms, budget, city, or amenities.",
      warnings: ["Enter a search phrase such as \"2-bedroom home under $650k with backyard\"."],
    };
  }

  if (originalQuery.length > AI_QUERY_MAX_LENGTH) {
    return {
      originalQuery: originalQuery.slice(0, AI_QUERY_MAX_LENGTH),
      parsedFilters: {},
      chips: [],
      confidence: 0,
      parserMode: "RULE_BASED",
      fallbackUsed: true,
      summary: `Query exceeds the ${AI_QUERY_MAX_LENGTH}-character limit.`,
      warnings: [`Please shorten your query to ${AI_QUERY_MAX_LENGTH} characters or fewer.`],
    };
  }

  // Normalize text & word numbers
  let normalized = originalQuery.toLowerCase().replace(/\s+/g, " ");
  for (const [word, digit] of Object.entries(WORD_NUMBERS)) {
    normalized = normalized.replace(new RegExp(`\\b${word}(?=[\\s-]+(?:bed|br|bedroom|bath|ba))`, "g"), String(digit));
  }

  let matchedSignals = 0;

  // 1. Price range: "between $400k and $650k" or "$400k - $650k"
  const betweenMatch = normalized.match(
    /(?:between\s+)?\$?\s*(\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)\s*(m|mil|million|k|grand)?\s*(?:and|to|[-–])\s*\$?\s*(\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)\s*(m|mil|million|k|grand)?/i,
  );
  if (betweenMatch) {
    const looksLikeMoney =
      Boolean(betweenMatch[2]) ||
      Boolean(betweenMatch[4]) ||
      betweenMatch[0].includes("$") ||
      /\bbetween\b/i.test(betweenMatch[0]) ||
      parseFloat(betweenMatch[1].replace(/,/g, "")) >= 100;
    if (looksLikeMoney) {
      let minP = parseMoneyToken(betweenMatch[1], betweenMatch[2] || betweenMatch[4]);
      let maxP = parseMoneyToken(betweenMatch[3], betweenMatch[4] || betweenMatch[2]);
      if (minP > 0 && maxP > 0) {
        if (minP > maxP) {
          const temp = minP;
          minP = maxP;
          maxP = temp;
          warnings.push(
            `We swapped your min and max price range to ${formatCurrency(minP)} – ${formatCurrency(maxP)}.`,
          );
        }
        parsedFilters.minPrice = minP;
        parsedFilters.maxPrice = maxP;
        matchedSignals += 2;
      }
    }
  }

  // 2. Max price: "under $650k", "below 1.2m", "up to $500k", "< 750k"
  if (parsedFilters.maxPrice === undefined) {
    const maxMatch = normalized.match(
      /(?:under|below|max|maximum|up\s+to|less\s+than|budget|<=?)\s*\$?\s*(\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)\s*(m|mil|million|k|grand)?/i,
    );
    if (maxMatch) {
      const value = parseMoneyToken(maxMatch[1], maxMatch[2]);
      if (value >= 50_000) {
        parsedFilters.maxPrice = value;
        matchedSignals += 1;
      }
    }
  }

  // 3. Min price: "over $400k", "above 500k", "starting at 600k"
  if (parsedFilters.minPrice === undefined) {
    const minMatch = normalized.match(
      /(?:over|above|min|minimum|at\s+least|starting\s+at|>=?)\s*\$?\s*(\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)\s*(m|mil|million|k|grand)?(?!\s*(?:sq|sf|bed|br|bath|ba))/i,
    );
    if (minMatch) {
      const value = parseMoneyToken(minMatch[1], minMatch[2]);
      if (value >= 50_000) {
        parsedFilters.minPrice = value;
        matchedSignals += 1;
      }
    }
  }

  if (parsedFilters.minPrice !== undefined && parsedFilters.maxPrice !== undefined && parsedFilters.minPrice > parsedFilters.maxPrice) {
    const tmp = parsedFilters.minPrice;
    parsedFilters.minPrice = parsedFilters.maxPrice;
    parsedFilters.maxPrice = tmp;
    warnings.push(
      `We swapped your min and max price range to ${formatCurrency(parsedFilters.minPrice)} – ${formatCurrency(parsedFilters.maxPrice)}.`,
    );
  }

  // 4. Bedrooms
  const bedsMatch = normalized.match(/\b(\d+)\+?\s*-?\s*(?:bedrooms?|beds?|br)\b/i);
  if (bedsMatch) {
    const beds = parseInt(bedsMatch[1], 10);
    if (beds >= 0 && beds <= 20) {
      parsedFilters.minBeds = beds;
      matchedSignals += 1;
    }
  }

  // 5. Bathrooms
  const bathsMatch = normalized.match(/\b(\d+(?:\.\d+)?)\+?\s*-?\s*(?:bathrooms?|baths?|ba)\b/i);
  if (bathsMatch) {
    const baths = parseFloat(bathsMatch[1]);
    if (baths >= 0 && baths <= 20) {
      parsedFilters.minBaths = baths;
      matchedSignals += 1;
    }
  }

  // 6. Square footage
  const sqftMatch = normalized.match(/(?:over|min|at\s+least|>)?\s*(\d{1,2},?\d{3}|\d{3,5})\s*(?:sqft|sq\.?\s*ft\.?|square\s*feet|sf)\b/i);
  if (sqftMatch) {
    const sqft = parseInt(sqftMatch[1].replace(/,/g, ""), 10);
    if (sqft >= 200 && sqft <= 50_000) {
      parsedFilters.minSqft = sqft;
      matchedSignals += 1;
    }
  }

  // 7. Property type
  const matchedTypes: PropertyType[] = [];
  for (const entry of PROPERTY_TYPE_PATTERNS) {
    if (entry.pattern.test(normalized) && !matchedTypes.includes(entry.type)) {
      matchedTypes.push(entry.type);
    }
  }
  if (matchedTypes.length > 0) {
    // Avoid matching both CONDO and SINGLE_FAMILY on phrases like "modern condo home"
    parsedFilters.propertyTypes =
      matchedTypes.length > 1 && matchedTypes.includes("CONDO")
        ? matchedTypes.filter((t) => t !== "SINGLE_FAMILY")
        : matchedTypes.length > 1 && matchedTypes.includes("TOWNHOUSE")
          ? matchedTypes.filter((t) => t !== "SINGLE_FAMILY")
          : [matchedTypes[0]];
    matchedSignals += 1;
  }

  // 8. City
  for (const [cityName, meta] of Object.entries(CITY_COORDINATE_MAP)) {
    const matched = meta.aliases.some((alias) => {
      if (alias.length === 2) {
        return new RegExp(`(?:\\bin\\b|,\\s*)${alias}\\b`, "i").test(normalized);
      }
      return new RegExp(`\\b${alias}\\b`, "i").test(normalized);
    });
    if (matched) {
      parsedFilters.city = cityName;
      matchedSignals += 1;
      break;
    }
  }

  // 9. Amenities
  const matchedAmenities: string[] = [];
  for (const item of AMENITY_SYNONYMS) {
    if (item.patterns.some((re) => re.test(normalized))) {
      matchedAmenities.push(item.code);
    }
  }
  if (matchedAmenities.length > 0) {
    parsedFilters.amenities = matchedAmenities;
    matchedSignals += matchedAmenities.length;
  }

  // Build removable chips
  if (parsedFilters.city) {
    chips.push({ key: "city", label: parsedFilters.city, value: parsedFilters.city });
  }
  if (parsedFilters.minBeds !== undefined) {
    chips.push({
      key: "minBeds",
      label: `${parsedFilters.minBeds}+ Beds`,
      value: String(parsedFilters.minBeds),
    });
  }
  if (parsedFilters.minBaths !== undefined) {
    chips.push({
      key: "minBaths",
      label: `${parsedFilters.minBaths}+ Baths`,
      value: String(parsedFilters.minBaths),
    });
  }
  if (parsedFilters.minPrice !== undefined) {
    chips.push({
      key: "minPrice",
      label: `Min ${formatCompactPrice(parsedFilters.minPrice)}`,
      value: String(parsedFilters.minPrice),
    });
  }
  if (parsedFilters.maxPrice !== undefined) {
    chips.push({
      key: "maxPrice",
      label: `Under ${formatCompactPrice(parsedFilters.maxPrice)}`,
      value: String(parsedFilters.maxPrice),
    });
  }
  if (parsedFilters.minSqft !== undefined) {
    chips.push({
      key: "minSqft",
      label: `${formatNumber(parsedFilters.minSqft)}+ sqft`,
      value: String(parsedFilters.minSqft),
    });
  }
  if (parsedFilters.propertyTypes?.length) {
    for (const pt of parsedFilters.propertyTypes) {
      chips.push({
        key: "propertyType",
        label: PROPERTY_TYPE_LABELS[pt],
        value: pt,
      });
    }
  }
  if (parsedFilters.amenities?.length) {
    for (const am of parsedFilters.amenities) {
      chips.push({
        key: `amenity:${am}`,
        label: formatAmenity(am),
        value: am,
      });
    }
  }

  if (chips.length > 0) {
    const tokenCount = Math.max(1, normalized.split(" ").filter((t) => t.length > 1 && !STOP_WORDS.has(t)).length);
    const confidence = Math.min(0.98, Math.max(0.62, Number((0.58 + matchedSignals / (tokenCount + 2)).toFixed(2))));
    return {
      originalQuery,
      parsedFilters,
      chips,
      confidence,
      parserMode: "RULE_BASED",
      fallbackUsed: false,
      summary: `AI parsed ${chips.length} ${chips.length === 1 ? "filter" : "filters"} from your query.`,
      warnings,
    };
  }

  // Fallback path for nonsense or unrecognized phrases
  if (isLikelyNonsense(originalQuery)) {
    return {
      originalQuery,
      parsedFilters: {},
      chips: [],
      confidence: 0,
      parserMode: "RULE_BASED",
      fallbackUsed: true,
      summary: "We couldn't detect structured filters from that phrase. Showing all listings.",
      warnings: [
        "We couldn't detect structured filters from that phrase. Showing all listings — try adding beds, city, or budget.",
      ],
    };
  }

  const cleanKeyword = originalQuery.replace(/[<>{}]/g, "").trim();
  const safeWords = cleanKeyword.toLowerCase().split(/\s+/).filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

  if (safeWords.length === 0) {
    return {
      originalQuery,
      parsedFilters: {},
      chips: [],
      confidence: 0,
      parserMode: "RULE_BASED",
      fallbackUsed: true,
      summary: "We couldn't detect structured filters from that phrase. Showing all listings.",
      warnings: [
        "Try including details like \"3 bed house in Austin under $700k\" or \"condo with pool\".",
      ],
    };
  }

  return {
    originalQuery,
    parsedFilters: { q: cleanKeyword },
    chips: [{ key: "q", label: `Keyword: ${cleanKeyword}`, value: cleanKeyword }],
    confidence: 0.35,
    parserMode: "RULE_BASED",
    fallbackUsed: true,
    summary: "No structured filters detected — searching by keyword instead.",
    warnings: [
      "Showing keyword matches. For sharper results, try adding city, bedrooms, or max budget.",
    ],
  };
}

export class RuleBasedAiSearchAdapter implements AiSearchService {
  async parseQuery(input: AIParseRequest): Promise<AIParseResult> {
    return parseNaturalLanguageQuery(input.query);
  }
}
