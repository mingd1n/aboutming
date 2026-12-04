import generated from '@/data/generated.json';

export type NoteCategory = 'plan' | 'learn' | 'interest' | 'doing' | 'note';
export type NoteTab = 'resume' | 'learning' | 'output' | null;

export type Note = {
  slug: string;
  title: string;
  date: string | null;
  createdAt?: string;
  source: string;
  category: NoteCategory;
  direction: string | null;
  tab: NoteTab;
  isHub: boolean;
  isEmpty: boolean;
  h1Count: number;
  tags: string[];
  backlinks: string[];
  content: string;
};

export type MindEntry = {
  id: string;
  title: string;
  date: string | null;
  body: string;
};

export type DirectionSets = Record<
  string,
  { resume: string[]; learning: string[]; output: string[] }
>;

export type DirectionDangling = Record<
  string,
  { resume: string[]; learning: string[]; output: string[] }
>;

const data = generated as {
  generatedAt: string;
  notes: Note[];
  directions: DirectionSets;
  directionDangling?: DirectionDangling;
  mindEntries?: MindEntry[];
};

export const notes: Note[] = data.notes;
export const directionSets: DirectionSets = data.directions;
export const directionDangling: DirectionDangling = data.directionDangling ?? {};
export const mindEntries: MindEntry[] = data.mindEntries ?? [];
export const generatedAt: string = data.generatedAt;

export function noteBySlug(slug: string): Note | undefined {
  return notes.find((n) => n.slug === slug);
}

export function notesForDirection(dirId: string, tab: NoteTab): Note[] {
  const set = directionSets[dirId];
  if (!set || !tab) return [];
  const slugs = set[tab] || [];
  return slugs
    .map((s) => noteBySlug(s))
    .filter((n): n is Note => !!n && !n.isHub);
}

const oldThoughtIndexes = new Set(
  ['播客', '文章', '思维', '学习', '学习方法', '英语'].map((title) => `学习思考/${title}`),
);

export function legacyNotePath(note: Note): '/mind' | '/world' | undefined {
  if (oldThoughtIndexes.has(note.slug)) return '/mind';
  if (note.category === 'plan') return '/world';
}

export function notePath(lang: string, slug: string): string {
  return `/${lang}/notes/${slug.split('/').map(encodeURIComponent).join('/')}`;
}
