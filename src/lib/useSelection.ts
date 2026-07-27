"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LogoGroup } from "./types";

const GROUPS_KEY = "brandvault.groups.v1";

/**
 * Selection + saved groups.
 *
 * Selection is deliberately *sticky*: it survives typing a new query, changing
 * category filters, and opening/closing the detail modal. Mobbin shipped the
 * opposite first and published a changelog apologising for it — clearing a
 * 30-item selection because someone typed in the search box is infuriating.
 * Only Clear and Esc empty it.
 */
export function useSelection(visibleSlugs: string[]) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const anchorRef = useRef<string | null>(null);

  const isSelected = useCallback((slug: string) => selected.has(slug), [selected]);

  const toggle = useCallback((slug: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
    anchorRef.current = slug;
  }, []);

  /** Shift-click: select the run between the last anchor and this item. */
  const selectRange = useCallback(
    (slug: string) => {
      const anchor = anchorRef.current;
      if (!anchor) {
        toggle(slug);
        return;
      }
      const a = visibleSlugs.indexOf(anchor);
      const b = visibleSlugs.indexOf(slug);
      if (a === -1 || b === -1) {
        toggle(slug);
        return;
      }
      const [lo, hi] = a < b ? [a, b] : [b, a];
      setSelected((prev) => {
        const next = new Set(prev);
        for (let i = lo; i <= hi; i++) next.add(visibleSlugs[i]);
        return next;
      });
    },
    [visibleSlugs, toggle],
  );

  const selectAllVisible = useCallback(() => {
    setSelected((prev) => new Set([...prev, ...visibleSlugs]));
  }, [visibleSlugs]);

  /** Add an explicit set — used by "select all" on the Essentials bundle. */
  const selectMany = useCallback((slugs: string[]) => {
    setSelected((prev) => new Set([...prev, ...slugs]));
    anchorRef.current = slugs[slugs.length - 1] ?? null;
  }, []);

  const clear = useCallback(() => {
    setSelected(new Set());
    anchorRef.current = null;
  }, []);

  // Esc clears — but not while the user is typing in a field, and not if a
  // modal is open (the modal handles its own Esc first).
  useEffect(() => {
    const isTextField = (n: EventTarget | null) => {
      const el = n as HTMLElement | null;
      if (!el || !el.tagName) return false;
      return (
        el.tagName === "INPUT" ||
        el.tagName === "TEXTAREA" ||
        el.isContentEditable === true
      );
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Check the event target as well as activeElement: activeElement is
      // unreliable when the document itself isn't focused, and getting this
      // wrong means Esc-to-clear-the-query silently destroys a 30-item
      // selection — the single most annoying failure this feature can have.
      if (isTextField(e.target) || isTextField(document.activeElement)) return;
      if (document.querySelector("[data-modal-open]")) return;
      clear();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [clear]);

  /* ---------------------------------------------------------------- groups */

  const [groups, setGroups] = useState<LogoGroup[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(GROUPS_KEY);
      if (raw) setGroups(JSON.parse(raw));
    } catch {
      /* corrupted or unavailable storage is not worth blocking render for */
    }
  }, []);

  const persist = useCallback((next: LogoGroup[]) => {
    setGroups(next);
    try {
      localStorage.setItem(GROUPS_KEY, JSON.stringify(next));
    } catch {
      /* quota or private mode — the in-memory copy still works this session */
    }
  }, []);

  const saveGroup = useCallback(
    (name: string, slugs: string[]) => {
      const group: LogoGroup = {
        id: `g${Date.now().toString(36)}`,
        name: name.trim() || "Untitled set",
        slugs,
        createdAt: Date.now(),
      };
      persist([group, ...groups]);
      return group;
    },
    [groups, persist],
  );

  const addToGroup = useCallback(
    (id: string, slugs: string[]) => {
      persist(
        groups.map((g) =>
          g.id === id ? { ...g, slugs: [...new Set([...g.slugs, ...slugs])] } : g,
        ),
      );
    },
    [groups, persist],
  );

  const deleteGroup = useCallback(
    (id: string) => persist(groups.filter((g) => g.id !== id)),
    [groups, persist],
  );

  const loadGroup = useCallback((g: LogoGroup) => setSelected(new Set(g.slugs)), []);

  return {
    selected,
    count: selected.size,
    isSelected,
    toggle,
    selectRange,
    selectAllVisible,
    selectMany,
    clear,
    groups,
    saveGroup,
    addToGroup,
    deleteGroup,
    loadGroup,
  };
}
