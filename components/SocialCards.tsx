import HardwareCard from './HardwareCard';
import { t, type Lang } from '@/lib/i18n';
import { site, type SocialItem } from '@/data/site';

function BrandIcon({ id }: { id: string }) {
  const cls = 'h-4 w-4 shrink-0 text-accent';
  switch (id) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cls} aria-hidden>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.1" cy="6.9" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cls} aria-hidden>
          <path d="M10.2 18.6a3.6 3.6 0 1 1-3.6-3.6" />
          <path d="M10.4 18.6V5.6" />
          <path d="M10.4 5.6c0 2 1.6 3.6 3.6 4" />
          <path d="M14 6.6a4.6 4.6 0 0 1 4.6 4.6" />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cls} aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M9 19c-2 0-2-1.5-1-2M9 19v-3c0-1 .2-1.4-.4-2M15 19c2 0 2-1.5 1-2M15 19v-3c0-1-.2-1.4.4-2" />
          <path d="M12 13.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cls} aria-hidden>
          <path d="M4 3.5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6.5L9 19v-3.5H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" />
        </svg>
      );
  }
}

export default function SocialCards({
  lang,
  include,
}: {
  lang: Lang;
  include?: string[];
}) {
  const items: SocialItem[] = site.social.filter((s) => !include || include.includes(s.id));

  const body = (s: SocialItem) => (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-semibold text-fg">
          <BrandIcon id={s.id} />
          {s.label}
        </span>
        {s.href ? <span className="text-xs font-mono text-accent">{t(lang, 'social.open')} ↗</span> : null}
      </div>
      <span className="text-xs text-muted">{s.note[lang]}</span>
      {s.qr ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={s.qr}
          alt={s.label}
          className="w-28 h-28 object-contain rounded-lg border border-line bg-white p-1"
        />
      ) : null}
    </div>
  );

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((s) =>
        s.href ? (
          <HardwareCard key={s.id} href={s.href} external className="p-4 block">
            {body(s)}
          </HardwareCard>
        ) : (
          <HardwareCard key={s.id} interactive={false} className="p-4">
            {body(s)}
          </HardwareCard>
        ),
      )}
    </div>
  );
}
