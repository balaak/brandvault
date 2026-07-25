/**
 * Merges the agent classification batches into one overrides file that
 * build-index.mjs consumes, validating every id against the taxonomy.
 *
 * Anything invalid or unmatched is reported loudly rather than silently
 * dropped — a category layer that quietly loses 400 brands is worse than
 * one that fails.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, '_classify');

const VALID = new Set([
  'ai', 'dev-tools', 'design', 'frameworks', 'languages', 'cloud', 'data',
  'security', 'social', 'communication', 'media', 'gaming', 'finance', 'crypto',
  'commerce', 'productivity', 'hardware', 'browsers-os', 'education', 'health',
  'food-drink', 'fashion', 'automotive', 'travel', 'sports', 'news', 'telecom',
  'energy', 'enterprise', 'nonprofit', 'search', 'consumer-goods', 'industrial',
  'software',
]);

// Corrections applied on top of agent output. Two sources:
//  (a) taxonomy gaps the agents flagged — they had no `search` or
//      `consumer-goods` id available and forced these into wrong buckets;
//  (b) ambiguous names the agents explicitly called out as coin-flips.
const FIXUPS = {
  // search engines — agents had no `search` id and scattered these
  ecosia: ['search', 'nonprofit'],
  metager: ['search', 'security'],
  mojeek: ['search'],
  qwant: ['search', 'security'],
  duckduckgo: ['search', 'security'],
  startpage: ['search', 'security'],
  brave: ['browsers-os', 'search'],
  searxng: ['search'],
  algolia: ['search', 'dev-tools'],
  elasticsearch: ['search', 'data'],
  meilisearch: ['search', 'dev-tools'],
  typesense: ['search', 'dev-tools'],
  perplexity: ['ai', 'search'],
  // appliances / hand tools / consumer hardware — `hardware` means chips+computers
  maytag: ['consumer-goods'],
  'de-longhi': ['consumer-goods', 'food-drink'],
  delonghi: ['consumer-goods', 'food-drink'],
  craftsman: ['consumer-goods'],
  yale: ['consumer-goods', 'security'],
  whirlpool: ['consumer-goods'],
  bosch: ['consumer-goods', 'automotive'],
  dyson: ['consumer-goods'],
  electrolux: ['consumer-goods'],
  ikea: ['consumer-goods', 'commerce'],
  philips: ['consumer-goods', 'health'],
  // heavy equipment / agriculture / aerospace — agents forced these into `energy`
  'john-deere': ['industrial'],
  husqvarna: ['industrial', 'consumer-goods'],
  'the-boring-company': ['industrial'],
  spacex: ['industrial', 'telecom'],
  caterpillar: ['industrial'],
  komatsu: ['industrial'],
  boeing: ['industrial', 'travel'],
  airbus: ['industrial', 'travel'],
  nasa: ['industrial', 'nonprofit'],
  siemens: ['industrial'],
  ge: ['industrial'],
  honeywell: ['industrial'],
  '3m': ['industrial', 'consumer-goods'],
  tamiya: ['consumer-goods'],
  // Top-tier brands. These carried categories from SVGL/Devicon/Lobe so they
  // never reached the agent batches, and the source-presence rules had been
  // tagging them "ai, dev-tools" indiscriminately. Set by hand.
  apple: ['hardware', 'consumer-goods'],
  google: ['search', 'ai', 'cloud'],
  microsoft: ['software', 'cloud'],
  amazon: ['commerce', 'cloud'],
  meta: ['social', 'ai'],
  facebook: ['social'],
  instagram: ['social'],
  netflix: ['media'],
  spotify: ['media'],
  tesla: ['automotive'],
  samsung: ['hardware', 'consumer-goods'],
  intel: ['hardware'],
  nvidia: ['hardware', 'ai'],
  ibm: ['enterprise', 'cloud'],
  oracle: ['enterprise', 'data'],
  adobe: ['design', 'software'],
  figma: ['design'],
  canva: ['design'],
  sketch: ['design'],
  dribbble: ['design', 'social'],
  behance: ['design', 'social'],
  github: ['dev-tools'],
  gitlab: ['dev-tools'],
  notion: ['productivity'],
  slack: ['communication'],
  zoom: ['communication'],
  vercel: ['cloud', 'dev-tools'],
  netlify: ['cloud', 'dev-tools'],
  cloudflare: ['cloud', 'security'],
  stripe: ['finance'],
  visa: ['finance'],
  mastercard: ['finance'],
  paypal: ['finance'],
  uber: ['travel', 'automotive'],
  airbnb: ['travel'],
  'booking-com': ['travel'],
  nike: ['fashion', 'sports'],
  adidas: ['fashion', 'sports'],
  'coca-cola': ['food-drink'],
  pepsi: ['food-drink'],
  starbucks: ['food-drink'],
  mcdonalds: ['food-drink'],
  disney: ['media'],
  'open-ai': ['ai'],
  openai: ['ai'],
  anthropic: ['ai'],
  claude: ['ai'],
  // coin-flips the agents flagged, resolved
  pandora: ['fashion'],            // the jewellery brand is the recognisable one
  backbone: ['frameworks'],        // Backbone.js — directory context is dev
  mitsubishi: ['automotive'],
  'alternativeto': ['productivity', 'social'],
};

function main() {
  const overrides = {};
  const invalid = [];
  let files = 0, entries = 0;

  for (const f of fs.readdirSync(DIR).filter((n) => /^result-\d+\.json$/.test(n)).sort()) {
    let list;
    try {
      list = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
    } catch (e) {
      console.error(`  ✗ ${f} — unreadable: ${e.message}`);
      continue;
    }
    files++;
    for (const it of list) {
      if (!it?.slug || !Array.isArray(it.cats)) continue;
      const cats = it.cats.filter((c) => {
        if (VALID.has(c)) return true;
        invalid.push(`${it.slug}:${c}`);
        return false;
      });
      if (cats.length) { overrides[it.slug] = cats; entries++; }
    }
  }

  let fixed = 0;
  for (const [slug, cats] of Object.entries(FIXUPS)) { overrides[slug] = cats; fixed++; }

  fs.writeFileSync(path.join(DIR, 'overrides.json'), JSON.stringify(overrides), 'utf8');

  console.log(`Merged ${files} batch files → ${entries} classified brands`);
  console.log(`Applied ${fixed} manual fixups`);
  if (invalid.length) {
    console.log(`\n⚠ ${invalid.length} invalid category ids dropped:`);
    console.log('  ' + invalid.slice(0, 25).join(', ') + (invalid.length > 25 ? ' …' : ''));
  }
  console.log(`\n✓ _classify/overrides.json (${Object.keys(overrides).length} slugs)`);
}

main();
