'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Lang } from '@/lib/i18n';
import { t } from '@/lib/i18n';
import { site } from '@/data/site';

export default function Footer({ lang }: { lang: Lang }) {
  const pathname = usePathname() || `/${lang}`;
  const isHome = pathname === `/${lang}` || pathname === `/${lang}/`;
  const github = site.social.find((s) => s.id === 'github');

  return (
    <footer className={`border-t border-line ${isHome ? 'lg:pr-[280px] xl:pr-[300px]' : ''}`}>
      <div className="w-full px-5 md:px-8 py-7 flex flex-wrap items-center justify-between gap-6">
        <Link href={`/${lang}`} className="flex items-center gap-2 text-xs font-semibold tracking-[0.22em] text-fg">
          <span className="hw-led" aria-hidden />
          MING
        </Link>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          {github?.href ? (
            <a
              href={github.href}
              target="_blank"
              rel="noreferrer"
              className="text-muted hover:text-accent transition-colors font-mono"
            >
              GitHub
            </a>
          ) : null}
          <a
            href={`mailto:${site.email}`}
            className="text-muted hover:text-accent transition-colors font-mono"
          >
            Email
          </a>
          <Link
            href={`/${lang}/contact`}
            className="hw-btn px-3.5 py-1.5 text-xs font-mono"
          >
            {t(lang, 'footer.contact')} →
          </Link>
        </div>
      </div>
    </footer>
  );
}
