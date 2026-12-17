import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AppNav } from '@/components/common/AppNav';
import WorldTemplatePicker from '@/components/worlds/WorldTemplatePicker';
import { getAuthenticatedUser } from '@/lib/mysql/server';
import { getTranslator } from '@/lib/i18n/server';

export default async function NewWorldPage({ searchParams }: {
  searchParams: Promise<{ template?: string | string[] }>;
}) {
  const [t, { template }, user] = await Promise.all([getTranslator(), searchParams, getAuthenticatedUser()]);
  const initialTemplate = typeof template === 'string' ? template : undefined;
  return (
    <div className="studio-body relative min-h-screen bg-white bg-gradient-to-b from-violet-50 to-white">
      <AppNav signedInAs={user ? user.display_name || user.username || 'Player' : undefined} />
      <main className="relative mx-auto max-w-6xl px-5 pb-16 pt-8 sm:px-6">
        <Link href="/projects" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" />
          {t('worlds.back')}
        </Link>
        <WorldTemplatePicker key={initialTemplate} initialTemplate={initialTemplate} />
      </main>
    </div>
  );
}
