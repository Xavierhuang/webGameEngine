'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Flag, Gamepad2, Loader2, RefreshCw, Search, ShieldCheck, Trash2, Users, UserPlus } from 'lucide-react';
import type { AdminUser, Directory } from '@/lib/auth/adminDirectory';
import { ASSIGNABLE_ROLES } from '@/lib/auth/adminAccess';

const defaults = { q: '', role: '', segment: '', sort: 'recent', hideTests: '0', page: '1' };
const format = new Intl.NumberFormat('en-US');
const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export function UserTable({ initialDirectory }: { initialDirectory: Directory }) {
  const [directory, setDirectory] = useState(initialDirectory);
  const [request, setRequest] = useState<typeof defaults | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const filters = request ?? defaults;
  const { users, total, page, pageSize, summary } = directory;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  const filtered = Boolean(filters.q || filters.role || filters.segment || filters.hideTests === '1');

  function load(changes: Partial<typeof defaults>) {
    setError(null);
    setLoading(true);
    setRequest(prev => ({ ...(prev ?? defaults), page: '1', ...changes }));
  }
  const refresh = () => load({ page: String(page) });

  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/admin/users', {
          method: 'POST', body: new URLSearchParams(request), signal: controller.signal,
        });
        if (!res.ok) throw new Error(res.status === 403 ? 'Admin sign-in required. Reload this page.' : 'Could not load accounts.');
        const result = await res.json();
        if (!controller.signal.aborted) setDirectory(result);
      } catch (e) {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Could not load accounts.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [request]);

  async function update(user: AdminUser, role?: string) {
    if (!user.profile_id || busy || loading) return;
    const confirmEmail = role ? null : window.prompt(
      `This permanently deletes ${user.email} and their ${user.project_count} project(s).\n\nType the email address to confirm.`
    );
    if (!role && !confirmEmail) return;
    setBusy(user.user_id);
    setError(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: role ? 'PATCH' : 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: user.profile_id, ...(role ? { role } : { confirmEmail }) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update this account.');
      refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach the server.');
    } finally {
      setBusy(null);
    }
  }

  const cards = [
    { label: 'Accounts', count: summary.accounts, note: `${format.format(summary.tests)} test accounts`, Icon: Users, color: 'bg-violet-100 text-violet-700' },
    { label: 'New this week', count: summary.joined, note: 'Past 7 days', Icon: UserPlus, color: 'bg-emerald-100 text-emerald-800' },
    { label: 'Projects', count: summary.projects, note: `${format.format(summary.published)} published`, Icon: Gamepad2, color: 'bg-sky-100 text-sky-800' },
    { label: 'Open reports', count: summary.reports, note: 'Awaiting review', Icon: Flag, color: 'bg-amber-100 text-amber-800' },
  ];
  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(({ label, count, note, Icon, color }) => (
          <div key={label} className="studio-panel p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-1 text-sm font-bold text-slate-700">
              {label}<span className={`rounded-xl p-2 ${color}`}><Icon size={18} /></span>
            </div>
            <p className="mt-1 text-3xl font-black tabular-nums text-slate-950">{format.format(count)}</p>
            <p className="mt-1 text-xs font-semibold text-slate-600">{note}</p>
          </div>
        ))}
      </div>
      <section className="studio-panel p-4 sm:p-6" aria-labelledby="accounts-title">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="accounts-title" className="text-xl font-black text-slate-900">Accounts</h2>
          <button className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-bold text-violet-700 hover:bg-violet-50" onClick={refresh} disabled={loading || !!busy}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
        <fieldset disabled={!!busy} className="grid min-w-0 grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-[1fr_145px_165px_170px]">
          <label className="relative col-span-full lg:col-span-1">
            <Search size={17} className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-500" />
            <input type="search" aria-label="Search accounts" maxLength={255} autoComplete="off" value={filters.q}
              onChange={e => load({ q: e.target.value })} placeholder="Search name, username or email"
              className="studio-input text-sm" style={{ paddingLeft: '2.6rem' }} />
          </label>
          <select className="studio-input min-w-0 text-sm" aria-label="Filter by role" value={filters.role} onChange={e => load({ role: e.target.value })}>
            <option value="">All roles</option>
            <option value="owner">Owners</option>
            {ASSIGNABLE_ROLES.map(role => <option key={role} value={role}>{role[0].toUpperCase() + role.slice(1)}</option>)}
          </select>
          <select className="studio-input min-w-0 text-sm" aria-label="Filter accounts" value={filters.segment} onChange={e => load({ segment: e.target.value })}>
            <option value="">All accounts</option>
            <option value="new">Joined in 7 days</option>
            <option value="builders">Has projects</option>
            <option value="empty">No projects</option>
            <option value="published">Has published</option>
          </select>
          <select className="studio-input col-span-2 min-w-0 text-sm md:col-span-1" aria-label="Sort accounts" value={filters.sort} onChange={e => load({ sort: e.target.value })}>
            <option value="recent">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="edits">Latest edit</option>
            <option value="projects">Most projects</option>
            <option value="plays">Most plays</option>
            <option value="name">Name A–Z</option>
          </select>
        </fieldset>
        <div className="my-4 flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <label className="flex items-center gap-2">
            <input type="checkbox" disabled={!!busy} className="size-4 accent-violet-600" checked={filters.hideTests === '1'}
              onChange={e => load({ hideTests: e.target.checked ? '1' : '0' })} />
            Hide test accounts
          </label>
          {filtered && <button className="font-bold text-violet-700" disabled={!!busy} onClick={() => load(defaults)}>Clear filters</button>}
          <span className="ml-auto tabular-nums" aria-live="polite">
            {loading ? 'Loading…' : total ? `${start + 1}–${start + users.length} of ${format.format(total)}` : '0 accounts'}
          </span>
        </div>
        {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 px-4 py-2 text-red-800">{error}</p>}
        <div aria-busy={loading} className="overflow-hidden rounded-2xl border border-slate-200">
          <div className="hidden grid-cols-[minmax(0,1fr)_115px_130px_110px_110px_88px] gap-3 bg-slate-50 px-4 py-3 text-xs font-extrabold text-slate-600 lg:grid">
            <span>Account</span><span>Role</span><span>Projects</span><span>Joined</span><span>Last edit</span><span className="text-right">Actions</span>
          </div>
          <ul className={loading ? 'opacity-60' : ''}>
            {users.map(u => (
              <li key={u.user_id} className="grid grid-cols-2 items-center gap-3 border-t border-slate-100 px-4 py-4 text-sm first:border-t-0 lg:grid-cols-[minmax(0,1fr)_115px_130px_110px_110px_88px]">
                <div className="col-span-2 flex min-w-0 items-center gap-3 lg:col-span-1">
                  <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-violet-100 font-black uppercase text-violet-700">
                    {(u.display_name || u.username || u.email).slice(0,1)}
                  </span>
                  <div className="min-w-0 break-words">
                    <div className="flex flex-wrap items-center gap-1.5 font-extrabold text-slate-900">
                      <span className="break-all">{u.display_name || u.username || 'Unnamed account'}</span>
                      {u.is_owner && <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] text-violet-800"><ShieldCheck size={12} /> OWNER</span>}
                      {u.is_self && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-700">YOU</span>}
                      {u.is_disposable && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800">TEST</span>}
                    </div>
                    <p className="break-all text-xs text-slate-600">{u.username && u.display_name && u.username !== u.display_name && `@${u.username} · `}{u.email}</p>
                  </div>
                </div>
                {u.profile_id ? (
                  <select aria-label={`Role for ${u.email}`} value={u.role ?? ''} disabled={!!busy || loading || u.is_self || !!error}
                    onChange={e => update(u, e.target.value)} className="w-full rounded-xl border border-slate-200 px-2 py-1.5 capitalize disabled:bg-slate-50">
                    {ASSIGNABLE_ROLES.map(role => <option key={role} value={role} disabled={u.is_owner && role !== 'admin'}>{role}</option>)}
                  </select>
                ) : <span className="text-amber-800">No profile</span>}
                <div className="text-slate-800">
                  <b>{u.project_count}</b><span className="lg:hidden"> projects</span> <span className="text-xs">({u.published_count} published)</span>
                  <p className="text-xs text-slate-600">{format.format(u.plays)} plays</p>
                </div>
                <p className="text-xs text-slate-700"><b className="block lg:hidden">Joined</b>{day.format(new Date(u.created_at))}</p>
                <p className="text-xs text-slate-700"><b className="block lg:hidden">Last edit</b>{u.last_edit ? day.format(new Date(u.last_edit)) : '—'}</p>
                <button aria-label={`Delete ${u.email}`} onClick={() => update(u)}
                  disabled={!!busy || loading || !!error || !u.profile_id || u.is_self || u.is_owner || u.role === 'admin'}
                  className="inline-flex items-center justify-center gap-1.5 justify-self-start rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 lg:justify-self-end">
                  {busy === u.user_id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Delete
                </button>
              </li>
            ))}
          </ul>
          {!users.length && <p className="p-8 text-center font-semibold text-slate-600">No accounts match.</p>}
        </div>
        {pages > 1 && <nav aria-label="Account pages" className="mt-4 flex items-center justify-between gap-1 text-sm font-bold">
          <button className="studio-secondary disabled:opacity-50" disabled={page <= 1 || !!busy || loading} onClick={() => load({ page: String(page - 1) })}><ArrowLeft size={15}/> Previous</button>
          <span>{page} / {pages}</span>
          <button className="studio-secondary disabled:opacity-50" disabled={page >= pages || !!busy || loading} onClick={() => load({ page: String(page + 1) })}>Next <ArrowRight size={15}/></button>
        </nav>}
        <p className="mt-4 text-xs leading-5 text-slate-600">
          Last edit shows saved changes in the past 30 days. Dates use UTC. Plays count visits to each creator’s games.
          {' '}Guest profiles with unexpired sessions are counted separately ({format.format(summary.guests)}).
        </p>
      </section>
    </>
  );
}
