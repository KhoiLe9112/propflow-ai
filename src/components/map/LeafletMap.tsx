"use client";

import L from "leaflet";
import { Bath, BedDouble, MapPin, Maximize2, X } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import type { Listing } from "@/domain/types";
import { formatCurrency, formatNumber } from "@/lib/formatters";
import { buildPricePinHtml } from "@/components/map/PricePin";
import { SafeImage } from "@/components/ui/SafeImage";

interface LeafletMapProps {
  listings: Listing[];
  theme: "light" | "dark";
  hoveredId: string | null;
  selectedId: string | null;
  onHoverListing: (id: string | null) => void;
  onSelectListing: (id: string | null) => void;
  onViewDetails: (listing: Listing, fromMapPin: boolean) => void;
}

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

export function LeafletMap({
  listings,
  theme,
  hoveredId,
  selectedId,
  onHoverListing,
  onSelectListing,
  onViewDetails,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const callbacksRef = useRef({ onHoverListing, onSelectListing });

  callbacksRef.current = { onHoverListing, onSelectListing };

  const selectedListing = useMemo(
    () => listings.find((l) => l.id === selectedId) ?? null,
    [listings, selectedId],
  );

  // Initialize Leaflet map once on client
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [39.5, -98.35],
      zoom: 4,
      zoomControl: false,
      scrollWheelZoom: true,
    });

    L.control.zoom({ position: "topright" }).addTo(map);
    map.attributionControl.setPrefix(false);

    const tile = L.tileLayer(TILE_URL, {
      attribution: ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    map.on("click", () => {
      callbacksRef.current.onSelectListing(null);
    });

    mapRef.current = map;
    tileLayerRef.current = tile;

    return () => {
      markersRef.current.clear();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync theme class on map container (used for clean CSS dark basemap styling on OSM tiles)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const el = map.getContainer();
    el.dataset.mapTheme = theme;
  }, [theme]);

  // Sync markers and fitBounds whenever filtered listings change
  const listingIdsKey = useMemo(() => listings.map((l) => l.id).join(","), [listings]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Remove stale markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    if (listings.length === 0) return;

    const bounds = L.latLngBounds([]);

    for (const listing of listings) {
      const icon = L.divIcon({
        className: "pf-leaflet-pin-wrapper",
        html: buildPricePinHtml(listing, listing.id === hoveredId, listing.id === selectedId),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([listing.coordinates.lat, listing.coordinates.lng], {
        icon,
        zIndexOffset: listing.id === selectedId ? 600 : listing.id === hoveredId ? 500 : 100,
      }).addTo(map);

      marker.on("mouseover", () => callbacksRef.current.onHoverListing(listing.id));
      marker.on("mouseout", () => callbacksRef.current.onHoverListing(null));
      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        callbacksRef.current.onSelectListing(listing.id);
      });

      markersRef.current.set(listing.id, marker);
      bounds.extend([listing.coordinates.lat, listing.coordinates.lng]);
    }

    if (bounds.isValid()) {
      map.fitBounds(bounds, {
        paddingTopLeft: [64, 72],
        paddingBottomRight: [64, 88],
        maxZoom: listings.length === 1 ? 14 : 13,
        animate: true,
        duration: 0.45,
      });
    }

    // Ensure proper tile sizing after flex/tab visibility transitions
    const timer = window.setTimeout(() => map.invalidateSize(), 120);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listingIdsKey]);

  // Update pin active/hover visual states without re-fitting map bounds
  useEffect(() => {
    for (const listing of listings) {
      const marker = markersRef.current.get(listing.id);
      if (!marker) continue;
      const isHovered = listing.id === hoveredId;
      const isSelected = listing.id === selectedId;
      marker.setIcon(
        L.divIcon({
          className: "pf-leaflet-pin-wrapper",
          html: buildPricePinHtml(listing, isHovered, isSelected),
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
      );
      marker.setZIndexOffset(isSelected ? 600 : isHovered ? 500 : 100);
    }
  }, [hoveredId, selectedId, listings]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map || listings.length === 0) return;
    const bounds = L.latLngBounds(
      listings.map((l) => [l.coordinates.lat, l.coordinates.lng] as [number, number]),
    );
    if (bounds.isValid()) {
      map.fitBounds(bounds, {
        paddingTopLeft: [64, 72],
        paddingBottomRight: [64, 88],
        maxZoom: listings.length === 1 ? 14 : 13,
      });
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-line bg-sunken">
      <div ref={containerRef} className="h-full w-full min-h-[420px]" aria-label="Interactive property map" />

      {/* Provider pill & fit-bounds control */}
      <div className="pointer-events-none absolute left-3 top-3 z-[400] flex items-center gap-2">
        <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-card/95 px-3 py-1.5 text-xs font-semibold text-ink-primary shadow-card backdrop-blur">
          <MapPin className="h-3.5 w-3.5 text-accent" />
          <span className="tabular-nums-lining">
            {listings.length} {listings.length === 1 ? "home" : "homes"}
          </span>
        </span>
        {listings.length > 0 && (
          <button
            type="button"
            onClick={handleRecenter}
            className="pointer-events-auto rounded-full border border-line-strong bg-card/95 px-3 py-1.5 text-xs font-semibold text-ink-secondary shadow-card backdrop-blur transition hover:bg-sunken hover:text-ink-primary"
          >
            Fit bounds
          </button>
        )}
      </div>

      {/* Empty filter overlay */}
      {listings.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center bg-page/55 backdrop-blur-[1px]">
          <div className="rounded-xl border border-line bg-card px-5 py-3 text-sm font-medium text-ink-secondary shadow-card">
            No homes match your current filters
          </div>
        </div>
      )}

      {/* Selected pin preview card */}
      {selectedListing && (
        <div className="pf-panel-in absolute bottom-3 left-3 right-3 z-[420] mx-auto max-w-md overflow-hidden rounded-2xl border border-line bg-elevated shadow-popover">
          <div className="flex gap-3 p-2.5">
            <SafeImage
              src={selectedListing.images[0]}
              alt={selectedListing.title}
              className="h-24 w-28 shrink-0 rounded-xl"
            />
            <div className="min-w-0 flex-1 pr-6">
              <p className="font-display text-base font-bold text-ink-primary tabular-nums-lining">
                {formatCurrency(selectedListing.price)}
              </p>
              <p className="truncate text-xs font-semibold text-ink-primary">
                {selectedListing.title}
              </p>
              <p className="truncate text-[11px] text-ink-muted">
                {selectedListing.city}, {selectedListing.state}
              </p>
              <div className="mt-1.5 flex items-center gap-2.5 text-[11px] text-ink-secondary tabular-nums-lining">
                <span className="inline-flex items-center gap-1">
                  <BedDouble className="h-3 w-3" /> {selectedListing.beds}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Bath className="h-3 w-3" /> {selectedListing.baths}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Maximize2 className="h-3 w-3" /> {formatNumber(selectedListing.sqft)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onViewDetails(selectedListing, true)}
                className="mt-2 inline-flex h-7 items-center rounded-full bg-primary px-3 text-[11px] font-semibold text-[var(--on-primary)] transition hover:bg-primary-hover"
              >
                View Details
              </button>
            </div>
            <button
              type="button"
              aria-label="Close map preview"
              onClick={() => onSelectListing(null)}
              className="absolute right-2.5 top-2.5 rounded-full p-1 text-ink-muted transition hover:bg-sunken hover:text-ink-primary"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
