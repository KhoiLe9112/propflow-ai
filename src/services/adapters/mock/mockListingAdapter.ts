import { SEED_LISTINGS } from "@/data/seedListings";
import type { Listing, ListingQueryParams, PaginatedResponse } from "@/domain/types";
import type { ListingService } from "@/services/contracts";

export function filterAndSortListings(
  listings: Listing[],
  params: ListingQueryParams = {},
): Listing[] {
  const q = params.q?.trim().toLowerCase() ?? "";
  const city = params.city?.trim().toLowerCase() ?? "";
  const savedSet = params.savedIds ? new Set(params.savedIds) : null;

  const filtered = listings.filter((item) => {
    if (params.savedOnly && savedSet && !savedSet.has(item.id)) return false;
    if (city && city !== "all" && item.city.toLowerCase() !== city) return false;
    if (params.minPrice !== undefined && item.price < params.minPrice) return false;
    if (params.maxPrice !== undefined && item.price > params.maxPrice) return false;
    if (params.minBeds !== undefined && item.beds < params.minBeds) return false;
    if (params.minBaths !== undefined && item.baths < params.minBaths) return false;
    if (params.minSqft !== undefined && item.sqft < params.minSqft) return false;
    if (params.status && item.status !== params.status) return false;
    if (params.propertyType && params.propertyType.length > 0) {
      if (!params.propertyType.includes(item.propertyType)) return false;
    }
    if (params.amenities && params.amenities.length > 0) {
      const lowerAmenities = new Set(item.amenities.map((a) => a.toLowerCase()));
      if (!params.amenities.every((req) => lowerAmenities.has(req.toLowerCase()))) return false;
    }
    if (q) {
      const haystack = [
        item.title,
        item.address,
        item.city,
        item.state,
        item.zipCode,
        item.description,
        item.propertyType,
        ...item.amenities,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const sortBy = params.sortBy ?? "featured";
  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (sortBy) {
      case "price_asc":
        return a.price - b.price;
      case "price_desc":
        return b.price - a.price;
      case "newest":
        return new Date(b.listedAt).getTime() - new Date(a.listedAt).getTime();
      case "beds_desc":
        return b.beds - a.beds || a.price - b.price;
      case "sqft_desc":
        return b.sqft - a.sqft || a.price - b.price;
      case "featured":
      default: {
        const rank = (s: Listing["status"]) =>
          s === "NEW_LISTING" ? 0 : s === "FOR_SALE" ? 1 : s === "PRICE_REDUCED" ? 2 : 3;
        return rank(a.status) - rank(b.status) || new Date(b.listedAt).getTime() - new Date(a.listedAt).getTime();
      }
    }
  });

  return sorted;
}

export class MockListingAdapter implements ListingService {
  async list(params: ListingQueryParams = {}): Promise<PaginatedResponse<Listing>> {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 50));
    const matched = filterAndSortListings(SEED_LISTINGS, params);
    const totalItems = matched.length;
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
    const start = (page - 1) * pageSize;
    const items = matched.slice(start, start + pageSize);

    return {
      items,
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
      },
    };
  }

  async getById(id: string): Promise<Listing> {
    const found = SEED_LISTINGS.find((l) => l.id === id);
    if (!found) {
      throw new Error(`Listing with id '${id}' was not found.`);
    }
    return found;
  }
}
