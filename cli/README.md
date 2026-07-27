# brandvault

**4,772 brand logos in clean SVG — for humans and AI agents.**
No signup, no API key, no rate limit. CLI + MCP server.

```bash
npx brandvault search figma
```

---

## For AI agents (MCP)

The reason this exists. One line, and your agent can pull logos mid-build:

```bash
claude mcp add brandvault -- npx -y brandvault mcp
```

<details>
<summary>Cursor / other MCP clients</summary>

```json
{
  "mcpServers": {
    "brandvault": { "command": "npx", "args": ["-y", "brandvault", "mcp"] }
  }
}
```
</details>

Four tools:

| Tool | What it does |
|---|---|
| `search_logos` | Find logos by name, alias or tag. `essential_only` returns the widely-recognised ones. |
| `get_logo` | Fetch markup as `svg`, `react`, `jsx`, `vue` or `data-uri`, plus the brand's hex. |
| `add_logos` | Write logos straight to a directory — e.g. `./public/logos`. |
| `list_categories` | The 34 categories with counts. |

The `essential_only` flag matters. The AI category holds 377 brands but only about
20 that anyone recognises; without it an agent building a logo wall gets noise.

## For humans (CLI)

```bash
brandvault search stripe                       # find it
brandvault search ai --essential --limit 10    # the ones people know
brandvault get claude --format react > Claude.jsx
brandvault add stripe visa mastercard --out ./public/logos
brandvault list --category design --essential
brandvault categories
```

Add `--json` to any command for machine-readable output.

| Flag | |
|---|---|
| `--category <id>` | restrict to a category |
| `--essential` | only curated, widely-recognised brands |
| `--format` | `svg` · `jsx` · `react` · `vue` · `data-uri` |
| `--variant` | `primary` · `mono` · `wordmark` |
| `--out <dir>` | output directory for `add` |
| `--limit <n>` | max results |

## Programmatic

```js
import { search, bySlug, fetchSvg, fileFor, toFormat } from "brandvault";

const [figma] = search("figma", { limit: 1 });
const svg = await fetchSvg(fileFor(figma, "primary"));
const jsx = toFormat(svg, "react", figma);
```

## How it works

The package ships a ~700 KB index and fetches SVG bytes from jsDelivr on
demand. Two consequences worth knowing: install stays small, and a brand
removed upstream stops resolving rather than living on in every installed copy.

Zero runtime dependencies. `npx brandvault` starts immediately — the MCP server
speaks JSON-RPC over stdio directly rather than pulling in an SDK.

## Where the logos come from

Five open collections, all CC0 or MIT, merged and deduplicated:
[Simple Icons](https://github.com/simple-icons/simple-icons) ·
[gilbarbara/logos](https://github.com/gilbarbara/logos) ·
[SVGL](https://github.com/pheralb/svgl) ·
[Devicon](https://github.com/devicons/devicon) ·
[Lobe Icons](https://github.com/lobehub/lobe-icons)

Every mark has been through a visual audit and a rasterised blank-render check.

## Legal

All product names, logos and brands are the property of their respective
owners, and appear here for identification purposes only. Inclusion does not
imply affiliation or endorsement.

The open licences above cover copyright in the artwork. They do not, and
cannot, grant trademark rights. Check a brand's own usage guidelines before
using its mark — `get_logo` returns the URL where one is published.

Takedown requests: **hello@91pixels.com** — no justification needed.

MIT (the tooling). Logo artwork remains under its upstream terms.
