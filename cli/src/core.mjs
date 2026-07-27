/**
 * Shared core: the index, search, and asset fetching.
 * Zero runtime dependencies — `npx brandvault` should start instantly.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

export const index = JSON.parse(
  fs.readFileSync(path.join(HERE, "..", "data", "logos.json"), "utf8"),
);

// SVGs are fetched rather than bundled: the package stays ~600 KB instead of
// ~40 MB, and a brand removed upstream stops resolving instead of living on in
// every installed copy.
const CDN = "https://cdn.jsdelivr.net/gh/balaak/brandvault@main/public/logos";
const FALLBACK = "https://balaak.github.io/brandvault/logos";

/** Expand the compact record back into something readable. */
export function expand(l) {
  return {
    slug: l.s,
    name: l.n,
    categories: l.c,
    files: l.f,
    hex: l.h ? `#${l.h}` : null,
    aliases: l.a ?? [],
    tags: l.t ?? [],
    website: l.w ?? null,
    essential: l.e ?? null,
  };
}

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Scored search. Deliberately hand-rolled rather than pulling in Fuse — a
 * dependency-free `npx` start matters more here than the last few points of
 * ranking quality, and exact/prefix/alias matching covers almost every query.
 */
export function search(query, { category, essential, limit = 20 } = {}) {
  const q = norm(query);
  let pool = index.logos;
  if (category) pool = pool.filter((l) => l.c.includes(category));
  if (essential) pool = pool.filter((l) => l.e);
  if (!q) {
    return rank(pool, category).slice(0, limit).map(expand);
  }

  const scored = [];
  for (const l of pool) {
    const n = norm(l.n);
    const s = norm(l.s);
    let score = 0;

    if (n === q || s === q) score = 1000;
    else if (n.startsWith(q) || s.startsWith(q)) score = 800 - n.length;
    else if (n.includes(q)) score = 600 - n.length;
    else if ((l.a ?? []).some((a) => norm(a) === q)) score = 750;
    else if ((l.a ?? []).some((a) => norm(a).includes(q))) score = 500;
    else if ((l.t ?? []).some((t) => norm(t) === q)) score = 450;
    else if ((l.t ?? []).some((t) => norm(t).includes(q))) score = 350;
    else if (subsequence(q, n)) score = 200 - n.length;

    if (!score) continue;
    // An essential brand outranks an obscure one on an equal textual match.
    if (l.e) score += 120;
    scored.push([score, l]);
  }

  // When the caller asked for essentials, curation rank is the answer they
  // want — not textual similarity. Querying "ai" with essential_only would
  // otherwise return Meta AI / Stability AI (the names containing "ai") and
  // omit Claude entirely, which is the single most essential AI brand.
  if (essential) {
    const key = (l) => (category ? l.e?.[category] : Math.min(...Object.values(l.e ?? {}))) ?? 1e6;
    scored.sort((a, b) => key(a[1]) - key(b[1]) || b[0] - a[0]);
  } else {
    scored.sort((a, b) => b[0] - a[0] || a[1].n.localeCompare(b[1].n));
  }
  return scored.slice(0, limit).map(([, l]) => expand(l));
}

/** Every character of `q` appears in `t`, in order. Catches "gthb" → github. */
function subsequence(q, t) {
  let i = 0;
  for (const ch of t) if (ch === q[i] && ++i === q.length) return true;
  return i === q.length;
}

/** Essentials first by rank, then everything else alphabetically. */
export function rank(pool, category) {
  const withRank = [];
  const rest = [];
  for (const l of pool) {
    const r = category ? l.e?.[category] : l.e ? Math.min(...Object.values(l.e)) : undefined;
    if (r !== undefined) withRank.push([r, l]);
    else rest.push(l);
  }
  withRank.sort((a, b) => a[0] - b[0]);
  rest.sort((a, b) => a.n.localeCompare(b.n));
  return [...withRank.map(([, l]) => l), ...rest];
}

export function bySlug(slug) {
  const l = index.logos.find((x) => x.s === slug);
  return l ? expand(l) : null;
}

export function listCategories() {
  return index.categories;
}

/** Pick the file for a requested variant, falling back to the primary mark. */
export function fileFor(logo, variant = "primary") {
  if (variant === "primary") return logo.files[0];
  const suffix = `--${variant}.svg`;
  return logo.files.find((f) => f.endsWith(suffix)) ?? logo.files[0];
}

export async function fetchSvg(file) {
  for (const base of [CDN, FALLBACK]) {
    try {
      const res = await fetch(`${base}/${file}`);
      if (res.ok) return await res.text();
    } catch {
      /* try the next host */
    }
  }
  throw new Error(`could not fetch ${file} from either CDN or GitHub Pages`);
}

/* ------------------------------------------------------------- formatting */

const pascal = (s) =>
  s.replace(/(^|[-_])(\w)/g, (_, __, c) => c.toUpperCase()).replace(/[^A-Za-z0-9]/g, "");

export function toFormat(svg, format, logo) {
  switch (format) {
    case "svg":
      return svg;

    case "data-uri":
      return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

    case "jsx":
    case "react": {
      const body = svg
        .replace(/<\?xml[\s\S]*?\?>/g, "")
        .replace(/\sclass=/g, " className=")
        // Only kebab ATTRIBUTE NAMES become camelCase. Anchoring on the
        // leading space and the trailing `=` keeps this away from path data
        // and style values, which are full of hyphens.
        .replace(/\s([a-z]+)-([a-z]+)=/g, (_, a, b) => ` ${a}${b[0].toUpperCase()}${b.slice(1)}=`)
        .replace(/<svg /, "<svg {...props} ");
      const name = pascal(logo.slug);
      return `export function ${name}Logo(props) {\n  return (\n    ${body.trim()}\n  );\n}\n`;
    }

    case "vue": {
      const name = pascal(logo.slug);
      return `<template>\n  ${svg.trim()}\n</template>\n\n<script setup>\n// ${name} logo — ${logo.name}\n</script>\n`;
    }

    default:
      throw new Error(`unknown format "${format}" (svg, jsx, react, vue, data-uri)`);
  }
}
