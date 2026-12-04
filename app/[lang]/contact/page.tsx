import HardwareCard from '@/components/HardwareCard';
import SocialCards from '@/components/SocialCards';
import { langFromParam, t, type Lang } from '@/lib/i18n';
import { site } from '@/data/site';

export default async function ContactPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang: Lang = langFromParam(raw);

  return (
    <div className="max-w-4xl mx-auto px-5 md:px-8 pt-28 pb-20 space-y-10">
      <header className="space-y-2 border-b border-line pb-6">
        <span className="flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-muted">
          <span className="hw-led" aria-hidden />
          CONTACT
        </span>
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-fg">
          {t(lang, 'contact.title')}
        </h1>
      </header>

      <div className="grid gap-3">
        <HardwareCard
          href={`mailto:${site.email}`}
          external
          className="p-5 flex items-center justify-between gap-4"
        >
          <span className="text-xs font-mono tracking-[0.16em] text-muted">
            {t(lang, 'contact.email')}
          </span>
          <span className="text-sm font-medium text-fg">{site.email}</span>
        </HardwareCard>
        <HardwareCard interactive={false} className="p-5 flex items-center justify-between gap-4">
          <span className="text-xs font-mono tracking-[0.16em] text-muted">
            {t(lang, 'contact.wechat')}
          </span>
          <span className="text-sm font-medium text-fg">{site.wechat}</span>
        </HardwareCard>
        <HardwareCard interactive={false} className="p-5 flex items-center justify-between gap-4">
          <span className="text-xs font-mono tracking-[0.16em] text-muted">
            {t(lang, 'contact.location')}
          </span>
          <span className="text-sm font-medium text-fg">{site.location[lang]}</span>
        </HardwareCard>
      </div>

      <section className="space-y-4">
        <h2 className="text-xs font-mono tracking-[0.18em] text-muted">
          {t(lang, 'contact.social')}
        </h2>
        <SocialCards lang={lang} />
      </section>
    </div>
  );
}
