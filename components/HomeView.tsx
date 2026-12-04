import Link from 'next/link';
import HardwareCard from './HardwareCard';
import MyMindStream from './MyMindStream';
import { directions } from '@/data/directions';
import { site } from '@/data/site';
import { worldItems } from '@/data/world';
import { mindEntries, notePath } from '@/lib/content';
import { t, type Lang } from '@/lib/i18n';

const CITY_SHOTS = ['night-01', 'day-01', 'day-02', 'night-02', 'night-03'] as const;

export default function HomeView({ lang }: { lang: Lang }) {
  const zh = lang === 'zh';
  const github = site.social.find((s) => s.id === 'github');

  return (
    <div className="w-full pt-20 pb-10 lg:pr-[280px] xl:pr-[300px]">
      {/* 紧凑主舞台：名片 + 我在做 + 我的兴趣 捏合在同一清爽视图内，不拉长纵向空间 */}
      <div className="max-w-5xl mx-auto px-5 md:px-8 space-y-4">
        {/* 1. 个人名片（全站仅此处写广州/深圳；无 Instagram、无简历卡） */}
        <HardwareCard
          interactive={false}
          delayMs={0}
          className="p-5 md:p-6 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4 md:gap-5">
            <div className="relative h-16 w-16 md:h-18 md:w-18 shrink-0 rounded-full overflow-hidden border-2 border-accent/60 shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/media/portrait/pfp.jpg"
                alt={zh ? '丁铭 · Ming' : 'Ming'}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-fg">
                {zh ? '丁铭 · Ming' : 'Ming'}
              </h1>
              <p className="text-xs md:text-sm text-muted">
                {zh ? '21 岁，广州 / 深圳' : '21 · Guangzhou / Shenzhen'}
              </p>
              <p className="text-xs font-medium tracking-[0.14em] text-accent">
                {site.tagline[lang]}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            {github?.href ? (
              <a
                href={github.href}
                target="_blank"
                rel="noreferrer"
                className="hw-btn px-3 py-1.5"
              >
                GitHub
              </a>
            ) : null}
            <Link href={`/${lang}/contact`} className="hw-btn px-3 py-1.5">
              {t(lang, 'nav.contact')} ↗
            </Link>
          </div>
        </HardwareCard>

        {/* 移动端/平板：我的想法折叠栏；桌面端：固定右侧通高细长气泡柱（点击扩展至 50vw） */}
        <MyMindStream entries={mindEntries} lang={lang} />

        {/* 2. 我在做 / My Pursuits（五方向平权） */}
        <HardwareCard interactive={false} delayMs={70} className="p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono tracking-[0.16em] text-muted uppercase">
              {t(lang, 'nav.build')}
            </h2>
            <Link
              href={`/${lang}/career`}
              className="text-xs font-mono text-muted hover:text-accent transition-colors"
            >
              ↗
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {directions.map((d, i) => (
              <HardwareCard
                key={d.id}
                href={`/${lang}/career/${d.href}`}
                delayMs={100 + i * 35}
                className="px-3.5 py-3.5 flex items-center justify-between gap-2 group"
              >
                <span className="text-sm font-medium text-fg group-hover:text-accent transition-colors truncate">
                  {d.title[lang]}
                </span>
                <span className="text-xs font-mono text-accent shrink-0 group-hover:translate-x-0.5 transition-transform">
                  ↗
                </span>
              </HardwareCard>
            ))}
          </div>
        </HardwareCard>

        {/* 3. 我的兴趣 / My Interests（旅行 · 音乐 · 电影 · 摄影 + 摄影网格） */}
        <HardwareCard interactive={false} delayMs={150} className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono tracking-[0.16em] text-muted uppercase">
              {t(lang, 'nav.world')}
            </h2>
            <Link
              href={`/${lang}/world`}
              className="text-xs font-mono text-muted hover:text-accent transition-colors"
            >
              {t(lang, 'world.more')} →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {worldItems.map((item, i) => (
              <HardwareCard
                key={item.id}
                href={notePath(lang, item.slug)}
                delayMs={180 + i * 35}
                className="px-3.5 py-3 flex items-center justify-between group"
              >
                <span className="text-sm font-medium text-fg group-hover:text-accent transition-colors">
                  {item.title[lang]}
                </span>
                <span className="text-xs font-mono text-muted group-hover:text-accent transition-colors">
                  ↗
                </span>
              </HardwareCard>
            ))}
            <HardwareCard
              href={`/${lang}/world#photography`}
              delayMs={285}
              className="px-3.5 py-3 flex items-center justify-between group"
            >
              <span className="text-sm font-medium text-fg group-hover:text-accent transition-colors">
                {t(lang, 'world.photo')}
              </span>
              <span className="text-xs font-mono text-muted group-hover:text-accent transition-colors">
                ↗
              </span>
            </HardwareCard>
          </div>

          <div id="photography" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {CITY_SHOTS.map((shot) => (
              <div
                key={shot}
                className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-line"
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
        </HardwareCard>
      </div>
    </div>
  );
}
