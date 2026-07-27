/**
 * Smoke test. No framework — `node test/smoke.mjs`, exit code is the result.
 * Covers the paths a broken publish would silently break: the index loading,
 * alias/tag search, format conversion, CDN reachability, and the MCP handshake.
 */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { index, search, bySlug, fileFor, fetchSvg, toFormat, listCategories } from "../src/core.mjs";

let failed = 0;
const ok = (name, cond, detail = "") => {
  if (cond) console.log(`  ✓ ${name}`);
  else { console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`); failed++; }
};

console.log("index");
ok("loads", index.count > 4000, `count=${index.count}`);
ok("has categories", listCategories().length > 20);
ok("has essentials", index.logos.filter((l) => l.e).length > 100);

console.log("\nsearch");
ok("exact name", search("figma")[0]?.slug === "figma");
ok("alias: gcp → Google Cloud", search("gcp")[0]?.slug === "google-cloud", search("gcp")[0]?.slug);
ok("alias: twitter → X", search("twitter").some((l) => l.slug === "x"));
ok("tag: containers → docker", search("containers").some((l) => l.slug === "docker"));
ok("typo: figam → figma", search("figam").some((l) => l.slug === "figma"));
ok("essential filter", search("", { category: "ai", essential: true, limit: 5 }).every((l) => l.essential));
ok("essentials ranked first", search("", { category: "ai", essential: true, limit: 1 })[0]?.slug === "claude");
ok("no match returns empty", search("zzzqqqxxnotathing").length === 0);

console.log("\nlookup");
const claude = bySlug("claude");
ok("bySlug", claude?.name === "Claude");
ok("unknown slug is null", bySlug("nope-not-real") === null);
ok("fileFor primary", !!fileFor(claude, "primary"));

console.log("\nfetch + format (network)");
try {
  const svg = await fetchSvg(fileFor(claude, "primary"));
  ok("CDN fetch", svg.includes("<svg"));
  ok("no script tags", !/<script/i.test(svg));
  const react = toFormat(svg, "react", claude);
  ok("react component", react.includes("export function") && react.includes("{...props}"));
  ok("react camelCases attrs", !/\s[a-z]+-[a-z]+=/.test(react.replace(/data-[a-z-]+=/g, "")));
  const uri = toFormat(svg, "data-uri", claude);
  ok("data-uri", uri.startsWith("data:image/svg+xml;base64,"));
} catch (e) {
  ok("CDN fetch", false, e.message);
}

console.log("\nmcp handshake");
await new Promise((resolve) => {
  // fileURLToPath, not URL.pathname — the latter percent-encodes spaces in the
  // path and spawn then fails to find the script.
  const bin = fileURLToPath(new URL("../bin/brandvault.mjs", import.meta.url));
  const p = spawn("node", [bin, "mcp"], { stdio: ["pipe", "pipe", "pipe"] });
  const seen = [];
  p.stdout.on("data", (d) =>
    d.toString().split("\n").filter(Boolean).forEach((l) => {
      try { seen.push(JSON.parse(l)); } catch { /* partial line */ }
    }),
  );
  p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }) + "\n");
  p.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }) + "\n");
  p.stdin.write(
    JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "search_logos", arguments: { query: "figma" } } }) + "\n",
  );

  setTimeout(() => {
    p.kill();
    ok("initialize", seen.find((r) => r.id === 1)?.result?.serverInfo?.name === "brandvault");
    ok("tools/list returns 4", seen.find((r) => r.id === 2)?.result?.tools?.length === 4);
    ok("tools/call works", /figma/i.test(seen.find((r) => r.id === 3)?.result?.content?.[0]?.text ?? ""));
    ok("notification ignored", !seen.some((r) => r.id === undefined));
    resolve();
  }, 4000);
});

console.log(failed ? `\n${failed} FAILED` : "\nall passed");
process.exit(failed ? 1 : 0);
