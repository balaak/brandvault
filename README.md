# BrandVault

A searchable directory of **4,772 brand logos** in clean SVG. Search by name,
filter by category, select as many as you need, and export the set as one ZIP.

No signup, no watermarks, no ads, no tracking. Everything runs in the browser.

**Live:** https://balaak.github.io/brandvault

---

## What this is

Existing free logo directories do one thing well and one thing badly. Simple
Icons has the widest coverage but is monochrome-only and has no categories.
SVGL has beautiful colour marks and light/dark variants but routes each
category to its own URL, so you can't combine filters. Brandfetch has the best
metadata but gates everything behind a per-brand page.

None of them let you select a set of logos and take it away in one file.
That's the reason this exists.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, static export) |
| Styling | Tailwind v4, tokens in `src/app/globals.css` |
| Search | Fuse.js, fuzzy, alias-weighted |
| Export | JSZip, entirely client-side |
| Motion | `motion` (Framer) for interaction; CSS keyframes for entrances |
| Type | System stack — genuine SF Pro on Apple devices, Inter elsewhere |
| Hosting | GitHub Pages via Actions |

## Local development

```bash
npm install
./scripts/fetch-sources.sh   # clones the 5 upstream repos (~380 MB, gitignored)
npm run data                 # merges + sanitises → public/logos + src/data/logos.json
npm run dev                  # http://localhost:3000
```

`public/logos/` and `src/data/logos.json` are committed, so you only need
`fetch-sources.sh` + `npm run data` when refreshing the library.

## Deploy

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds the
static export and publishes to GitHub Pages. No manual step.

> Unlike the Cloudflare Pages projects, this repo **is** wired to its host.
> A push to `main` really does update the live site.

To build the Pages bundle locally:

```bash
npm run build:pages
```

`basePath` comes from `NEXT_PUBLIC_BASE_PATH`; `npm run build` (no basePath)
produces a root-relative bundle for previewing.

## The data pipeline

`scripts/build-index.mjs` merges five upstream collections into one canonical
record per brand.

**Sources** — all CC0 or MIT, no attribution required:

| Source | Brands | Licence | Contributes |
|---|---|---|---|
| [Simple Icons](https://github.com/simple-icons/simple-icons) | 3,450 | CC0-1.0 | Base layer, brand hex, guideline links |
| [gilbarbara/logos](https://github.com/gilbarbara/logos) | 1,402 | CC0-1.0 | Full-colour marks |
| [SVGL](https://github.com/pheralb/svgl) | 665 | MIT | Light/dark variants, seed taxonomy |
| [Devicon](https://github.com/devicons/devicon) | 578 | MIT | Dev-tool variants |
| [Lobe Icons](https://github.com/lobehub/lobe-icons) | 321 | MIT | AI/LLM brands (79% unique) |

Three things in here are load-bearing and easy to get wrong:

1. **Dedupe on normalised title, never on slug.** The five sources use five
   incompatible slug schemes; slug-matching silently misses ~1,200 duplicates.
2. **Simple Icons stores no slug for 3,437 of its 3,450 icons.** The filename is
   derived from the title via a specific replacement table, ported verbatim into
   `titleToSlug`. Get it wrong and thousands of icons vanish without an error.
3. **Titles follow source precedence, not length.** Picking the longest title
   chose gilbarbara's `Open AI` over the correct `OpenAI`.

Every SVG is sanitised on the way through: `<script>` (including the
self-closing form, which two upstream files ship), `<foreignObject>`, `on*`
handlers, external `href`s and raster `<image>` passengers are stripped, and a
`viewBox` is synthesised where one is missing.

### Categories

The 34 categories are ours. No upstream source provides categories at this
scale — Simple Icons has none at all, and SVGL's 41 mix vendor buckets
(`Adobe`, `Google`) in with functional ones. The taxonomy is seeded from SVGL,
extended for the real-world half (finance, hardware, retail, health, food,
fashion, automotive, industrial…), and the ~3,000 brands no source classifies
were assigned in reviewed batches. Corrections live in `FIXUPS` in
`scripts/merge-categories.mjs`.

## Legal

The artwork is openly licensed. The trademarks are not ours.

All product names, logos and brands are the property of their respective
owners, and appear here for identification purposes only. Inclusion does not
imply affiliation or endorsement. Every ZIP export carries a `LICENCE.txt` with
this notice plus per-file attribution, and a `manifest.json` with each brand's
hex, category and guideline URL.

Exports are capped at 100 logos and there is deliberately no "download
everything" button — this is a reference tool, not a mirror of the trademark
corpus.

Takedown requests: **hello@91pixels.com** — no justification needed.

## Licence

Site code MIT. Logo artwork remains under its upstream CC0/MIT terms;
trademarks remain with their owners.
