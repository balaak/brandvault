import type { Metadata } from "next";
import index from "@/data/logos.json";
import type { LogoIndex } from "@/lib/types";
import { Footer, Header } from "@/components/SiteChrome";

const data = index as unknown as LogoIndex;

export const metadata: Metadata = {
  title: "Legal & licences",
  description:
    "Trademark notice, source licences and takedown process for the BrandVault logo directory.",
};

const SOURCES = [
  {
    name: "Simple Icons",
    licence: "CC0-1.0",
    url: "https://github.com/simple-icons/simple-icons",
    note: "Monochrome marks, brand hex values and brand-guideline links.",
  },
  {
    name: "gilbarbara/logos",
    licence: "CC0-1.0",
    url: "https://github.com/gilbarbara/logos",
    note: "Full-colour marks and lockups.",
  },
  {
    name: "SVGL",
    licence: "MIT",
    url: "https://github.com/pheralb/svgl",
    note: "Light/dark variants, wordmarks and the seed category taxonomy.",
  },
  {
    name: "Devicon",
    licence: "MIT",
    url: "https://github.com/devicons/devicon",
    note: "Developer-tool marks with plain, line and wordmark variants.",
  },
  {
    name: "Lobe Icons",
    licence: "MIT",
    url: "https://github.com/lobehub/lobe-icons",
    note: "AI and LLM brands, including several found in no other collection.",
  },
];

export default function LegalPage() {
  return (
    <>
      <Header />
      <main id="main" className="mx-auto w-full max-w-[720px] px-4 py-16 sm:px-6">
        <h1 className="text-h1 font-semibold tracking-[-0.03em]">
          Legal &amp; licences
        </h1>
        <p className="mt-4 text-lead leading-relaxed text-muted">
          The short version: the artwork is openly licensed, the trademarks are not
          ours, and we will remove any mark on request.
        </p>

        <section className="mt-12">
          <h2 className="text-h4 font-semibold tracking-[-0.02em]">
            Trademarks
          </h2>
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink-soft">
            <p>
              All product names, company names, logos and brands displayed on this site
              are the property of their respective owners. They are used here for
              identification and reference purposes only.
            </p>
            <p>
              Use of a name or logo does not imply any affiliation with, sponsorship by,
              or endorsement from the trademark owner.
            </p>
            <p>
              The open licences below cover copyright in the vector artwork. They do
              not, and cannot, grant trademark rights. Before using a mark, check that
              brand&rsquo;s own usage guidelines — where a brand publishes them, we link
              to them from the logo&rsquo;s detail panel.
            </p>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-h4 font-semibold tracking-[-0.02em]">
            Where the artwork comes from
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
            All {data.count.toLocaleString()} marks are redistributed from these five
            collections. Every one is CC0 or MIT, so no attribution is required of you —
            we credit them because it is the right thing to do.
          </p>
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {SOURCES.map((s) => (
              <li key={s.name} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:gap-4">
                <div className="flex min-w-[190px] items-baseline gap-2">
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[15px] font-medium text-ink hover:text-accent-ink hover:underline"
                  >
                    {s.name}
                  </a>
                  <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] text-muted">
                    {s.licence}
                  </span>
                </div>
                <p className="text-[14px] leading-relaxed text-muted">{s.note}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="text-h4 font-semibold tracking-[-0.02em]">
            Downloads
          </h2>
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink-soft">
            <p>
              Every ZIP export includes a <code className="font-mono text-[13px]">LICENCE.txt</code>{" "}
              carrying this notice and the source of each file, plus a{" "}
              <code className="font-mono text-[13px]">manifest.json</code> with the brand
              name, hex value, category and guideline URL for each mark.
            </p>
            <p>
              Exports are capped at 100 logos per archive. There is deliberately no
              &ldquo;download everything&rdquo; option: this is a reference tool, not a
              mirror of the trademark corpus.
            </p>
            <p>
              Everything runs in your browser. No file you select is uploaded anywhere,
              and there is no analytics or tracking on this site.
            </p>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-h4 font-semibold tracking-[-0.02em]">
            Takedown
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
            If you represent a brand and would like your mark removed, email{" "}
            <a
              href="mailto:hello@91pixels.com?subject=BrandVault%20takedown%20request"
              className="font-medium text-accent-ink hover:underline"
            >
              hello@91pixels.com
            </a>{" "}
            with the brand name. No justification needed — we will remove it and will
            not ask you to explain why.
          </p>
        </section>

        <p className="mt-12 border-t border-line pt-6 text-[13px] text-faint">
          Index generated {data.generatedAt}. This page is a plain-English summary, not
          legal advice.
        </p>
      </main>
      <Footer count={data.count} />
    </>
  );
}
