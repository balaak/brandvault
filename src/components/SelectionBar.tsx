"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bookmark, Check, Download, Loader2, X } from "lucide-react";
import type { Logo, LogoGroup } from "@/lib/types";
import { barExit, barSpring, countSpring, ease } from "@/lib/motion";
import { MAX_ZIP_ITEMS, buildZip, triggerDownload } from "@/lib/download";
import { cn } from "@/lib/utils";

type Props = {
  selectedLogos: Logo[];
  notInView: number;
  groups: LogoGroup[];
  onClear: () => void;
  onSaveGroup: (name: string, slugs: string[]) => void;
  onAddToGroup: (id: string, slugs: string[]) => void;
};

type Panel = "none" | "download" | "save";

export function SelectionBar({
  selectedLogos,
  notInView,
  groups,
  onClear,
  onSaveGroup,
  onAddToGroup,
}: Props) {
  const count = selectedLogos.length;
  const [panel, setPanel] = useState<Panel>("none");
  const [variant, setVariant] = useState<"primary" | "mono" | "wordmark">("primary");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [groupName, setGroupName] = useState("");
  const [saved, setSaved] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Close the popover on outside click or Esc, without disturbing the
  // selection itself — Esc only clears selection when no panel is open.
  useEffect(() => {
    if (panel === "none") return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setPanel("none");
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setPanel("none");
      }
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [panel]);

  const capped = count > MAX_ZIP_ITEMS;
  const exportCount = Math.min(count, MAX_ZIP_ITEMS);

  async function handleDownload() {
    setBusy(true);
    setProgress(0);
    try {
      const blob = await buildZip(
        selectedLogos.slice(0, MAX_ZIP_ITEMS),
        { variant, includeManifest: true },
        (done, total) => setProgress(Math.round((done / total) * 100)),
      );
      const stamp = new Date().toISOString().slice(0, 10);
      triggerDownload(blob, `brandvault-${stamp}.zip`);
      setPanel("none");
    } finally {
      setBusy(false);
      setProgress(0);
    }
  }

  function handleSave() {
    const slugs = selectedLogos.map((l) => l.slug);
    onSaveGroup(groupName, slugs);
    setGroupName("");
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setPanel("none");
    }, 900);
  }

  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          ref={rootRef}
          // Transform only on enter — no opacity fade. A stalled rAF would
          // otherwise leave the bar permanently invisible, taking the whole
          // export flow with it. Sliding up at full opacity is the standard
          // macOS behaviour anyway.
          initial={{ y: "130%" }}
          animate={{ y: "0%" }}
          exit={{ y: "130%", opacity: 0, transition: barExit }}
          transition={barSpring}
          className="fixed inset-x-0 bottom-5 z-[var(--z-bar)] mx-auto w-fit max-w-[calc(100vw-2rem)] px-4"
        >
          <div className="relative">
            {/* ---------------------------------------------- popovers */}
            <AnimatePresence>
              {panel === "download" && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.22, ease: ease.outQuint }}
                  className="absolute bottom-[calc(100%+12px)] right-0 w-[290px] rounded-xl border border-line bg-white p-3 shadow-[0_12px_40px_oklch(0_0_0/0.12)]"
                >
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-faint">
                    Variant
                  </p>
                  <div className="mb-3 flex gap-1">
                    {(
                      [
                        ["primary", "Colour"],
                        ["mono", "Mono"],
                        ["wordmark", "Wordmark"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setVariant(id)}
                        className={cn(
                          "flex-1 rounded-lg border px-2 py-1.5 text-[12px] font-medium transition-colors",
                          variant === id
                            ? "border-ink bg-ink text-white"
                            : "border-line text-ink-soft hover:border-[oklch(0.86_0_0)]",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="mb-3 rounded-lg bg-surface px-3 py-2 text-[12px] leading-relaxed text-muted">
                    <span className="font-mono text-ink">
                      brandvault-{new Date().toISOString().slice(0, 10)}.zip
                    </span>
                    <br />
                    {exportCount} SVG{exportCount === 1 ? "" : "s"} · manifest.json · LICENCE.txt
                    {capped && (
                      <span className="mt-1 block text-accent-ink">
                        Capped at {MAX_ZIP_ITEMS} per archive — {count - MAX_ZIP_ITEMS} not included.
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={busy}
                    className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-ink text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Packing… {progress}%
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5" strokeWidth={2.5} />
                        Download {exportCount} logo{exportCount === 1 ? "" : "s"}
                      </>
                    )}
                  </button>
                </motion.div>
              )}

              {panel === "save" && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.22, ease: ease.outQuint }}
                  className="absolute bottom-[calc(100%+12px)] left-0 w-[280px] rounded-xl border border-line bg-white p-3 shadow-[0_12px_40px_oklch(0_0_0/0.12)]"
                >
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-faint">
                    New set
                  </p>
                  <div className="flex gap-1.5">
                    <input
                      autoFocus
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSave()}
                      placeholder='e.g. "Our stack"'
                      className="h-9 flex-1 rounded-lg border border-line px-2.5 text-[13px] placeholder:text-faint focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={handleSave}
                      className="grid h-9 w-9 place-items-center rounded-lg bg-ink text-white transition-opacity hover:opacity-90"
                      aria-label="Save set"
                    >
                      {saved ? <Check className="h-4 w-4" strokeWidth={3} /> : <Bookmark className="h-3.5 w-3.5" />}
                    </button>
                  </div>

                  {groups.length > 0 && (
                    <>
                      <p className="mb-1.5 mt-3 text-[11px] font-semibold uppercase tracking-wide text-faint">
                        Add to existing
                      </p>
                      <div className="max-h-[152px] space-y-0.5 overflow-y-auto">
                        {groups.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => {
                              onAddToGroup(g.id, selectedLogos.map((l) => l.slug));
                              setPanel("none");
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[13px] text-ink-soft transition-colors hover:bg-surface"
                          >
                            <span className="truncate">{g.name}</span>
                            <span className="ml-2 shrink-0 font-mono text-[11px] text-faint">
                              {g.slugs.length}
                            </span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* ---------------------------------------------------- bar */}
            {/* Near-opaque, not glassy: this floats over a dense wall of
                high-contrast logos, and at 85% they read straight through it. */}
            <div className="flex h-14 items-center gap-1 rounded-full border border-black/[0.08] bg-white/[0.97] pl-5 pr-2 backdrop-blur-xl shadow-[0_0_0_1px_oklch(0_0_0/0.05),0_12px_36px_oklch(0_0_0/0.18)]">
              <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={count}
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -10, opacity: 0 }}
                    transition={countSpring}
                    className="inline-block text-[15px] font-semibold tabular-nums text-ink"
                  >
                    {count}
                  </motion.span>
                </AnimatePresence>
                <span className="text-[14px] text-muted">selected</span>
                {notInView > 0 && (
                  <span className="hidden text-[12px] text-faint sm:inline">
                    ({notInView} not in view)
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onClear}
                className="ml-2 rounded-full px-2.5 py-1.5 text-[13px] font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
              >
                Clear
              </button>

              <span className="mx-1 h-6 w-px bg-line" aria-hidden />

              <button
                type="button"
                onClick={() => setPanel(panel === "save" ? "none" : "save")}
                aria-expanded={panel === "save"}
                className="flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-medium text-ink-soft transition-colors hover:bg-surface hover:text-ink"
              >
                <Bookmark className="h-3.5 w-3.5" strokeWidth={2} />
                <span className="hidden sm:inline">Save as set</span>
              </button>

              <button
                type="button"
                onClick={() => setPanel(panel === "download" ? "none" : "download")}
                aria-expanded={panel === "download"}
                className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13px] font-medium text-white transition-opacity hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={2.5} />
                Download
              </button>

              <button
                type="button"
                onClick={onClear}
                aria-label="Dismiss selection"
                className="ml-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-surface hover:text-ink sm:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
