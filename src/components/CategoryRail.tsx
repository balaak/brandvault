"use client";

import { useRef } from "react";
import { X } from "lucide-react";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  categories: Category[];
  active: string[];
  onToggle: (id: string) => void;
  onClear: () => void;
};

/**
 * A horizontally-scrolling multi-select pill rail rather than a sidebar.
 *
 * SVGL — the closest competitor — routes each category to its own URL, which
 * makes multi-select structurally impossible and is its biggest weakness. Pills
 * union within the facet (Design OR Finance) and cost no horizontal space,
 * which the grid needs.
 */
export function CategoryRail({ categories, active, onToggle, onClear }: Props) {
  const scroller = useRef<HTMLDivElement>(null);

  return (
    <div className="relative flex items-center gap-2">
      <div
        ref={scroller}
        className="scrollbar-none flex flex-1 items-center gap-2 overflow-x-auto py-1"
        role="group"
        aria-label="Filter by category"
      >
        {categories.map((c) => {
          const on = active.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onToggle(c.id)}
              aria-pressed={on}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5",
                "text-[13px] font-medium transition-colors duration-150",
                on
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-white text-ink-soft hover:border-[oklch(0.86_0_0)] hover:text-ink",
              )}
            >
              {c.label}
              <span
                className={cn(
                  "font-mono text-[11px] tabular-nums",
                  on ? "text-white/60" : "text-faint",
                )}
              >
                {c.count}
              </span>
            </button>
          );
        })}
      </div>

      {active.length > 0 && (
        <button
          type="button"
          onClick={onClear}
          className="flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[13px] font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
        >
          <X className="h-3.5 w-3.5" strokeWidth={2.5} />
          Clear
        </button>
      )}
    </div>
  );
}
