/**
 * Generates the slim index the CLI ships with.
 *
 * The site's logos.json is 1.6 MB because it carries per-variant source and
 * licence metadata. The CLI only needs enough to search and to resolve a slug
 * to a filename — the SVG bytes themselves are fetched from the CDN on demand,
 * so the package stays small and can never serve a stale mark.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/logos.json"), "utf8"));

const slim = {
  generatedAt: src.generatedAt,
  count: src.count,
  categories: src.categories.map((c) => ({ id: c.id, label: c.label, count: c.count })),
  logos: src.logos.map((l) => {
    const o = {
      s: l.slug,
      n: l.name,
      c: l.categories,
      f: l.variants.map((v) => v.file),
    };
    if (l.hex) o.h = l.hex;
    if (l.aliases?.length) o.a = l.aliases;
    if (l.website) o.w = l.website;
    if (l.tags?.length) o.t = l.tags;
    if (l.essential) o.e = l.essential; // { categoryId: rank }
    return o;
  }),
};

const outDir = path.join(ROOT, "cli", "data");
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, "logos.json");
fs.writeFileSync(out, JSON.stringify(slim));

const kb = (fs.statSync(out).size / 1024).toFixed(0);
const essentials = slim.logos.filter((l) => l.e).length;
console.log(`✓ cli/data/logos.json — ${slim.count} logos, ${essentials} essentials, ${kb} KB`);
