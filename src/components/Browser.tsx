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
          // Aliases carry former names, abbreviations and misspellings —
          // "twitter" must find X, "gcp" must find Google Cloud.
          { name: "aliases", weight: 0.9 },
          { name: "slug", weight: 0.6 },
          { name: "tags", weight: 0.45 },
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

  /**
   * The Essentials bundle.
   *
   * Opening "AI" and being shown 377 alphabetised logos, almost none of them
   * recognisable, is the single worst thing about a directory this size. When
   * exactly one category is active we pin its curated tier above the grid;
   * with no filter at all we pin the strongest marks overall. It is suppressed
   * during a search, where the user has already told us what they want.
   */
  const essentialCat = cats.length === 1 ? cats[0] : null;
  const searching = query.trim().length >= 2;

  const essentials = useMemo(() => {
    if (searching) return [];
    if (essentialCat) {
      return index.logos
        .filter((l) => l.essential?.[essentialCat] !== undefined)
        .sort((a, b) => a.essential![essentialCat]! - b.essential![essentialCat]!);
    }
    if (cats.length === 0) {
      return index.logos
        .filter((l) => l.essential && Math.min(...Object.values(l.essential)) <= 6)
        .sort(
          (a, b) =>
            Math.min(...Object.values(a.essential!)) - Math.min(...Object.values(b.essential!)) ||
            a.name.localeCompare(b.name),
        )
        .slice(0, 24);
    }
    return [];
  }, [searching, essentialCat, cats.length, index.logos]);

  const essentialSlugs = useMemo(() => new Set(essentials.map((l) => l.slug)), [essentials]);

  // The grid below shows everything else, so a pinned logo isn't listed twice.
  const gridResults = useMemo(
    () => (essentials.length ? results.filter((l) => !essentialSlugs.has(l.slug)) : results),
    [results, essentials.length, essentialSlugs],
  );

  useEffect(() => setLimit(CHUNK), [query, cats]);

  const visible = useMemo(() => gridResults.slice(0, limit), [gridResults, limit]);
  // Shift-range select must span the pinned row and the grid as one sequence.
  const visibleSlugs = useMemo(
    () => [...essentials.map((l) => l.slug), ...visible.map((l) => l.slug)],
    [essentials, visible],
  );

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
        if (entries[0].isIntersecting) setLimit((n) => Math.min(n + CHUNK, gridResults.length));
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
            {essentials.length > 0 && (
              <section className="mb-10" aria-labelledby="essentials-heading">
                <div className="mb-3 flex items-baseline gap-2">
                  <h2 id="essentials-heading" className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                    {essentialCat
                      ? `Popular in ${index.categories.find((c) => c.id === essentialCat)?.label}`
                      : "Popular"}
                  </h2>
                  <span className="text-[13px] text-faint">
                    {essentials.length} most-used
                  </span>
                  <button
                    type="button"
                    onClick={() => sel.selectMany(essentials.map((l) => l.slug))}
                    className="ml-auto rounded-lg px-2.5 py-1 text-[13px] font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
                  >
                    Select all {essentials.length}
                  </button>
                </div>
                <div
                  className="grid gap-x-4 gap-y-6"
                  style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))" }}
                >
                  {essentials.map((logo, i) => (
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
                <div className="mt-10 flex items-center gap-3">
                  <span className="h-px flex-1 bg-line" />
                  <span className="text-[13px] text-faint">
                    {gridResults.length.toLocaleString()} more
                  </span>
                  <span className="h-px flex-1 bg-line" />
                </div>
              </section>
            )}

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
            {limit < gridResults.length && (
              <p className="pb-8 text-center text-[13px] text-faint">
                Showing {(essentials.length + visible.length).toLocaleString()} of{" "}
                {results.length.toLocaleString()}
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
