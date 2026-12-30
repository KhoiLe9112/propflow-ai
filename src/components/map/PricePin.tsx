import type { Listing } from "@/domain/types";
import { formatCompactPrice } from "@/lib/formatters";

export function buildPricePinHtml(
  listing: Listing,
  isHovered: boolean,
  isSelected: boolean,
): string {
  const classes = ["pf-price-pin"];
  if (isHovered) classes.push("is-active");
  if (isSelected) classes.push("is-selected");
  if (listing.status === "PRICE_REDUCED") classes.push("is-reduced");

  const dot =
    listing.status === "NEW_LISTING" || listing.status === "PRICE_REDUCED"
      ? `<span class="pf-pin-dot" aria-hidden="true"></span>`
      : "";

  const label = formatCompactPrice(listing.price);
  return `<button type="button" class="${classes.join(" ")}" aria-label="${label} ${listing.beds} bed ${listing.city}">${dot}<span>${label}</span></button>`;
}
