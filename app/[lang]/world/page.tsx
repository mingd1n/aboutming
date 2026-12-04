import WorldContent from '@/components/WorldContent';
import { langFromParam, t } from '@/lib/i18n';

export default async function WorldPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = langFromParam(raw);

  return (
    <div className="max-w-5xl mx-auto px-5 md:px-8 pt-28 pb-20 space-y-10">
      <header className="space-y-2 border-b border-line pb-6">
        <span className="flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-muted">
          <span className="hw-led" aria-hidden />
          MY INTERESTS
        </span>
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-fg">
          {t(lang, 'world.title')}
        </h1>
      </header>
      <WorldContent lang={lang} />
    </div>
  );
}
