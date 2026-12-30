import { calculateMortgage } from "@/domain/mortgage";
import type { Listing } from "@/domain/types";
import { formatAmenity, formatCurrency } from "@/lib/formatters";

export function adviseOnListing(listing: Listing, allListings: Listing[]): string {
  const mortgage = calculateMortgage({
    price: listing.price,
    downPaymentPercent: 20,
    annualInterestRate: 6.5,
    loanTermYears: 30,
    annualPropertyTax: listing.annualPropertyTax,
    annualInsurance: listing.annualInsuranceEstimate,
    hoaFeeMonthly: listing.hoaFeeMonthly,
  });

  const pricePerSqft = listing.sqft > 0 ? listing.price / listing.sqft : 0;
  const cityPeers = allListings.filter((item) => item.city === listing.city && item.sqft > 0);
  const comparisonSet = cityPeers.length > 1 ? cityPeers : allListings.filter((item) => item.sqft > 0);
  const scopeLabel = cityPeers.length > 1 ? `${listing.city} average` : "dataset average";
  const avgPricePerSqft =
    comparisonSet.length > 0
      ? comparisonSet.reduce((sum, item) => sum + item.price / item.sqft, 0) / comparisonSet.length
      : pricePerSqft;

  const deltaPct = avgPricePerSqft > 0 ? ((pricePerSqft - avgPricePerSqft) / avgPricePerSqft) * 100 : 0;
  const comparisonPhrase =
    Math.abs(deltaPct) < 2
      ? `right in line with the ${scopeLabel} (${formatCurrency(avgPricePerSqft)}/sqft)`
      : deltaPct < 0
        ? `${Math.abs(deltaPct).toFixed(1)}% below the ${scopeLabel} (${formatCurrency(avgPricePerSqft)}/sqft)`
        : `${deltaPct.toFixed(1)}% above the ${scopeLabel} (${formatCurrency(avgPricePerSqft)}/sqft)`;

  const topAmenities = listing.amenities.slice(0, 4).map(formatAmenity).join(", ") || "core residential finishes";
  const hoaLine = listing.hoaFeeMonthly > 0 ? `${formatCurrency(listing.hoaFeeMonthly)}/mo HOA` : "No HOA ($0/mo)";

  return [
    `${listing.title} (${listing.city}, ${listing.state}) — ${formatCurrency(listing.price)}:`,
    `• Estimated payment (20% down, 6.5% APR, 30 yrs): ~${formatCurrency(mortgage.totalMonthly)}/mo (P&I ${formatCurrency(mortgage.principalAndInterest)} + tax/ins/HOA).`,
    `• Value check: ${formatCurrency(pricePerSqft)}/sqft, which is ${comparisonPhrase}.`,
    `• Highlights: ${topAmenities} · ${hoaLine} · Est. tax ${formatCurrency(listing.annualPropertyTax)}/yr.`,
  ].join("\n");
}
