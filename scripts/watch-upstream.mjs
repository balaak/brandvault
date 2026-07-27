/**
 * Upstream watcher. Runs in GitHub Actions on a schedule — no LLM, no tokens.
 *
 * Deliberately fetches only each source's MANIFEST (5 HTTP requests) rather
 * than cloning the repos. A full clone is ~380 MB; three times a day that is
 * absurd for a job whose usual answer is "nothing changed".
 *
 * Emits JSON on stdout. The workflow decides whether that's worth an Issue.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Brands we know are missing and want. Re-checked every run; free to do. */
const WANTED = [
  "Nintendo", "Minecraft", "Amazon", "Walmart", "Flipkart",
  "Mercedes-Benz", "Audi", "BBC", "Reuters", "Bloomberg", "Medium",
  "Gucci", "Louis Vuitton", "Chanel", "Levi's", "Sephora",
  "ChatGPT", "Stable Diffusion", "FigJam", "Spline",
  "Duolingo", "Kaggle", "freeCodeCamp", "MIT",
  "Plaid", "Workday", "ServiceNow", "DocuSign", "Ledger", "Uniswap",
  "LG", "Logitech", "Canon", "VLC", "OBS Studio", "LibreOffice", "GIMP",
];

const norm = (s) =>
  String(s).toLowerCase().replace(/&/g, "and").normalize("NFD")
    .replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");

async function getJSON(url) {
  const res = await fetch(url, { headers: { "user-agent": "brandvault-watcher" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}
async function getText(url) {
  const res = await fetch(url, { headers: { "user-agent": "brandvault-watcher" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

/* ------------------------------------------------- upstream manifests only */

const SOURCES = {
  "simple-icons": async () => {
    const d = await getJSON("https://raw.githubusercontent.com/simple-icons/simple-icons/develop/data/simple-icons.json");
    return (Array.isArray(d) ? d : d.icons).map((i) => i.title);
  },
  gilbarbara: async () => {
    const d = await getJSON("https://raw.githubusercontent.com/gilbarbara/logos/main/logos.json");
    return (Array.isArray(d) ? d : d.logos).map((i) => i.name);
  },
  svgl: async () => {
    const src = await getText("https://raw.githubusercontent.com/pheralb/svgl/main/src/data/svgs.ts");
    return [...src.matchAll(/title:\s*["'`]([^"'`]+)["'`]/g)].map((m) => m[1]);
  },
  devicon: async () => {
    const d = await getJSON("https://raw.githubusercontent.com/devicons/devicon/master/devicon.json");
    return d.map((i) => i.name);
  },
  lobe: async () => {
    // No manifest; list the icons directory via the git tree API instead.
    const t = await getJSON(
      "https://api.github.com/repos/lobehub/lobe-icons/git/trees/master?recursive=1",
    );
    return t.tree
      .filter((n) => n.path.startsWith("packages/static-svg/icons/") && n.path.endsWith(".svg"))
      .map((n) => path.basename(n.path, ".svg").replace(/-(brand-color|text-color|text-cn|brand|color|text)$/i, ""));
  },
};

/* ------------------------------------------------------------------- main */

async function main() {
  const index = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/logos.json"), "utf8"));

  // Match on the same normalised-title key the build pipeline dedupes on, and
  // include aliases — otherwise "X" would look like a missing "Twitter".
  const have = new Set();
  for (const l of index.logos) {
    have.add(norm(l.name));
    have.add(norm(l.slug));
    for (const a of l.aliases ?? []) have.add(norm(a));
  }

  const newBySource = {};
  const errors = {};
  let totalNew = 0;

  for (const [name, fetchList] of Object.entries(SOURCES)) {
    try {
      const titles = await fetchList();
      const fresh = [...new Set(titles.filter((t) => t && !have.has(norm(t))))].sort();
      if (fresh.length) { newBySource[name] = fresh; totalNew += fresh.length; }
    } catch (e) {
      errors[name] = e.message;
    }
  }

  // Wanted-list re-check: has anything we've been waiting for shown up?
  const upstreamAll = new Set(Object.values(newBySource).flat().map(norm));
  const wantedFound = WANTED.filter((w) => upstreamAll.has(norm(w)));
  const wantedStillMissing = WANTED.filter((w) => !have.has(norm(w)) && !upstreamAll.has(norm(w)));

  const report = {
    checkedAt: new Date().toISOString(),
    indexCount: index.count,
    totalNewUpstream: totalNew,
    newBySource,
    wantedFound,
    wantedStillMissingCount: wantedStillMissing.length,
    errors,
    // The workflow uses this to decide whether to bother anyone.
    actionable: totalNew > 0 || wantedFound.length > 0 || Object.keys(errors).length > 0,
  };

  console.log(JSON.stringify(report, null, 2));
}

main().catch((e) => {
  console.log(JSON.stringify({ error: e.message, actionable: true }, null, 2));
  process.exit(0); // never fail the workflow on a transient upstream hiccup
});
