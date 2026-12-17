'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Shuffle, Sparkles, Trophy, Puzzle, Map, Flag, Joystick, Gamepad2, LockKeyhole, GraduationCap } from 'lucide-react';
import { AppNav } from '@/components/common/AppNav';
import { ProjectCover } from '@/components/projects/ProjectCover';
import { getTutorial } from '@/lib/tutorials/catalog';
import { localizeTutorial } from '@/lib/tutorials/translations';
import { useLocale } from '@/components/common/LocaleProvider';
import { useTranslator } from '@/components/common/LocaleProvider';
import type { MessageKey } from '@/lib/i18n/messages';
import { ensureGuestSession } from '@/lib/auth/guestSessionClient';

// Random game name pool — adjective + noun combos so /projects/new is
// zero-input: a kid lands here and can immediately hit "Create Game" without
// typing anything. Hitting refresh (or the shuffle button) rerolls.
const TITLE_ADJECTIVES = [
  'Super', 'Magic', 'Sparkly', 'Turbo', 'Ninja', 'Space',
  'Rainbow', 'Silly', 'Cosmic', 'Bouncy', 'Sneaky', 'Mighty',
  'Rocket', 'Dragon', 'Robot', 'Pixel',
];
const TITLE_NOUNS = [
  'Adventure', 'Quest', 'Racer', 'Runner', 'Kingdom', 'Playground',
  'Island', 'Party', 'Castle', 'Rescue', 'Chase', 'Treasure',
  'Jungle', 'Voyage',
];
/*
 * New projects start with no description.
 *
 * They used to get a random one from a list, and two of those described
 * specific gameplay — "Collect coins, dodge enemies, save the day!" sat above
 * an empty field containing one character and a platform. A child reads that,
 * looks at the screen, and concludes their game is broken. It was reported
 * exactly that way: "what should I see in the screen?"
 *
 * A random *title* is a friendly nudge and can't be wrong. A description is a
 * claim about contents, and a wrong claim costs trust the moment it is
 * compared with the screen. Blank, with a placeholder inviting them to write
 * one when they have something to describe.
 */
const GENRES: { value: string; labelKey: MessageKey; icon: typeof Map }[] = [
  { value: 'platformer', labelKey: 'newProject.genre.platformer', icon: Trophy },
  { value: 'puzzle',     labelKey: 'newProject.genre.puzzle',     icon: Puzzle },
  { value: 'adventure',  labelKey: 'newProject.genre.adventure',  icon: Map },
  { value: 'racing',     labelKey: 'newProject.genre.racing',     icon: Flag },
  { value: 'arcade',     labelKey: 'newProject.genre.arcade',     icon: Joystick },
  { value: 'other',      labelKey: 'newProject.genre.other',      icon: Gamepad2 },
];

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const randomTitle = () => `${pick(TITLE_ADJECTIVES)} ${pick(TITLE_NOUNS)}`;
const randomDefaults = () => ({
  title: randomTitle(),
  description: '',
  genre: pick(GENRES.filter((g) => g.value !== 'other')).value,
});

export default function NewProjectPage() {
  // useSearchParams() forces client-side rendering; Next 14 requires a
  // Suspense boundary around any component that reads it so the outer page
  // can still be statically prerendered.
  return (
    <Suspense fallback={null}>
      <NewProjectPageInner />
    </Suspense>
  );
}

function NewProjectPageInner() {
  const t = useTranslator();
  // Server-render placeholder defaults so hydration matches; useEffect below
  // rerolls to a fresh random combo the moment the client mounts.
  const [title, setTitle] = useState('My Awesome Game');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('platformer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  const locale = useLocale();
  const selected = GENRES.find((item) => item.value === genre) ?? GENRES[0];
  const tutorial = getTutorial(searchParams.get('tutorial') ?? '');
  const lesson = tutorial ? localizeTutorial(tutorial, locale) : null;

  useEffect(() => {
    const d = randomDefaults();
    setTitle(d.title);
    setDescription(d.description);
    // Landing gallery cards pass ?genre= so "Start building this idea" preselects
    // the right genre. Only override if the query value is one we recognize.
    const requestedGenre = searchParams?.get('genre');
    if (requestedGenre && GENRES.some((g) => g.value === requestedGenre)) {
      setGenre(requestedGenre);
    } else {
      setGenre(d.genre);
    }
  }, [searchParams]);

  const shuffle = () => {
    const next = randomTitle();
    // Guarantee a new name even if the random draw repeats.
    setTitle(next === title ? (next.startsWith('Super ') ? 'Magic ' : 'Super ') + next.split(' ')[1] : next);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !title.trim()) return;
    setLoading(true);
    setError(null);

    try {
      await ensureGuestSession();
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          genre: genre || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || t('newProject.error.default'));
      }

      if (data.project?.id) {
        router.push(
          tutorial
            ? `/editor/${data.project.id}?tutorial=${encodeURIComponent(tutorial.id)}`
            : `/editor/${data.project.id}`,
        );
        return;
      }
      throw new Error(t('newProject.error.default'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('newProject.error.default'));
      setLoading(false);
    }
  };

  return (
    <div className="studio-body studio-page">
      <AppNav />
      <main className="mx-auto max-w-6xl px-5 pb-14 pt-7 sm:px-9">
        <Link href="/projects" className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-violet-700">
          <ArrowLeft size={17} className="rtl:rotate-180" />{t('newProject.back')}
        </Link>
        <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1.45fr_1fr] lg:gap-14">
          <form onSubmit={handleCreate} className="studio-panel space-y-5 p-5 sm:space-y-6 sm:p-9">
            <header>
              <span className="studio-kicker">{t('newProject.eyebrow')}</span>
              <h1 className="studio-heading mt-1">{t('newProject.title')}</h1>
            </header>
            {lesson && (
              <div className="flex items-center gap-3 rounded-2xl bg-violet-50 p-4 font-bold text-violet-800">
                <GraduationCap aria-hidden />{lesson.title}
              </div>
            )}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="game-name" className="font-extrabold">{t('newProject.field.title')}</label>
                <button type="button" onClick={shuffle} title={t('newProject.shuffleTitle')} className="inline-flex items-center gap-2 rounded-lg bg-violet-50 px-3 py-1.5 text-sm font-extrabold text-violet-700 hover:bg-violet-100">
                  <Shuffle size={16} />{t('newProject.shuffle')}
                </button>
              </div>
              <input type="text" id="game-name" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={50}
                className="studio-input text-lg font-bold" placeholder={t('newProject.field.titlePlaceholder')} />
            </div>
            <fieldset>
              <legend className="mb-2 font-extrabold">{t('newProject.field.genre')}</legend>
              <div className="grid grid-cols-3 gap-2">
                {GENRES.map(({ value, labelKey, icon: Icon }) => (
                  <button key={value} type="button" aria-pressed={genre === value} onClick={() => setGenre(value)}
                    className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-slate-100 px-1 py-3 text-xs font-extrabold text-slate-600 transition hover:border-violet-200 aria-pressed:border-violet-500 aria-pressed:bg-violet-50 aria-pressed:text-violet-700 sm:flex-row sm:text-sm">
                    <Icon size={20} aria-hidden />{t(labelKey)}
                  </button>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor="game-description" className="mb-2 block font-extrabold">{t('newProject.field.description')}</label>
              <textarea id="game-description" value={description} onChange={(e) => setDescription(e.target.value)}
                maxLength={500} rows={3} className="studio-input resize-y" placeholder={t('newProject.field.descriptionPlaceholder')} />
            </div>
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-800">{error}</p>}
            <button type="submit" disabled={loading || !title.trim()} className="studio-primary w-full">
              <Sparkles size={20} />{loading ? t('newProject.submitLoading') : t('newProject.submit')}
            </button>
          </form>
          <aside className="lg:pt-10">
            <p className="studio-kicker mb-3">{t('newProject.cover')}</p>
            <div className="studio-panel overflow-hidden">
              <div className="relative aspect-video">
                <ProjectCover genre={genre} />
                <span className="absolute bottom-4 start-4 rounded-full bg-white px-4 py-1.5 text-sm font-extrabold shadow-sm">{t(selected.labelKey)}</span>
              </div>
              <div className="space-y-2 break-words p-6">
                <h2 className="font-[family-name:var(--display)] text-3xl font-semibold">{title.trim() || t('newProject.field.titlePlaceholder')}</h2>
                {description.trim() && <p className="line-clamp-4 font-semibold text-slate-600">{description}</p>}
                <p className="flex items-center gap-2 pt-2 text-sm font-bold text-emerald-700"><LockKeyhole size={16} />{t('home.safety.tile.private')}</p>
              </div>
            </div>
            <Link href="/worlds/new" className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-violet-200 bg-violet-50 p-5 font-black text-violet-800 hover:bg-violet-100">
              {t('newProject.createWorld')}<ArrowRight size={20} className="rtl:rotate-180" />
            </Link>
          </aside>
        </div>
      </main>
    </div>
  );
}
