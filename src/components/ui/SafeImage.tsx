"use client";

import { Home } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/formatters";

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: "eager" | "lazy";
}

export function SafeImage({ src, alt, className, loading = "lazy" }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-sunken via-page to-line text-ink-muted",
          className,
        )}
      >
        <Home className="h-7 w-7 opacity-60" strokeWidth={1.6} />
        <span className="px-3 text-center text-xs font-medium opacity-80">
          Architectural preview
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export uses native img with onError fallback
    <img
      src={src}
      alt={alt}
      loading={loading}
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
}
