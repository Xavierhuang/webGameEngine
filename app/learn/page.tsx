import Link from 'next/link';
import { AppNav } from '@/components/common/AppNav';
import { LessonIcon } from '@/components/tutorials/LessonIcon';
import { resolveCurrentActor } from '@/lib/auth/actor';
import { query } from '@/lib/mysql/server';
import { TUTORIALS, LEVEL_LABELS, type TutorialLevel } from '@/lib/tutorials/catalog';
import { localizeTutorials, levelLabel } from '@/lib/tutorials/translations';
import { Clock, ArrowRight, CircleCheck, Trophy } from 'lucide-react';
import { getTranslator, getLocale } from '@/lib/i18n/server';
import { translate } from '@/lib/i18n/messages';

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: translate(locale, 'meta.learnTitle') };
}

const ORDER: TutorialLevel[] = ['first', 'easy', 'medium'];

export default async function LearnPage() {
  const [actor, t, locale] = await Promise.all([resolveCurrentActor(), getTranslator(), getLocale()]);
  const rows = actor.kind === 'anonymous' ? [] : await query<{ tutorial_id: string; step: number }>(
    'SELECT tutorial_id, step FROM tutorial_progress WHERE profile_id = ?', [actor.profileId],
  ).catch(() => []);
  const progress = new Map(rows.map(row => [row.tutorial_id, Number(row.step)]));
  const tutorials = localizeTutorials(TUTORIALS, locale);

  const completed = tutorials.filter(tut => (progress.get(tut.id) ?? -1) >= tut.steps.length - 1).length;

  // Subtitle interpolates a bolded "Learn" word — split so the bold can move
  // per grammar (Chinese places 学习 in a different position).
  const subtitleTemplate = t('learn.subtitle');
  const [subtitleBefore, subtitleAfter] = subtitleTemplate.includes('{learnBold}')
    ? subtitleTemplate.split('{learnBold}')
    : [subtitleTemplate, ''];

  return (
    <div className="studio-body studio-page">
      <AppNav signedInAs={actor.kind === 'user' ? 'Player' : undefined} />
      <main className="studio-width pb-20 pt-10" id="learn">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-2xl">
            <h1 className="studio-heading">{t('learn.title')}</h1>
            <p className="mt-3 leading-relaxed text-slate-600">
              {subtitleBefore}<strong>{t('learn.learnBold')}</strong>{subtitleAfter}
            </p>
          </div>
          <div className="studio-panel w-full p-5 sm:w-80">
            <div className="flex items-center gap-3 font-extrabold">
              <Trophy className="shrink-0 text-amber-500" />
              {t('learn.completed').replace('{count}', String(completed)).replace('{total}', String(tutorials.length))}
            </div>
            <div className="mt-3 flex gap-1" aria-hidden="true">
              {tutorials.map((lesson, i) => <span key={lesson.id} className={`h-2 flex-1 rounded-full ${i < completed ? 'bg-violet-600' : 'bg-violet-100'}`} />)}
            </div>
          </div>
        </div>
        {ORDER.map((level) => {
          const items = tutorials.filter(tut => tut.level === level);
          if (!items.length) return null;
          return (
            <section key={level} className="mt-9">
              <h2 className="studio-kicker mb-3">{levelLabel(level, locale, LEVEL_LABELS[level])}</h2>
              <div className={items.length < 3 ? 'grid gap-5 md:grid-cols-2' : 'grid gap-5 md:grid-cols-2 xl:grid-cols-3'}>
                {items.map(tut => {
                  const step = progress.get(tut.id) ?? -1;
                  const done = step >= tut.steps.length - 1;
                  const resume = step > 0 && !done;
                  return (
                    <Link key={tut.id} href={`${resume ? '/projects' : '/projects/new'}?tutorial=${encodeURIComponent(tut.id)}`}
                      className={`studio-panel flex flex-col gap-4 p-6 transition hover:!border-violet-400 ${items.length === 1 ? 'md:flex-row md:items-center md:gap-6' : ''}`}>
                      <div className="flex flex-1 items-start gap-3">
                        <LessonIcon id={tut.id} />
                        <div>
                          <h3 className="text-lg font-black">{tut.title}</h3>
                          <p className="mt-1 text-sm leading-relaxed text-slate-600">{tut.summary}</p>
                        </div>
                      </div>
                      <p className={`rounded-xl bg-violet-50 p-3 text-sm font-semibold text-violet-950 ${items.length === 1 ? 'md:w-1/3' : ''}`}>{tut.concept}</p>
                      <div className={`flex flex-wrap items-center justify-between gap-2 ${items.length === 1 ? 'md:flex-col-reverse' : ''}`}>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
                          <Clock size={14} />{t('learn.stepsCount').replace('{minutes}', String(tut.minutes)).replace('{steps}', String(tut.steps.length))}
                        </span>
                        <span className={items.length === 1 ? 'studio-primary' : 'inline-flex items-center gap-1 font-black text-violet-700'}>
                          {done && <CircleCheck size={16} className="text-emerald-500" />}
                          {done ? t('learn.review') : resume ? t('learn.resume') : t('learn.start')} <ArrowRight size={16} />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
