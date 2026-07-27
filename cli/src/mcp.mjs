/**
 * MCP server over stdio.
 *
 * Implements the JSON-RPC subset MCP actually needs (initialize, tools/list,
 * tools/call) directly rather than pulling in the SDK. The whole point of this
 * server is `npx -y brandvault mcp` — an agent shouldn't wait on a dependency
 * tree resolving before it can fetch a logo.
 *
 * Transport is newline-delimited JSON on stdin/stdout. Nothing may be written
 * to stdout except protocol messages; diagnostics go to stderr.
 */
import fs from "node:fs";
import path from "node:path";
import {
  index, search, bySlug, listCategories, fileFor, fetchSvg, toFormat, expand, rank,
} from "./core.mjs";

const PROTOCOL_VERSION = "2024-11-05";

const TOOLS = [
  {
    name: "search_logos",
    description:
      `Search ${index.count} brand logos by name, alias or tag. Returns slugs to pass to get_logo or add_logos. ` +
      `Set essential_only when you want the widely-recognised brands rather than the long tail — e.g. the AI ` +
      `category has 400+ entries but only ~20 that most people would recognise.`,
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "Brand name or keyword, e.g. 'figma', 'stripe', 'netflix'. OMIT this to browse — " +
            "with category + essential_only and no query you get that category's curated list " +
            "in rank order, which is what you want when building a logo wall.",
        },
        category: { type: "string", description: "Optional category id — call list_categories for valid ids" },
        essential_only: { type: "boolean", description: "Only curated, widely-recognised brands" },
        limit: { type: "number", description: "Max results (default 20)" },
      },
    },
  },
  {
    name: "get_logo",
    description:
      "Fetch one logo's markup by slug. Use format 'svg' to inline it, 'react'/'jsx' for a component, " +
      "'data-uri' for a CSS background. Returns the brand's hex colour and website alongside the markup.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Exact slug from search_logos" },
        format: { type: "string", enum: ["svg", "jsx", "react", "vue", "data-uri"], description: "Default svg" },
        variant: { type: "string", enum: ["primary", "mono", "wordmark"], description: "Default primary" },
      },
      required: ["slug"],
    },
  },
  {
    name: "add_logos",
    description:
      "Write one or more logos to a directory on disk. Use this when building a site and you need the files " +
      "in e.g. ./public/logos. Returns which slugs were written and which were not found.",
    inputSchema: {
      type: "object",
      properties: {
        slugs: { type: "array", items: { type: "string" }, description: "Slugs from search_logos" },
        out_dir: { type: "string", description: "Directory to write into, created if absent. Default '.'" },
        format: { type: "string", enum: ["svg", "jsx", "react", "vue"], description: "Default svg" },
        variant: { type: "string", enum: ["primary", "mono", "wordmark"], description: "Default primary" },
      },
      required: ["slugs"],
    },
  },
  {
    name: "list_categories",
    description: "List all logo categories with their ids and counts. Call this before using the category filter.",
    inputSchema: { type: "object", properties: {} },
  },
];

const text = (s) => ({ content: [{ type: "text", text: s }] });

async function callTool(name, args = {}) {
  switch (name) {
    case "search_logos": {
      const results = search(args.query ?? "", {
        category: args.category,
        essential: !!args.essential_only,
        limit: args.limit ?? 20,
      });
      if (!results.length) {
        return text(`No logos matched "${args.query}". Try a shorter query, or list_categories to browse.`);
      }
      const lines = results.map((l) => {
        const star = l.essential ? " [essential]" : "";
        return `${l.slug} — ${l.name}${star}  ${l.hex ?? ""}  (${l.categories.join(", ")})`;
      });
      return text(`${results.length} result(s):\n${lines.join("\n")}`);
    }

    case "get_logo": {
      const logo = bySlug(args.slug);
      if (!logo) return text(`No logo with slug "${args.slug}". Use search_logos to find the right slug.`);
      const file = fileFor(logo, args.variant ?? "primary");
      const svg = await fetchSvg(file);
      const body = toFormat(svg, args.format ?? "svg", logo);
      const meta = [
        `name: ${logo.name}`,
        logo.hex ? `brand colour: ${logo.hex}` : null,
        logo.website ? `website: ${logo.website}` : null,
        `variants available: ${logo.files.map((f) => (f.includes("--") ? f.split("--")[1].replace(".svg", "") : "primary")).join(", ")}`,
      ].filter(Boolean).join("\n");
      return text(`${meta}\n\n${body}`);
    }

    case "add_logos": {
      const slugs = args.slugs ?? [];
      const outDir = path.resolve(args.out_dir ?? ".");
      fs.mkdirSync(outDir, { recursive: true });
      const format = args.format ?? "svg";
      const written = [];
      const missing = [];
      for (const slug of slugs) {
        const logo = bySlug(slug);
        if (!logo) { missing.push(slug); continue; }
        const file = fileFor(logo, args.variant ?? "primary");
        const svg = await fetchSvg(file);
        const ext = format === "svg" ? "svg" : format === "vue" ? "vue" : "jsx";
        const name = `${slug}.${ext}`;
        fs.writeFileSync(path.join(outDir, name), toFormat(svg, format, logo));
        written.push(path.join(outDir, name));
      }
      const parts = [`Wrote ${written.length} file(s) to ${outDir}:`, ...written.map((w) => `  ${w}`)];
      if (missing.length) parts.push(`Not found: ${missing.join(", ")}`);
      return text(parts.join("\n"));
    }

    case "list_categories": {
      const cats = listCategories();
      const lines = cats.map((c) => `${c.id} — ${c.label} (${c.count})`);
      return text(`${cats.length} categories:\n${lines.join("\n")}`);
    }

    default:
      throw new Error(`unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

async function handle(req) {
  const { id, method, params } = req;

  // Notifications carry no id and must never be answered.
  if (id === undefined) return;

  try {
    switch (method) {
      case "initialize":
        return send({
          jsonrpc: "2.0", id,
          result: {
            protocolVersion: PROTOCOL_VERSION,
            capabilities: { tools: {} },
            serverInfo: { name: "brandvault", version: "1.0.0" },
          },
        });

      case "tools/list":
        return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });

      case "tools/call": {
        const result = await callTool(params?.name, params?.arguments);
        return send({ jsonrpc: "2.0", id, result });
      }

      case "ping":
        return send({ jsonrpc: "2.0", id, result: {} });

      default:
        return send({ jsonrpc: "2.0", id, error: { code: -32601, message: `method not found: ${method}` } });
    }
  } catch (e) {
    // Tool failures are reported as a result with isError, not a protocol
    // error — the agent should see the message and be able to recover.
    if (method === "tools/call") {
      return send({
        jsonrpc: "2.0", id,
        result: { content: [{ type: "text", text: `Error: ${e.message}` }], isError: true },
      });
    }
    send({ jsonrpc: "2.0", id, error: { code: -32603, message: e.message } });
  }
}

export async function serve() {
  process.stdin.setEncoding("utf8");
  let buffer = "";

  process.stdin.on("data", (chunk) => {
    buffer += chunk;
    let nl;
    while ((nl = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      let req;
      try {
        req = JSON.parse(line);
      } catch {
        process.stderr.write(`brandvault mcp: skipping malformed line\n`);
        continue;
      }
      handle(req);
    }
  });

  process.stdin.on("end", () => process.exit(0));
  process.stderr.write(`brandvault mcp: ready — ${index.count} logos\n`);

  // Hold the process open; stdin drives everything from here.
  await new Promise(() => {});
}
