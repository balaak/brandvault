/**
 * Renders every logo into labelled contact sheets so they can be reviewed by
 * eye, 100 at a time.
 *
 * ImageMagick's built-in SVG renderer fails on real-world path data, so sharp
 * (librsvg) does the rasterising and ImageMagick only does the montage from
 * finished PNGs.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LOGOS = path.join(ROOT, "public", "logos");
const AUDIT = path.join(ROOT, "_audit");
const PNG = path.join(AUDIT, "png");
const SHEETS = path.join(AUDIT, "sheets");
const PER_SHEET = 100;
const TILE = 96;
const FONT = "/System/Library/Fonts/SFNS.ttf";

fs.mkdirSync(PNG, { recursive: true });
fs.mkdirSync(SHEETS, { recursive: true });

const index = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "data", "logos.json"), "utf8"));
const logos = index.logos;

/** Rasterise onto white — many marks are white-on-transparent and vanish otherwise. */
async function rasterise(logo) {
  const out = path.join(PNG, `${logo.slug}.png`);
  if (fs.existsSync(out)) return out;
  const src = path.join(LOGOS, logo.variants[0].file);
  try {
    await sharp(src, { density: 300 })
      .resize(TILE, TILE, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .flatten({ background: "#ffffff" })
      .png()
      .toFile(out);
    return out;
  } catch {
    return null;
  }
}

const failed = [];

async function main() {
  console.log(`Rasterising ${logos.length} logos…`);
  let done = 0;
  const CONCURRENCY = 16;
  for (let i = 0; i < logos.length; i += CONCURRENCY) {
    const batch = logos.slice(i, i + CONCURRENCY);
    const results = await Promise.all(batch.map(rasterise));
    results.forEach((r, j) => { if (!r) failed.push(batch[j].slug); });
    done += batch.length;
    if (done % 800 === 0) console.log(`  ${done}/${logos.length}`);
  }
  console.log(`✓ rasterised. ${failed.length} failed.`);
  if (failed.length) console.log("  failures:", failed.slice(0, 20).join(", "));

  const usable = logos.filter((l) => !failed.includes(l.slug));
  const sheetCount = Math.ceil(usable.length / PER_SHEET);
  console.log(`\nBuilding ${sheetCount} sheets of ${PER_SHEET}…`);

  const manifest = [];
  for (let s = 0; s < sheetCount; s++) {
    const slice = usable.slice(s * PER_SHEET, (s + 1) * PER_SHEET);
    const n = String(s + 1).padStart(2, "0");
    const outFile = path.join(SHEETS, `sheet-${n}.png`);

    const args = [];
    for (const l of slice) {
      args.push("-label", l.name, path.join(PNG, `${l.slug}.png`));
    }
    args.push(
      "-tile", "10x",
      "-geometry", `${TILE}x${TILE}+8+8`,
      "-background", "white",
      "-fill", "#111111",
      "-pointsize", "12",
      "-font", FONT,
      outFile,
    );
    execFileSync("magick", ["montage", ...args], { stdio: "pipe" });

    manifest.push({
      sheet: `sheet-${n}.png`,
      from: slice[0].name,
      to: slice[slice.length - 1].name,
      slugs: slice.map((l) => l.slug),
      names: slice.map((l) => l.name),
    });
    if ((s + 1) % 10 === 0) console.log(`  ${s + 1}/${sheetCount}`);
  }

  fs.writeFileSync(path.join(AUDIT, "sheet-manifest.json"), JSON.stringify(manifest, null, 1));
  console.log(`\n✓ ${sheetCount} sheets → _audit/sheets/`);
  console.log(`✓ manifest → _audit/sheet-manifest.json`);
}

main();
