/**
 * BrandVault — source extraction + merge pipeline.
 *
 * Reads the five cloned upstream repos in _sources/, merges them into one
 * canonical brand record per company, sanitises every SVG, and emits:
 *   public/logos/<slug>.svg          primary mark (colour preferred)
 *   public/logos/<slug>--mono.svg    monochrome variant, when available
 *   public/logos/<slug>--wordmark.svg
 *   src/data/logos.json              the search index
 *
 * Dedupe is on a normalised TITLE, never on slug: the five sources use five
 * incompatible slug schemes, so slug-matching silently misses most duplicates.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, '_sources');
const OUT_SVG = path.join(ROOT, 'public', 'logos');
const OUT_DATA = path.join(ROOT, 'src', 'data');

/* ---------------------------------------------------------------- helpers */

// Ported verbatim from simple-icons/sdk.mjs. Simple Icons stores no slug for
// 3,437 of its 3,450 icons — the filename is derived from the title with this
// exact replacement table. Getting it wrong silently drops thousands of icons.
const SI_REPLACEMENTS = {
  '+': 'plus', '.': 'dot', '&': 'and', 'đ': 'd', 'ħ': 'h', 'ı': 'i',
  'ĸ': 'k', 'ŀ': 'l', 'ł': 'l', 'ß': 'ss', 'ŧ': 't', 'ø': 'o',
};
const SI_CHARS = new RegExp(`[${Object.keys(SI_REPLACEMENTS).join('')}]`, 'g');
const titleToSlug = (title) =>
  title
    .toLowerCase()
    .replace(SI_CHARS, (c) => SI_REPLACEMENTS[c])
    .normalize('NFD')
    .replace(/[^a-z\d]/g, '');

// The dedupe key. Deliberately lossy and identical in shape to titleToSlug so
// our keys stay consistent with upstream's own normalisation.
const normKey = (s) =>
  String(s)
    .toLowerCase()
    .replace(/&/g, 'and')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '');

// URL-safe public slug (readable, unlike normKey which strips separators).
const publicSlug = (s) =>
  String(s)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'unnamed';

const read = (p) => fs.readFileSync(p, 'utf8');
const exists = (p) => fs.existsSync(p);

/** Strip anything that could execute or phone home once inlined into the DOM. */
function sanitiseSvg(svg) {
  let s = svg;
  s = s.replace(/<\?xml[\s\S]*?\?>/gi, '');
  s = s.replace(/<!DOCTYPE[\s\S]*?>/gi, '');
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<script[\s\S]*?<\/script>/gi, '');
  s = s.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '');
  // Self-closing and orphan forms escape the paired patterns above —
  // google-maps.svg and litecoin.svg both ship a bare `<script/>`.
  s = s.replace(/<\/?\s*(script|foreignObject)\b[^>]*>/gi, '');
  s = s.replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '');
  s = s.replace(/\son[a-z]+\s*=\s*'[^']*'/gi, '');
  s = s.replace(/(href|xlink:href)\s*=\s*["']\s*(https?:|javascript:)[^"']*["']/gi, '');
  // Drop only rasters that would phone home. An <image> with a data: URI is
  // self-contained and safe — stripping those blanked two logos whose entire
  // artwork was a <pattern> filled by an embedded PNG.
  s = s.replace(/<image\b[^>]*>/gi, (tag) =>
    /(?:xlink:)?href\s*=\s*["']\s*data:/i.test(tag) ? tag : '',
  );
  s = s.trim();

  // A mark with width/height but no viewBox renders at a fixed pixel size and
  // refuses to scale inside a responsive tile. Synthesise one.
  if (!/viewBox/i.test(s)) {
    const w = parseFloat((s.match(/<svg[^>]*\swidth\s*=\s*["']([\d.]+)/i) || [])[1]);
    const h = parseFloat((s.match(/<svg[^>]*\sheight\s*=\s*["']([\d.]+)/i) || [])[1]);
    if (w > 0 && h > 0) s = s.replace(/<svg\b/i, `<svg viewBox="0 0 ${w} ${h}"`);
  }
  return s;
}

/** Reject files that aren't usable vector marks. */
function validSvg(s) {
  if (!s || s.length < 40) return false;
  if (!/<svg[\s>]/i.test(s)) return false;
  if (!/(viewBox|width)\s*=/i.test(s)) return false;
  // must actually draw something
  return /<(path|circle|rect|polygon|polyline|ellipse|g|use|line)\b/i.test(s);
}

/* ------------------------------------------------------------- collectors */

/** brands: normKey -> { title, hex?, website?, guidelines?, aliases:Set, cats:Set, assets:[] } */
const brands = new Map();

// Title quality by source. Simple Icons is hand-curated and matches each brand's
// own styling; Lobe's titles are mechanically derived from filenames ("Openai",
// "Deepseek") so they rank last. Picking the *longest* title instead — as an
// earlier version did — chose gilbarbara's "Open AI" over the correct "OpenAI".
const TITLE_RANK = { 'simple-icons': 0, svgl: 1, gilbarbara: 2, devicon: 3, lobe: 4 };

// Brands where every upstream spelling is wrong or inconsistent.
const TITLE_FIXUPS = {
  openai: 'OpenAI', chatgpt: 'ChatGPT', deepseek: 'DeepSeek',
  huggingface: 'Hugging Face', github: 'GitHub', gitlab: 'GitLab',
  youtube: 'YouTube', linkedin: 'LinkedIn', tiktok: 'TikTok',
  whatsapp: 'WhatsApp', paypal: 'PayPal', ebay: 'eBay',
  airbnb: 'Airbnb', iphone: 'iPhone', ipad: 'iPad', macos: 'macOS',
  ios: 'iOS', javascript: 'JavaScript', typescript: 'TypeScript',
  nodedotjs: 'Node.js', nextdotjs: 'Next.js', nuxtdotjs: 'Nuxt',
  vuedotjs: 'Vue.js', mysql: 'MySQL', postgresql: 'PostgreSQL',
  mongodb: 'MongoDB', graphql: 'GraphQL', wordpress: 'WordPress',
  powerpoint: 'PowerPoint', onedrive: 'OneDrive', dropbox: 'Dropbox',
  salesforce: 'Salesforce', shopify: 'Shopify', spacex: 'SpaceX',
  playstation: 'PlayStation', xbox: 'Xbox', appstore: 'App Store',
  adobexd: 'Adobe XD', primevideo: 'Prime Video', hbomax: 'HBO Max',
  imdb: 'IMDb', tidal: 'TIDAL', vscode: 'VS Code', xd: 'Adobe XD',

  // Brands present only in Lobe or Devicon, whose titles are derived from
  // filenames and so arrive squashed and sentence-cased ("Azuredevops").
  // Hand-corrected; genuinely single-word names (Browserless, Hyperbolic,
  // Inflection, Featherless, Dropwizard, Antigravity, Pollinations,
  // Unstructured, Infinigence, Lightricks, Appcelerator) are left alone.
  adobefirefly: 'Adobe Firefly',
  agentvoice: 'AgentVoice',
  alephalpha: 'Aleph Alpha',
  angularmaterial: 'Angular Material',
  askverdict: 'AskVerdict',
  assemblyai: 'AssemblyAI',
  atlascloud: 'Atlas Cloud',
  azuredevops: 'Azure DevOps',
  azuresqldatabase: 'Azure SQL Database',
  baiducloud: 'Baidu Cloud',
  bevyengine: 'Bevy Engine',
  bilibiliindex: 'Bilibili Index',
  cherrystudio: 'Cherry Studio',
  codeflicker: 'CodeFlicker',
  copilotkit: 'CopilotKit',
  datatables: 'DataTables',
  deepcogito: 'Deep Cogito',
  djangorest: 'Django REST',
  dotnetcore: '.NET Core',
  dreammachine: 'Dream Machine',
  entityframeworkcore: 'Entity Framework Core',
  essentialai: 'Essential AI',
  filamentphp: 'Filament PHP',
  framermotion: 'Framer Motion',
  githubcodespaces: 'GitHub Codespaces',
  happyhorse: 'Happy Horse',
  hermesagent: 'Hermes Agent',
  huaweicloud: 'Huawei Cloud',
  iflytekcloud: 'iFlytek Cloud',
  jaegertracing: 'Jaeger Tracing',
  karatelabs: 'Karate Labs',
  laraveljetstream: 'Laravel Jetstream',
  llamaindex: 'LlamaIndex',
  materializecss: 'Materialize CSS',
  nanobanana: 'Nano Banana',
  nhibernate: 'NHibernate',
  nodewebkit: 'NW.js',
  nousresearch: 'Nous Research',
  objectivec: 'Objective-C',
  photonengine: 'Photon Engine',
  premierepro: 'Premiere Pro',
  pydanticai: 'PydanticAI',
  reactnative: 'React Native',
  reactnavigation: 'React Navigation',
  siliconcloud: 'SiliconCloud',
  sillytavern: 'SillyTavern',
  sqldeveloper: 'SQL Developer',
  statecloud: 'State Cloud',
  streamlake: 'StreamLake',
  tencentcloud: 'Tencent Cloud',
  threedsmax: '3ds Max',
  titaniumsdk: 'Titanium SDK',
  tortoisegit: 'TortoiseGit',
  unifiedmodelinglanguage: 'UML',
  vectorizerai: 'Vectorizer.AI',
  veevalidate: 'VeeValidate',
  visualbasic: 'Visual Basic',
  volcengine: 'Volcengine',
  vuestorefront: 'Vue Storefront',
  worldrouter: 'World Router',
  xiaomimimo: 'Xiaomi MiMo',
  xinference: 'Xinference',
};

function upsert(title, patch = {}) {
  const key = normKey(title);
  if (!key) return null;
  let b = brands.get(key);
  if (!b) {
    b = {
      key, title, titleRank: 99, hex: null, website: null, guidelines: null,
      aliases: new Set(), cats: new Set(), vendors: new Set(),
      tags: new Set(), assets: [], sources: new Set(),
    };
    brands.set(key, b);
  }
  const rank = TITLE_RANK[patch.source] ?? 99;
  if (rank < b.titleRank) { b.title = title; b.titleRank = rank; }
  if (patch.hex && !b.hex) b.hex = patch.hex.replace(/^#/, '').toUpperCase();
  if (patch.website && !b.website) b.website = patch.website;
  if (patch.guidelines && !b.guidelines) b.guidelines = patch.guidelines;
  for (const a of patch.aliases || []) if (a) b.aliases.add(String(a));
  for (const c of patch.cats || []) if (c) b.cats.add(String(c));
  for (const t of patch.tags || []) if (t) b.tags.add(String(t));
  if (patch.source) b.sources.add(patch.source);
  return b;
}

function addAsset(b, { source, file, variant, theme, colour }) {
  if (!b || !exists(file)) return;
  b.assets.push({ source, file, variant, theme, colour });
}

const stats = {};

/* 1 — Simple Icons: 3,450 monochrome marks, brand hex, guidelines. The base layer. */
function loadSimpleIcons() {
  const dir = path.join(SRC, 'simple-icons');
  const jsonPath = path.join(dir, 'data', 'simple-icons.json');
  if (!exists(jsonPath)) return (stats.simpleIcons = 'MISSING');
  const raw = JSON.parse(read(jsonPath));
  const list = Array.isArray(raw) ? raw : raw.icons;
  let ok = 0, miss = 0;
  for (const it of list) {
    const slug = it.slug || titleToSlug(it.title);
    const file = path.join(dir, 'icons', `${slug}.svg`);
    if (!exists(file)) { miss++; continue; }
    const aliases = [
      ...(it.aliases?.aka || []),
      ...Object.values(it.aliases?.loc || {}),
      ...(it.aliases?.dup?.map((d) => d.title) || []),
    ];
    const b = upsert(it.title, {
      hex: it.hex, website: it.source, guidelines: it.guidelines,
      aliases, source: 'simple-icons',
    });
    addAsset(b, { source: 'simple-icons', file, variant: 'icon', theme: 'any', colour: false });
    ok++;
  }
  stats.simpleIcons = { matched: ok, missingFile: miss, total: list.length };
}

/* 2 — gilbarbara/logos: 1,402 full-colour marks. Colour layer over Simple Icons. */
function loadGilbarbara() {
  const dir = path.join(SRC, 'gilbarbara');
  const jsonPath = path.join(dir, 'logos.json');
  if (!exists(jsonPath)) return (stats.gilbarbara = 'MISSING');
  const raw = JSON.parse(read(jsonPath));
  const list = Array.isArray(raw) ? raw : raw.logos;
  let ok = 0;
  for (const it of list) {
    const b = upsert(it.name, {
      website: it.url, aliases: [it.shortname], source: 'gilbarbara',
    });
    // gilbarbara ships `brand.svg` (often a full lockup) alongside
    // `brand-icon.svg` (the symbol). We prefer symbols in a grid, so plain
    // files carry a penalty — but ONLY when a separate icon actually exists.
    // Treating a brand's sole asset as a lockup demoted it below far worse
    // artwork from other sources: Stripe shipped as a bare indigo
    // parallelogram with no wordmark, and gRPC as a corner fragment.
    const hasSeparateIcon = (it.files || []).some((f) => /-icon\.svg$/i.test(f));
    for (const f of it.files || []) {
      const file = path.join(dir, 'logos', f);
      const isIconOnly = /-icon\.svg$/i.test(f);
      const isWordmark = /-wordmark|-text\.svg$/i.test(f);
      addAsset(b, {
        source: 'gilbarbara', file,
        variant: isWordmark ? 'wordmark' : isIconOnly || !hasSeparateIcon ? 'icon' : 'lockup',
        theme: 'any', colour: true,
      });
      ok++;
    }
  }
  stats.gilbarbara = { brands: list.length, assets: ok };
}

/* 3 — SVGL: 665 logos with light/dark pairs, wordmarks, and the seed taxonomy. */
function loadSvgl() {
  const dir = path.join(SRC, 'svgl');
  const tsPath = path.join(dir, 'src', 'data', 'svgs.ts');
  if (!exists(tsPath)) return (stats.svgl = 'MISSING');
  const src = read(tsPath);
  const start = src.indexOf('[', src.indexOf('svgs'));
  const end = src.lastIndexOf(']');
  let list;
  try {
    // Static array literal from a repo we cloned; keys unquoted so JSON.parse
    // won't take it. Evaluated in an isolated Function scope.
    list = Function(`"use strict"; return (${src.slice(start, end + 1)});`)();
  } catch (e) {
    return (stats.svgl = `PARSE_FAIL: ${e.message}`);
  }
  const resolve = (route) => {
    if (!route) return null;
    const f = String(route).replace(/^.*\/library\//, '');
    const p = path.join(dir, 'static', 'library', f);
    return exists(p) ? p : null;
  };
  let ok = 0;
  for (const it of list) {
    const cats = Array.isArray(it.category) ? it.category : [it.category];
    const b = upsert(it.title, {
      website: it.url, guidelines: it.brandUrl, cats, source: 'svgl',
    });
    const pairs = [
      ['icon', it.route],
      ['wordmark', it.wordmark],
    ];
    for (const [variant, route] of pairs) {
      if (!route) continue;
      if (typeof route === 'string') {
        const f = resolve(route);
        if (f) { addAsset(b, { source: 'svgl', file: f, variant, theme: 'any', colour: true }); ok++; }
      } else {
        for (const theme of ['light', 'dark']) {
          const f = resolve(route[theme]);
          // NB: SVGL's "light"/"dark" names the BACKGROUND the mark is drawn for.
          if (f) { addAsset(b, { source: 'svgl', file: f, variant, theme, colour: true }); ok++; }
        }
      }
    }
  }
  stats.svgl = { brands: list.length, assets: ok };
}

/* 4 — Lobe Icons: 331 AI/LLM brands, 79% of which exist in no other source. */
function loadLobe() {
  const dir = path.join(SRC, 'lobe-icons', 'packages', 'static-svg', 'icons');
  if (!exists(dir)) return (stats.lobe = 'MISSING');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.svg'));
  const byBrand = new Map();
  for (const f of files) {
    const base = f.replace(/\.svg$/, '');
    // strip variant suffixes to recover the brand stem
    const stem = base
      .replace(/-(brand-color|text-color|text-cn|brand|color|text)$/i, '');
    if (!byBrand.has(stem)) byBrand.set(stem, []);
    byBrand.get(stem).push({ file: f, base });
  }
  let ok = 0;
  for (const [stem, group] of byBrand) {
    const title = stem.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const b = upsert(title, { cats: ['AI'], aliases: [stem], source: 'lobe' });
    for (const { file, base } of group) {
      const isText = /-text(-color|-cn)?$/i.test(base);
      const isColour = /-color$/i.test(base);
      addAsset(b, {
        source: 'lobe', file: path.join(dir, file),
        variant: isText ? 'wordmark' : 'icon', theme: 'any', colour: isColour,
      });
      ok++;
    }
  }
  stats.lobe = { brands: byBrand.size, assets: ok };
}

/* 5 — Devicon: 578 dev tools with plain/line/wordmark variants and useful tags. */
function loadDevicon() {
  const dir = path.join(SRC, 'devicon');
  const jsonPath = path.join(dir, 'devicon.json');
  if (!exists(jsonPath)) return (stats.devicon = 'MISSING');
  const list = JSON.parse(read(jsonPath));
  let ok = 0;
  for (const it of list) {
    const title = (it.name || '').replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const b = upsert(title, {
      hex: it.color, aliases: [it.name, ...(it.altnames || [])],
      tags: it.tags || [], source: 'devicon',
    });
    for (const v of it.versions?.svg || []) {
      const file = path.join(dir, 'icons', it.name, `${it.name}-${v}.svg`);
      if (!exists(file)) continue;
      addAsset(b, {
        source: 'devicon', file,
        variant: /wordmark/.test(v) ? 'wordmark' : 'icon',
        theme: 'any', colour: /original/.test(v),
      });
      ok++;
    }
  }
  stats.devicon = { brands: list.length, assets: ok };
}

/* --------------------------------------------------------------- taxonomy */

// Our own functional taxonomy. SVGL's 41 categories are the seed, but they mix
// vendor buckets (Adobe/Google/Microsoft) in with real functional groups, so
// those get remapped to a separate `vendor` field instead of polluting filters.
const VENDOR_BUCKETS = new Set(['Adobe', 'Google', 'Microsoft', 'Vercel', 'Nuxt', 'VoidZero']);

const CATEGORY_MAP = {
  AI: 'ai', 'Machine Learning': 'ai',
  Devtool: 'dev-tools', Compiler: 'dev-tools', Monorepo: 'dev-tools',
  Config: 'dev-tools', IaC: 'dev-tools', Automation: 'dev-tools',
  'Sync Engine': 'dev-tools', Themes: 'design',
  Design: 'design',
  Library: 'frameworks', Framework: 'frameworks',
  Language: 'languages',
  Database: 'data', Analytics: 'data',
  Hosting: 'cloud', Platform: 'cloud', Software: 'software',
  Social: 'social', Community: 'social', Communications: 'communication',
  Entertainment: 'media', Music: 'media',
  Crypto: 'crypto',
  Payment: 'finance',
  Authentication: 'security', Cybersecurity: 'security', Privacy: 'security',
  Secrets: 'security',
  Browser: 'browsers-os', CMS: 'software', Marketplace: 'commerce',
  Education: 'education', Hardware: 'hardware', IoT: 'hardware',
};

export const CATEGORIES = [
  { id: 'ai', label: 'AI' },
  { id: 'dev-tools', label: 'Dev Tools' },
  { id: 'design', label: 'Design' },
  { id: 'frameworks', label: 'Frameworks' },
  { id: 'languages', label: 'Languages' },
  { id: 'cloud', label: 'Cloud & Hosting' },
  { id: 'data', label: 'Data & Analytics' },
  { id: 'social', label: 'Social' },
  { id: 'communication', label: 'Communication' },
  { id: 'media', label: 'Media' },
  { id: 'finance', label: 'Finance' },
  { id: 'crypto', label: 'Crypto' },
  { id: 'commerce', label: 'Commerce' },
  { id: 'security', label: 'Security' },
  { id: 'search', label: 'Search' },
  { id: 'browsers-os', label: 'Browsers & OS' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'consumer-goods', label: 'Consumer Goods' },
  { id: 'gaming', label: 'Gaming' },
  { id: 'productivity', label: 'Productivity' },
  { id: 'enterprise', label: 'Enterprise' },
  { id: 'education', label: 'Education' },
  { id: 'health', label: 'Health' },
  { id: 'food-drink', label: 'Food & Drink' },
  { id: 'fashion', label: 'Fashion' },
  { id: 'automotive', label: 'Automotive' },
  { id: 'travel', label: 'Travel' },
  { id: 'sports', label: 'Sports' },
  { id: 'news', label: 'News' },
  { id: 'telecom', label: 'Telecom' },
  { id: 'energy', label: 'Energy' },
  { id: 'industrial', label: 'Industrial' },
  { id: 'nonprofit', label: 'Nonprofit' },
  { id: 'software', label: 'Apps & Software' },
];
const VALID_CATS = new Set(CATEGORIES.map((c) => c.id));

// Agent-generated classifications (scripts/merge-categories.mjs). These take
// precedence over every heuristic below: 3,010 brands that the keyword pass
// dumped into the `software` fallback were hand-reviewed in batches.
const OVERRIDES = (() => {
  try { return JSON.parse(read(path.join(ROOT, '_classify', 'overrides.json'))); }
  catch { return {}; }
})();

const loadAudit = (name, fallback) => {
  try { return JSON.parse(read(path.join(ROOT, '_audit', name))); }
  catch { return fallback; }
};

/** Reviewed category corrections — take precedence over everything. */
const RECAT = loadAudit('recat-merged.json', {});
/** { slug: { categoryId: rank } } — the curated "essentials" tier. */
const ESSENTIALS = loadAudit('essentials-merged.json', {});
/** { slug: [tag] } plus alias additions merged in separately. */
const TAGS = loadAudit('tags-merged.json', {});
const ALIASES = loadAudit('aliases-merged.json', {});

// Keyword backfill for the ~2,800 brands no source categorises.
const KEYWORD_RULES = [
  ['ai', /\b(ai|gpt|llm|neural|model|infer|chat ?bot|copilot|diffusion|tensor|hugging)\b/i],
  ['dev-tools', /\b(git|ci|cd|lint|test|debug|deploy|docker|kube|terraform|jenkins|npm|yarn|webpack|vite|bundl|ide|editor|sdk|cli|api)\b/i],
  ['design', /\b(design|figma|sketch|adobe|photoshop|illustrat|font|icon|色|canva|dribbble|behance|invision|framer)\b/i],
  ['languages', /\b(lang|script|python|java|rust|golang|swift|kotlin|ruby|php|perl|scala|haskell|elixir)\b/i],
  ['frameworks', /\b(react|vue|angular|svelte|next|nuxt|django|rails|laravel|spring|flutter|framework)\b/i],
  ['data', /\b(sql|db|database|data|warehouse|analytic|metric|dashboard|bi|elastic|mongo|redis|kafka)\b/i],
  ['cloud', /\b(cloud|aws|azure|host|server|cdn|edge|vps|s3|lambda|netlify|vercel|heroku)\b/i],
  ['social', /\b(social|facebook|twitter|instagram|tiktok|snap|reddit|linkedin|mastodon|threads|pinterest)\b/i],
  ['communication', /\b(chat|mail|message|slack|discord|telegram|whatsapp|zoom|meet|sms|voip|call)\b/i],
  ['media', /\b(video|music|audio|stream|film|movie|tv|podcast|radio|spotify|netflix|youtube|player)\b/i],
  ['finance', /\b(bank|pay|finance|invoice|account|tax|stripe|visa|mastercard|paypal|wallet|money|card)\b/i],
  ['crypto', /\b(coin|crypto|bitcoin|ethereum|blockchain|token|defi|nft|web3|wallet|chain)\b/i],
  ['commerce', /\b(shop|store|commerce|cart|retail|market|amazon|ebay|etsy|checkout|order)\b/i],
  ['security', /\b(secur|auth|vpn|firewall|encrypt|password|ssl|cert|identity|privacy|shield)\b/i],
  ['gaming', /\b(game|gaming|xbox|playstation|nintendo|steam|twitch|esport|unity|unreal)\b/i],
  ['browsers-os', /\b(browser|chrome|firefox|safari|edge|opera|linux|ubuntu|debian|windows|macos|android|ios)\b/i],
  ['hardware', /\b(hardware|chip|cpu|gpu|intel|amd|nvidia|arm|raspberry|arduino|device|printer|router)\b/i],
  ['productivity', /\b(note|task|todo|calendar|doc|office|sheet|productiv|workspace|notion|trello|asana)\b/i],
  ['education', /\b(learn|course|edu|school|university|academy|tutorial|training)\b/i],
];

function categorise(b, slug) {
  // Reviewed recategorisation beats the original classification pass, which
  // left `software` as a dumping ground holding Docker, Git, npm and AWS.
  const re = RECAT[slug];
  if (re?.length) {
    const valid = re.filter((c) => VALID_CATS.has(c));
    if (valid.length) return valid;
  }
  // Agent classification wins outright where it exists.
  const ov = OVERRIDES[slug];
  if (ov?.length) {
    const valid = ov.filter((c) => VALID_CATS.has(c));
    if (valid.length) return valid;
  }
  const out = new Set();
  for (const raw of b.cats) {
    if (VENDOR_BUCKETS.has(raw)) { b.vendors.add(raw); continue; }
    const mapped = CATEGORY_MAP[raw];
    if (mapped && VALID_CATS.has(mapped)) out.add(mapped);
  }
  // Source-presence is only a *fallback* signal, never additive. Devicon lists
  // Apple and Google because they ship dev platforms; Lobe lists them because
  // they ship AI products. Adding those unconditionally produced
  // "Apple = [software, ai, dev-tools]", which is nonsense.
  const hay = [b.title, ...b.aliases, ...b.tags, b.website || ''].join(' ');
  if (out.size === 0) {
    for (const [cat, re] of KEYWORD_RULES) if (re.test(hay)) out.add(cat);
  }
  if (out.size === 0 && b.sources.has('lobe')) out.add('ai');
  if (out.size === 0 && b.sources.has('devicon')) out.add('dev-tools');
  if (out.size === 0) out.add('software');
  return [...out];
}

/* ----------------------------------------------------------------- output */

// Which asset becomes the brand's primary mark. Colour beats monochrome;
// a self-contained icon beats a wide lockup; light-bg beats dark-bg.
const SOURCE_RANK = { gilbarbara: 0, svgl: 1, lobe: 2, devicon: 3, 'simple-icons': 4 };

/**
 * Cheap pre-filter for "might be invisible on a white tile": every literal
 * paint is white AND nothing is painted with a gradient or pattern.
 *
 * The url() exclusion is the load-bearing part. Without it this flags all 60+
 * AWS service marks, which are white glyphs sitting on a gradient-filled
 * square — 95% ink coverage and perfectly visible.
 */
const maybeInvisible = (svg) => {
  const paints = [...svg.matchAll(/(?:fill|stroke)="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((v) => v !== 'none');
  if (!paints.length) return false;
  if (paints.some((v) => v.startsWith('url('))) return false;
  return paints.every((v) => /^#?(fff|ffffff|white)$/i.test(v.replace('#', '')));
};

/**
 * Files confirmed to render as blank on white. Populated by a rasterising
 * pass before scoring, because paint attributes alone cannot tell a genuinely
 * white-on-white mark from one with a coloured backdrop.
 */
const INVISIBLE = new Set();

async function findInvisibleAssets(allAssets) {
  const { default: sharp } = await import('sharp');
  const candidates = [...new Set(allAssets.map((a) => a.file))].filter((f) => {
    try { return maybeInvisible(read(f)); } catch { return false; }
  });

  for (const file of candidates) {
    try {
      const { data } = await sharp(file, { density: 200 })
        .resize(64, 64, { fit: 'contain', background: '#ffffff' })
        .flatten({ background: '#ffffff' })
        .greyscale()
        .raw()
        .toBuffer({ resolveWithObject: true });
      let ink = 0;
      for (let i = 0; i < data.length; i++) if (data[i] < 245) ink++;
      if (ink / data.length < 0.005) INVISIBLE.add(file);
    } catch {
      /* unreadable by the rasteriser is handled elsewhere */
    }
  }
  return { checked: candidates.length, invisible: INVISIBLE.size };
}

const isInvisible = (file) => INVISIBLE.has(file);

/**
 * Force the source of a brand's primary mark.
 *
 * Automated checks catch assets that render blank, but not ones that render as
 * a *fragment* — a single stray path has similar ink coverage to a real mark,
 * so only review catches those. Each entry below was flagged by visual audit:
 *
 *   zapier  Lobe ships a 198-byte file containing one bar of the asterisk.
 *   grpc    Devicon's `original` renders as a tiny corner fragment.
 *
 * Also used where gilbarbara's plain lockup is the only decent artwork and the
 * icon-preference penalty would otherwise hand the slot to a worse source.
 */
const PRIMARY_SOURCE_OVERRIDE = {
  zapier: 'simple-icons',
  grpc: 'gilbarbara',
  stripe: 'gilbarbara',   // SVGL ships only the parallelogram, no wordmark
  materializecss: 'devicon', // shares artwork with the unrelated Materialize DB
  // Devicon's `original` for Stencil is a near-white mark that reads as an
  // empty sliver; `plain` is the real one. Too light to trip the blank check,
  // too light to use.
  stenciljs: { source: 'devicon', match: 'stenciljs-plain.svg' },
};

/** Resolve an override entry against a brand's sorted asset list. */
function applyOverride(key, sorted) {
  const o = PRIMARY_SOURCE_OVERRIDE[key];
  if (!o) return null;
  if (typeof o === 'string') return sorted.find((a) => a.source === o) ?? null;
  return sorted.find((a) => a.source === o.source && a.file.endsWith(o.match)) ?? null;
}

/**
 * Brands whose only available artwork is white-on-transparent. Nothing is
 * wrong with the file — it simply needs a dark backdrop to be seen, which the
 * UI provides rather than us recolouring someone's trademark.
 */
const NEEDS_DARK_BG = new Set(['datatables', 'terramate']);

function scoreAsset(a) {
  let s = 0;
  // Dominates every other preference: a beautiful colour mark that renders as
  // an empty square is worse than a plain monochrome one.
  if (isInvisible(a.file)) s += 10_000;
  if (!a.colour) s += 100;
  if (a.variant === 'wordmark') s += 50;
  if (a.variant === 'lockup') s += 10;
  if (a.theme === 'dark') s += 30;
  s += SOURCE_RANK[a.source] ?? 9;
  return s;
}

async function main() {
  console.log('Loading sources…');
  loadSimpleIcons(); loadGilbarbara(); loadSvgl(); loadLobe(); loadDevicon();
  console.log(JSON.stringify(stats, null, 2));
  console.log(`\nMerged into ${brands.size} unique brands.`);

  const everyAsset = [...brands.values()].flatMap((b) => b.assets);
  const inv = await findInvisibleAssets(everyAsset);
  console.log(`Blank-render check: ${inv.checked} candidates rasterised, ${inv.invisible} confirmed invisible.`);

  fs.rmSync(OUT_SVG, { recursive: true, force: true });
  fs.mkdirSync(OUT_SVG, { recursive: true });
  fs.mkdirSync(OUT_DATA, { recursive: true });

  const usedSlugs = new Set();
  const records = [];
  let written = 0, dropped = 0;

  for (const b of brands.values()) {
    if (!b.assets.length) { dropped++; continue; }
    const sorted = [...b.assets].sort((x, y) => scoreAsset(x) - scoreAsset(y));

    const pick = (fn) => sorted.find(fn);
    // A review-driven override wins over the automatic scoring.
    const primary = applyOverride(b.key, sorted) ?? sorted[0];
    const mono = pick((a) => !a.colour && a.variant === 'icon');
    const wordmark = pick((a) => a.variant === 'wordmark');

    let slug = publicSlug(b.title);
    let n = 2;
    while (usedSlugs.has(slug)) slug = `${publicSlug(b.title)}-${n++}`;
    usedSlugs.add(slug);

    const variants = [];
    const emit = (asset, suffix) => {
      if (!asset) return false;
      let svg;
      try { svg = sanitiseSvg(read(asset.file)); } catch { return false; }
      if (!validSvg(svg)) return false;
      const name = suffix ? `${slug}--${suffix}.svg` : `${slug}.svg`;
      fs.writeFileSync(path.join(OUT_SVG, name), svg, 'utf8');
      variants.push({ id: suffix || 'primary', file: name, source: asset.source, colour: !!asset.colour });
      written++;
      return true;
    };

    if (!emit(primary, null)) { dropped++; usedSlugs.delete(slug); continue; }
    if (mono && mono !== primary) emit(mono, 'mono');
    if (wordmark && wordmark !== primary) emit(wordmark, 'wordmark');

    records.push({
      slug,
      name: TITLE_FIXUPS[b.key] || b.title,
      key: b.key,
      hex: b.hex,
      website: b.website || null,
      guidelines: b.guidelines || null,
      categories: categorise(b, slug),
      vendors: [...b.vendors],
      aliases: [...new Set([...b.aliases, ...(ALIASES[slug] ?? [])])]
        .filter((a) => normKey(a) !== b.key)
        .slice(0, 12),
      sources: [...b.sources],
      variants,
      ...(NEEDS_DARK_BG.has(b.key) ? { darkBg: true } : {}),
      ...(TAGS[slug]?.length ? { tags: TAGS[slug] } : {}),
      ...(ESSENTIALS[slug] ? { essential: ESSENTIALS[slug] } : {}),
    });
  }

  records.sort((a, b) => a.name.localeCompare(b.name));

  const catCounts = {};
  for (const r of records) for (const c of r.categories) catCounts[c] = (catCounts[c] || 0) + 1;

  fs.writeFileSync(
    path.join(OUT_DATA, 'logos.json'),
    JSON.stringify({
      generatedAt: new Date().toISOString().slice(0, 10),
      count: records.length,
      categories: CATEGORIES.map((c) => ({ ...c, count: catCounts[c.id] || 0 })),
      logos: records,
    }),
    'utf8',
  );

  console.log(`\n✓ ${records.length} brands · ${written} SVG files written · ${dropped} dropped`);
  console.log('\nCategory distribution:');
  for (const c of CATEGORIES) {
    console.log(`  ${String(catCounts[c.id] || 0).padStart(5)}  ${c.label}`);
  }
}

main();
