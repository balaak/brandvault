"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, Copy, Download, X } from "lucide-react";
import type { Logo } from "@/lib/types";
import { copySvg, svgToPng, triggerDownload } from "@/lib/download";
import { cn, logoUrl } from "@/lib/utils";
import { ease } from "@/lib/motion";

const SOURCE_LICENCE: Record<string, string> = {
  "simple-icons": "CC0-1.0",
  gilbarbara: "CC0-1.0",
  svgl: "MIT",
  devicon: "MIT",
  lobe: "MIT",
};

type Props = { logo: Logo | null; onClose: () => void };

export function LogoDetail({ logo, onClose }: Props) {
  const [bg, setBg] = useState<"light" | "dark" | "grid">("light");
  const [variantIdx, setVariantIdx] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    setVariantIdx(0);
    setBg("light");
  }, [logo?.slug]);

  useEffect(() => {
    if (!logo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = "";
    };
  }, [logo, onClose]);

  const flash = (k: string) => {
    setCopied(k);
    setTimeout(() => setCopied(null), 1600);
  };

  const variant = logo?.variants[variantIdx] ?? logo?.variants[0];

  // Nothing fades IN here, by design. An entrance opacity animation — whether
  // driven by Motion (rAF, throttled to zero in a hidden tab) or by a CSS
  // keyframe with fill:both (holds the `from` state if it never runs) — can
  // strand the dialog invisible or half-legible. The modal mounts on demand, so
  // it must be readable the instant it exists. Only transform animates on
  // enter; opacity is used on exit only, where a stall is harmless.
  return (
    <AnimatePresence>
      {logo && variant && (
        <motion.div
          data-modal-open
          className="fixed inset-0 z-[var(--z-modal)] flex items-end justify-center sm:items-center"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <button
            className="absolute inset-0 bg-black/25 backdrop-blur-[2px]"
            onClick={onClose}
            aria-label="Close"
            tabIndex={-1}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${logo.name} details`}
            initial={{ y: 24, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98, transition: { duration: 0.14 } }}
            transition={{ duration: 0.28, ease: ease.outQuint }}
            className="relative flex max-h-[92vh] w-full max-w-[760px] flex-col overflow-hidden rounded-t-2xl bg-white shadow-[0_24px_80px_oklch(0_0_0/0.24)] sm:flex-row sm:rounded-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>

            {/* ------------------------------------------------ preview */}
            <div className="flex flex-col gap-3 p-6 sm:w-[380px] sm:shrink-0">
              <div
                className={cn(
                  "grid h-[190px] place-items-center rounded-xl border border-line",
                  bg === "light" && "bg-white",
                  bg === "dark" && "bg-[oklch(0.18_0_0)]",
                  bg === "grid" &&
                    "bg-[repeating-conic-gradient(oklch(0.94_0_0)_0%_25%,white_0%_50%)] bg-[length:16px_16px]",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl(variant.file)}
                  alt={`${logo.name} logo`}
                  className="max-h-[96px] max-w-[240px] object-contain"
                />
              </div>

              <div className="flex gap-1">
                {(["light", "dark", "grid"] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBg(b)}
                    className={cn(
                      "flex-1 rounded-lg border py-1.5 text-[12px] font-medium capitalize transition-colors",
                      bg === b
                        ? "border-ink bg-ink text-white"
                        : "border-line text-ink-soft hover:border-[oklch(0.86_0_0)]",
                    )}
                  >
                    {b === "grid" ? "Transparent" : b}
                  </button>
                ))}
              </div>

              {logo.variants.length > 1 && (
                <div className="flex gap-1">
                  {logo.variants.map((v, i) => (
                    <button
                      key={v.file}
                      type="button"
                      onClick={() => setVariantIdx(i)}
                      className={cn(
                        "flex-1 rounded-lg border py-1.5 text-[12px] font-medium capitalize transition-colors",
                        variantIdx === i
                          ? "border-accent bg-accent-bg text-accent-ink"
                          : "border-line text-ink-soft hover:border-[oklch(0.86_0_0)]",
                      )}
                    >
                      {v.id}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* --------------------------------------------------- meta */}
            <div className="flex-1 overflow-y-auto border-t border-line p-6 sm:border-l sm:border-t-0">
              <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.02em]">
                {logo.name}
              </h2>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {logo.categories.map((c) => (
                  <span
                    key={c}
                    className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-muted"
                  >
                    {c}
                  </span>
                ))}
              </div>

              {logo.hex && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`#${logo.hex}`);
                    flash("hex");
                  }}
                  className="mt-4 flex w-full items-center gap-2.5 rounded-lg border border-line p-2 text-left transition-colors hover:bg-surface"
                >
                  <span
                    className="h-7 w-7 shrink-0 rounded-md ring-1 ring-inset ring-black/10"
                    style={{ background: `#${logo.hex}` }}
                  />
                  <span className="font-mono text-[13px] text-ink">#{logo.hex}</span>
                  <span className="ml-auto text-[12px] text-faint">
                    {copied === "hex" ? "Copied" : "Copy"}
                  </span>
                </button>
              )}

              <div className="mt-4 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    await copySvg(variant.file);
                    flash("svg");
                  }}
                  className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-ink text-[13px] font-medium text-white transition-opacity hover:opacity-90"
                >
                  {copied === "svg" ? (
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  ) : (
                    <Copy className="h-3.5 w-3.5" strokeWidth={2.5} />
                  )}
                  {copied === "svg" ? "Copied" : "Copy SVG"}
                </button>
                <a
                  href={logoUrl(variant.file)}
                  download={`${logo.slug}.svg`}
                  className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line text-[13px] font-medium text-ink transition-colors hover:bg-surface"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={2.5} />
                  SVG
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    const png = await svgToPng(variant.file, 512);
                    triggerDownload(png, `${logo.slug}.png`);
                  }}
                  className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line text-[13px] font-medium text-ink transition-colors hover:bg-surface"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={2.5} />
                  PNG 512
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const png = await svgToPng(variant.file, 1024);
                    triggerDownload(png, `${logo.slug}@2x.png`);
                  }}
                  className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line text-[13px] font-medium text-ink transition-colors hover:bg-surface"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={2.5} />
                  PNG 1024
                </button>
              </div>

              <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[13px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Source</dt>
                  <dd className="text-right text-ink">
                    {variant.source}{" "}
                    <span className="font-mono text-[11px] text-faint">
                      {SOURCE_LICENCE[variant.source] ?? ""}
                    </span>
                  </dd>
                </div>
                {logo.website && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Website</dt>
                    <dd className="truncate text-right">
                      <a
                        href={logo.website}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex items-center gap-0.5 text-accent-ink hover:underline"
                      >
                        {new URL(logo.website).hostname.replace(/^www\./, "")}
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </dd>
                  </div>
                )}
                {logo.guidelines && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Brand guidelines</dt>
                    <dd className="text-right">
                      <a
                        href={logo.guidelines}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex items-center gap-0.5 text-accent-ink hover:underline"
                      >
                        View
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </dd>
                  </div>
                )}
              </dl>

              <p className="mt-4 text-[12px] leading-relaxed text-faint">
                {logo.name} and its logo are trademarks of their owner, shown here for
                identification only.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
