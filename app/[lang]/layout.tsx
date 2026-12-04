import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Script from 'next/script';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SiteWallpaper from '@/components/SiteWallpaper';
import { isLang, LANGS } from '@/lib/i18n';
import '../globals.css';
import '../hardware.css';

type LangParams = Promise<{ lang: string }>;

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: LangParams }): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: lang === 'en' ? 'Ming' : 'Ming · 丁铭',
    description:
      lang === 'en'
        ? 'Ming — My Pursuits, My Interests, My Mind.'
        : '丁铭（Ming）的个人网站 —— 我在做、我的兴趣与我的想法。',
    icons: { icon: '/favicon.svg' },
  };
}

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: LangParams;
}) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();

  return (
    <html lang={lang} className="dark" suppressHydrationWarning>
      <body className="min-h-screen text-fg antialiased">
        <Script id="theme-init" strategy="beforeInteractive">
          {`(function(){var t;try{t=localStorage.getItem('theme');}catch{}var dark=t!=='light';document.documentElement.classList.toggle('dark',dark);})();`}
        </Script>
        <SiteWallpaper />
        <div className="min-h-screen flex flex-col">
          <Header lang={lang} />
          <main className="flex-1">{children}</main>
          <Footer lang={lang} />
        </div>
      </body>
    </html>
  );
}
