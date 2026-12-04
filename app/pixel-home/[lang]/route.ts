import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { directions } from '@/data/directions';
import { mindTitle } from '@/data/mind-titles';
import { site } from '@/data/site';
import { worldItems } from '@/data/world';
import { mindEntries, notePath } from '@/lib/content';
import { isLang, LANGS } from '@/lib/i18n';

export const dynamic = 'force-static';

export function generateStaticParams() {
  return LANGS.map(lang => ({ lang }));
}

const copies = {
  zh: {
    pageTitle: 'Ming · 丁铭', description: '丁铭的个人网站。广州像素世界、我在做、我的兴趣与我的想法。',
    bodyId: 'page-chinese', languageAction: '切换到英文', languageLabel: 'EN',
    toDay: '☾ 黑夜 → ☀ 阳光', toNight: '☀ 阳光 → ☾ 黑夜', settings: '调参', settingsLabel: ' 调参',
    pursuitsLabel: 'Ming 主页像素导航', pursuitsHeading: '01 // 我在做 · MY PURSUITS',
    interestsHeading: '02 // 我的兴趣 · MY INTERESTS', photoLabel: '摄影作品缩略条',
    photoHeading: '03 // 摄影 · PHOTOGRAPHY', photoLink: '查看摄影作品', photography: '摄影',
    name: '丁铭 · MING', shortLocation: '21 · 广州 / 深圳', contact: '▸ 联系',
    portraitTitle: '点击打开像素大头照名片', portraitLabel: '点击像素小人打开大头照与联系方式',
    portraitHint: '▸ CLICK · 像素名片', mindHeading: 'MY MIND · 我的想法', mindTitle: '点击展开全部想法',
    mindList: '我的想法列表', collapse: '收起 ESC', modeCrt: 'CRT 点阵', modeBayer: 'Bayer 抖动',
    modeMatrix: '青红矩阵', modeOriginal: '原画', spriteOn: '小人 ON', spriteOff: '小人 OFF',
    pause: '暂停', resume: '继续', reset: '重置', pixelSize: '像素颗粒', saturation: '饱和度',
    redAccent: '红色点缀', motion: '动态氛围', save: '保存本地参数',
    configFailed: '配置读取失败，已使用默认值', configSaved: '已写入选中的配置文件',
    configExported: '已导出，请替换 public/media/wallpaper/wallpaper-settings.json',
    configSaveFailed: '保存失败，请重新选择配置文件',
    contactLabel: 'Ming 像素名片与联系方式', cardName: 'MING · 丁铭',
    cardLocation: 'GUANGZHOU · SHENZHEN', cardBio: '21 · 正在成为一个超级个体',
    theme: '日 / 夜', paletteDefault: '配色：深海青红', paletteAlt: '配色：紫红',
    replay: '↻ 重播进场', close: 'CLOSE [ESC]', xiaohongshu: '小红书',
    cardHint: 'MOVE CURSOR OVER PORTRAIT · CLICK EMAIL / WECHAT TO COPY', copied: '已复制 ✓',
  },
  en: {
    pageTitle: 'Ming', description: 'Ming’s personal site. Guangzhou in pixels, my pursuits, interests and thoughts.',
    bodyId: 'page-english', languageAction: 'Switch to Chinese', languageLabel: '中',
    toDay: '☾ Night → ☀ Day', toNight: '☀ Day → ☾ Night', settings: 'Settings', settingsLabel: ' Settings',
    pursuitsLabel: 'Ming’s homepage navigation', pursuitsHeading: '01 // MY PURSUITS',
    interestsHeading: '02 // MY INTERESTS', photoLabel: 'Photography thumbnails',
    photoHeading: '03 // PHOTOGRAPHY', photoLink: 'View photography', photography: 'Photography',
    name: 'MING', shortLocation: '21 · Guangzhou / Shenzhen', contact: '▸ Contact',
    portraitTitle: 'Open the pixel portrait', portraitLabel: 'Open the pixel portrait and contact details',
    portraitHint: '▸ CLICK · CONTACT', mindHeading: 'MY MIND', mindTitle: 'Open all thoughts',
    mindList: 'My thoughts', collapse: 'CLOSE [ESC]', modeCrt: 'CRT matrix', modeBayer: 'Bayer dither',
    modeMatrix: 'Cyan-red matrix', modeOriginal: 'Original', spriteOn: 'Avatar ON', spriteOff: 'Avatar OFF',
    pause: 'Pause', resume: 'Resume', reset: 'Reset', pixelSize: 'Pixel size', saturation: 'Saturation',
    redAccent: 'Red accent', motion: 'Motion', save: 'Save local settings',
    configFailed: 'Using defaults. Could not load settings.', configSaved: 'Saved to the selected settings file.',
    configExported: 'Exported. Replace public/media/wallpaper/wallpaper-settings.json.',
    configSaveFailed: 'Could not save. Select the settings file again.',
    contactLabel: 'Ming’s pixel portrait and contact details', cardName: 'MING',
    cardLocation: 'GUANGZHOU · SHENZHEN', cardBio: '21 · Becoming a super-individual',
    theme: 'DAY / NIGHT', paletteDefault: 'PALETTE · OCEAN', paletteAlt: 'PALETTE · VIOLET',
    replay: '↻ REPLAY', close: 'CLOSE [ESC]', xiaohongshu: 'Xiaohongshu',
    cardHint: 'MOVE CURSOR OVER PORTRAIT · CLICK EMAIL / WECHAT TO COPY', copied: 'COPIED ✓',
  },
} as const;

const shots = ['night-01', 'day-01', 'day-02', 'night-02', 'night-03'];

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, match => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[match]!);
}

function navLink(href: string, label: string) {
  return `<a class="px-link px-shadow" href="${escapeHtml(href)}"><span class="px-arrow" aria-hidden="true">▸</span>${escapeHtml(label)}</a>`;
}

export async function GET(_request: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) return new Response('Not found', { status: 404 });

  const copy = copies[lang];
  const worldUrl = `/${lang}/world#photography`;
  const photos = shots.map(shot =>
    `<a class="photo-thumb" href="${worldUrl}-${shot}" aria-label="${escapeHtml(copy.photoLink)}"><img src="/media/wallpaper/thumbs/${shot}.jpg" alt="" width="62" height="42" /></a>`,
  ).join('');
  const values = {
    ...copy,
    lang,
    otherLang: lang === 'zh' ? 'en' : 'zh',
    tagline: site.tagline[lang],
    thoughtCount: String(mindEntries.length),
    github: site.social.find(item => item.id === 'github')?.href ?? '',
    instagram: site.social.find(item => item.id === 'instagram')?.href ?? '',
    email: site.email,
    wechat: site.wechat,
  };
  const markup: Record<string, string> = {
    ...Object.fromEntries(Object.entries(values).map(([key, value]) => [key, escapeHtml(value)])),
    photos,
    pursuits: directions.map(item => navLink(`/${lang}/career/${item.href}`, item.title[lang])).join(''),
    interests: worldItems.map(item => navLink(notePath(lang, item.slug), item.title[lang])).join('')
      + navLink(worldUrl, copy.photography),
    clientData: JSON.stringify({
      copy,
      mindUrl: `/${lang}/mind`,
      thoughts: mindEntries.map((entry, index) => ({
        text: mindTitle(entry.title, lang), accent: index % 2 ? 'red' : 'cyan',
      })),
    }).replace(/</g, '\\u003c'),
  };
  const template = await readFile(path.join(process.cwd(), 'lib/pixel-home.html'), 'utf8');
  const html = template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    if (!(key in markup)) throw new Error(`Unknown homepage token: ${key}`);
    return markup[key];
  });
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
