/**
 * Consolidates every reviewed artefact in _audit/ into the four files the
 * build pipeline reads. Validates as it goes and reports what it dropped —
 * a silently-discarded curation pass is worse than a loud failure.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AUDIT = path.join(ROOT, "_audit");

const read = (f) => {
  try { return JSON.parse(fs.readFileSync(path.join(AUDIT, f), "utf8")); }
  catch { return null; }
};
const write = (f, o) => fs.writeFileSync(path.join(AUDIT, f), JSON.stringify(o, null, 1));

const index = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/logos.json"), "utf8"));
const KNOWN = new Set(index.logos.map((l) => l.slug));
const VALID_CATS = new Set(index.categories.map((c) => c.id));

const files = fs.readdirSync(AUDIT);
const report = [];

/* ------------------------------------------------ 1. recategorisation */
{
  const out = {};
  let dropped = 0;
  for (const f of files.filter((n) => /^recat-\d+\.json$/.test(n)).sort()) {
    for (const e of read(f) ?? []) {
      if (!KNOWN.has(e.slug)) { dropped++; continue; }
      const cats = (e.cats ?? []).filter((c) => VALID_CATS.has(c));
      if (cats.length) out[e.slug] = cats;
    }
  }
  write("recat-merged.json", out);
  report.push(`recat      ${String(Object.keys(out).length).padStart(5)} brands recategorised (${dropped} unknown slugs dropped)`);
}

/* ------------------------------------------------------ 2. essentials */
{
  // { slug: { categoryId: rank } } — a brand can be essential in more than one.
  const out = {};
  let dropped = 0;
  let pairs = 0;
  for (const f of files.filter((n) => /^essentials-\d+\.json$/.test(n)).sort()) {
    const data = read(f) ?? {};
    for (const [cat, list] of Object.entries(data)) {
      if (cat === "gaps" || !Array.isArray(list)) continue;
      if (!VALID_CATS.has(cat)) { dropped += list.length; continue; }
      for (const { slug, rank } of list) {
        if (!KNOWN.has(slug) || !Number.isFinite(rank)) { dropped++; continue; }
        (out[slug] ??= {})[cat] = rank;
        pairs++;
      }
    }
  }
  write("essentials-merged.json", out);
  report.push(`essentials ${String(Object.keys(out).length).padStart(5)} brands · ${pairs} category slots (${dropped} dropped)`);
}

/* ------------------------------------------------ 3. tags + aliases */
{
  const tags = {};
  const aliases = {};
  let dropped = 0;
  for (const f of files.filter((n) => /^tags-\d+\.json$/.test(n)).sort()) {
    for (const e of read(f) ?? []) {
      if (!KNOWN.has(e.slug)) { dropped++; continue; }
      if (e.tags?.length) tags[e.slug] = [...new Set(e.tags.map((t) => String(t).toLowerCase().trim()))].slice(0, 8);
      if (e.aliases?.length) aliases[e.slug] = [...new Set(e.aliases.map((a) => String(a).trim()))].slice(0, 10);
    }
  }
  write("tags-merged.json", tags);
  write("aliases-merged.json", aliases);
  report.push(`tags       ${String(Object.keys(tags).length).padStart(5)} brands tagged · ${Object.keys(aliases).length} with aliases (${dropped} dropped)`);
}

/* ------------------------------------------------- 4. audit defects */
{
  const all = [];
  for (const f of files.filter((n) => /^audit-\d+\.json$/.test(n)).sort()) {
    for (const e of read(f) ?? []) all.push(e);
  }
  write("defects-merged.json", all);
  const byIssue = {};
  for (const d of all) byIssue[d.issue] = (byIssue[d.issue] ?? 0) + 1;
  report.push(`defects    ${String(all.length).padStart(5)} flagged — ${Object.entries(byIssue).map(([k, v]) => `${k}:${v}`).join(" ") || "none"}`);
  for (const d of all) report.push(`             • ${d.name} — ${d.issue}`);
}

console.log(report.join("\n"));
