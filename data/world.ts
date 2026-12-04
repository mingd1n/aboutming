/**
 * 我的兴趣 · My Interests
 * 对齐：Axel/sections/兴趣/（旅行 · 音乐 · 电影）+ 摄影归入兴趣展示。
 */
export type WorldItem = {
  id: 'travel' | 'music' | 'film';
  slug: string;
  source: string;
  title: { zh: string; en: string };
};

export const worldItems: WorldItem[] = [
  {
    id: 'travel',
    slug: '兴趣/旅行',
    source: 'sections/兴趣/旅行.md',
    title: { zh: '旅行', en: 'Travel' },
  },
  {
    id: 'music',
    slug: '兴趣/音乐',
    source: 'sections/兴趣/音乐.md',
    title: { zh: '音乐', en: 'Music' },
  },
  {
    id: 'film',
    slug: '兴趣/电影',
    source: 'sections/兴趣/电影.md',
    title: { zh: '电影', en: 'Cinema' },
  },
];
