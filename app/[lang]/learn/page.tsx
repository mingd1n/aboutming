import { redirect } from 'next/navigation';
import { langFromParam } from '@/lib/i18n';

export default async function LearnRedirectPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: raw } = await params;
  const lang = langFromParam(raw);
  redirect(`/${lang}/mind`);
}
