import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { logoUrl } from "@/lib/utils";

const LINES = ["Every brand mark,", "one search away."];

type Props = { count: number; marquee: { slug: string; file: string; name: string }[] };

/**
 * Server component. The reveal is pure CSS (see globals.css) rather than
 * Framer Motion: rAF is throttled to zero in a hidden tab, which strands a
 * JS-driven reveal at its initial state and ships a blank hero to background
 * tabs and crawlers. CSS animations are time-based and always land.
 */
export function Hero({ count, marquee }: Props) {
  return (
    <section className="relative overflow-hidden px-4 pb-16 pt-20 sm:px-6 sm:pb-24 sm:pt-28">
      <div className="mx-auto w-full max-w-[960px]">
        <h1 className="text-display font-semibold leading-[0.95] tracking-[-0.04em] text-ink">
          {LINES.map((line, i) => (
            /* overflow-hidden clips descenders (g, y, p); the pb/-mb pair buys
               back clip room without adding layout height. */
            <span key={line} className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
              <span
                className="anim-line block will-change-transform"
                style={{ animationDelay: `${100 + i * 80}ms` }}
              >
                {line}
              </span>
            </span>
          ))}
        </h1>

        <p
          className="anim-blur mt-6 max-w-[46ch] text-lead leading-relaxed text-muted"
          style={{ animationDelay: "420ms" }}
        >
          {count.toLocaleString()} company logos in clean SVG. Filter by category, select
          as many as you need, and take the whole set away as one ZIP.
        </p>

        <div
          className="anim-rise mt-8 flex flex-wrap items-center gap-x-4 gap-y-3"
          style={{ animationDelay: "540ms" }}
        >
          <Link
            href="/logos"
            className="group flex h-12 items-center gap-2 rounded-xl bg-ink px-5 text-[15px] font-medium text-white transition-opacity hover:opacity-90"
          >
            <Search className="h-4 w-4" strokeWidth={2.5} />
            Search the library
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={2.5}
            />
          </Link>
          <p className="text-[13px] text-faint">Free · no signup · CC0 &amp; MIT sources</p>
        </div>
      </div>

      {/* Show the thing, not a description of the thing: real marks from the
          real index, not an illustration of marks. */}
      <div
        className="anim-fade relative mt-16 sm:mt-20"
        style={{ animationDelay: "600ms" }}
        aria-hidden
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-white to-transparent sm:w-32" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-white to-transparent sm:w-32" />
        <div className="flex gap-3 overflow-hidden">
          {[0, 1].map((rail) => (
            <div key={rail} className="marquee flex shrink-0 gap-3">
              {marquee.map((m) => (
                <div
                  key={`${rail}-${m.slug}`}
                  className="tile-ring relative grid h-20 w-20 shrink-0 place-items-center rounded-xl bg-white sm:h-24 sm:w-24"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logoUrl(m.file)}
                    alt=""
                    width={36}
                    height={36}
                    loading="lazy"
                    decoding="async"
                    className="h-9 w-9 object-contain sm:h-10 sm:w-10"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
