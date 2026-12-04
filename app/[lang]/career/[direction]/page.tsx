import { notFound } from 'next/navigation';
import Link from 'next/link';
import HardwareCard from '@/components/HardwareCard';
import SocialCards from '@/components/SocialCards';
import { langFromParam, t, LANGS, type Lang } from '@/lib/i18n';
import { getDirection, directions, entrySlug } from '@/data/directions';
import { noteTitle } from '@/data/note-titles';
import { noteBySlug, type Note } from '@/lib/content';
import { renderNoteHTML, splitSections, type SectionBlock } from '@/lib/markdown';

export function generateStaticParams() {
  return LANGS.flatMap((lang) =>
    directions.map((d) => ({ lang, direction: d.href })),
  );
}

const SECTION_LABEL_EN: Record<string, string> = {
  学习: 'Learning',
  实践: 'Practice',
  练习: 'Practice',
  产出: 'Outputs',
  作品: 'Works',
  项目: 'Projects',
  简历: 'Resume',
  自媒体: 'Content',
};

function sectionLabel(heading: string, lang: Lang): string {
  if (lang === 'zh') return heading;
  return SECTION_LABEL_EN[heading.replace(/[:：\s]+$/, '')] ?? heading;
}

type SectionItem = { slug?: string; label?: string };

function sectionItems(body: string): SectionItem[] {
  const items: SectionItem[] = [];
  const seen = new Set<string>();
  const itemRe = /\[([^\]]*)\]\(\/notes\/([^")]+)\)|<span class="todo-link"[^>]*>([^<]*)<\/span>/g;
  for (const [, label, target, missing] of body.matchAll(itemRe)) {
    if (!target) {
      const key = `todo:${missing}`;
      if (!seen.has(key)) {
        seen.add(key);
        items.push({ label: missing });
      }
      continue;
    }
    let slug = target;
    try {
      slug = decodeURIComponent(target);
    } catch {
      /* keep raw */
    }
    if (seen.has(slug)) continue;
    seen.add(slug);
    items.push({ slug, label });
  }
  return items;
}

function isLinkList(body: string): boolean {
  if (!sectionItems(body).length) return false;
  const stripped = body
    .replace(/\[[^\]]*\]\(\/notes\/[^")]+\)/g, '')
    .replace(/<span class="todo-link"[^>]*>[^<]*<\/span>/g, '')
    .replace(/内含/g, '')
    .replace(/^\s*\d+[.)、]\s*/gm, '')
    .replace(/^[\s\-*#|_`>]+$/gm, '')
    .replace(/[—\s·•、，,：:（）()【】\[\]]+/g, '');
  return stripped.length === 0;
}

function hasRealContent(body: string): boolean {
  const text = body
    .replace(/^#{1,3}\s+.*$/gm, '')
    .replace(/^---+$/gm, '')
    .replace(/[*_`>|]/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<span class="todo-link"[^>]*>([^<]*)<\/span>/g, '$1')
    .replace(/[-—\s\d.]/g, '');
  return text.trim().length > 0;
}

function NoteLinkCard({ note, lang }: { note: Note; lang: Lang }) {
  return (
    <HardwareCard
      href={`/${lang}/notes/${note.slug.split('/').map(encodeURIComponent).join('/')}`}
      className="px-4 py-3.5 flex items-center justify-between gap-3 group"
    >
      <span className="text-sm font-medium text-fg group-hover:text-accent transition-colors">
        {noteTitle(note, lang)}
      </span>
      <span className="text-xs font-mono text-accent shrink-0">
        {t(lang, 'common.read')} →
      </span>
    </HardwareCard>
  );
}

function TodoCard({ label, lang }: { label: string; lang: Lang }) {
  return (
    <HardwareCard
      interactive={false}
      className="px-4 py-3.5 flex items-center justify-between gap-3 opacity-65"
    >
      <span className="text-sm text-muted">{label}</span>
      <span className="text-[11px] font-mono text-faint shrink-0">
        {t(lang, 'common.building')}
      </span>
    </HardwareCard>
  );
}

export default async function DirectionPage({
  params,
}: {
  params: Promise<{ lang: string; direction: string }>;
}) {
  const { lang: raw, direction: href } = await params;
  const lang: Lang = langFromParam(raw);
  const dir = getDirection(href);
  if (!dir) notFound();
  const dirIndex = directions.findIndex((d) => d.id === dir.id) + 1;

  const entry = noteBySlug(entrySlug(dir));
  const blocks = entry && !entry.isEmpty ? splitSections(entry.content) : [];

  // 自媒体方向页：仅展示平台账号卡片，不展示「学习」小节、也不在自媒体页列举具体文章
  if (dir.id === 'media') {
    return (
      <div className="max-w-4xl mx-auto px-5 md:px-8 pt-28 pb-20">
        <header className="mb-10 border-b border-line pb-7 space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-muted">
            <Link href={`/${lang}/career`} className="hw-btn px-2.5 py-1">
              ← {t(lang, 'nav.build')}
            </Link>
            <span>{String(dirIndex).padStart(2, '0')}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-fg">
            {dir.title[lang]}
          </h1>
        </header>

        <SocialCards
          lang={lang}
          include={['instagram', 'tiktok', 'xiaohongshu-photo', 'xiaohongshu-tech', 'wechat-oa']}
        />
      </div>
    );
  }

  const renderItems = (items: SectionItem[]) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map((it, j) => {
        if (it.slug) {
          const note = noteBySlug(it.slug);
          return note ? (
            <NoteLinkCard key={note.slug} note={note} lang={lang} />
          ) : (
            <TodoCard key={`${it.slug}-${j}`} label={it.label ?? it.slug} lang={lang} />
          );
        }
        return <TodoCard key={`${it.label}-${j}`} label={it.label ?? ''} lang={lang} />;
      })}
    </div>
  );

  const renderBody = (b: SectionBlock) => {
    if (!hasRealContent(b.body)) return null;
    const items = sectionItems(b.body);
    if (items.length && isLinkList(b.body)) return renderItems(items);
    return (
      <HardwareCard interactive={false} className="p-5 md:p-6">
        <div
          className="prose-ming"
          dangerouslySetInnerHTML={{ __html: renderNoteHTML(b.body, 0, lang, false) }}
        />
      </HardwareCard>
    );
  };

  const renderSectionContent = (b: SectionBlock) => {
    if (
      dir.id === 'media' &&
      b.heading !== null &&
      b.heading.replace(/[:：\s]+$/, '') === '作品'
    ) {
      const items = sectionItems(b.body);
      return (
        <div className="flex flex-col gap-5">
          <SocialCards
            lang={lang}
            include={['instagram', 'tiktok', 'xiaohongshu-photo', 'xiaohongshu-tech', 'wechat-oa']}
          />
          {items.length ? renderItems(items) : null}
        </div>
      );
    }
    return renderBody(b);
  };

  let sectionNum = 0;

  return (
    <div className="max-w-4xl mx-auto px-5 md:px-8 pt-28 pb-20">
      <header className="mb-10 border-b border-line pb-7 space-y-4">
        <div className="flex items-center justify-between text-xs font-mono text-muted">
          <Link href={`/${lang}/career`} className="hw-btn px-2.5 py-1">
            ← {t(lang, 'nav.build')}
          </Link>
          <span>{String(dirIndex).padStart(2, '0')}</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-fg">
          {dir.title[lang]}
        </h1>
      </header>

      {blocks.length ? (
        <div className="flex flex-col gap-8">
          {blocks.map((b, i) => {
            if (b.heading === null) {
              if (!hasRealContent(b.body)) return null;
              const items = sectionItems(b.body);
              return (
                <div key={i}>
                  {items.length && isLinkList(b.body) ? renderItems(items) : renderBody(b)}
                </div>
              );
            }
            sectionNum += 1;
            return (
              <section key={i}>
                <div className="dir-section-head">
                  <span className="dir-section-num">
                    {String(sectionNum).padStart(2, '0')}
                  </span>
                  <span className="dir-section-label">{sectionLabel(b.heading, lang)}</span>
                  <span className="dir-section-line" aria-hidden />
                </div>
                {renderSectionContent(b) ?? (
                  <p className="text-xs font-mono text-faint">{t(lang, 'common.building')}</p>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <HardwareCard interactive={false} className="p-6 text-sm text-muted">
          {t(lang, 'common.empty')}
        </HardwareCard>
      )}
    </div>
  );
}
