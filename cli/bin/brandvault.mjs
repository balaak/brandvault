#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import {
  index, search, bySlug, listCategories, fileFor, fetchSvg, toFormat, expand, rank,
} from "../src/core.mjs";

const argv = process.argv.slice(2);
const cmd = argv[0];

/** Minimal flag parser — everything not starting with `-` is a positional. */
function parse(args) {
  const flags = {};
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith("--")) {
      const [k, inline] = a.slice(2).split("=");
      if (inline !== undefined) flags[k] = inline;
      else if (args[i + 1] && !args[i + 1].startsWith("-")) flags[k] = args[++i];
      else flags[k] = true;
    } else rest.push(a);
  }
  return { flags, rest };
}

const HELP = `
brandvault — ${index.count.toLocaleString()} brand logos in clean SVG

USAGE
  brandvault search <query> [options]     find logos
  brandvault get <slug> [options]         print one logo to stdout
  brandvault add <slug...> [options]      write logos to a directory
  brandvault list [options]               list logos
  brandvault categories                   list categories
  brandvault mcp                          run as an MCP server (for AI agents)

OPTIONS
  --category <id>    restrict to a category
  --essential        only the curated, widely-recognised brands
  --limit <n>        max results (default 20)
  --format <fmt>     svg | jsx | react | vue | data-uri   (default svg)
  --variant <v>      primary | mono | wordmark            (default primary)
  --out <dir>        output directory for \`add\` (default .)
  --json             machine-readable output

EXAMPLES
  brandvault search figma
  brandvault search ai --essential --limit 10
  brandvault get claude --format react > Claude.jsx
  brandvault add stripe visa mastercard --out ./public/logos
  brandvault list --category ai --essential --json

AI AGENTS
  claude mcp add brandvault -- npx -y brandvault mcp

Logos are trademarks of their owners, provided for identification only.
Docs: https://github.com/balaak/brandvault
`;

function die(msg) {
  console.error(`brandvault: ${msg}`);
  process.exit(1);
}

async function main() {
  if (!cmd || cmd === "help" || cmd === "--help" || cmd === "-h") {
    console.log(HELP.trim());
    return;
  }
  if (cmd === "--version" || cmd === "-v") {
    const pkg = JSON.parse(
      fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    );
    console.log(pkg.version);
    return;
  }

  const { flags, rest } = parse(argv.slice(1));
  const limit = flags.limit ? Number(flags.limit) : 20;

  switch (cmd) {
    case "search": {
      const q = rest.join(" ");
      const results = search(q, { category: flags.category, essential: !!flags.essential, limit });
      if (flags.json) return console.log(JSON.stringify(results, null, 2));
      if (!results.length) return console.log(`no match for "${q}"`);
      for (const l of results) {
        const star = l.essential ? "★" : " ";
        console.log(
          `${star} ${l.slug.padEnd(26)} ${l.name.padEnd(30)} ${(l.hex ?? "").padEnd(8)} ${l.categories.join(",")}`,
        );
      }
      return;
    }

    case "get": {
      const slug = rest[0];
      if (!slug) die("get needs a slug — try `brandvault search <name>` first");
      const logo = bySlug(slug);
      if (!logo) die(`no logo with slug "${slug}"`);
      const file = fileFor(logo, flags.variant ?? "primary");
      const svg = await fetchSvg(file);
      console.log(toFormat(svg, flags.format ?? "svg", logo));
      return;
    }

    case "add": {
      if (!rest.length) die("add needs at least one slug");
      const outDir = path.resolve(flags.out ?? ".");
      fs.mkdirSync(outDir, { recursive: true });
      const format = flags.format ?? "svg";
      const written = [];
      const missing = [];

      for (const slug of rest) {
        const logo = bySlug(slug);
        if (!logo) { missing.push(slug); continue; }
        const file = fileFor(logo, flags.variant ?? "primary");
        const svg = await fetchSvg(file);
        const ext = format === "svg" ? "svg" : format === "vue" ? "vue" : "jsx";
        const name = `${slug}.${ext}`;
        fs.writeFileSync(path.join(outDir, name), toFormat(svg, format, logo));
        written.push(name);
      }

      if (flags.json) {
        console.log(JSON.stringify({ outDir, written, missing }, null, 2));
      } else {
        for (const w of written) console.log(`✓ ${path.join(flags.out ?? ".", w)}`);
        for (const m of missing) console.error(`✗ ${m} — not found`);
      }
      // A partial failure is still a failure for a scripted caller.
      if (missing.length) process.exit(1);
      return;
    }

    case "list": {
      let pool = index.logos;
      if (flags.category) pool = pool.filter((l) => l.c.includes(flags.category));
      if (flags.essential) pool = pool.filter((l) => l.e);
      const out = rank(pool, flags.category).slice(0, flags.limit ? limit : pool.length).map(expand);
      if (flags.json) return console.log(JSON.stringify(out, null, 2));
      for (const l of out) console.log(`${l.essential ? "★" : " "} ${l.slug.padEnd(26)} ${l.name}`);
      console.log(`\n${out.length} of ${index.count}`);
      return;
    }

    case "categories": {
      const cats = listCategories();
      if (flags.json) return console.log(JSON.stringify(cats, null, 2));
      for (const c of cats) console.log(`${c.id.padEnd(18)} ${String(c.count).padStart(5)}  ${c.label}`);
      return;
    }

    case "mcp": {
      const { serve } = await import("../src/mcp.mjs");
      await serve();
      return;
    }

    default:
      die(`unknown command "${cmd}" — run \`brandvault help\``);
  }
}

main().catch((e) => die(e.message));
