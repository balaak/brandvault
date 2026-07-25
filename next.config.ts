import type { NextConfig } from "next";

/**
 * GitHub Pages serves this repo at /<repo>, so the app needs a basePath in
 * production but not in local dev. It's driven by an env var rather than
 * NODE_ENV so `npm run build` still produces a root-relative build for
 * previewing, and `npm run build:pages` produces the Pages build.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  // GitHub Pages is a static host — there is no Next image optimiser there.
  images: { unoptimized: true },
  // Emit /logos/index.html rather than /logos.html so Pages resolves it.
  trailingSlash: true,
};

export default nextConfig;
