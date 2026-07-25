"use client";

import { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  value: string;
  onChange: (v: string) => void;
  resultCount: number;
  scopeLabel: string | null;
};

export function SearchBar({ value, onChange, resultCount, scopeLabel }: Props) {
  const ref = useRef<HTMLInputElement>(null);

  // ⌘K and / both focus the field. Deliberately not a modal palette: on a
  // grid-first site the results should stay visible while you type.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA");

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        ref.current?.focus();
        ref.current?.select();
        return;
      }
      if (e.key === "/" && !typing) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const noun = `logo${resultCount === 1 ? "" : "s"}`;
  const placeholder = scopeLabel
    ? `Search ${resultCount.toLocaleString()} ${scopeLabel} ${noun}…`
    : `Search ${resultCount.toLocaleString()} ${noun}…`;

  return (
    <div className="relative flex items-center">
      <Search
        className="pointer-events-none absolute left-4 h-[18px] w-[18px] text-faint"
        strokeWidth={2}
        aria-hidden
      />
      <input
        ref={ref}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            if (value) {
              e.stopPropagation(); // first Esc clears, doesn't drop selection
              onChange("");
            } else {
              ref.current?.blur();
            }
          }
        }}
        placeholder={placeholder}
        aria-label="Search logos"
        className={cn(
          "h-12 w-full rounded-xl border border-line bg-white pl-11 pr-24",
          "text-[15px] text-ink placeholder:text-faint",
          "transition-colors duration-150",
          "hover:border-[oklch(0.86_0_0)] focus:border-accent",
          "[&::-webkit-search-cancel-button]:appearance-none",
        )}
      />

      <div className="absolute right-3 flex items-center gap-2">
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              ref.current?.focus();
            }}
            aria-label="Clear search"
            className="grid h-6 w-6 place-items-center rounded-md text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        )}
        <kbd
          aria-hidden
          className="hidden select-none rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-[11px] text-faint sm:block"
        >
          ⌘K
        </kbd>
      </div>
    </div>
  );
}
