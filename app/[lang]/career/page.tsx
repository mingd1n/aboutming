import HardwareCard from '@/components/HardwareCard';
import { langFromParam, t, type Lang } from '@/lib/i18n';
import { directions } from '@/data/directions';

export default async function CareerPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang: Lang = langFromParam(raw);

  return (
    <div className="max-w-5xl mx-auto px-5 md:px-8 pt-28 pb-20 space-y-10">
      <header className="space-y-2 border-b border-line pb-6">
        <span className="flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-muted">
          <span className="hw-led" aria-hidden />
          MY PURSUITS
        </span>
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-fg">
          {t(lang, 'career.title')}
        </h1>
      </header>

      <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
        {directions.map((d, i) => (
          <HardwareCard
            key={d.id}
            href={`/${lang}/career/${d.href}`}
            delayMs={i * 45}
            className="p-6 flex items-center justify-between gap-3 group"
          >
            <div className="space-y-1">
              <span className="text-[11px] font-mono text-muted">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h2 className="text-xl font-semibold text-fg group-hover:text-accent transition-colors">
                {d.title[lang]}
              </h2>
            </div>
            <span className="text-sm font-mono text-accent group-hover:translate-x-0.5 transition-transform">
              ↗
            </span>
          </HardwareCard>
        ))}
      </div>
    </div>
  );
}
