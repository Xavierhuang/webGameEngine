import { ageBandFromBirthMonth } from '@/lib/safety/capabilities';
import { query, queryOne } from '@/lib/mysql/server';
import { currentIsOwner } from '@/lib/auth/admin';
import { resolveCurrentActor } from '@/lib/auth/actor';
import Link from 'next/link';
import { getTutorial } from '@/lib/tutorials/catalog';
import { localizeTutorial } from '@/lib/tutorials/translations';
import { Plus, Play, Edit, Sparkles, Search, CircleUserRound, ChevronDown, LockKeyhole, Globe, ArrowLeft, ArrowRight } from 'lucide-react';
import { AppNav } from '@/components/common/AppNav';
import { ProjectCover } from '@/components/projects/ProjectCover';
import { ImportButton } from '@/components/projects/ImportButton';
import { getLocale, getTranslator } from '@/lib/i18n/server';
import { getProjectModerationBadge } from '@/lib/auth/publicationState';

type Translator = Awaited<ReturnType<typeof getTranslator>>;
type Card = {
  id: string; title: string; genre: string | null; description: string | null; updated_at: Date;
  visibility: string; moderation_status: string; thumbnail_url: string | null; template_id: string | null;
};
type Profile = {
  role: string; birth_month: string | null; parental_approval: boolean; display_name: string | null; username: string | null;
};

const PAGE_SIZE = 12;

export default async function ProjectsPage(props: {
  searchParams?: Promise<{ signup?: string; q?: string; page?: string; sort?: string; tutorial?: string; profile?: string }>;
}) {
  const [searchParams, actor, t, locale] = await Promise.all([
    props.searchParams, resolveCurrentActor(), getTranslator(), getLocale(),
  ]);
  const tutorial = getTutorial(searchParams?.tutorial ?? '');
  const lesson = tutorial ? localizeTutorial(tutorial, locale) : null;
  const lessonQuery = lesson ? '?tutorial=' + encodeURIComponent(lesson.id) : '';
  const search = typeof searchParams?.q === 'string' ? searchParams.q.trim().slice(0, 100) : '';
  const byName = searchParams?.sort === 'title';
  const page = Math.max(1, Math.min(100000, Math.floor(Number(searchParams?.page) || 1)));
  const link = (index: number) => '/projects?' + new URLSearchParams({
    ...(lesson ? { tutorial: lesson.id } : {}), ...(search ? { q: search } : {}), ...(byName ? { sort: 'title' } : {}), page: String(index),
  });

  let profile: Profile | null = null;
  let projects: Card[] = [];
  if (actor.kind !== 'anonymous') {
    // Fetch just the visible cards and one lookahead row. Never send a project graph to the gallery.
    [profile, projects] = await Promise.all([
      queryOne<Profile>('SELECT role, birth_month, parental_approval, display_name, username FROM profiles WHERE id = ?', [actor.profileId]),
      query<Card>(
        `SELECT p.id, p.title, p.description, p.genre, p.thumbnail_url, p.updated_at, p.visibility,
                p.moderation_status, w.template_id
         FROM projects p LEFT JOIN project_worlds w ON w.project_id = p.id
         WHERE p.owner_id = ? ${search ? 'AND LOCATE(?, p.title) > 0' : ''}
         ORDER BY ${byName ? 'p.title ASC' : 'p.updated_at DESC'}, p.id
         LIMIT ${PAGE_SIZE + 1} OFFSET ${(page - 1) * PAGE_SIZE}`,
        search ? [actor.profileId, search] : [actor.profileId],
      ),
    ]);
  }
  const displayName = profile?.display_name || profile?.username || (actor.kind === 'user' ? 'Player' : 'Guest');
  const admin = actor.kind === 'user' && (profile?.role === 'admin' || await currentIsOwner(actor));
  const signupSuccess = searchParams?.signup === 'success';

  return (
    <div className="studio-body studio-page">
      <AppNav signedInAs={actor.kind === 'user' ? displayName : undefined} />


      <main className="studio-width pb-20 pt-8">
        {signupSuccess && (
          <NotificationBar
            tone="success"
            title={t('projects.signupSuccess.title')}
            body={t('projects.signupSuccess.body')}
          />
        )}
        {actor.kind !== 'user' && (
          <NotificationBar
            tone="info"
            title={t('projects.guest.title')}
            body={
              <>
                <Link href="/auth/signup" className="font-semibold underline">{t('projects.guest.signUp')}</Link> {t('projects.guest.bodySuffix')}
              </>
            }
          />
        )}
        {actor.kind === 'user' && profile && !profile.parental_approval && profile.role === 'child' && ageBandFromBirthMonth(profile.birth_month) === 'under_13' && (
          <NotificationBar
            tone="warning"
            title={t('projects.pending.title')}
            body={t('projects.pending.body')}
          />
        )}

        <header className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <h1 className="studio-heading break-words">{t('nav.myGames')}</h1>
            <p className="mt-2 max-w-xl font-semibold text-slate-600">{t('projects.subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {admin && <Link href="/admin" className="studio-secondary">User dashboard</Link>}
            <ImportButton />
            <Link href={'/projects/new' + lessonQuery} className="studio-secondary"><Plus size={18} />{t('projects.blankGame')}</Link>
            <Link href="/worlds/new" className="studio-primary"><Sparkles size={18} />{t('worlds.create')}</Link>
          </div>
        </header>

        {lesson && (
          <div className="studio-panel mb-5 flex flex-wrap items-center justify-between gap-3 p-5">
            <div><h2 className="text-lg font-black">{lesson.title}</h2><p>{t('learn.pickGame')}</p></div>
            <Link href="/learn" className="studio-secondary">{t('learn.panel.all')}</Link>
          </div>
        )}

        {actor.kind !== 'anonymous' && (
          <details className="mb-5 rounded-2xl border border-violet-100 bg-white p-4" id="profile" open={searchParams?.profile === "open"}>
            <summary className="flex cursor-pointer items-center gap-3 font-extrabold">
              <CircleUserRound className="shrink-0 text-violet-600" size={28} />
              <span className="truncate">{displayName}</span>
              <span className="ms-auto shrink-0 text-sm font-bold text-violet-700">{t('projects.profile')}</span><ChevronDown size={17} />
            </summary>
            <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-violet-100 pt-4 text-sm font-bold">
              <span>{actor.kind === 'user' ? t('projects.signedIn') : t('projects.guestMode')}</span>
              {profile?.username && actor.kind === 'user' && <span className="break-all">@{profile.username}</span>}
              <Link className="text-violet-700 underline" href="/learn">{t('nav.learn')}</Link>
              <Link className="text-violet-700 underline" href="/privacy">{t('privacy.title')}</Link>
              {actor.kind !== 'user' && <Link className="text-violet-700 underline" href="/auth/login">{t('nav.signIn')}</Link>}
            </div>
          </details>
        )}

        {(projects.length > 0 || search || page > 1) && (
          <form role="search" className="mb-7 flex flex-wrap gap-3">
            {lesson && <input type="hidden" name="tutorial" value={lesson.id} />}
            <label className="relative min-w-[14rem] flex-1">
              <Search size={19} className="absolute start-4 top-4 text-violet-600" aria-hidden />
              <input type="search" name="q" maxLength={100} defaultValue={search} key={search}
                placeholder={t('explore.search')} aria-label={t('explore.search')} className="studio-input font-semibold" style={{paddingInlineStart: '2.8rem'}} />
            </label>
            <div className="flex gap-2">
              <select className="studio-input font-bold" aria-label={t('projects.sort')} name="sort" defaultValue={byName ? 'title' : 'recent'}>
                <option value="recent">{t('projects.recent')}</option>
                <option value="title">{t('newProject.field.title')}</option>
              </select>
              <button className="studio-primary" type="submit" aria-label={t('projects.apply')}><Search size={20} /></button>
            </div>
          </form>
        )}
        {projects.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {projects.slice(0, PAGE_SIZE).map((project) => (
              <ProjectCard key={project.id} project={project} t={t} locale={locale} lessonQuery={lessonQuery} />
            ))}
          </div>
        ) : search || page > 1 ? (
          <div className="studio-panel py-12 text-center font-bold">
            <p>{t('explore.empty.search')}</p>
            <Link className="studio-secondary mt-5" href={'/projects' + lessonQuery}>{t('explore.clear')}</Link>
          </div>
        ) : <EmptyState t={t} lessonQuery={lessonQuery} />}
        {(page > 1 || projects.length > PAGE_SIZE) && (
          <div className="mt-8 flex items-center justify-center gap-5">
            {page > 1 && <Link className="studio-secondary" href={link(page - 1)}><ArrowLeft size={16} />{t('common.back')}</Link>}
            <strong>{page}</strong>
            {projects.length > PAGE_SIZE && <Link className="studio-secondary" href={link(page + 1)}>{t('common.next')}<ArrowRight size={16} /></Link>}
          </div>
        )}
      </main>
    </div>
  );
}

function NotificationBar({
  tone,
  title,
  body,
}: {
  tone: 'success' | 'info' | 'warning';
  title: string;
  body: React.ReactNode;
}) {
  const tones = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-900',
  };
  return (
    <div className={`mb-6 rounded-2xl border px-5 py-4 ${tones[tone]}`}>
      <p className="font-bold">{title}</p>
      <p className="text-sm mt-1 opacity-90">{body}</p>
    </div>
  );
}

function ProjectCard({ project, t, locale, lessonQuery }: { lessonQuery: string; project: Card; t: Translator; locale: string }) {
  const badge = getProjectModerationBadge(project.moderation_status, project.visibility);
  const shared = project.visibility === 'public' && project.moderation_status === 'published';
  return (
    <article className="studio-panel group flex flex-col overflow-hidden">
      <Link className="relative block aspect-video overflow-hidden" href={`/editor/${project.id}${lessonQuery}`} prefetch={false} aria-label={project.title}>
        <ProjectCover genre={project.template_id ?? project.genre} thumbnail={project.thumbnail_url} />
        <span className="absolute start-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-black shadow-sm">
          {shared ? <Globe size={14} className="text-emerald-600" /> : <LockKeyhole size={14} className="text-violet-600" />}
          {badge?.label ?? t(shared ? 'projects.public' : 'projects.private')}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <h2 className="truncate font-[family-name:var(--display)] text-2xl font-semibold" title={project.title}>{project.title}</h2>
        <p className="mt-1 text-xs font-bold text-slate-500">{t('projects.card.updated').replace('{date}', new Date(project.updated_at).toLocaleDateString(locale))}</p>
        {project.description && <p className="mt-3 line-clamp-2 break-words text-sm text-slate-600">{project.description}</p>}
        <div className="mt-auto grid grid-cols-2 gap-2 pt-5 text-sm">
          <Link href={`/editor/${project.id}${lessonQuery}`} prefetch={false} className="studio-primary !px-1"><Edit size={15} />{t('projects.card.edit')}</Link>
          <Link href={`/play/${project.id}`} prefetch={false} className="studio-secondary !px-1"><Play size={15} />{t('projects.card.play')}</Link>
        </div>
      </div>
    </article>
  );
}

function EmptyState({ t, lessonQuery }: { t: Translator; lessonQuery: string }) {
  return (
    <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white shadow-sm mb-6">
        <Sparkles className="w-7 h-7 text-violet-500" />
      </div>
      <h2 className="text-2xl font-black text-slate-900">
        {t('projects.empty.title')}
      </h2>
      <p className="mt-2 text-slate-600 max-w-md mx-auto">
        {t('projects.empty.body')}
      </p>
      <div className="mt-6">
        <Link
          href="/worlds/new"
          className="studio-primary"
        >
          <Sparkles className="w-4 h-4" />
          {t('projects.createWorld')}
        </Link>
        <Link href={'/projects/new' + lessonQuery} className="ml-4 inline-flex items-center text-sm font-semibold text-slate-700 underline underline-offset-4 hover:text-slate-950">
          {t('projects.blankGame')}
        </Link>
      </div>
    </div>
  );
}
