'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { MindEntry } from '@/lib/content';
import { t, type Lang } from '@/lib/i18n';

type BubbleInstance = {
  entry: MindEntry;
  y: number;
  widthPct: number;
  leftPct: number;
  speedFactor: number;
  swayPhase: number;
  swayAmp: number;
};

/**
 * 我的想法 / My Mind：
 * - 严格按真实条目数渲染气泡（有几条显示几条，绝不重复翻倍）。
 * - 桌面端（lg+）默认占据整个屏幕右侧细长栏目，气泡舒缓随机上浮、悬停定格。
 * - 点击「我的想法」或任意气泡：右侧面板平滑扩大至占据屏幕右半边（50vw），
 *   所有气泡立即定格并按时间顺序排列展开阅读；点击左侧遮罩、收起按钮或按 ESC 收回。
 * - 移动端/平板（< lg）：紧凑折叠面板。
 */
export default function MyMindStream({
  entries,
  lang,
}: {
  entries: MindEntry[];
  lang: Lang;
}) {
  const [expanded, setExpanded] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [reduced, setReduced] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const bubbleElsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const stateRef = useRef<BubbleInstance[]>([]);

  // 展开定格时按时间顺序排列（有日期则最新在前，否则按记录先后倒序）
  const orderedEntries = useMemo(() => {
    return [...entries].sort((a, b) => {
      if (a.date && b.date) return b.date.localeCompare(a.date);
      if (a.date) return -1;
      if (b.date) return 1;
      return 0;
    });
  }, [entries]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpanded(false);
        setActiveId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  // 严格 1 对 1：有几条真实想法就只渲染几个气泡，绝不重复制造多余气泡
  useEffect(() => {
    if (!entries.length || reduced || expanded) return;
    const vh = viewportRef.current?.clientHeight || 640;
    const count = entries.length;
    const spacing = Math.max(140, vh / Math.max(count, 1));
    const slots: BubbleInstance[] = [];

    for (let i = 0; i < count; i++) {
      const widthPct = 72 + Math.floor(Math.random() * 18);
      slots.push({
        entry: entries[i],
        y: Math.min(vh - 70, spacing * i + 48 + Math.random() * 40),
        widthPct,
        leftPct: Math.floor(Math.random() * (100 - widthPct + 1)),
        speedFactor: 0.8 + Math.random() * 0.42,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 2.5 + Math.random() * 3.5,
      });
    }
    stateRef.current = slots;

    stateRef.current.forEach((b, i) => {
      const el = bubbleElsRef.current[i];
      if (el) {
        el.style.width = `${b.widthPct}%`;
        el.style.left = `${b.leftPct}%`;
        el.style.transform = `translate3d(0px, ${b.y.toFixed(1)}px, 0)`;
      }
    });

    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const vpHeight = viewportRef.current?.clientHeight || 640;

      if (!paused && !hovered && !document.hidden) {
        const list = stateRef.current;
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          b.y -= 24 * b.speedFactor * dt;
          b.swayPhase += dt * 0.85;
          const dx = Math.sin(b.swayPhase) * b.swayAmp;

          if (b.y < -95) {
            const lowest = Math.max(vpHeight + 18, ...list.map((o) => o.y + 115));
            b.y = lowest + 18 + Math.random() * 48;
            b.speedFactor = 0.8 + Math.random() * 0.42;
            const wPct = 72 + Math.floor(Math.random() * 18);
            const lPct = Math.floor(Math.random() * (100 - wPct + 1));
            const el = bubbleElsRef.current[i];
            if (el) {
              el.style.width = `${wPct}%`;
              el.style.left = `${lPct}%`;
            }
          }
          const el = bubbleElsRef.current[i];
          if (el) {
            el.style.transform = `translate3d(${dx.toFixed(1)}px, ${b.y.toFixed(1)}px, 0)`;
          }
        }
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [entries, paused, hovered, reduced, expanded]);

  const openDrawer = (entryId?: string) => {
    setExpanded(true);
    setActiveId(entryId ?? null);
  };

  const closeDrawer = () => {
    setExpanded(false);
    setActiveId(null);
  };

  const statusText = hovered
    ? t(lang, 'mind.hover')
    : paused || reduced
      ? t(lang, 'mind.paused')
      : t(lang, 'mind.floating');

  return (
    <>
      {/* 移动端 / 平板：紧凑折叠面板 */}
      <div className="lg:hidden hw-card p-4" data-interactive="false">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          className="w-full py-0.5 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="flex items-center gap-2 text-xs font-mono tracking-[0.14em] text-fg">
            <span className="hw-led" aria-hidden />
            {t(lang, 'mind.title')}
          </span>
          <span className="text-xs font-mono text-muted">
            {entries.length ? `${entries.length} · ${mobileOpen ? '−' : '+'}` : mobileOpen ? '−' : '+'}
          </span>
        </button>

        {mobileOpen && (
          <div className="mt-3 space-y-2.5 pt-3 border-t border-line">
            {orderedEntries.length ? (
              orderedEntries.map((item) => (
                <div
                  key={item.id}
                  className="hw-card w-full p-3.5 text-left"
                  data-interactive="false"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-fg">{item.title}</span>
                    {item.date ? (
                      <span className="text-[11px] font-mono text-accent shrink-0">{item.date}</span>
                    ) : null}
                  </div>
                  {item.body ? (
                    <p className="mt-1.5 text-xs text-muted whitespace-pre-line">{item.body}</p>
                  ) : null}
                </div>
              ))
            ) : (
              <p className="text-xs text-muted py-2">{t(lang, 'mind.empty')}</p>
            )}
          </div>
        )}
      </div>

      {/* 展开右半屏时的左侧深海柔暗遮罩（点击收回） */}
      {expanded && (
        <div
          aria-hidden="true"
          onClick={closeDrawer}
          className="hidden lg:block fixed inset-0 top-14 z-30 bg-[#062A4A]/55 backdrop-blur-[3px] transition-opacity duration-300"
        />
      )}

      {/* 桌面端（lg+）：默认固定右侧细长条，点击平滑扩展至占据屏幕右半边（50vw）并定格按时间排序 */}
      <aside
        aria-label={t(lang, 'mind.title')}
        className={`hidden lg:flex mind-drawer fixed top-14 right-0 bottom-0 z-30 flex-col border-l border-line backdrop-blur-xl px-4 py-4 ${
          expanded ? 'w-[50vw] shadow-2xl px-6 py-5' : 'w-[280px] xl:w-[300px]'
        }`}
        style={{
          backgroundColor: expanded
            ? 'color-mix(in srgb, var(--bg) 92%, transparent)'
            : 'color-mix(in srgb, var(--surface) 78%, transparent)',
        }}
      >
        {/* 顶部栏：点击「我的想法」即可平滑展开 / 收起 */}
        <div className="flex items-center justify-between gap-2 pb-3 mb-2 border-b border-line shrink-0">
          <button
            type="button"
            onClick={() => (expanded ? closeDrawer() : openDrawer())}
            className="flex items-center gap-2 text-xs font-mono tracking-[0.14em] text-fg hover:text-accent transition-colors cursor-pointer"
          >
            <span className="hw-led" aria-hidden />
            <span>{t(lang, 'mind.title')}</span>
            <span className="text-[10px] text-muted">
              {entries.length ? `(${entries.length})` : ''}
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            {!expanded && entries.length > 0 && !reduced && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="hw-btn px-2 py-0.5 text-[11px] font-mono cursor-pointer"
                aria-label={paused ? t(lang, 'mind.resume') : t(lang, 'mind.pause')}
              >
                {paused ? `▶ ${t(lang, 'mind.resume')}` : `⏸ ${statusText}`}
              </button>
            )}
            <button
              type="button"
              onClick={() => (expanded ? closeDrawer() : openDrawer())}
              className="hw-btn px-2.5 py-0.5 text-[11px] font-mono cursor-pointer"
            >
              {expanded ? `${t(lang, 'mind.close')} ✕` : (lang === 'zh' ? '展开 ⤢' : 'Expand ⤢')}
            </button>
          </div>
        </div>

        {/* 内容区：展开态 = 定格按时间排序列表；收起态 = 严格 1:1 随机慢浮气泡 */}
        {entries.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-3 gap-2">
            <span className="hw-led" aria-hidden />
            <p className="text-xs text-muted">{t(lang, 'mind.empty')}</p>
          </div>
        ) : expanded || reduced ? (
          <div className="flex-1 overflow-y-auto pr-1 py-2 space-y-3">
            {orderedEntries.map((item, idx) => {
              const isFocused = activeId === item.id;
              return (
                <div
                  key={item.id}
                  className={`hw-card hw-enter p-4 space-y-1.5 ${
                    isFocused ? 'ring-1 ring-accent' : ''
                  }`}
                  style={{ '--enter-delay': `${idx * 45}ms` } as React.CSSProperties}
                  data-interactive="false"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-sm md:text-base font-semibold text-fg">
                      {item.title}
                    </h3>
                    <span className="text-[11px] font-mono text-accent shrink-0">
                      {item.date ?? `#${String(idx + 1).padStart(2, '0')}`}
                    </span>
                  </div>
                  {item.body ? (
                    <p className="text-xs md:text-sm leading-relaxed text-muted whitespace-pre-line">
                      {item.body}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <div
            ref={viewportRef}
            onClick={() => openDrawer()}
            className="mind-viewport flex-1 cursor-pointer"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
          >
            {entries.map((entry, i) => (
              <button
                key={entry.id}
                ref={(el) => {
                  bubbleElsRef.current[i] = el;
                }}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openDrawer(entry.id);
                }}
                className="mind-bubble hw-card px-3.5 py-3 text-left cursor-pointer"
                data-interactive="true"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-fg leading-snug">
                    {entry.title}
                  </span>
                  {entry.date ? (
                    <span className="text-[10px] font-mono text-accent shrink-0">
                      {entry.date}
                    </span>
                  ) : null}
                </div>
                {entry.body ? (
                  <p className="text-xs text-muted mt-1 leading-snug line-clamp-2">
                    {entry.body}
                  </p>
                ) : null}
              </button>
            ))}
          </div>
        )}
      </aside>
    </>
  );
}
