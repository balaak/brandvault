"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Fuse from "fuse.js";
import { MotionConfig } from "motion/react";
import { SlidersHorizontal } from "lucide-react";
import type { Logo, LogoIndex } from "@/lib/types";
import { useSelection } from "@/lib/useSelection";
import { SearchBar } from "./SearchBar";
import { CategoryRail } from "./CategoryRail";
import { LogoTile } from "./LogoTile";
import { SelectionBar } from "./SelectionBar";
import { LogoDetail } from "./LogoDetail";

const CHUNK = 96;

export function Browser({ index }: { index: LogoIndex }) {
  const [query, setQuery] = useState("");
  const [cats, setCats] = useState<string[]>([]);
  const [limit, setLimit] = useState(CHUNK);
  const [open, setOpen] = useState<Logo | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  /* -------------------------------------------------- URL round-trip */
  // Read once on mount, then mirror with replaceState. Deliberately not
  // useSearchParams: that forces a Suspense boundary under static export and
  // buys nothing here.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const q = p.get("q");
    const c = p.get("cat");
    if (q) setQuery(q);
    if (c) setCats(c.split(",").filter(Boolean));
  }, []);

  useEffect(() => {
    const p = new URLSearchParams();
    if (query) p.set("q", query);
    if (cats.length) p.set("cat", cats.join(","));
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [query, cats]);

  /* ------------------------------------------------------------ search */
  // Aliases are weighted almost as high as name: "rubish → trash" is the
  // difference between a directory people bookmark and one they bounce off.
  const fuse = useMemo(
    () =>
      new Fuse(index.logos, {
        keys: [
          { name: "name", weight: 1 },
          { name: "aliases", weight: 0.9 },
          { name: "slug", weight: 0.6 },
          { name: "categories", weight: 0.3 },
        ],
        threshold: 0.34,
        ignoreLocation: true,
        minMatchCharLength: 2,
      }),
    [index.logos],
  );

  const results = useMemo(() => {
    const base = query.trim().length >= 2 ? fuse.search(query.trim()).map((r) => r.item) : index.logos;
    if (!cats.length) return base;
    return base.filter((l) => l.categories.some((c) => cats.includes(c)));
  }, [query, cats, fuse, index.logos]);

  useEffect(() => setLimit(CHUNK), [query, cats]);

  const visible = useMemo(() => results.slice(0, limit), [results, limit]);
  const visibleSlugs = useMemo(() => visible.map((l) => l.slug), [visible]);

  /* --------------------------------------------------------- selection */
  const sel = useSelection(visibleSlugs);
  const selectedLogos = useMemo(
    () => index.logos.filter((l) => sel.selected.has(l.slug)),
    [index.logos, sel.selected],
  );
  const notInView = useMemo(
    () => selectedLogos.filter((l) => !results.some((r) => r.slug === l.slug)).length,
    [selectedLogos, results],
  );

  /* ---------------------------------------------------- infinite chunk */
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setLimit((n) => Math.min(n + CHUNK, results.length));
      },
      { rootMargin: "800px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [results.length]);

  const toggleCat = useCallback(
    (id: string) => setCats((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id])),
    [],
  );

  // Counts reflect the active text query, so a filter pill never promises
  // results the current search can't deliver.
  const catCounts = useMemo(() => {
    const base = query.trim().length >= 2 ? fuse.search(query.trim()).map((r) => r.item) : index.logos;
    const m: Record<string, number> = {};
    for (const l of base) for (const c of l.categories) m[c] = (m[c] || 0) + 1;
    return m;
  }, [query, fuse, index.logos]);

  const categories = useMemo(
    () =>
      index.categories
        .map((c) => ({ ...c, count: catCounts[c.id] ?? 0 }))
        .filter((c) => c.count > 0 || cats.includes(c.id))
        .sort((a, b) => b.count - a.count),
    [index.categories, catCounts, cats],
  );

  const scopeLabel =
    cats.length === 1 ? index.categories.find((c) => c.id === cats[0])?.label.toLowerCase() ?? null : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6">
        {/* Sticky control block. Kept out of a modal palette on purpose —
            results stay visible while typing. */}
        <div className="sticky top-0 z-[var(--z-sticky)] -mx-4 bg-white/85 px-4 pb-3 pt-4 backdrop-blur-xl sm:-mx-6 sm:px-6">
          <SearchBar
            value={query}
            onChange={setQuery}
            resultCount={results.length}
            scopeLabel={scopeLabel}
          />
          <div className="mt-3">
            <CategoryRail
              categories={categories}
              active={cats}
              onToggle={toggleCat}
              onClear={() => setCats([])}
            />
          </div>
          <div className="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-line" />
        </div>

        <div className="flex items-center justify-between py-4">
          <p className="text-[13px] text-muted">
            <span className="font-medium tabular-nums text-ink">
              {results.length.toLocaleString()}
            </span>{" "}
            {results.length === 1 ? "logo" : "logos"}
            {cats.length > 0 && <span className="text-faint"> · filtered</span>}
          </p>
          {visible.length > 0 && (
            <button
              type="button"
              onClick={sel.selectAllVisible}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2} />
              Select these {visible.length}
            </button>
          )}
        </div>

        {results.length === 0 ? (
          <EmptyState query={query} onClear={() => { setQuery(""); setCats([]); }} />
        ) : (
          <>
            <div
              className="grid gap-x-4 gap-y-6"
              style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))" }}
            >
              {visible.map((logo, i) => (
                <LogoTile
                  key={logo.slug}
                  logo={logo}
                  index={i}
                  selected={sel.isSelected(logo.slug)}
                  selectionMode={sel.count > 0}
                  onToggle={sel.toggle}
                  onRange={sel.selectRange}
                  onOpen={setOpen}
                />
              ))}
            </div>
            <div ref={sentinel} className="h-20" aria-hidden />
            {limit < results.length && (
              <p className="pb-8 text-center text-[13px] text-faint">
                Showing {visible.length.toLocaleString()} of {results.length.toLocaleString()}
              </p>
            )}
          </>
        )}

        {/* Bottom padding so the selection bar never covers the last row. */}
        <div className="h-24" aria-hidden />
      </div>

      <SelectionBar
        selectedLogos={selectedLogos}
        notInView={notInView}
        groups={sel.groups}
        onClear={sel.clear}
        onSaveGroup={sel.saveGroup}
        onAddToGroup={sel.addToGroup}
      />
      <LogoDetail logo={open} onClose={() => setOpen(null)} />
    </MotionConfig>
  );
}

function EmptyState({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <p className="text-[17px] font-medium text-ink">
        No logo for {query ? `“${query}”` : "that filter"}
      </p>
      <p className="mt-1.5 max-w-[380px] text-[14px] leading-relaxed text-muted">
        Try a shorter query, or clear the filters. The library covers 4,772 brands
        from five open-licensed collections.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-5 rounded-lg bg-ink px-4 py-2 text-[13px] font-medium text-white transition-opacity hover:opacity-90"
      >
        Clear search and filters
      </button>
    </div>
  );
}
