/**
 * 我在做五方向 — 唯一对齐源：Axel/sections/我在做：/我在做.md
 * 顺序与 vault 一致：web3 · ai-dev · 自媒体 · 跨境 · 入境游
 * 这里只放 UI 元数据（标题/摘要，手写双语，标注 source）。
 * 正文内容由 scripts/sync-content.mjs 从 vault 导出到 data/generated.json。
 */
import type { Lang } from '@/lib/i18n';

export type DirectionId = 'web3' | 'ai-dev' | 'media' | 'ecommerce' | 'tourguide';

export type Direction = {
  id: DirectionId;
  /** URL 段 */
  href: string;
  /** vault 目录（相对 Axel/） */
  source: string;
  title: { zh: string; en: string };
  short: { zh: string; en: string };
  mark: string;
};

export const directions: Direction[] = [
  {
    id: 'web3',
    href: 'web3',
    source: 'sections/我在做：/web3',
    title: { zh: 'Web3', en: 'Web3' },
    short: { zh: '', en: '' },
    mark: 'W3',
  },
  {
    id: 'ai-dev',
    href: 'ai-dev',
    source: 'sections/我在做：/ai-dev',
    title: { zh: 'AI 开发', en: 'AI Development' },
    short: { zh: '', en: '' },
    mark: 'AI',
  },
  {
    id: 'media',
    href: 'media',
    source: 'sections/我在做：/自媒体',
    title: { zh: '自媒体', en: 'Content Creation' },
    short: { zh: '', en: '' },
    mark: 'MD',
  },
  {
    id: 'ecommerce',
    href: 'ecommerce',
    source: 'sections/我在做：/跨境',
    title: { zh: '跨境', en: 'Cross-border Business' },
    short: { zh: '', en: '' },
    mark: 'CB',
  },
  {
    id: 'tourguide',
    href: 'tourguide',
    source: 'sections/我在做：/入境游',
    title: { zh: '入境游', en: 'Inbound Travel' },
    short: { zh: '', en: '' },
    mark: 'IB',
  },
];

export function getDirection(href: string): Direction | undefined {
  return directions.find((d) => d.href === href);
}

/** 方向入口笔记的 slug（= 入口笔记路径，如 我在做：/ai-dev/ai-dev） */
export function entrySlug(d: Direction): string {
  const base = d.source.replace(/^sections\//, '');
  return `${base}/${base.split('/').pop()}`;
}

export function dirLabel(d: Direction, lang: Lang): string {
  return d.title[lang];
}
