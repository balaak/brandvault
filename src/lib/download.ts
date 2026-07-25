import type { Logo } from "./types";
import { logoUrl } from "./utils";

/**
 * Client-side ZIP export. No server, no job queue, no egress.
 *
 * Every archive carries a manifest.json and a LICENCE.txt. The manifest is what
 * makes this a tool rather than a download button — it can be wired straight
 * into a build step. The licence file is not optional: we are redistributing
 * trademarks, so the attribution and the notice travel with the artifact.
 */

export const MAX_ZIP_ITEMS = 100;

const LICENCE_HEADER = `BrandVault export
==================================================================

These logos are the trademarks of their respective owners. They are
provided here for identification and reference purposes only. Inclusion
does not imply any affiliation with, or endorsement by, the trademark
owner.

Before using a mark, check that brand's own usage guidelines. Where a
brand publishes them, the URL is included in manifest.json.

The vector artwork is redistributed from open-licensed collections:

  Simple Icons      CC0-1.0     https://github.com/simple-icons/simple-icons
  gilbarbara/logos  CC0-1.0     https://github.com/gilbarbara/logos
  SVGL              MIT         https://github.com/pheralb/svgl
  Devicon           MIT         https://github.com/devicons/devicon
  Lobe Icons        MIT         https://github.com/lobehub/lobe-icons

Those licences cover copyright in the drawing. They do not, and cannot,
grant trademark rights.

Takedown requests: hello@91pixels.com

==================================================================
Files in this archive
`;

export type ExportOptions = {
  variant: "primary" | "mono" | "wordmark";
  includeManifest: boolean;
};

/** Pick the requested variant, falling back to the primary mark. */
function fileFor(logo: Logo, variant: ExportOptions["variant"]) {
  return (logo.variants.find((v) => v.id === variant) ?? logo.variants[0])?.file;
}

export async function buildZip(
  logos: Logo[],
  opts: ExportOptions,
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const svgDir = zip.folder("svg")!;

  const manifest: Record<string, unknown>[] = [];
  const lines: string[] = [];
  let done = 0;

  for (const logo of logos) {
    const file = fileFor(logo, opts.variant);
    if (!file) continue;

    try {
      const res = await fetch(logoUrl(file));
      if (!res.ok) throw new Error(`${res.status}`);
      const svg = await res.text();
      svgDir.file(`${logo.slug}.svg`, svg);

      manifest.push({
        name: logo.name,
        slug: logo.slug,
        file: `svg/${logo.slug}.svg`,
        hex: logo.hex ? `#${logo.hex}` : null,
        website: logo.website,
        brandGuidelines: logo.guidelines,
        categories: logo.categories,
        source: logo.variants.find((v) => v.file === file)?.source ?? null,
      });
      lines.push(`  svg/${logo.slug}.svg  —  ${logo.name}`);
    } catch {
      // A single unreachable file must not sink the whole archive.
      lines.push(`  (skipped) ${logo.name} — asset unavailable`);
    }

    done++;
    onProgress?.(done, logos.length);
  }

  if (opts.includeManifest) {
    zip.file(
      "manifest.json",
      JSON.stringify(
        { generator: "BrandVault", exported: new Date().toISOString(), count: manifest.length, logos: manifest },
        null,
        2,
      ),
    );
  }
  zip.file("LICENCE.txt", LICENCE_HEADER + lines.join("\n") + "\n");

  return zip.generateAsync({ type: "blob", compression: "DEFLATE" });
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke on the next tick — revoking synchronously cancels the download in Safari.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copySvg(file: string) {
  const res = await fetch(logoUrl(file));
  const svg = await res.text();
  await navigator.clipboard.writeText(svg);
  return svg;
}

/** Convert an SVG to a PNG at the requested pixel width, entirely in-browser. */
export async function svgToPng(file: string, width = 512): Promise<Blob> {
  const res = await fetch(logoUrl(file));
  const svg = await res.text();
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("SVG failed to decode"));
      img.src = url;
    });

    const ratio = img.height && img.width ? img.height / img.width : 1;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = Math.round(width * ratio);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas encode failed"))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
