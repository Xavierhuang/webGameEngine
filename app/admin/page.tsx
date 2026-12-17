import Link from 'next/link';
import { listAccounts } from '@/lib/auth/adminDirectory';
import { resolveCurrentActor } from '@/lib/auth/actor';
import { requireAdmin, ownerEmails } from '@/lib/auth/admin';
import { isOwner } from '@/lib/auth/adminAccess';
import { AppNav } from '@/components/common/AppNav';
import { UserTable } from '@/components/admin/UserTable';
import { ShieldAlert, Flag, ShieldCheck } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const actor = await resolveCurrentActor();
  const admin = await requireAdmin(actor);

  if (!admin) {
    return (
      <div className="studio-body studio-page">
        <AppNav />
        <div className="studio-panel mx-auto mt-16 max-w-md p-8 text-center">
          <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-slate-400" />
          <p className="font-bold text-slate-900">Owners and moderators only</p>
          <p className="mt-1 text-sm text-slate-600">
            {actor.kind !== 'anonymous'
              ? 'This account is not an administrator.'
              : 'Sign in with an administrator account to continue.'}
          </p>
          {actor.kind === 'anonymous' && <Link className="studio-primary mt-5" href="/auth/login">Sign in</Link>}
        </div>
      </div>
    );
  }

  const directory = await listAccounts(admin);

  return (
    <div className="studio-body studio-page">
      <AppNav signedInAs={admin.email} />
      <main className="studio-width pb-20 pt-8">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="studio-kicker flex items-center gap-1.5">
              <ShieldCheck size={16} /> {isOwner(admin, ownerEmails()) ? 'Owner console' : 'Admin console'}
            </p>
            <h1 className="studio-heading mt-2">User dashboard</h1>
          </div>
          <Link href="/admin/reports" className="studio-primary">
            <Flag size={17} /> Moderation queue
          </Link>
        </header>
        <UserTable initialDirectory={directory} />
      </main>
    </div>
  );
}
