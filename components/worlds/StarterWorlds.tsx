'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Layers, LoaderCircle, Play, Plus } from 'lucide-react';
import { useTranslator } from '@/components/common/LocaleProvider';
import { ensureGuestSession } from '@/lib/auth/guestSessionClient';
import { loadWorldPreview } from '@/components/worlds/loadWorldPreview';
import type { WorldTemplateCardData } from '@/components/worlds/WorldTemplateCard';
import type { Project } from '@/types/game';
import styles from './StarterWorlds.module.css';

type Starter = Pick<WorldTemplateCardData, 'id' | 'version' | 'title' | 'genre' | 'cardArt'> & {
  details?: { description: string; missionCount: number };
};
type Preview = {
  Dialog: typeof import('@/components/worlds/WorldTemplatePreview').default;
  world: Starter;
  project: Project;
};

function buildUrl(world: Starter) {
  return `/worlds/new?template=${encodeURIComponent(world.id)}`;
}

export default function StarterWorlds({ worlds, expanded }: { worlds: Starter[]; expanded: boolean }) {
  const t = useTranslator();
  const track = useRef<HTMLUListElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const close = useCallback(() => setPreview(null), []);

  useEffect(() => {
    const list = track.current;
    if (!list) return;
    const update = () => {
      const distance = Math.abs(list.scrollLeft);
      setAtStart(distance < 2);
      setAtEnd(distance + list.clientWidth >= list.scrollWidth - 2);
    };
    const observer = new ResizeObserver(update);
    observer.observe(list);
    list.addEventListener('scroll', update);
    return () => {
      observer.disconnect();
      list.removeEventListener('scroll', update);
    };
  }, []);

  function scroll(direction: number) {
    const list = track.current;
    if (!list || list.children.length < 2) return;
    const [first, next] = list.children;
    const step = next.getBoundingClientRect().left - first.getBoundingClientRect().left;
    list.scrollBy({ left: step * direction });
  }

  async function openPreview(world: Starter, button: HTMLButtonElement) {
    if (pending) return;
    trigger.current = button;
    setPending(world.id);
    setFailed(false);
    try {
      // Keep the 3D player and guest session off the initial page load.
      const [{ default: Dialog }, project] = await Promise.all([
        import('@/components/worlds/WorldTemplatePreview'),
        ensureGuestSession().then(() => loadWorldPreview(world, t('home.worlds.previewError'))),
      ]);
      setPreview({ Dialog, world, project });
    } catch {
      setFailed(true);
    } finally {
      setPending(null);
    }
  }

  return (
    <section className={`${styles.worlds} ${expanded ? styles.expanded : 'studio-width'}`} aria-labelledby="worlds-title">
      <div className={styles.sectionHeading}>
        <h2 id="worlds-title"><Layers size={32} strokeWidth={2.5} aria-hidden />{t('home.worlds.title')}</h2>
        <div className={styles.controls} hidden={atStart && atEnd}>
          <button type="button" disabled={atStart} onClick={() => scroll(-1)} aria-label={t('home.worlds.previous')}>
            <ChevronLeft aria-hidden />
          </button>
          <button type="button" disabled={atEnd} onClick={() => scroll(1)} aria-label={t('home.worlds.next')}>
            <ChevronRight aria-hidden />
          </button>
        </div>
      </div>
      {failed && <p role="alert" className="pb-3 font-bold text-rose-700">{t('home.worlds.previewError')}</p>}
      <ul className={styles.track} ref={track}>
        {worlds.map((world) => (
          <li key={world.id} className={styles.card}>
            <button
              type="button"
              aria-label={`${t('worlds.card.preview')} ${world.title}`}
              aria-haspopup="dialog"
              aria-disabled={!!pending}
              aria-busy={pending === world.id}
              onClick={(event) => openPreview(world, event.currentTarget)}
            >
              <Image src={world.cardArt} width={832} height={468} alt="" unoptimized />
              <span>{pending === world.id
                ? <LoaderCircle className="motion-safe:animate-spin" size={22} aria-hidden />
                : <Play size={18} fill="currentColor" strokeWidth={3} aria-hidden />}</span>
            </button>
            <Link href={buildUrl(world)} prefetch={false} aria-label={`${t('worlds.card.choose')} ${world.title}`}>
              <div>
                <h3>{world.title}</h3>
                {world.details ? (
                  <>
                    <p>{world.details.description}</p>
                    <small>{t('worlds.card.missions').replace('{count}', String(world.details.missionCount))}</small>
                  </>
                ) : <p>{world.genre}</p>}
              </div>
              <ArrowRight size={20} strokeWidth={2.5} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <Link className={styles.inlineLink} href={expanded ? '/worlds/new' : '/projects/new'}>
        <Plus size={20} aria-hidden />
        {expanded ? t('worlds.create') : t('home.learn.blank')}
      </Link>
      {preview && (
        <preview.Dialog
          template={preview.world}
          project={preview.project}
          closeLabel={t('common.close')}
          previewLabel={t('worlds.card.preview')}
          onClose={close}
          returnFocusRef={trigger}
          action={<Link className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-bold text-white hover:bg-violet-500" href={buildUrl(preview.world)}>{t('worlds.create')}</Link>}
        />
      )}
    </section>
  );
}
