import { queryOne } from '@/lib/mysql/server';
import { resolveCurrentActor } from '@/lib/auth/actor';
import { listPublicProjects } from '@/lib/auth/publicProjects';
import type { PublicProjectListItem } from '@/lib/auth/publicProjectListItem';
import Link from 'next/link';
import { Play, Search, Heart, GitFork, Sparkles } from 'lucide-react';
import { AppNav } from '@/components/common/AppNav';
import FeaturedWorldTemplates from '@/components/worlds/FeaturedWorldTemplates';
import PublishedWorldCards from '@/components/worlds/PublishedWorldCards';
import { listPublicWorldReleases } from '@/lib/worlds/releaseAccess';
import { getTranslator } from '@/lib/i18n/server';

type Translator = Awaited<ReturnType<typeof getTranslator>>;

const SORTS: Record<string, { labelKey: 'explore.sort.newest' | 'explore.sort.loved' | 'explore.sort.remixed' | 'explore.sort.played'; order: string }> = {
  newest: { labelKey: 'explore.sort.newest', order: 'p.created_at DESC' },
  loved: { labelKey: 'explore.sort.loved', order: 'p.like_count DESC, p.created_at DESC' },
  remixed: { labelKey: 'explore.sort.remixed', order: 'p.remix_count DESC, p.created_at DESC' },
  played: { labelKey: 'explore.sort.played', order: 'p.play_count DESC, p.created_at DESC' },
};

/**
 * The public gallery.
 *
 * Until now the only "gallery" was six hardcoded fake cards on the landing page
 * that linked to /projects/new. This is the real thing: it lists projects that
 * are fully released: public, published, and cleared by moderation. Private
 * World Builder drafts stay owner-only until the later release workflow.
 */
export default async function ExplorePage(props: {
  searchParams?: Promise<{ q?: string; sort?: string }>;
}) {
  const searchParams = await props.searchParams;
  const actor = await resolveCurrentActor();
  const t = await getTranslator();

  const rawQuery = (searchParams?.q ?? '').trim().substring(0, 100);
  const sortKey = searchParams?.sort && SORTS[searchParams.sort] ? searchParams.sort : 'newest';

  // Establish the public-read boundary before any secondary profile query.
  let projects: PublicProjectListItem[] = [];
  try {
    projects = await listPublicProjects({ search: rawQuery, sort: sortKey, limit: 48 });
  } catch (error) {
    console.error('[explore] project query failed:', error);
  }

  // Approved world releases are loaded only after `listPublicProjects` has
  // established the legacy public boundary, and are rendered as their own
  // section. `listPublicProjects` is deliberately not modified and these rows
  // are never merged into it: a release is public because a moderator approved
  // one frozen snapshot, which is a different claim from a project being shared.
  let worldReleases: Awaited<ReturnType<typeof listPublicWorldReleases>> = [];
  try {
    worldReleases = await listPublicWorldReleases({ page: 1, pageSize: 24 });
  } catch (error) {
    console.error('[explore] world release query failed:', error);
  }

  let displayName = 'Guest';
  if (actor.kind !== 'anonymous') {
    try {
      const profile = await queryOne<{ display_name: string | null; username: string | null }>(
        'SELECT display_name, username FROM profiles WHERE id = ?',
        [actor.profileId]
      );
      displayName = profile?.display_name || profile?.username || 'Player';
    } catch {
      displayName = 'Player';
    }
  }

  return (
    <div className="studio-body min-h-screen bg-white bg-gradient-to-b from-violet-50 via-white to-white">
      <AppNav signedInAs={actor.kind !== 'anonymous' ? displayName : undefined} />

      <main className="studio-width pb-20 pt-8 sm:pt-10">
        <div className="mb-6">
          <h1 className="text-4xl font-[family-name:var(--display)] font-semibold tracking-tight sm:text-5xl">{t('explore.title')}</h1>
          <p className="mt-2 font-semibold text-slate-600 sm:text-lg">
            {t('explore.subtitle')}
          </p>
        </div>

        <FeaturedWorldTemplates expanded />

        <PublishedWorldCards releases={worldReleases} />

        <h2 className="mb-5 border-t border-violet-100 pt-7 font-[family-name:var(--display)] text-[1.8rem] font-semibold tracking-tight">{t('explore.community')}</h2>
        <form method="GET" role="search" className="mb-6 flex flex-wrap items-center gap-3">
          <input type="hidden" name="sort" value={sortKey} />
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-violet-500" />
            <input
              type="search"
              name="q"
              aria-label={t('explore.search')}
              defaultValue={rawQuery}
              placeholder={t('explore.search')}
              className="w-full rounded-full border border-violet-200 bg-white py-2.5 pe-4 ps-11 font-semibold outline-none focus:ring-2 focus:ring-violet-400"
            />
          </div>
          <div className="grid w-full grid-cols-2 gap-1.5 text-center sm:flex sm:w-auto sm:flex-wrap">
            {Object.entries(SORTS).map(([key, { labelKey }]) => (
              <Link
                key={key}
                aria-current={key === sortKey ? 'page' : undefined}
                href={`/explore?sort=${key}${rawQuery ? `&q=${encodeURIComponent(rawQuery)}` : ''}`}
                className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                  key === sortKey
                    ? 'bg-violet-600 text-white'
                    : 'border border-violet-100 bg-white hover:bg-violet-50'
                }`}
              >
                {t(labelKey)}
              </Link>
            ))}
          </div>
        </form>

        {projects.length === 0 ? (
          <EmptyState hasQuery={Boolean(rawQuery)} t={t} />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {projects.map((project) => (
              <ExploreCard key={project.id} project={project} t={t} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

/*
 * `t` is threaded in rather than read from a hook: this is a server component,
 * and the card was the one piece of Explore that never got it — so the card's
 * "Play", "by" and "remix of" stayed English inside an otherwise translated
 * page. Visible immediately in Arabic, where three English words sit in the
 * middle of a right-to-left card.
 */
function ExploreCard({ project, t }: { project: PublicProjectListItem; t: Translator }) {
  return (
    <div className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-xl">
      <Link href={`/projects/${project.id}`} className="block">
        <div className="relative h-40 bg-gradient-to-br from-blue-200 via-purple-200 to-pink-200">
          {project.thumbnail_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={project.thumbnail_url}
              alt={project.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-5xl drop-shadow-lg transition-transform group-hover:scale-110">
              {genreEmoji(project.genre)}
            </div>
          )}
          {project.genre && (
            <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
              {project.genre}
            </span>
          )}
        </div>
      </Link>

      <div className="p-4">
        <Link href={`/projects/${project.id}`}>
          <h2 className="truncate font-bold text-slate-900 hover:underline">{project.title}</h2>
        </Link>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {t('project.by')} {project.author.display_name || project.author.username || 'Someone'}
        </p>

        {project.parent && (
          <p className="mt-1.5 truncate text-xs text-slate-400">
            <GitFork className="mr-1 inline h-3 w-3" />
            {t('project.remixedFrom')} {project.parent.title}
          </p>
        )}

        <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Heart className="h-3.5 w-3.5" />
            {project.like_count ?? 0}
          </span>
          <span className="inline-flex items-center gap-1">
            <GitFork className="h-3.5 w-3.5" />
            {project.remix_count ?? 0}
          </span>
          <span className="inline-flex items-center gap-1">
            <Play className="h-3.5 w-3.5" />
            {project.play_count ?? 0}
          </span>
        </div>

        <Link
          href={`/play/${project.id}`}
          className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3 py-2 text-sm font-extrabold text-white transition hover:bg-violet-700"
        >
          <Play className="h-3.5 w-3.5" />
          {t('project.play')}
        </Link>
      </div>
    </div>
  );
}

function EmptyState({ hasQuery, t }: { hasQuery: boolean; t: Translator }) {
  return (
    <div className="rounded-3xl border border-violet-100 bg-violet-50/70 px-6 py-10 text-center">
      <Sparkles className="mx-auto mb-3 h-8 w-8 text-violet-500" />
      <p className="text-xl font-black">
        {hasQuery ? t('explore.empty.search') : t('explore.empty.title')}
      </p>
      {!hasQuery && <p className="mx-auto mt-1 max-w-md text-slate-600">{t('explore.empty.body')}</p>}
      <Link
        href={hasQuery ? '/explore' : '/projects/new'}
        className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-5 py-2.5 font-bold text-white transition hover:bg-violet-700"
      >
        {hasQuery ? t('explore.clear') : t('explore.makeAGame')}
      </Link>
    </div>
  );
}

function genreEmoji(genre: string | null | undefined): string {
  switch ((genre ?? '').toLowerCase()) {
    case 'platformer': return '🏃';
    case 'puzzle': return '🧩';
    case 'adventure': return '🗺️';
    case 'racing': return '🏎️';
    case 'arcade': return '🕹️';
    default: return '🎮';
  }
}
