import type { Lang } from '@/lib/i18n';

const translations: Record<string, string> = {
  加速主义: 'Accelerationism',
  用好AI: 'Using AI Well',
};

export function mindTitle(title: string, lang: Lang) {
  return lang === 'en' ? translations[title] ?? title : title;
}
