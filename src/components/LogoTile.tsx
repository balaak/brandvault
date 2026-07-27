"use client";

import { memo, useState, type MouseEvent } from "react";
import { Check, Copy, Download } from "lucide-react";
import type { Logo } from "@/lib/types";
import { cn, logoUrl } from "@/lib/utils";
import { copySvg, svgToPng, triggerDownload } from "@/lib/download";

/**
 * Relative luminance, so the hex chip can pick legible text. A brand colour
 * like Snapchat yellow needs black text; Anthropic's near-black needs white.
 * Without this the chip is unreadable for roughly a third of the library.
 */
function readableOn(hex: string): "#fff" | "#111" {
  const v = hex.replace("#", "");
  const n = v.length === 3 ? v.split("").map((c) => c + c).join("") : v;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return L > 0.45 ? "#111" : "#fff";
}

type Props = {
  logo: Logo;
  index: number;
  selected: boolean;
  selectionMode: boolean;
  onToggle: (slug: string) => void;
  onRange: (slug: string) => void;
  onOpen: (logo: Logo) => void;
};

function LogoTileImpl({
  logo,
  index,
  selected,
  selectionMode,
  onToggle,
  onRange,
  onOpen,
}: Props) {
  const [copied, setCopied] = useState<"svg" | "hex" | null>(null);
  const file = logo.variants[0]?.file;

  const flash = (what: "svg" | "hex") => {
    setCopied(what);
    // 1000ms is too quick to register, 2000ms feels stuck.
    setTimeout(() => setCopied(null), 1600);
  };

  const handleWellClick = (e: MouseEvent) => {
    if (e.shiftKey) {
      e.preventDefault();
      onRange(logo.slug);
      return;
    }
    if (e.metaKey || e.ctrlKey) {
      e.preventDefault();
      onToggle(logo.slug);
      return;
    }
    onOpen(logo);
  };

  return (
    <article
      className={cn(
        "tile-in tile-contain group relative flex flex-col rounded-lg bg-white",
        "transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
        selected ? "-translate-y-1" : "hover:-translate-y-[3px]",
      )}
      style={{ ["--i" as string]: Math.min(index, 24) }}
      data-selected={selected || undefined}
    >
      {/* Selection ring / hairline. Separate layer so we fade opacity rather
          than transitioning box-shadow, which would repaint every frame. */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 rounded-[inherit] transition-[box-shadow,opacity] duration-200",
          selected
            ? "shadow-[inset_0_0_0_2px_var(--color-accent)]"
            : "shadow-[inset_0_0_0_1px_oklch(0_0_0/0.07)] group-hover:shadow-[inset_0_0_0_1px_oklch(0_0_0/0.12),0_8px_24px_oklch(0_0_0/0.07)]",
        )}
      />

      {/* Checkbox: appears on hover/focus, and stays put once anything is
          selected. Rendered permanently below lg — touch devices have no
          hover and would otherwise never reach it. */}
      <button
        type="button"
        onClick={(e) => (e.shiftKey ? onRange(logo.slug) : onToggle(logo.slug))}
        aria-pressed={selected}
        aria-label={selected ? `Deselect ${logo.name}` : `Select ${logo.name}`}
        className={cn(
          "absolute left-2 top-2 z-10 grid h-5 w-5 place-items-center rounded-md border transition-all duration-150",
          selected
            ? "border-accent bg-accent opacity-100"
            : "border-black/15 bg-white/90 backdrop-blur-sm",
          !selected &&
            !selectionMode &&
            "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 max-lg:opacity-100",
        )}
      >
        {selected && <Check className="h-3 w-3 text-white" strokeWidth={3.5} />}
      </button>

      {/* Logo well — click opens detail, ⌘-click selects, shift-click ranges.
          A handful of marks are white-on-transparent and would be an empty
          square on white, so the well goes dark for those rather than us
          recolouring somebody's trademark. */}
      <button
        type="button"
        onClick={handleWellClick}
        className={cn(
          "grid h-[104px] w-full place-items-center rounded-t-lg px-6",
          logo.darkBg && "m-[1px] h-[102px] w-[calc(100%-2px)] rounded-t-[11px] bg-[oklch(0.22_0_0)]",
        )}
        aria-label={`View ${logo.name}`}
      >
        {file && (
          /* Plain <img>, not inline SVG: 4,772 inline documents would bloat the
             DOM badly, and fixed dimensions prevent layout shift. */
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoUrl(file)}
            alt=""
            width={44}
            height={44}
            loading={index < 24 ? "eager" : "lazy"}
            decoding="async"
            className="h-11 w-11 object-contain"
          />
        )}
      </button>

      <div className="flex flex-col gap-1 px-3 pb-3">
        <p className="truncate text-[13px] font-medium leading-tight text-ink" title={logo.name}>
          {logo.name}
        </p>
        {logo.tags?.length ? (
          <p className="sr-only">{logo.tags.join(", ")}</p>
        ) : null}

        <div className="flex items-center gap-1">
          {/* The chip is simultaneously the swatch, the value, and the copy
              affordance — the highest-density idea in this category. */}
          {logo.hex ? (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`#${logo.hex}`);
                flash("hex");
              }}
              title={`Copy #${logo.hex}`}
              className="rounded font-mono text-[10px] leading-none tracking-tight px-1.5 py-1 transition-transform active:scale-95"
              style={{ background: `#${logo.hex}`, color: readableOn(logo.hex) }}
            >
              {copied === "hex" ? "copied" : `#${logo.hex}`}
            </button>
          ) : (
            <span className="font-mono text-[10px] text-faint">—</span>
          )}

          <div className="ml-auto flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 max-lg:opacity-100">
            <button
              type="button"
              onClick={async () => {
                if (!file) return;
                await copySvg(file);
                flash("svg");
              }}
              title="Copy SVG"
              aria-label={`Copy ${logo.name} SVG`}
              className="grid h-6 w-6 place-items-center rounded-md text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              {copied === "svg" ? (
                <Check className="h-3.5 w-3.5 text-accent-ink" strokeWidth={2.5} />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={2} />
              )}
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!file) return;
                const png = await svgToPng(file, 512);
                triggerDownload(png, `${logo.slug}.png`);
              }}
              title="Download PNG"
              aria-label={`Download ${logo.name} PNG`}
              className="grid h-6 w-6 place-items-center rounded-md text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>

      <span aria-live="polite" className="sr-only">
        {copied === "svg" ? "SVG copied" : copied === "hex" ? "Hex copied" : ""}
      </span>
    </article>
  );
}

export const LogoTile = memo(LogoTileImpl);
