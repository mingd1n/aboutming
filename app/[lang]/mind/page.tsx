import HardwareCard from '@/components/HardwareCard';
import { mindTitle } from '@/data/mind-titles';
import { mindEntries } from '@/lib/content';
import { langFromParam, t, type Lang } from '@/lib/i18n';

export default async function MindPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang: Lang = langFromParam(raw);

  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 pt-28 pb-20 space-y-8">
      <header className="space-y-2 border-b border-line pb-6">
        <span className="flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-muted">
          <span className="hw-led" aria-hidden />
          MY MIND
        </span>
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-fg">
          {t(lang, 'mind.title')}
        </h1>
      </header>

      {mindEntries.length ? (
        <div className="space-y-4">
          {mindEntries.map((item, idx) => (
            <HardwareCard
              key={item.id}
              interactive={false}
              delayMs={idx * 40}
              className="p-5 space-y-2"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-base font-semibold text-fg">{mindTitle(item.title, lang)}</h2>
                {item.date ? (
                  <time className="text-xs font-mono text-accent shrink-0">{item.date}</time>
                ) : null}
              </div>
              {item.body ? (
                <p className="text-sm leading-relaxed text-muted whitespace-pre-line">
                  {item.body}
                </p>
              ) : null}
            </HardwareCard>
          ))}
        </div>
      ) : (
        <HardwareCard interactive={false} className="p-8 text-center text-sm text-muted">
          {t(lang, 'mind.empty')}
        </HardwareCard>
      )}
    </div>
  );
}
