import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight, BookOpen, Bot, Check, Coins, Gamepad2, LockKeyhole,
  MessageCircleOff, Move, ShieldCheck, Sparkles,
} from 'lucide-react';
import { AppNav, Wordmark } from '@/components/common/AppNav';
import { getLocale } from '@/lib/i18n/server';
import { translate, type MessageKey } from '@/lib/i18n/messages';
import { getAuthenticatedUser } from '@/lib/mysql/server';
import { TUTORIALS } from '@/lib/tutorials/catalog';
import { localizeTutorial } from '@/lib/tutorials/translations';
import FeaturedWorldTemplates from '@/components/worlds/FeaturedWorldTemplates';
import styles from './home.module.css';

type Translator = (key: MessageKey) => string;

export default async function Home() {
  const [locale, user] = await Promise.all([getLocale(), getAuthenticatedUser()]);
  const t: Translator = (key) => translate(locale, key);

  return (
    <div className={`studio-body ${styles.home}`}>
      <AppNav signedInAs={user ? user.display_name || user.username || 'Player' : undefined} />
      <main>
        <Hero t={t} />
        <FeaturedWorldTemplates />
        <Lessons locale={locale} t={t} />
        <Parents t={t} />
      </main>
      <footer className={styles.footer}>
        <div className="studio-width">
          <Link href="/"><Wordmark name={t('common.brand')} /></Link>
          <Link href="/projects/new">{t('home.footer.link.startProject')}</Link>
          <Link href="/explore">{t('nav.explore')}</Link>
          <Link href="/learn">{t('nav.learn')}</Link>
          <Link href="/auth/signup">{t('home.footer.link.createAccount')}</Link>
          <Link href="/privacy">{t('privacy.title')}</Link>
          <small>{t('home.footer.copyright').replace('{year}', String(new Date().getFullYear()))}</small>
        </div>
      </footer>
    </div>
  );
}

function Hero({ t }: { t: Translator }) {
  return (
    <section className={styles.hero}>
      <div className={`studio-width ${styles.heroInner}`}>
        <div className={styles.intro}>
          <h1>
            {t('home.hero.title.line1')}{' '}
            <span>
              <bdi>{t('home.hero.title.line2')}</bdi>
              <svg aria-hidden="true" className={styles.swash} viewBox="0 0 390 24" preserveAspectRatio="none">
                <path fill="#ffbf29" d="M3 17C78-3 281-7 381 12c13 3 9 8-1 7C245 9 124 11 8 24c-8 0-10-4-5-7Z" />
              </svg>
              <svg aria-hidden="true" className={styles.rays} viewBox="0 0 55 57" fill="none">
                <path d="M8 26 15 5M23 34 44 15M30 49 51 45" stroke="#ffb520" strokeWidth="7" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p><bdi>{t('home.hero.subtitle')}</bdi></p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/worlds/new" prefetch={false}>
              <Sparkles size={22} strokeWidth={2.5} aria-hidden />
              {t('worlds.create')}
            </Link>
            <Link className={styles.secondary} href="/explore">
              <Gamepad2 size={24} strokeWidth={2.4} aria-hidden />
              {t('home.hero.cta.explore')}
            </Link>
          </div>
          <div className={styles.perks}>
            <span><Check size={16} strokeWidth={3.5} aria-hidden />{t('home.hero.free')}</span>
            <span><Check size={16} strokeWidth={3.5} aria-hidden />{t('home.hero.browser')}</span>
          </div>
        </div>
        <div className={styles.scene} aria-hidden="true">
          <svg className={styles.orbit} viewBox="0 0 850 530" fill="none">
            <path d="M8 400C-20 121 542-12 728 75c238 111-26 334-378 398" stroke="#a192ee" strokeWidth="2.5" strokeDasharray="8 12" strokeLinecap="round" />
            <path fill="#9574fc" d="M117 75q3 19 18 20-15 3-18 22-3-19-18-22 15-1 18-20ZM766 338q2 16 16 18-14 2-16 17-2-15-15-17 13-2 15-18Z" />
          </svg>
          <Image src="/worlds/fox.webp" width={1536} height={1024} alt="" preload unoptimized />
        </div>
      </div>
      <svg aria-hidden="true" className={styles.wave} viewBox="0 0 1440 60" preserveAspectRatio="none">
        <path fill="white" d="M0 14C371 100 835-34 1440 26V60H0Z" />
      </svg>
    </section>
  );
}

const LESSON_ICONS = { 'first-game': Move, 'collect-coins': Coins, 'talk-to-ai': Bot };

function Lessons({ t, locale }: { t: Translator; locale: string }) {
  return (
    <section id="learn" className={styles.lessons}>
      <div className={`studio-width ${styles.split}`}>
        <div>
          <BookOpen size={36} color="#7143e6" aria-hidden />
          <h2>{t('home.learn.title')}</h2>
          <p>{t('home.learn.copy')}</p>
          <Link className={styles.inlineLink} href="/learn">
            {t('home.learn.all')} <ArrowRight size={19} aria-hidden />
          </Link>
        </div>
        <div className={styles.lessonList}>
          {TUTORIALS.map((tutorial) => {
            const Icon = LESSON_ICONS[tutorial.id as keyof typeof LESSON_ICONS];
            if (!Icon) return null;
            const lesson = localizeTutorial(tutorial, locale);
            return (
              <Link key={lesson.id} href={`/projects/new?tutorial=${encodeURIComponent(lesson.id)}`}>
                <span><Icon size={24} aria-hidden /></span>
                <div>
                  <h3>{lesson.title}</h3>
                  <small>{t('learn.stepsCount').replace('{minutes}', String(lesson.minutes)).replace('{steps}', String(lesson.steps.length))}</small>
                </div>
                <ArrowRight size={20} aria-hidden />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Parents({ t }: { t: Translator }) {
  return (
    <section className={`studio-width ${styles.split} ${styles.parents}`} id="safety">
      <div>
        <span className={styles.eyebrow}><ShieldCheck size={23} aria-hidden />{t('home.safety.eyebrow')}</span>
        <h2>{t('home.safety.title')}</h2>
        <p>{t('home.safety.copy')}</p>
        <Link className={styles.inlineLink} href="/privacy">{t('privacy.title')} <ArrowRight size={19} aria-hidden /></Link>
      </div>
      <ul>
        <li><LockKeyhole aria-hidden />{t('home.safety.tile.private')}</li>
        <li><Bot aria-hidden />{t('home.safety.tile.moderated')}</li>
        <li><MessageCircleOff aria-hidden />{t('home.safety.tile.noChat')}</li>
      </ul>
    </section>
  );
}
