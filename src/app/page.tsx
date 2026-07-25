import index from "@/data/logos.json";
import type { LogoIndex } from "@/lib/types";
import { Hero } from "@/components/Hero";
import { Bento } from "@/components/Bento";
import { Footer, Header } from "@/components/SiteChrome";

const data = index as unknown as LogoIndex;

/** Recognisable marks for the hero rail — picked by hand, colour variants only. */
const MARQUEE_SLUGS = [
  "anthropic", "claude", "openai", "github", "figma", "vercel", "stripe", "notion",
  "airbnb", "spotify", "slack", "linear", "supabase", "cloudflare", "nike", "netflix",
  "tailwind-css", "react", "nextjs", "python", "docker", "postgresql", "adobe", "discord",
];

const DEMO_SLUGS = ["figma", "notion", "slack", "linear", "vercel", "stripe"];

function pick(slugs: string[]) {
  return slugs
    .map((s) => data.logos.find((l) => l.slug === s))
    .filter((l): l is NonNullable<typeof l> => Boolean(l))
    .map((l) => ({ slug: l.slug, file: l.variants[0].file, name: l.name }));
}

export default function HomePage() {
  // Hand-picked marks may drift if an upstream source drops one, so top up from
  // the index rather than rendering a short rail.
  const marquee = pick(MARQUEE_SLUGS);
  const filler = data.logos
    .filter((l) => l.hex && !MARQUEE_SLUGS.includes(l.slug))
    .slice(0, Math.max(0, 24 - marquee.length))
    .map((l) => ({ slug: l.slug, file: l.variants[0].file, name: l.name }));

  const demo = pick(DEMO_SLUGS);
  const demoFilled = [
    ...demo,
    ...data.logos.slice(0, 6 - demo.length).map((l) => ({ slug: l.slug, file: l.variants[0].file, name: l.name })),
  ].slice(0, 6);

  const topCategories = [...data.categories]
    .sort((a, b) => b.count - a.count)
    .map((c) => c.label);

  return (
    <>
      <Header />
      <main id="main">
        <Hero count={data.count} marquee={[...marquee, ...filler]} />
        <Bento
          count={data.count}
          categoryCount={data.categories.length}
          demoMarks={demoFilled}
          categoryLabels={topCategories}
        />
      </main>
      <Footer count={data.count} />
    </>
  );
}
