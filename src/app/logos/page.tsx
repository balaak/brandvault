import type { Metadata } from "next";
import index from "@/data/logos.json";
import type { LogoIndex } from "@/lib/types";
import { Browser } from "@/components/Browser";
import { Header } from "@/components/SiteChrome";

const data = index as unknown as LogoIndex;

export const metadata: Metadata = {
  title: "Library",
  description: `Search ${data.count.toLocaleString()} brand logos by name or category. Select many at once and export the set as a ZIP.`,
};

export default function LogosPage() {
  return (
    <>
      <Header />
      <main id="main">
        <Browser index={data} />
      </main>
    </>
  );
}
