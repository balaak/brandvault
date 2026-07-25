import Link from "next/link";
import { ArrowRight, Check, Download } from "lucide-react";
import { cn, logoUrl } from "@/lib/utils";

type Mark = { slug: string; file: string; name: string };

type Props = {
  count: number;
  categoryCount: number;
  demoMarks: Mark[];
  categoryLabels: string[];
};

/**
 * Shared shell. Cells differ in content and internal layout, never just in text.
 * CSS entrance for the same reason as the hero — a JS reveal strands its
 * content at opacity 0 in a hidden tab.
 */
function Cell({
  className,
  children,
  delay = 0,
}: {
  className?: string;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <div
      style={{ animationDelay: `${delay}ms` }}
      className={cn(
        "anim-rise tile-ring relative overflow-hidden rounded-2xl bg-white p-6",
        "transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[3px]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Bento({ count, categoryCount, demoMarks, categoryLabels }: Props) {
  return (
    <section className="mx-auto w-full max-w-[1280px] px-4 pb-24 sm:px-6" aria-label="Features">
      <div
        className={cn(
          "grid auto-rows-[minmax(11rem,auto)] gap-3",
          "sm:grid-cols-2 sm:gap-4",
          "lg:h-[38rem] lg:auto-rows-[minmax(0,1fr)] lg:grid-cols-4 lg:grid-rows-3",
        )}
      >
        {/* A — the differentiator, given the most room ------------------ */}
        <Cell className="flex flex-col justify-between sm:col-span-2 lg:col-span-2 lg:row-span-2">
          <div>
            <h2 className="text-h3 font-semibold leading-tight tracking-[-0.03em]">
              Select many.
              <br />
              Leave with all of them.
            </h2>
            <p className="mt-3 max-w-[38ch] text-[14px] leading-relaxed text-muted">
              Shift-click a range, ⌘-click to cherry-pick. Save the set, then export
              every mark as one ZIP with a manifest and licence file. Nobody else in
              this category does this for free.
            </p>
          </div>

          {/* A miniature of the real interaction, not an illustration of it. */}
          <div className="relative mt-6">
            <div className="grid grid-cols-6 gap-2">
              {demoMarks.slice(0, 6).map((m, i) => {
                const on = i < 3;
                return (
                  <div
                    key={m.slug}
                    className={cn(
                      "relative grid aspect-square place-items-center rounded-lg bg-white transition-transform",
                      on
                        ? "-translate-y-1 shadow-[inset_0_0_0_2px_var(--color-accent)]"
                        : "shadow-[inset_0_0_0_1px_oklch(0_0_0/0.07)]",
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={logoUrl(m.file)} alt="" width={24} height={24} loading="lazy" className="h-6 w-6 object-contain" />
                    {on && (
                      <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-accent">
                        <Check className="h-2.5 w-2.5 text-white" strokeWidth={4} />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex h-10 w-fit items-center gap-2 rounded-full border border-black/[0.06] bg-white px-3 shadow-[0_4px_16px_oklch(0_0_0/0.08)]">
              <span className="text-[13px] font-semibold tabular-nums">3</span>
              <span className="text-[13px] text-muted">selected</span>
              <span className="ml-1 flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-white">
                <Download className="h-3 w-3" strokeWidth={2.5} />
                ZIP
              </span>
            </div>
          </div>
        </Cell>

        {/* B — the number ---------------------------------------------- */}
        <Cell className="flex flex-col justify-center" delay={80}>
          <p className="text-[44px] font-semibold leading-none tracking-[-0.04em] tabular-nums">
            {count.toLocaleString()}
          </p>
          <p className="mt-2 text-[14px] text-muted">
            brands, deduplicated across five collections
          </p>
        </Cell>

        {/* C — licence ------------------------------------------------- */}
        <Cell className="flex flex-col justify-center" delay={140}>
          <div className="flex flex-wrap gap-1.5">
            {["CC0", "MIT"].map((l) => (
              <span
                key={l}
                className="rounded-md bg-surface px-2 py-1 font-mono text-[12px] font-medium text-ink"
              >
                {l}
              </span>
            ))}
          </div>
          <p className="mt-3 text-[14px] leading-relaxed text-muted">
            Every source is openly licensed. No attribution required, no account,
            no watermark.
          </p>
        </Cell>

        {/* D — categories ---------------------------------------------- */}
        <Cell className="flex flex-col justify-between sm:col-span-2 lg:col-span-2" delay={200}>
          <div>
            <h3 className="text-h4 font-semibold tracking-[-0.02em]">
              {categoryCount} categories, stacked
            </h3>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              Combine filters instead of drilling into one. Design plus AI plus
              Finance, all at once.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {categoryLabels.slice(0, 9).map((c, i) => (
              <span
                key={c}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[12px] font-medium",
                  i < 3
                    ? "border-ink bg-ink text-white"
                    : "border-line text-ink-soft",
                )}
              >
                {c}
              </span>
            ))}
          </div>
        </Cell>

        {/* E — copy targets -------------------------------------------- */}
        <Cell className="flex flex-col justify-between sm:col-span-2 lg:col-span-2" delay={260}>
          <div>
            <h3 className="text-h4 font-semibold tracking-[-0.02em]">
              Copy what you actually need
            </h3>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              The SVG source, a PNG at 1× or 2×, or the brand&rsquo;s own hex — the
              colour chip is the copy button.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            {["SVG", "PNG 512", "PNG 1024"].map((f) => (
              <span
                key={f}
                className="rounded-lg border border-line px-2.5 py-1.5 font-mono text-[12px] text-ink-soft"
              >
                {f}
              </span>
            ))}
            <span className="rounded-lg px-2.5 py-1.5 font-mono text-[12px] text-white" style={{ background: "#D97757" }}>
              #D97757
            </span>
          </div>
        </Cell>

        {/* F — CTA ----------------------------------------------------- */}
        <Cell className="flex flex-col justify-between sm:col-span-2 lg:col-span-2" delay={320}>
          <div>
            <h3 className="text-h4 font-semibold tracking-[-0.02em]">
              Built for the middle of a task
            </h3>
            <p className="mt-2 max-w-[44ch] text-[14px] leading-relaxed text-muted">
              Press <kbd className="rounded border border-line bg-surface px-1 font-mono text-[11px]">/</kbd>{" "}
              anywhere to search. Everything runs in the browser — nothing is uploaded,
              nothing is tracked.
            </p>
          </div>
          <Link
            href="/logos"
            className="group mt-4 inline-flex w-fit items-center gap-1.5 text-[14px] font-medium text-ink hover:text-accent-ink"
          >
            Open the library
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={2.5} />
          </Link>
        </Cell>
      </div>
    </section>
  );
}
