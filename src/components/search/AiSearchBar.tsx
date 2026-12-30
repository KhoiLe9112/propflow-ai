"use client";

import { AlertCircle, Loader2, Search, Sparkles } from "lucide-react";
import { useId, useState } from "react";
import type { AIParseResult } from "@/domain/types";
import { AI_QUERY_MAX_LENGTH } from "@/domain/validators";
import { cn } from "@/lib/formatters";
import { getServices } from "@/services";

export const QUICK_PROMPTS = [
  "2-bedroom home under $650k with backyard",
  "Austin condo with pool",
  "3+ bed house in Denver",
  "Townhouse with garage under $750k",
];

interface AiSearchBarProps {
  initialValue?: string;
  variant?: "hero" | "compact";
  showPrompts?: boolean;
  onParsed: (result: AIParseResult) => void;
  placeholder?: string;
  className?: string;
}

export function AiSearchBar({
  initialValue = "",
  variant = "compact",
  showPrompts = false,
  onParsed,
  placeholder = 'Try: "2-bedroom home under $650k with backyard"',
  className,
}: AiSearchBarProps) {
  const inputId = useId();
  const [value, setValue] = useState(initialValue);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runParse = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (trimmed.length > AI_QUERY_MAX_LENGTH) {
      setError(`Please keep your search under ${AI_QUERY_MAX_LENGTH} characters.`);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const result = await getServices().aiSearch.parseQuery({ query: trimmed });
      onParsed(result);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runParse(value);
  };

  const isHero = variant === "hero";

  return (
    <div className={cn("w-full", className)}>
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="AI Natural-Language Property Search"
        className={cn(
          "flex w-full items-center gap-2 rounded-full border border-line-strong bg-card pl-4 pr-1.5 shadow-search transition focus-within:border-line-focus focus-within:ring-2 focus-within:ring-ink-primary/15",
          isHero ? "h-14 sm:h-[60px] sm:pl-5 sm:pr-2" : "h-12",
        )}
      >
        <Sparkles
          className={cn("shrink-0 text-accent", isHero ? "h-5 w-5" : "h-4 w-4")}
          aria-hidden="true"
        />
        <input
          id={inputId}
          name="aiSearchQuery"
          type="text"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error && e.target.value.length <= AI_QUERY_MAX_LENGTH) {
              setError(null);
            }
          }}
          maxLength={AI_QUERY_MAX_LENGTH + 40}
          placeholder={placeholder}
          aria-label="Describe the home you are looking for"
          className={cn(
            "min-w-0 flex-1 bg-transparent text-ink-primary placeholder:text-ink-muted focus:outline-none",
            isHero ? "text-sm sm:text-base" : "text-sm",
          )}
        />
        <button
          type="submit"
          disabled={loading}
          aria-label="Search with AI"
          className={cn(
            "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-accent font-semibold text-[var(--on-accent)] transition hover:bg-accent-hover disabled:opacity-70",
            isHero ? "h-11 px-4 text-sm sm:h-12 sm:px-5" : "h-9 px-3.5 text-xs sm:text-sm",
          )}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">{isHero ? "Search with AI" : "AI Search"}</span>
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-2 flex items-center gap-1.5 px-3 text-xs font-medium text-danger">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      {showPrompts && (
        <div
          className={cn(
            "mt-3 flex flex-wrap items-center gap-2",
            isHero ? "justify-center" : "justify-start",
          )}
        >
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => {
                setValue(prompt);
                void runParse(prompt);
              }}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition",
                isHero
                  ? "border-white/30 bg-black/35 text-white backdrop-blur-sm hover:bg-black/55"
                  : "border-line bg-card text-ink-secondary hover:border-line-strong hover:bg-sunken hover:text-ink-primary",
              )}
            >
              {prompt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
