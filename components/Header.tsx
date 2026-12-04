'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { t, type Lang } from '@/lib/i18n';
import ThemeToggle from './ThemeToggle';

export default function Header({ lang }: { lang: Lang }) {
  const pathname = usePathname() || `/${lang}`;
  const other: Lang = lang === 'zh' ? 'en' : 'zh';
  const switchLabel = lang === 'zh' ? 'EN' : '中';

  const switched = (() => {
    const parts = pathname.split('/');
    if (parts[1] === 'zh' || parts[1] === 'en') {
      parts[1] = other;
      return parts.join('/') || `/${other}`;
    }
    return `/${other}`;
  })();

  const isCareer = pathname.startsWith(`/${lang}/career`);
  const isWorld = pathname.startsWith(`/${lang}/world`);

  return (
    <header
      className="fixed top-0 inset-x-0 z-40 border-b border-line backdrop-blur-md"
      style={{ backgroundColor: 'var(--header-bg)' }}
    >
      <div className="w-full px-5 md:px-8 h-14 flex items-center justify-between gap-4">
        <a href={`/${lang}`} className="flex items-center gap-2.5 group">
          <span className="hw-led" aria-hidden />
          <span className="text-sm font-semibold tracking-[0.22em] text-fg group-hover:text-accent transition-colors">
            MING
          </span>
        </a>

        <nav className="flex items-center gap-2 sm:gap-3 text-xs">
          <Link
            href={`/${lang}/career`}
            className={`px-2 py-1 transition-colors ${
              isCareer ? 'text-accent font-medium' : 'text-muted hover:text-fg'
            }`}
          >
            {t(lang, 'nav.build')}
          </Link>
          <Link
            href={`/${lang}/world`}
            className={`px-2 py-1 transition-colors ${
              isWorld ? 'text-accent font-medium' : 'text-muted hover:text-fg'
            }`}
          >
            {t(lang, 'nav.world')}
          </Link>
          <Link
            href={switched}
            className="hw-btn h-8 px-2.5 text-xs font-mono"
            aria-label={other === 'en' ? 'Switch to English' : '切换到中文'}
            hrefLang={other}
          >
            {switchLabel}
          </Link>
          <ThemeToggle lang={lang} />
        </nav>
      </div>
    </header>
  );
}
