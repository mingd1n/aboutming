export type Lang = 'zh' | 'en';

export const LANGS: Lang[] = ['zh', 'en'];

export const defaultLang: Lang = 'zh';

export function isLang(v: string): v is Lang {
  return v === 'zh' || v === 'en';
}

export function langFromParam(param: string | undefined): Lang {
  return param && isLang(param) ? param : defaultLang;
}

export const ui = {
  zh: {
    'nav.intro': '名片',
    'nav.build': '我在做',
    'nav.mind': '我的想法',
    'nav.world': '我的兴趣',
    'nav.contact': '联系',
    'home.location': '广州 · 深圳',
    'dir.source': '知识库',
    'career.title': '我在做',
    'mind.title': '我的想法',
    'mind.empty': '还没有写下公开想法。',
    'mind.floating': '随机慢浮',
    'mind.paused': '已暂停',
    'mind.hover': '已定格',
    'mind.pause': '暂停',
    'mind.resume': '继续',
    'mind.all': '全部',
    'mind.close': '关闭',
    'notes.title': '笔记',
    'notes.under': '建设中',
    'notes.back': '返回',
    'notes.breadcrumb': '导航',
    'world.title': '我的兴趣',
    'world.photo': '摄影',
    'world.more': '全部兴趣',
    'contact.title': '联系',
    'contact.email': '邮箱',
    'contact.wechat': '微信',
    'contact.location': '地点',
    'contact.social': '社交账号',
    'social.open': '打开',
    'footer.contact': '联系我',
    'footer.loc': '广州，中国',
    'theme.toggle': '切换主题',
    'lang.switch': '语言',
    'common.building': '建设中',
    'common.empty': '还没有内容。',
    'common.read': '阅读',
  },
  en: {
    'nav.intro': 'Profile',
    'nav.build': 'My Pursuits',
    'nav.mind': 'My Mind',
    'nav.world': 'My Interests',
    'nav.contact': 'Contact',
    'home.location': 'GUANGZHOU · SHENZHEN',
    'dir.source': 'NOTES',
    'career.title': 'My Pursuits',
    'mind.title': 'My Mind',
    'mind.empty': 'No thoughts published yet.',
    'mind.floating': 'Floating',
    'mind.paused': 'Paused',
    'mind.hover': 'Pinned',
    'mind.pause': 'Pause',
    'mind.resume': 'Resume',
    'mind.all': 'All',
    'mind.close': 'Close',
    'notes.title': 'Note',
    'notes.under': 'Under construction',
    'notes.back': 'Back',
    'notes.breadcrumb': 'Breadcrumb',
    'world.title': 'My Interests',
    'world.photo': 'Photography',
    'world.more': 'All Interests',
    'contact.title': 'Contact',
    'contact.email': 'Email',
    'contact.wechat': 'WeChat',
    'contact.location': 'Location',
    'contact.social': 'Social',
    'social.open': 'Open',
    'footer.contact': 'Contact Me',
    'footer.loc': 'GUANGZHOU, CHINA',
    'theme.toggle': 'Toggle theme',
    'lang.switch': 'Language',
    'common.building': 'Building',
    'common.empty': 'No content yet.',
    'common.read': 'Read',
  },
} as const;

export type UIKey = keyof (typeof ui)['zh'];

export function t(lang: Lang, key: UIKey): string {
  return ui[lang][key] ?? ui.zh[key] ?? key;
}
