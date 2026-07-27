# CLAUDE.md — BrandVault

## 1. What This Is

A searchable directory of 4,772 open-licensed brand logos, plus an npm package
(`brandvault`) that exposes the same library to AI agents over MCP. Free, no
signup, no API key. Aimed at designers, developers and — via MCP — coding
agents that need a logo mid-build.

## 2. Live URLs

| | |
|---|---|
| Site | https://balaak.github.io/brandvault/ |
| Repo | https://github.com/balaak/brandvault (public) |
| npm | https://www.npmjs.com/package/brandvault |
| Board | https://github.com/users/balaak/projects/4 |

## 3. Stack

Next.js 16 (App Router, static export) · Tailwind v4 · Fuse.js (search) ·
JSZip (client-side export) · motion (interaction only) · GitHub Pages.
CLI/MCP: plain Node, **zero runtime dependencies**.

## 4. Source Code Location

`/Users/balak/AI Native/brandvault/` · branch `main`

This folder is its own room. It sits beside Beat / Mil-Spec / 91pixels-leadgen
inside the `AI Native` container, has its own git repo and remote, and does not
need moving. Sessions started here are scoped to BrandVault only.

## 5. Deploy Command

**None — it auto-deploys.** Push to `main` and `.github/workflows/deploy.yml`
builds and publishes to Pages. This is the exception to the Cloudflare lesson:
here, pushing to GitHub really does update the live site.

To build the Pages bundle locally:
```bash
npm run build:pages
```

## 6. Local Preview

```bash
npm run dev          # http://localhost:3000
```
Or via the `brandvault` launch config → http://localhost:3400

## 7. Backend

None. Fully static. Search, ZIP export and PNG conversion all run in the
browser; nothing is uploaded and there is no analytics or tracking.

The CLI fetches SVG bytes from jsDelivr
(`cdn.jsdelivr.net/gh/balaak/brandvault@main/public/logos/`) with GitHub Pages
as fallback.

## 8. Backlog — GitHub, not ClickUp

Board: https://github.com/users/balaak/projects/4
Labels: `backlog` `logo-defect` `sourcing` `data-quality` `upstream-sync` `enhancement`

**Log every finding as an Issue and add it to the board.** ClickUp is not used
for this project.

## 9. Brand

Pure white `oklch(1 0 0)`, near-black ink `oklch(0.18 0 0)`, honey accent
`oklch(0.72 0.17 65)` used only for selection/focus/active filter — under 10%
of any screen. The logos supply all the colour; the chrome must not compete.

Type: system stack (`-apple-system`) = genuine SF Pro on Apple devices, 0 KB,
0 licensing exposure. 4pt base / 8pt rhythm. Content 960px inside 1280px.

Voice: precise, quiet, fast. No exclamation marks, no growth-hack copy.

## 10. Boss

Bala Kumaran · hello@91pixels.com · IST · punchy, no fluff, blueprint before
build, explicit approval before any deploy or push.

## 11. Claude's Rules (this project)

1. **Never re-audit all 4,772 logos.** That pass cost ~700k tokens. Audit only
   what changed — the watcher tells you what's new.
2. **Mechanical checks belong in Actions, not in tokens.** Ink sweep, blank
   detection, duplicate hashing, schema validation: all free in CI.
3. **Entrance animations animate transform only, never opacity.** rAF is
   throttled to zero in a hidden tab; an opacity reveal strands content
   invisible for crawlers and background tabs. A CSS keyframe with `fill: both`
   is *not* a safe fallback — it pins the `from` state.
4. **Measure rendered pixels, never infer appearance from markup.** A fill-
   attribute heuristic flagged all 60+ AWS marks as invisible; they are white
   glyphs on a gradient at 95% ink.
5. **Never consume a background agent's file before its completion
   notification.** A partial file is still a valid file and passes validation.
6. **Test the published artifact, not the local build**, and assert on
   ordering, not just presence.
7. Only CC0/MIT sources. No scraping brand sites — it breaks the "no
   attribution required" guarantee on `/legal`.

## 12. Pending / Bala's Action Items

- Nothing blocking. npm auth is configured (granular token in `~/.npmrc`).

## 13. Routine Commands

```bash
./scripts/fetch-sources.sh          # clone/refresh the 5 upstream repos (~380 MB, gitignored)
npm run data                        # merge + sanitise → public/logos + src/data/logos.json
node scripts/watch-upstream.mjs     # what's new upstream? (5 HTTP calls, no clone)
node scripts/build-cli-data.mjs     # rebuild the CLI's bundled index
node scripts/build-audit-sheets.mjs # 48 contact sheets for visual review — EXPENSIVE, rarely
node scripts/merge-audit.mjs        # fold reviewed audit output back into the pipeline
cd cli && npm test                  # 21 smoke tests incl. live CDN + MCP handshake
```

**Publishing the CLI:** bump `cli/package.json`, `npm test`, then
`npm publish --access public`. npm account `balabk`. Publishing needs a
**granular access token with "Bypass 2FA" enabled** — the account has no 2FA,
so `--otp` will not work.

## 14. Automation

- `.github/workflows/deploy.yml` — builds and publishes on push to `main`.
- `.github/workflows/watch-upstream.yml` — 08:00 / 14:00 / 20:00 IST. Checks
  the five sources for new brands and re-checks the wanted list. Opens a single
  `upstream-sync` Issue when there's something, updates it in place, and closes
  it automatically when upstream is back in sync. Costs no tokens.
