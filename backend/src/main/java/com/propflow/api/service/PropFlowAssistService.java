package com.propflow.api.service;

import com.propflow.api.dto.ApiDtos.AIParseRequest;
import com.propflow.api.dto.ApiDtos.AIParseResultDto;
import com.propflow.api.dto.ApiDtos.AssistChatRequest;
import com.propflow.api.dto.ApiDtos.AssistChatResponse;
import com.propflow.api.dto.ApiDtos.FilterChipDto;
import com.propflow.api.dto.ApiDtos.ListingListResponse;
import com.propflow.api.dto.ApiDtos.ParsedFiltersDto;
import com.propflow.api.entity.AssistIntent;
import com.propflow.api.entity.AuditEndpoint;
import com.propflow.api.entity.ListingEntity;
import com.propflow.api.entity.ParserMode;
import com.propflow.api.entity.SearchAuditLogEntity;
import com.propflow.api.repository.ListingRepository;
import com.propflow.api.repository.SearchAuditLogRepository;
import com.propflow.api.security.AuthPrincipal;
import com.propflow.api.service.llm.AiParserPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class PropFlowAssistService {

    private static final Logger log = LoggerFactory.getLogger(PropFlowAssistService.class);

    private static final Pattern TOUR_INTENT_RE = Pattern.compile(
            "\\b(tour|visit|viewing|schedule|book|walkthrough|see\\s+this|appointment)\\b",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern ADVISE_INTENT_RE = Pattern.compile(
            "\\b(advise|analyze|analysis|mortgage|payment|monthly|afford|price\\s*per\\s*sq|sqft|worth|value|compare|hoa|tax|about\\s+this\\s+home)\\b",
            Pattern.CASE_INSENSITIVE
    );

    private final AiParserPort aiParserPort;
    private final ListingService listingService;
    private final ListingRepository listingRepository;
    private final SearchAuditLogRepository auditLogRepository;

    public PropFlowAssistService(
            AiParserPort aiParserPort,
            ListingService listingService,
            ListingRepository listingRepository,
            SearchAuditLogRepository auditLogRepository
    ) {
        this.aiParserPort = aiParserPort;
        this.listingService = listingService;
        this.listingRepository = listingRepository;
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public AIParseResultDto parseAiSearch(AIParseRequest request, AuthPrincipal principal) {
        long start = System.currentTimeMillis();
        AIParseResultDto result = aiParserPort.parse(request.query(), request.context());
        long resultCount = countMatches(result.parsedFilters());
        int latencyMs = (int) Math.max(0, System.currentTimeMillis() - start);
        saveAudit(
                AuditEndpoint.AI_SEARCH,
                truncate(request.query(), 300),
                AssistIntent.SEARCH,
                ParserMode.valueOf(result.parserMode()),
                result.fallbackUsed(),
                result.confidence(),
                (int) resultCount,
                principal != null ? principal.userId() : null,
                latencyMs
        );
        return result;
    }

    @Transactional
    public AssistChatResponse chat(AssistChatRequest request, AuthPrincipal principal) {
        long start = System.currentTimeMillis();
        String message = request.message() == null ? "" : request.message().trim();
        String activeId = StringUtils.hasText(request.activeListingId()) ? request.activeListingId().trim() : null;
        Optional<ListingEntity> activeListing = activeId != null ? listingRepository.findById(activeId) : Optional.empty();
        String userId = principal != null ? principal.userId() : null;

        if (message.isEmpty()) {
            AssistChatResponse resp = new AssistChatResponse(
                    AssistIntent.FALLBACK.name(),
                    "Ask me to find homes (e.g., \"3 bed house with pool in Austin\"), analyze the home you are viewing, or schedule a tour.",
                    null,
                    false,
                    null,
                    ParserMode.RULE_BASED.name()
            );
            saveAudit(AuditEndpoint.AI_CHATBOT, "", AssistIntent.FALLBACK, ParserMode.RULE_BASED, true, 0.0, 0, userId, elapsed(start));
            return resp;
        }

        // Task 3: Schedule a tour
        if (TOUR_INTENT_RE.matcher(message).find()) {
            String suggestedId = activeListing.map(ListingEntity::getId)
                    .orElseGet(() -> listingRepository.findFirstByOrderByListedAtDescIdAsc().map(ListingEntity::getId).orElse(null));
            String reply = activeListing
                    .map(l -> "Happy to help book a tour for " + l.getTitle()
                            + ". Enter your name, email, and preferred date below — I will send it straight to Agent CRM (source: AI Chatbot).")
                    .orElse("I can schedule a private tour right here in chat. Pick a home and fill out your details below — it goes directly to Agent CRM (source: AI Chatbot).");

            saveAudit(AuditEndpoint.AI_CHATBOT, truncate(message, 300), AssistIntent.SCHEDULE_TOUR,
                    ParserMode.RULE_BASED, false, 0.95, null, userId, elapsed(start));
            return new AssistChatResponse(
                    AssistIntent.SCHEDULE_TOUR.name(),
                    reply,
                    null,
                    true,
                    suggestedId,
                    ParserMode.RULE_BASED.name()
            );
        }

        // Task 2: Advise on active listing
        if (ADVISE_INTENT_RE.matcher(message).find()) {
            if (activeListing.isEmpty()) {
                String note = activeId != null
                        ? "I couldn't find that listing ID anymore. Open a home's Property Detail modal first, then tap \"Analyze this home\"."
                        : "Open any home's Property Detail modal first, then tap \"Analyze this home\" to see its estimated monthly payment, price/sqft vs. the city average, and amenity summary.";
                saveAudit(AuditEndpoint.AI_CHATBOT, truncate(message, 300), AssistIntent.ADVISE_LISTING,
                        ParserMode.RULE_BASED, activeId != null, 0.6, 0, userId, elapsed(start));
                return new AssistChatResponse(
                        AssistIntent.ADVISE_LISTING.name(),
                        note,
                        null,
                        false,
                        null,
                        ParserMode.RULE_BASED.name()
                );
            }

            ListingEntity target = activeListing.get();
            List<ListingEntity> peers = listingService.findCityPeers(target.getCity());
            String advice = buildListingAdvice(target, peers);

            saveAudit(AuditEndpoint.AI_CHATBOT, truncate(message, 300), AssistIntent.ADVISE_LISTING,
                    ParserMode.RULE_BASED, false, 0.92, peers.size(), userId, elapsed(start));
            return new AssistChatResponse(
                    AssistIntent.ADVISE_LISTING.name(),
                    advice,
                    null,
                    false,
                    target.getId(),
                    ParserMode.RULE_BASED.name()
            );
        }

        // Task 1: Natural-language home search
        AIParseResultDto parsed = aiParserPort.parse(message, null);
        long matches = countMatches(parsed.parsedFilters());

        if (parsed.fallbackUsed() && parsed.chips().isEmpty()) {
            saveAudit(AuditEndpoint.AI_CHATBOT, truncate(message, 300), AssistIntent.FALLBACK,
                    ParserMode.valueOf(parsed.parserMode()), true, parsed.confidence(), (int) matches, userId, elapsed(start));
            return new AssistChatResponse(
                    AssistIntent.FALLBACK.name(),
                    "I couldn't detect specific search filters from that phrase. Try \"2-bed under $650k with backyard\", ask \"Analyze this home\", or say \"Schedule a tour\".",
                    parsed,
                    false,
                    null,
                    parsed.parserMode()
            );
        }

        String chipText = parsed.chips().stream().map(FilterChipDto::label).collect(Collectors.joining(" · "));
        String warningLine = parsed.warnings().isEmpty() ? "" : "\nNote: " + parsed.warnings().get(0);
        String reply = "I found " + matches + (matches == 1 ? " home" : " homes") + " matching: " + chipText + "." + warningLine;

        saveAudit(AuditEndpoint.AI_CHATBOT, truncate(message, 300), AssistIntent.SEARCH,
                ParserMode.valueOf(parsed.parserMode()), parsed.fallbackUsed(), parsed.confidence(), (int) matches, userId, elapsed(start));
        return new AssistChatResponse(
                AssistIntent.SEARCH.name(),
                reply,
                parsed,
                false,
                null,
                parsed.parserMode()
        );
    }

    public String buildListingAdvice(ListingEntity listing, List<ListingEntity> peers) {
        double price = listing.getPrice().doubleValue();
        double annualTax = listing.getAnnualPropertyTax().doubleValue();
        double annualInsurance = listing.getAnnualInsuranceEstimate().doubleValue();
        double hoa = listing.getHoaFeeMonthly().doubleValue();

        double loanAmount = price * 0.80;
        double monthlyRate = 0.065 / 12.0;
        int totalPayments = 30 * 12;
        double factor = Math.pow(1.0 + monthlyRate, totalPayments);
        double principalAndInterest = (loanAmount * (monthlyRate * factor)) / (factor - 1.0);
        double totalMonthly = principalAndInterest + (annualTax / 12.0) + (annualInsurance / 12.0) + hoa;

        double pricePerSqft = listing.getSqft() > 0 ? price / listing.getSqft() : 0.0;
        double avgPricePerSqft = peers.stream()
                .filter(p -> p.getSqft() > 0)
                .mapToDouble(p -> p.getPrice().doubleValue() / p.getSqft())
                .average()
                .orElse(pricePerSqft);

        boolean hasCityPeers = peers.stream()
                .filter(p -> p.getCity().equalsIgnoreCase(listing.getCity()))
                .count() > 1;
        String scopeLabel = hasCityPeers ? listing.getCity() + " average" : "dataset average";

        double deltaPct = avgPricePerSqft > 0 ? ((pricePerSqft - avgPricePerSqft) / avgPricePerSqft) * 100.0 : 0.0;
        String comparisonPhrase;
        if (Math.abs(deltaPct) < 2.0) {
            comparisonPhrase = "right in line with the " + scopeLabel + " (" + RuleBasedQueryParser.formatCurrency(avgPricePerSqft) + "/sqft)";
        } else if (deltaPct < 0) {
            comparisonPhrase = String.format(Locale.US, "%.1f%% below the %s (%s/sqft)",
                    Math.abs(deltaPct), scopeLabel, RuleBasedQueryParser.formatCurrency(avgPricePerSqft));
        } else {
            comparisonPhrase = String.format(Locale.US, "%.1f%% above the %s (%s/sqft)",
                    deltaPct, scopeLabel, RuleBasedQueryParser.formatCurrency(avgPricePerSqft));
        }

        String amenities = (listing.getAmenities() == null || listing.getAmenities().isEmpty())
                ? "core residential finishes"
                : listing.getAmenities().stream().limit(4).map(this::formatAmenity).collect(Collectors.joining(", "));
        String hoaLine = hoa > 0 ? RuleBasedQueryParser.formatCurrency(hoa) + "/mo HOA" : "No HOA ($0/mo)";

        return String.join("\n",
                listing.getTitle() + " (" + listing.getCity() + ", " + listing.getState().trim() + ") — "
                        + RuleBasedQueryParser.formatCurrency(price) + ":",
                "• Estimated payment (20% down, 6.5% APR, 30 yrs): ~" + RuleBasedQueryParser.formatCurrency(totalMonthly)
                        + "/mo (P&I " + RuleBasedQueryParser.formatCurrency(principalAndInterest) + " + tax/ins/HOA).",
                "• Value check: " + RuleBasedQueryParser.formatCurrency(pricePerSqft) + "/sqft, which is " + comparisonPhrase + ".",
                "• Highlights: " + amenities + " · " + hoaLine + " · Est. tax " + RuleBasedQueryParser.formatCurrency(annualTax) + "/yr."
        );
    }

    private long countMatches(ParsedFiltersDto filters) {
        if (filters == null) return listingRepository.count();
        ListingListResponse res = listingService.listListings(
                filters.q(),
                filters.city(),
                filters.minPrice(),
                filters.maxPrice(),
                filters.minBeds(),
                filters.minBaths(),
                filters.minSqft(),
                filters.propertyTypes(),
                null,
                filters.amenities(),
                "featured",
                1,
                1
        );
        return res.pagination().totalItems();
    }

    private void saveAudit(
            AuditEndpoint endpoint,
            String rawQuery,
            AssistIntent intent,
            ParserMode mode,
            boolean fallbackUsed,
            Double confidence,
            Integer resultCount,
            String userId,
            int latencyMs
    ) {
        try {
            SearchAuditLogEntity entry = new SearchAuditLogEntity();
            entry.setEndpoint(endpoint);
            entry.setRawQuery(rawQuery);
            entry.setIntent(intent);
            entry.setParserMode(mode);
            entry.setFallbackUsed(fallbackUsed);
            entry.setConfidence(confidence != null ? BigDecimal.valueOf(confidence) : null);
            entry.setResultCount(resultCount);
            entry.setUserId(userId);
            entry.setLatencyMs(latencyMs);
            auditLogRepository.save(entry);
        } catch (Exception ex) {
            log.warn("Failed to record search audit log: {}", ex.getMessage());
        }
    }

    private String formatAmenity(String code) {
        return switch (code) {
            case "backyard" -> "Backyard";
            case "pool" -> "Pool";
            case "garage" -> "Garage";
            case "home_office" -> "Home Office";
            case "patio" -> "Patio / Deck";
            case "solar_panels" -> "Solar Panels";
            case "ev_charger" -> "EV Charger";
            case "fireplace" -> "Fireplace";
            default -> code.replace('_', ' ');
        };
    }

    private String truncate(String value, int max) {
        if (value == null) return "";
        return value.length() <= max ? value : value.substring(0, max);
    }

    private int elapsed(long startMs) {
        return (int) Math.max(0, System.currentTimeMillis() - startMs);
    }
}
