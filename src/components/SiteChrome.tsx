import Link from "next/link";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`group flex items-center gap-2 ${className}`}>
      <span
        aria-hidden
        className="grid h-7 w-7 place-items-center rounded-lg bg-ink font-semibold text-[13px] text-white"
      >
        B
      </span>
      <span className="text-[15px] font-semibold tracking-[-0.02em] text-ink">
        BrandVault
      </span>
    </Link>
  );
}

export function Header() {
  return (
    <header className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-4 py-5 sm:px-6">
      <Wordmark />
      <nav className="flex items-center gap-1 text-[14px]">
        <Link
          href="/logos"
          className="rounded-lg px-3 py-1.5 font-medium text-ink-soft transition-colors hover:bg-surface hover:text-ink"
        >
          Library
        </Link>
        <Link
          href="/legal"
          className="rounded-lg px-3 py-1.5 font-medium text-ink-soft transition-colors hover:bg-surface hover:text-ink"
        >
          Legal
        </Link>
      </nav>
    </header>
  );
}

export function Footer({ count }: { count: number }) {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto w-full max-w-[1280px] px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-[52ch]">
            <Wordmark />
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              {count.toLocaleString()} brand logos from open-licensed collections. All
              product names, logos and brands are the property of their respective
              owners, and are shown here for identification purposes only. Inclusion
              does not imply affiliation or endorsement.
            </p>
          </div>
          <div className="flex gap-8 text-[13px]">
            <div className="flex flex-col gap-2">
              <p className="font-medium text-ink">Sources</p>
              {[
                ["Simple Icons", "https://github.com/simple-icons/simple-icons"],
                ["SVGL", "https://github.com/pheralb/svgl"],
                ["Devicon", "https://github.com/devicons/devicon"],
                ["Lobe Icons", "https://github.com/lobehub/lobe-icons"],
              ].map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted transition-colors hover:text-ink"
                >
                  {label}
                </a>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <p className="font-medium text-ink">Site</p>
              <Link href="/logos" className="text-muted transition-colors hover:text-ink">
                Library
              </Link>
              <Link href="/legal" className="text-muted transition-colors hover:text-ink">
                Legal &amp; licences
              </Link>
              <a
                href="mailto:hello@91pixels.com"
                className="text-muted transition-colors hover:text-ink"
              >
                Takedown request
              </a>
            </div>
          </div>
        </div>
        <p className="mt-8 text-[12px] text-faint">
          Built by 91pixels. Logo artwork under CC0 and MIT; trademarks remain with
          their owners.
        </p>
      </div>
    </footer>
  );
}
