"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useApp } from "@/components/layout/AppProviders";

export default function DetailFallbackPage() {
  const router = useRouter();
  const { allListings, openListing } = useApp();

  useEffect(() => {
    if (allListings.length === 0) return;
    const sp = new URLSearchParams(window.location.search);
    const id = sp.get("id");
    const target = allListings.find((item) => item.id === id) ?? allListings[0];
    openListing(target, "ORGANIC_SEARCH");
    router.replace("/buy");
  }, [allListings, openListing, router]);

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center text-sm text-ink-secondary">
      Opening property details...
    </div>
  );
}
