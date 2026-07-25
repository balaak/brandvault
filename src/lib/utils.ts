import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * GitHub Pages serves the app under /<repo>, so raw <img src="/logos/x.svg">
 * would 404 there. next/link and next/image apply basePath automatically;
 * plain asset URLs do not, so they go through this.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const asset = (p: string) => `${BASE_PATH}${p}`;

export const logoUrl = (file: string) => asset(`/logos/${file}`);

/** Readable byte size for the download popover. */
export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
