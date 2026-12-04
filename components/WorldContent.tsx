import HardwareCard from './HardwareCard';
import { worldItems } from '@/data/world';
import { notePath } from '@/lib/content';
import { t, type Lang } from '@/lib/i18n';

const CITY_SHOTS = ['night-01', 'day-01', 'day-02', 'night-02', 'night-03'] as const;

export default function WorldContent({ lang }: { lang: Lang }) {
  return (
    <div className="space-y-10">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {worldItems.map((item, i) => (
          <HardwareCard
            key={item.id}
            href={notePath(lang, item.slug)}
            delayMs={i * 45}
            className="px-4 py-4 flex items-center justify-between group"
          >
            <span className="text-base font-medium text-fg group-hover:text-accent transition-colors">
              {item.title[lang]}
            </span>
            <span className="text-xs font-mono text-accent">↗</span>
          </HardwareCard>
        ))}
        <HardwareCard
          href="#photography"
          delayMs={135}
          className="px-4 py-4 flex items-center justify-between group"
        >
          <span className="text-base font-medium text-fg group-hover:text-accent transition-colors">
            {t(lang, 'world.photo')}
          </span>
          <span className="text-xs font-mono text-accent">↓</span>
        </HardwareCard>
      </div>

      <section id="photography" className="space-y-4 scroll-mt-24">
        <div className="dir-section-head">
          <span className="dir-section-label">{t(lang, 'world.photo')}</span>
          <span className="dir-section-line" aria-hidden />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {CITY_SHOTS.map((shot) => (
            <div
              key={shot}
              id={`photography-${shot}`}
              className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-line scroll-mt-24"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/media/city/${shot}.jpg`}
                alt={shot}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
