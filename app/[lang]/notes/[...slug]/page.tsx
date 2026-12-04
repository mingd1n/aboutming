import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import HardwareCard from '@/components/HardwareCard';
import { langFromParam, t, LANGS, type Lang } from '@/lib/i18n';
import { noteTitle } from '@/data/note-titles';
import { legacyNotePath, noteBySlug, notePath, notes } from '@/lib/content';
import { renderNoteHTML } from '@/lib/markdown';
import { directions } from '@/data/directions';

export function generateStaticParams() {
  return LANGS.flatMap((lang) =>
    notes.map((n) => ({
      lang,
      slug: n.slug.split('/'),
    })),
  );
}

export default async function NotePage({
  params,
}: {
  params: Promise<{ lang: string; slug: string[] }>;
}) {
  const { lang: raw, slug } = await params;
  const lang: Lang = langFromParam(raw);
  const fullSlug = slug.map(decodeURIComponent).join('/');
  const note = noteBySlug(fullSlug);
  if (!note) notFound();
  const legacy = legacyNotePath(note);
  if (legacy) redirect(`/${lang}${legacy}`);

  const direction = directions.find((item) => item.id === note.direction);
  const parent = direction
    ? { href: `/${lang}/career/${direction.href}`, title: direction.title[lang] }
    : note.category === 'interest'
      ? { href: `/${lang}/world`, title: t(lang, 'world.title') }
      : { href: `/${lang}`, title: t(lang, 'notes.back') };
  const parents = [...new Set(note.backlinks)]
    .map(noteBySlug)
    .filter((entry) => entry && entry !== note && !legacyNotePath(entry));

  return (
    <article className="max-w-3xl mx-auto px-5 md:px-8 pt-28 pb-20">
      <header className="mb-8 space-y-5">
        <nav
          aria-label={t(lang, 'notes.breadcrumb')}
          className="flex flex-wrap items-center gap-2 text-xs font-mono text-muted"
        >
          <Link href={parent.href} className="hw-btn px-2.5 py-1">
            ← {parent.title}
          </Link>
          {parents.map((entry) =>
            entry ? (
              <Link
                key={entry.slug}
                href={notePath(lang, entry.slug)}
                className="hw-btn px-2.5 py-1"
              >
                {noteTitle(entry, lang)}
              </Link>
            ) : null,
          )}
        </nav>

        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-fg">
          {noteTitle(note, lang)}
        </h1>

        {note.tags.length ? (
          <div className="flex flex-wrap gap-2">
            {note.tags.map((tag) => (
              <span
                key={tag}
                className="text-[11px] font-mono text-accent px-2.5 py-0.5 border border-line rounded-full"
              >
                #{tag}
              </span>
            ))}
          </div>
        ) : null}
      </header>

      <HardwareCard interactive={false} className="p-6 md:p-8">
        {note.isEmpty ? (
          <div className="py-12 text-center text-xs font-mono text-muted">
            {t(lang, 'notes.under')}
          </div>
        ) : (
          <div
            className="prose-ming"
            dangerouslySetInnerHTML={{ __html: renderNoteHTML(note.content, note.h1Count, lang) }}
          />
        )}
      </HardwareCard>
    </article>
  );
}
