'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';
import '@fontsource-variable/fredoka';
import '@fontsource-variable/nunito';
import { PALETTE } from './design';
import { SignOutButton } from './SignOutButton';
import { LocaleSwitcher } from './LocaleSwitcher';
import { useTranslator, useLocale } from './LocaleProvider';

/**
 * Sticky top nav shared by every page (landing, projects, auth).
 *
 * A client component: it is rendered from both server pages and the client
 * page at app/projects/new, so it must not import next/headers. The locale
 * arrives via LocaleProvider, which the root layout feeds from the server.
 *
 * Below the lg breakpoint (<1024px) the horizontal link row is replaced with
 * a hamburger button that opens a slide-down panel — previously the nav
 * links simply disappeared on phones with no replacement, so mobile users
 * could not reach Explore / My Games / Learn / For Parents from anywhere.
 */
export function AppNav({
  signedInAs,
}: {
  /** Display name to show in the top-right when the user is signed in. */
  signedInAs?: string;
} = {}) {
  const locale = useLocale();
  const t = useTranslator();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close the mobile panel on Escape and when the viewport widens past the
  // desktop breakpoint (so a rotate-to-landscape doesn't leave a stuck sheet).
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    const onResize = () => {
      if (window.matchMedia('(min-width: 1024px)').matches) setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [mobileOpen]);

  return (
    <nav className="studio-nav sticky top-0 z-40 border-b border-indigo-100/70 bg-white">
      <div className="studio-width flex min-h-16 items-center justify-between gap-3 py-2 lg:min-h-[76px]">
        <Link href="/">
          <Wordmark name={t('common.brand')} />
        </Link>
        <div className="hidden lg:flex flex-wrap items-center justify-center gap-1 text-sm font-extrabold xl:gap-4 xl:text-base">
          <NavLink href="/explore">{t('nav.explore')}</NavLink>
          <NavLink href="/projects">{t('nav.myGames')}</NavLink>
          <NavLink href="/learn">{t('nav.learn')}</NavLink>
          <NavLink href="/#safety">{t('nav.forParents')}</NavLink>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <LocaleSwitcher current={locale} compact />
          {signedInAs ? (
            <span className="hidden sm:inline-flex items-center gap-2 text-sm font-bold text-slate-700 px-3 py-1.5 rounded-full bg-slate-100">
              <span
                className="inline-block w-2 h-2 rounded-full"
                style={{ background: PALETTE.control }}
              />
              <Link className="max-w-24 truncate hover:text-violet-700" href="/projects?profile=open#profile" title={t('projects.profile')}>{signedInAs}</Link>
              {/* The logout endpoint existed but nothing in the UI called it —
                  there was no way to sign out of the product. */}
              <SignOutButton label={t('nav.signOut')} />
            </span>
          ) : (
            <Link
              href="/auth/login"
              className="hidden sm:inline-block font-extrabold hover:text-violet-700 px-2 py-1.5"
            >
              {t('nav.signIn')}
            </Link>
          )}
          <Link
            href="/projects/new"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#7044ed] px-3 py-2.5 text-center text-sm font-black leading-tight text-white transition hover:bg-violet-700 sm:px-5 sm:py-3 sm:text-base"
          >
            <Plus className="hidden h-5 w-5 sm:block" strokeWidth={3} aria-hidden />
            <span className="hidden min-[360px]:inline lg:hidden xl:inline">{t('nav.startBuilding')}</span>
            <span className="min-[360px]:hidden lg:inline xl:hidden">{t('nav.create')}</span>
          </Link>
          {/* Hamburger — visible only when the desktop nav row is hidden. */}
          <button
            type="button"
            aria-label={mobileOpen ? t('home.menu.close') : t('home.menu.open')}
            aria-expanded={mobileOpen}
            aria-controls="app-nav-mobile"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden inline-flex shrink-0 items-center justify-center w-10 h-10 rounded-lg hover:bg-violet-50 focus-visible:ring-2 focus-visible:ring-violet-600"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile panel — slides down from the bottom of the nav bar. */}
      {mobileOpen && (
        <div
          id="app-nav-mobile"
          className="lg:hidden max-h-[80dvh] overflow-y-auto border-t border-slate-200 bg-white shadow-lg"
        >
          <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col text-base font-medium text-slate-700">
            <MobileLink href="/worlds/new" onClick={() => setMobileOpen(false)}>{t('worlds.create')}</MobileLink>
            <MobileLink href="/explore" onClick={() => setMobileOpen(false)}>{t('nav.explore')}</MobileLink>
            <MobileLink href="/projects" onClick={() => setMobileOpen(false)}>{t('nav.myGames')}</MobileLink>
            <MobileLink href="/learn" onClick={() => setMobileOpen(false)}>{t('nav.learn')}</MobileLink>
            <MobileLink href="/#safety" onClick={() => setMobileOpen(false)}>{t('nav.forParents')}</MobileLink>
            <div className="my-2 h-px bg-slate-100" />
            {signedInAs ? (
              <div className="flex items-center justify-between px-3 py-2">
                <span className="inline-flex items-center gap-2">
                  <span
                    className="inline-block w-2 h-2 rounded-full"
                    style={{ background: PALETTE.control }}
                  />
                  <Link href="/projects?profile=open#profile" onClick={() => setMobileOpen(false)}>{signedInAs}</Link>
                </span>
                <SignOutButton label={t('nav.signOut')} />
              </div>
            ) : (
              <MobileLink href="/auth/login" onClick={() => setMobileOpen(false)}>{t('nav.signIn')}</MobileLink>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

function MobileLink({
  href,
  children,
  onClick,
}: {
  href: string;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="px-3 py-3 rounded-md hover:bg-slate-100 min-h-[44px] flex items-center"
    >
      {children}
    </Link>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="px-2 py-2 rounded-lg hover:bg-violet-50 hover:text-violet-700 xl:px-3">
      {children}
    </Link>
  );
}

export function Wordmark({ name }: { name: string }) {
  return <span className="studio-brand"><LogoMark />{name}</span>;
}

export function LogoMark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dims = size === 'sm' ? 'size-6' : size === 'lg' ? 'size-14' : 'size-8 sm:size-10';
  return (
    <svg aria-hidden="true" className={`shrink-0 ${dims}`} viewBox="0 0 44 44" fill="none">
      <path fill="#7044ED" d="M18.6 2a7 7 0 0 1 6.8 0L38 9a7 7 0 0 1 3.6 6v14A7 7 0 0 1 38 35l-12.6 7a7 7 0 0 1-6.8 0L6 35a7 7 0 0 1-3.6-6V15A7 7 0 0 1 6 9Z" />
      <path fill="#9B7BFF" d="M18.6 2a7 7 0 0 1 6.8 0L38 9q1.5.8 2.3 2L22 21 3.7 11Q4.5 9.8 6 9Z" />
      <path fill="#5127C5" d="M22 21 40.3 11q1.3 1.8 1.3 4v14A7 7 0 0 1 38 35l-12.6 7a7 7 0 0 1-3.4.88Z" />
      <path fill="white" d="M15.7 15.1c0-1.6 1.8-2.6 3.2-1.8l12.3 7.1a2.1 2.1 0 0 1 0 3.7l-12.3 7.1c-1.4.8-3.2-.2-3.2-1.8Z"/>
    </svg>
  );
}
