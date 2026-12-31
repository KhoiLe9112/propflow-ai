package com.propflow.api.service;

import com.propflow.api.dto.ApiDtos.AIParseResultDto;
import com.propflow.api.dto.ApiDtos.FilterChipDto;
import com.propflow.api.dto.ApiDtos.ParsedFiltersDto;
import org.springframework.stereotype.Component;

import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Deterministic server-side natural-language property search parser ($0 API cost).
 * Mirrors src/services/adapters/mock/ruleBasedAiParser.ts for Phase 1 <-> Phase 2 parity.
 */
@Component
public class RuleBasedQueryParser {

    public static final int MAX_QUERY_LENGTH = 300;

    private static final Map<String, String> WORD_NUMBERS = Map.of(
            "one", "1",
            "two", "2",
            "three", "3",
            "four", "4",
            "five", "5"
    );

    private static final Map<String, List<String>> CITY_ALIASES = new LinkedHashMap<>();
    static {
        CITY_ALIASES.put("Austin", List.of("austin", "tx", "texas"));
        CITY_ALIASES.put("Seattle", List.of("seattle", "wa", "washington"));
        CITY_ALIASES.put("Denver", List.of("denver", "co", "colorado"));
        CITY_ALIASES.put("Raleigh", List.of("raleigh", "nc", "north carolina"));
    }

    private static final List<AmenityRule> AMENITY_RULES = List.of(
            new AmenityRule("backyard", "Backyard", List.of(
                    Pattern.compile("\\bback\\s*yard\\b"), Pattern.compile("\\byard\\b"), Pattern.compile("\\bgarden\\b"))),
            new AmenityRule("pool", "Pool", List.of(
                    Pattern.compile("\\bpools?\\b"), Pattern.compile("\\bswimming\\b"))),
            new AmenityRule("garage", "Garage", List.of(
                    Pattern.compile("\\bgarages?\\b"), Pattern.compile("\\bparking\\b"))),
            new AmenityRule("home_office", "Home Office", List.of(
                    Pattern.compile("\\bhome\\s*office\\b"), Pattern.compile("\\boffice\\b"),
                    Pattern.compile("\\bstudy\\b"), Pattern.compile("\\bworkspace\\b"))),
            new AmenityRule("patio", "Patio / Deck", List.of(
                    Pattern.compile("\\bpatios?\\b"), Pattern.compile("\\bdecks?\\b"),
                    Pattern.compile("\\bbalcon(?:y|ies)\\b"), Pattern.compile("\\bterrace\\b"))),
            new AmenityRule("solar_panels", "Solar Panels", List.of(
                    Pattern.compile("\\bsolar(?:\\s*panels?)?\\b"))),
            new AmenityRule("ev_charger", "EV Charger", List.of(
                    Pattern.compile("\\bev\\s*charger\\b"), Pattern.compile("\\bev\\b"),
                    Pattern.compile("\\belectric\\s*vehicle\\b"))),
            new AmenityRule("fireplace", "Fireplace", List.of(
                    Pattern.compile("\\bfireplaces?\\b")))
    );

    private static final List<TypeRule> TYPE_RULES = List.of(
            new TypeRule("CONDO", "Condo", Pattern.compile("\\b(condos?|apartments?|lofts?)\\b")),
            new TypeRule("TOWNHOUSE", "Townhouse", Pattern.compile("\\b(townhouse|townhouses|townhome|townhomes|rowhouse)\\b")),
            new TypeRule("MULTI_FAMILY", "Multi-Family", Pattern.compile("\\b(duplex|multi[\\s-]?family|triplex)\\b")),
            new TypeRule("SINGLE_FAMILY", "House", Pattern.compile("\\b(single[\\s-]?family|houses?|homes?|craftsman|bungalow|villa|estate)\\b"))
    );

    private static final Map<String, String> TYPE_LABELS = Map.of(
            "SINGLE_FAMILY", "House",
            "CONDO", "Condo",
            "TOWNHOUSE", "Townhouse",
            "MULTI_FAMILY", "Multi-Family"
    );

    private static final Set<String> STOP_WORDS = Set.of(
            "a", "an", "the", "in", "at", "on", "for", "with", "and", "or", "to", "of",
            "near", "under", "below", "over", "above", "between", "max", "min", "up",
            "less", "more", "than", "least", "looking", "find", "me", "show", "want",
            "need", "search", "modern", "bright", "spacious", "cozy", "nice", "good",
            "family", "luxury", "updated", "beautiful", "please", "by", "from", "my"
    );

    private static final Pattern BETWEEN_PRICE_RE = Pattern.compile(
            "(?:between\\s+)?\\$?\\s*(\\d{1,3}(?:,\\d{3})*(?:\\.\\d+)?|\\d+(?:\\.\\d+)?)\\s*(m|mil|million|k|grand)?\\s*(?:and|to|[-–])\\s*\\$?\\s*(\\d{1,3}(?:,\\d{3})*(?:\\.\\d+)?|\\d+(?:\\.\\d+)?)\\s*(m|mil|million|k|grand)?",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern MAX_PRICE_RE = Pattern.compile(
            "(?:under|below|max|maximum|up\\s+to|less\\s+than|budget|<=?)\\s*\\$?\\s*(\\d{1,3}(?:,\\d{3})*(?:\\.\\d+)?|\\d+(?:\\.\\d+)?)\\s*(m|mil|million|k|grand)?",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern MIN_PRICE_RE = Pattern.compile(
            "(?:over|above|min|minimum|at\\s+least|starting\\s+at|>=?)\\s*\\$?\\s*(\\d{1,3}(?:,\\d{3})*(?:\\.\\d+)?|\\d+(?:\\.\\d+)?)\\s*(m|mil|million|k|grand)?(?!\\s*(?:sq|sf|bed|br|bath|ba))",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern BEDS_RE = Pattern.compile("\\b(\\d+)\\+?\\s*-?\\s*(?:bedrooms?|beds?|br)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern BATHS_RE = Pattern.compile("\\b(\\d+(?:\\.\\d+)?)\\+?\\s*-?\\s*(?:bathrooms?|baths?|ba)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern SQFT_RE = Pattern.compile(
            "(?:over|min|at\\s+least|>)?\\s*(\\d{1,2},?\\d{3}|\\d{3,5})\\s*(?:sqft|sq\\.?\\s*ft\\.?|square\\s*feet|sf)\\b",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern NONSENSE_CONSONANTS_RE = Pattern.compile("^[bcdfghjklmnpqrstvwxz]{6,}$", Pattern.CASE_INSENSITIVE);
    private static final Pattern KEYBOARD_MASH_RE = Pattern.compile("asdf|qwerty|zxcv|hjkl", Pattern.CASE_INSENSITIVE);

    public AIParseResultDto parse(String rawQuery) {
        String originalQuery = rawQuery == null ? "" : rawQuery.trim();
        List<String> warnings = new ArrayList<>();
        List<FilterChipDto> chips = new ArrayList<>();

        if (originalQuery.isEmpty()) {
            return new AIParseResultDto(
                    "",
                    new ParsedFiltersDto(null, null, null, null, null, null, null, null, null),
                    List.of(),
                    0.0,
                    "RULE_BASED",
                    true,
                    "Try describing bedrooms, budget, city, or amenities.",
                    List.of("Enter a search phrase such as \"2-bedroom home under $650k with backyard\".")
            );
        }

        if (originalQuery.length() > MAX_QUERY_LENGTH) {
            return new AIParseResultDto(
                    originalQuery.substring(0, MAX_QUERY_LENGTH),
                    new ParsedFiltersDto(null, null, null, null, null, null, null, null, null),
                    List.of(),
                    0.0,
                    "RULE_BASED",
                    true,
                    "Query exceeds the " + MAX_QUERY_LENGTH + "-character limit.",
                    List.of("Please shorten your query to " + MAX_QUERY_LENGTH + " characters or fewer.")
            );
        }

        String normalized = originalQuery.toLowerCase(Locale.US).replaceAll("\\s+", " ");
        for (Map.Entry<String, String> entry : WORD_NUMBERS.entrySet()) {
            normalized = normalized.replaceAll(
                    "\\b" + entry.getKey() + "(?=[\\s-]+(?:bed|br|bedroom|bath|ba))",
                    entry.getValue()
            );
        }
        final String searchText = normalized;

        String city = null;
        Double minPrice = null;
        Double maxPrice = null;
        Integer minBeds = null;
        Double minBaths = null;
        Integer minSqft = null;
        List<String> propertyTypes = null;
        List<String> amenities = new ArrayList<>();
        int matchedSignals = 0;

        // 1. Price range
        Matcher betweenMatcher = BETWEEN_PRICE_RE.matcher(normalized);
        if (betweenMatcher.find()) {
            String rawSpan = betweenMatcher.group(0);
            String s1 = betweenMatcher.group(2);
            String s2 = betweenMatcher.group(4);
            double firstVal = Double.parseDouble(betweenMatcher.group(1).replace(",", ""));
            boolean looksLikeMoney = s1 != null || s2 != null || rawSpan.contains("$")
                    || rawSpan.contains("between") || firstVal >= 100;
            if (looksLikeMoney) {
                long p1 = parseMoneyToken(betweenMatcher.group(1), s1 != null ? s1 : s2);
                long p2 = parseMoneyToken(betweenMatcher.group(3), s2 != null ? s2 : s1);
                if (p1 > 0 && p2 > 0) {
                    if (p1 > p2) {
                        long tmp = p1;
                        p1 = p2;
                        p2 = tmp;
                        warnings.add("We swapped your min and max price range to " + formatCurrency(p1) + " – " + formatCurrency(p2) + ".");
                    }
                    minPrice = (double) p1;
                    maxPrice = (double) p2;
                    matchedSignals += 2;
                }
            }
        }

        // 2. Max price
        if (maxPrice == null) {
            Matcher maxMatcher = MAX_PRICE_RE.matcher(normalized);
            if (maxMatcher.find()) {
                long val = parseMoneyToken(maxMatcher.group(1), maxMatcher.group(2));
                if (val >= 50_000) {
                    maxPrice = (double) val;
                    matchedSignals += 1;
                }
            }
        }

        // 3. Min price
        if (minPrice == null) {
            Matcher minMatcher = MIN_PRICE_RE.matcher(normalized);
            if (minMatcher.find()) {
                long val = parseMoneyToken(minMatcher.group(1), minMatcher.group(2));
                if (val >= 50_000) {
                    minPrice = (double) val;
                    matchedSignals += 1;
                }
            }
        }

        if (minPrice != null && maxPrice != null && minPrice > maxPrice) {
            double tmp = minPrice;
            minPrice = maxPrice;
            maxPrice = tmp;
            warnings.add("We swapped your min and max price range to " + formatCurrency(minPrice) + " – " + formatCurrency(maxPrice) + ".");
        }

        // 4. Bedrooms
        Matcher bedsMatcher = BEDS_RE.matcher(normalized);
        if (bedsMatcher.find()) {
            int beds = Integer.parseInt(bedsMatcher.group(1));
            if (beds >= 0 && beds <= 20) {
                minBeds = beds;
                matchedSignals += 1;
            }
        }

        // 5. Bathrooms
        Matcher bathsMatcher = BATHS_RE.matcher(normalized);
        if (bathsMatcher.find()) {
            double baths = Double.parseDouble(bathsMatcher.group(1));
            if (baths >= 0 && baths <= 20) {
                minBaths = baths;
                matchedSignals += 1;
            }
        }

        // 6. Sqft
        Matcher sqftMatcher = SQFT_RE.matcher(normalized);
        if (sqftMatcher.find()) {
            int sqft = Integer.parseInt(sqftMatcher.group(1).replace(",", ""));
            if (sqft >= 200 && sqft <= 50_000) {
                minSqft = sqft;
                matchedSignals += 1;
            }
        }

        // 7. Property type
        List<String> matchedTypes = new ArrayList<>();
        for (TypeRule rule : TYPE_RULES) {
            if (rule.pattern.matcher(normalized).find() && !matchedTypes.contains(rule.code)) {
                matchedTypes.add(rule.code);
            }
        }
        if (!matchedTypes.isEmpty()) {
            if (matchedTypes.size() > 1 && matchedTypes.contains("CONDO")) {
                propertyTypes = matchedTypes.stream().filter(t -> !"SINGLE_FAMILY".equals(t)).toList();
            } else if (matchedTypes.size() > 1 && matchedTypes.contains("TOWNHOUSE")) {
                propertyTypes = matchedTypes.stream().filter(t -> !"SINGLE_FAMILY".equals(t)).toList();
            } else {
                propertyTypes = List.of(matchedTypes.get(0));
            }
            matchedSignals += 1;
        }

        // 8. City
        for (Map.Entry<String, List<String>> entry : CITY_ALIASES.entrySet()) {
            boolean matched = entry.getValue().stream().anyMatch(alias -> {
                if (alias.length() == 2) {
                    return Pattern.compile("(?:\\bin\\b|,\\s*)" + Pattern.quote(alias) + "\\b", Pattern.CASE_INSENSITIVE)
                            .matcher(searchText).find();
                }
                return Pattern.compile("\\b" + Pattern.quote(alias) + "\\b", Pattern.CASE_INSENSITIVE)
                        .matcher(searchText).find();
            });
            if (matched) {
                city = entry.getKey();
                matchedSignals += 1;
                break;
            }
        }

        // 9. Amenities
        for (AmenityRule rule : AMENITY_RULES) {
            boolean found = rule.patterns.stream().anyMatch(p -> p.matcher(searchText).find());
            if (found) {
                amenities.add(rule.code);
                matchedSignals += 1;
            }
        }

        // Chips
        if (city != null) {
            chips.add(new FilterChipDto("city", city, city));
        }
        if (minBeds != null) {
            chips.add(new FilterChipDto("minBeds", minBeds + "+ Beds", String.valueOf(minBeds)));
        }
        if (minBaths != null) {
            String bathLabel = minBaths % 1 == 0 ? String.valueOf(minBaths.intValue()) : String.valueOf(minBaths);
            chips.add(new FilterChipDto("minBaths", bathLabel + "+ Baths", bathLabel));
        }
        if (minPrice != null) {
            chips.add(new FilterChipDto("minPrice", "Min " + formatCompactPrice(minPrice), String.valueOf(minPrice.longValue())));
        }
        if (maxPrice != null) {
            chips.add(new FilterChipDto("maxPrice", "Under " + formatCompactPrice(maxPrice), String.valueOf(maxPrice.longValue())));
        }
        if (minSqft != null) {
            chips.add(new FilterChipDto("minSqft", formatNumber(minSqft) + "+ sqft", String.valueOf(minSqft)));
        }
        if (propertyTypes != null) {
            for (String pt : propertyTypes) {
                chips.add(new FilterChipDto("propertyType", TYPE_LABELS.getOrDefault(pt, pt), pt));
            }
        }
        for (String am : amenities) {
            chips.add(new FilterChipDto("amenity:" + am, labelForAmenity(am), am));
        }

        if (!chips.isEmpty()) {
            long tokenCount = Math.max(1, List.of(normalized.split(" ")).stream()
                    .filter(t -> t.length() > 1 && !STOP_WORDS.contains(t)).count());
            double rawConf = 0.58 + (double) matchedSignals / (tokenCount + 2.0);
            double confidence = Math.round(Math.min(0.98, Math.max(0.62, rawConf)) * 100.0) / 100.0;
            String summary = "AI parsed " + chips.size() + (chips.size() == 1 ? " filter" : " filters") + " from your query.";
            return new AIParseResultDto(
                    originalQuery,
                    new ParsedFiltersDto(
                            null,
                            city,
                            minPrice,
                            maxPrice,
                            minBeds,
                            minBaths,
                            minSqft,
                            propertyTypes,
                            amenities.isEmpty() ? null : amenities
                    ),
                    chips,
                    confidence,
                    "RULE_BASED",
                    false,
                    summary,
                    warnings
            );
        }

        if (isLikelyNonsense(originalQuery)) {
            return new AIParseResultDto(
                    originalQuery,
                    new ParsedFiltersDto(null, null, null, null, null, null, null, null, null),
                    List.of(),
                    0.0,
                    "RULE_BASED",
                    true,
                    "We couldn't detect structured filters from that phrase.",
                    List.of("Showing all listings — try adding beds, city, or budget (e.g., \"2-bed home under $650k in Austin\").")
            );
        }

        String cleanKeyword = originalQuery.replaceAll("[<>{}]", "").trim();
        boolean hasSafeWords = List.of(cleanKeyword.toLowerCase(Locale.US).split("\\s+")).stream()
                .anyMatch(w -> w.length() >= 3 && !STOP_WORDS.contains(w));

        if (!hasSafeWords) {
            return new AIParseResultDto(
                    originalQuery,
                    new ParsedFiltersDto(null, null, null, null, null, null, null, null, null),
                    List.of(),
                    0.0,
                    "RULE_BASED",
                    true,
                    "We couldn't detect structured filters from that phrase.",
                    List.of("Showing all listings — try including details like \"3 bed house in Austin under $700k\" or \"condo with pool\".")
            );
        }

        return new AIParseResultDto(
                originalQuery,
                new ParsedFiltersDto(cleanKeyword, null, null, null, null, null, null, null, null),
                List.of(new FilterChipDto("q", "Keyword: " + cleanKeyword, cleanKeyword)),
                0.35,
                "RULE_BASED",
                true,
                "No structured filters detected — searching by keyword instead.",
                List.of("Showing keyword matches. For sharper results, try adding city, bedrooms, or max budget.")
        );
    }

    private long parseMoneyToken(String rawNumber, String suffix) {
        double numeric = Double.parseDouble(rawNumber.replace(",", ""));
        if (!Double.isFinite(numeric) || numeric <= 0) return 0;
        String s = suffix == null ? "" : suffix.toLowerCase(Locale.US);
        if (s.equals("m") || s.equals("mil") || s.equals("million")) return Math.round(numeric * 1_000_000);
        if (s.equals("k") || s.equals("grand")) return Math.round(numeric * 1_000);
        if (numeric < 100) return Math.round(numeric * 1_000_000);
        if (numeric < 5000) return Math.round(numeric * 1_000);
        return Math.round(numeric);
    }

    private boolean isLikelyNonsense(String raw) {
        String lettersOnly = raw.replaceAll("[^a-zA-Z]", "");
        if (lettersOnly.length() < 2) return true;
        if (raw.replaceAll("[a-zA-Z0-9\\s$,.+\\-']", "").length() > 0
                && raw.replaceAll("[^a-zA-Z0-9]", "").length() < 4) {
            return true;
        }
        if (NONSENSE_CONSONANTS_RE.matcher(lettersOnly).matches()) return true;
        return KEYBOARD_MASH_RE.matcher(lettersOnly).find();
    }

    private String labelForAmenity(String code) {
        return AMENITY_RULES.stream()
                .filter(r -> r.code.equals(code))
                .map(r -> r.label)
                .findFirst()
                .orElse(code);
    }

    public static String formatCurrency(double value) {
        NumberFormat fmt = NumberFormat.getCurrencyInstance(Locale.US);
        fmt.setMaximumFractionDigits(0);
        return fmt.format(value);
    }

    public static String formatCompactPrice(double value) {
        if (value >= 1_000_000) {
            double m = value / 1_000_000.0;
            String formatted = (m % 1 == 0)
                    ? String.valueOf((long) m)
                    : String.format(Locale.US, "%.2f", m).replaceAll("0+$", "").replaceAll("\\.$", "");
            return "$" + formatted + "M";
        }
        if (value >= 1_000) {
            return "$" + Math.round(value / 1_000.0) + "K";
        }
        return formatCurrency(value);
    }

    private String formatNumber(int value) {
        return NumberFormat.getIntegerInstance(Locale.US).format(value);
    }

    private record AmenityRule(String code, String label, List<Pattern> patterns) {}
    private record TypeRule(String code, String label, Pattern pattern) {}
}
