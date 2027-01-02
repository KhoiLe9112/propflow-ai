"use client";

import L from "leaflet";
import { Bath, BedDouble, MapPin, Maximize2, WifiOff, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Listing } from "@/domain/types";
import { formatCurrency, formatNumber } from "@/lib/formatters";
import { buildPricePinHtml, buildPricePinLabel } from "@/components/map/PricePin";
import { SafeImage } from "@/components/ui/SafeImage";

interface LeafletMapProps {
  listings: Listing[];
  theme: "light" | "dark";
  hoveredId: string | null;
  hoveredCardId?: string | null;
  selectedId: string | null;
  onHoverListing: (id: string | null) => void;
  onSelectListing: (id: string | null) => void;
  onViewDetails: (listing: Listing, fromMapPin: boolean) => void;
}

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

const FIT_OPTIONS: L.FitBoundsOptions = {
  paddingTopLeft: [64, 72],
  paddingBottomRight: [64, 88],
};

/**
 * Computes tiny visual-only pixel offsets for pins that collide at low zoom
 * (e.g., two Raleigh listings at zoom 5) without altering real lat/lng coordinates.
 * Automatically resets offsets to 0 when the user zooms in.
 */
function applyPinCollisionOffsets(map: L.Map, markers: Map<string, L.Marker>) {
  const entries = Array.from(markers.entries());
  if (entries.length === 0) return;

  const container = map.getContainer();
  if (container.clientWidth === 0 || container.clientHeight === 0) return;

  const points = entries.map(([id, marker]) => ({
    id,
    marker,
    point: map.latLngToContainerPoint(marker.getLatLng()),
  }));

  // Reset all offsets first
  for (const item of points) {
    const pin = item.marker.getElement()?.querySelector<HTMLElement>(".pf-price-pin");
    if (pin) {
      pin.style.setProperty("--pin-offset-x", "0px");
      pin.style.setProperty("--pin-offset-y", "0px");
    }
  }

  // Group pins that are visually within 58x26px of each other
  const visited = new Set<string>();
  const X_THRESHOLD = 58;
  const Y_THRESHOLD = 26;

  for (let i = 0; i < points.length; i++) {
    const seed = points[i];
    if (visited.has(seed.id)) continue;

    const cluster = [seed];
    visited.add(seed.id);

    for (let j = i + 1; j < points.length; j++) {
      const candidate = points[j];
      if (visited.has(candidate.id)) continue;
      if (
        Math.abs(candidate.point.x - seed.point.x) < X_THRESHOLD &&
        Math.abs(candidate.point.y - seed.point.y) < Y_THRESHOLD
      ) {
        cluster.push(candidate);
        visited.add(candidate.id);
      }
    }

    if (cluster.length <= 1) continue;

    // Sort deterministically by id so pin positions don't jump
    cluster.sort((a, b) => a.id.localeCompare(b.id));

    if (cluster.length === 2) {
      const [first, second] = cluster;
      const pinA = first.marker.getElement()?.querySelector<HTMLElement>(".pf-price-pin");
      const pinB = second.marker.getElement()?.querySelector<HTMLElement>(".pf-price-pin");
      pinA?.style.setProperty("--pin-offset-x", "-32px");
      pinB?.style.setProperty("--pin-offset-x", "32px");
    } else {
      const spreadStep = 30;
      const mid = (cluster.length - 1) / 2;
      cluster.forEach((item, idx) => {
        const pin = item.marker.getElement()?.querySelector<HTMLElement>(".pf-price-pin");
        if (!pin) return;
        const offsetX = idx % 2 === 0 ? -30 : 30;
        const offsetY = Math.round((idx - mid) * spreadStep * 0.65);
        pin.style.setProperty("--pin-offset-x", `${offsetX}px`);
        pin.style.setProperty("--pin-offset-y", `${offsetY}px`);
      });
    }
  }
}

export function LeafletMap({
  listings,
  theme,
  hoveredId,
  hoveredCardId = null,
  selectedId,
  onHoverListing,
  onSelectListing,
  onViewDetails,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const listingsRef = useRef<Listing[]>(listings);
  const activeStateRef = useRef({ hoveredId, selectedId });
  const hoveredCardIdRef = useRef<string | null>(hoveredCardId);
  const callbacksRef = useRef({ onHoverListing, onSelectListing });
  const lastSizeRef = useRef({ width: 0, height: 0 });
  const panTimerRef = useRef<number | null>(null);
  const lastHoveredCardRef = useRef<{ id: string | null; done: boolean }>({
    id: null,
    done: false,
  });

  const [tilesOffline, setTilesOffline] = useState(false);

  listingsRef.current = listings;
  activeStateRef.current = { hoveredId, selectedId };
  hoveredCardIdRef.current = hoveredCardId;
  callbacksRef.current = { onHoverListing, onSelectListing };

  const selectedListing = useMemo(
    () => listings.find((l) => l.id === selectedId) ?? null,
    [listings, selectedId],
  );

  const fitListingsBounds = useCallback((items: Listing[], animate = true) => {
    if (panTimerRef.current !== null) {
      window.clearTimeout(panTimerRef.current);
      panTimerRef.current = null;
    }
    if (hoveredCardIdRef.current) {
      lastHoveredCardRef.current = { id: hoveredCardIdRef.current, done: true };
    }

    const map = mapRef.current;
    const container = containerRef.current;
    if (!map || !container || items.length === 0) return;
    if (container.clientWidth === 0 || container.clientHeight === 0) return;

    const bounds = L.latLngBounds(
      items.map((l) => [l.coordinates.lat, l.coordinates.lng] as [number, number]),
    );
    if (!bounds.isValid()) return;

    map.fitBounds(bounds, {
      ...FIT_OPTIONS,
      maxZoom: items.length === 1 ? 14 : 13,
      animate,
      duration: animate ? 0.4 : 0,
    });
  }, []);

  // Initialize Leaflet map once on client
  useEffect(() => {
    const container = containerRef.current;
    const markers = markersRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [39.5, -98.35],
      zoom: 4,
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: true,
    });

    L.control.zoom({ position: "topright" }).addTo(map);
    L.control.attribution({ position: "bottomleft", prefix: false }).addTo(map);

    const tile = L.tileLayer(TILE_URL, {
      attribution: ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    let tileErrorStreak = 0;
    const handleTileError = () => {
      tileErrorStreak += 1;
      setTilesOffline(true);
    };
    const handleTileLoad = () => {
      tileErrorStreak = 0;
      setTilesOffline(false);
    };

    tile.on("tileerror", handleTileError);
    tile.on("tileload", handleTileLoad);

    const handleOnline = () => {
      tileErrorStreak = 0;
      setTilesOffline(false);
      tile.redraw();
    };
    const handleOffline = () => {
      setTilesOffline(true);
    };

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setTilesOffline(true);
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    map.on("click", () => {
      callbacksRef.current.onSelectListing(null);
    });

    const handleZoomOrMoveEnd = () => {
      applyPinCollisionOffsets(map, markersRef.current);
    };
    map.on("zoomend moveend", handleZoomOrMoveEnd);

    // Watch container size so hidden -> visible transitions (e.g. mobile Map view tab)
    // immediately invalidate tile dimensions and center bounds on all pins.
    lastSizeRef.current = {
      width: container.clientWidth,
      height: container.clientHeight,
    };

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      const prev = lastSizeRef.current;
      lastSizeRef.current = { width, height };

      if (width <= 0 || height <= 0) return;

      const becameVisible = prev.width <= 0 || prev.height <= 0;
      map.invalidateSize({ animate: false });

      if (becameVisible) {
        window.requestAnimationFrame(() => {
          map.invalidateSize({ animate: false });
          fitListingsBounds(listingsRef.current, false);
          applyPinCollisionOffsets(map, markersRef.current);
        });
      } else {
        applyPinCollisionOffsets(map, markersRef.current);
      }
    });
    resizeObserver.observe(container);

    mapRef.current = map;
    tileLayerRef.current = tile;

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      tile.off("tileerror", handleTileError);
      tile.off("tileload", handleTileLoad);
      map.off("zoomend moveend", handleZoomOrMoveEnd);
      markers.clear();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      void tileErrorStreak;
    };
  }, [fitListingsBounds]);

  // Sync theme attribute on map container
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getContainer().dataset.mapTheme = theme;
  }, [theme]);

  // Sync markers and fitBounds whenever filtered listings change
  const listingIdsKey = useMemo(() => listings.map((l) => l.id).join(","), [listings]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    if (listings.length === 0) return;

    const { hoveredId: currentHover, selectedId: currentSelect } = activeStateRef.current;

    for (const listing of listings) {
      const label = buildPricePinLabel(listing);
      const isHovered = listing.id === currentHover;
      const isSelected = listing.id === currentSelect;
      const icon = L.divIcon({
        className: "pf-leaflet-pin-wrapper",
        html: buildPricePinHtml(listing, isHovered, isSelected),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([listing.coordinates.lat, listing.coordinates.lng], {
        icon,
        title: label,
        zIndexOffset: isSelected ? 600 : isHovered ? 500 : 100,
      }).addTo(map);

      const el = marker.getElement();
      if (el) {
        el.setAttribute("aria-label", label);
      }

      marker.on("mouseover", () => callbacksRef.current.onHoverListing(listing.id));
      marker.on("mouseout", () => callbacksRef.current.onHoverListing(null));
      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        callbacksRef.current.onSelectListing(listing.id);
      });

      markersRef.current.set(listing.id, marker);
    }

    const container = containerRef.current;
    if (container && container.clientWidth > 0 && container.clientHeight > 0) {
      fitListingsBounds(listings, true);
      applyPinCollisionOffsets(map, markersRef.current);
    }

    const timer = window.setTimeout(() => {
      if (!containerRef.current) return;
      if (containerRef.current.clientWidth > 0 && containerRef.current.clientHeight > 0) {
        map.invalidateSize({ animate: false });
        applyPinCollisionOffsets(map, markersRef.current);
      }
    }, 150);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listingIdsKey, fitListingsBounds]);

  // Update pin active/hover visual states in place (avoids detaching DOM nodes on hover/click)
  useEffect(() => {
    for (const listing of listings) {
      const marker = markersRef.current.get(listing.id);
      if (!marker) continue;
      const isHovered = listing.id === hoveredId;
      const isSelected = listing.id === selectedId;
      const pin = marker.getElement()?.querySelector(".pf-price-pin");
      if (pin) {
        pin.classList.toggle("is-active", isHovered);
        pin.classList.toggle("is-selected", isSelected);
      }
      marker.setZIndexOffset(isSelected ? 600 : isHovered ? 500 : 100);
    }
  }, [hoveredId, selectedId, listings]);

  // Smoothly pan map to hovered buy card while strictly preserving current zoom
  useEffect(() => {
    if (panTimerRef.current !== null) {
      window.clearTimeout(panTimerRef.current);
      panTimerRef.current = null;
    }

    if (!hoveredCardId) {
      lastHoveredCardRef.current = { id: null, done: false };
      return;
    }

    if (lastHoveredCardRef.current.id === hoveredCardId && lastHoveredCardRef.current.done) {
      return;
    }

    const container = containerRef.current;
    if (!mapRef.current || !container) return;
    if (container.clientWidth === 0 || container.clientHeight === 0) return;

    const target = listings.find((l) => l.id === hoveredCardId);
    if (!target) return;

    lastHoveredCardRef.current = { id: hoveredCardId, done: false };

    panTimerRef.current = window.setTimeout(() => {
      panTimerRef.current = null;
      const map = mapRef.current;
      const el = containerRef.current;
      if (!map || !el) return;
      if (el.clientWidth === 0 || el.clientHeight === 0) return;

      lastHoveredCardRef.current = { id: hoveredCardId, done: true };

      const targetLatLng: L.LatLngExpression = [
        target.coordinates.lat,
        target.coordinates.lng,
      ];
      const centerPoint = map.latLngToContainerPoint(map.getCenter());
      const targetPoint = map.latLngToContainerPoint(targetLatLng);
      if (centerPoint.distanceTo(targetPoint) <= 8) return;

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

      map.panTo(
        targetLatLng,
        prefersReducedMotion ? { animate: false } : { animate: true, duration: 0.35 },
      );
    }, 110);

    return () => {
      if (panTimerRef.current !== null) {
        window.clearTimeout(panTimerRef.current);
        panTimerRef.current = null;
      }
    };
  }, [hoveredCardId, listings]);

  const handleRecenter = () => {
    fitListingsBounds(listings, true);
  };

  return (
    <div className="relative isolate z-0 h-full w-full overflow-hidden rounded-2xl border border-line bg-sunken">
      <div
        ref={containerRef}
        className="h-full w-full min-h-[420px]"
        aria-label="Interactive property map"
      />

      {/* Provider pill & fit-bounds control */}
      <div className="pointer-events-none absolute left-3 top-3 z-[400] flex flex-wrap items-center gap-2 pr-14">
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

      {/* Offline Tile Fallback Banner (AC-SRCH-05) */}
      {tilesOffline && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute left-3 right-14 top-14 z-[405] flex"
        >
          <span className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-warning-border bg-warning-bg px-3 py-1.5 text-xs font-medium text-warning shadow-card">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>Map tiles unavailable offline — pins remain interactive</span>
          </span>
        </div>
      )}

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
        <div className="pf-panel-in absolute bottom-8 left-3 right-3 z-[420] mx-auto max-w-md overflow-hidden rounded-2xl border border-line bg-elevated shadow-popover">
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
