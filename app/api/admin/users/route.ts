import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/mysql/server';
import { resolveActor } from '@/lib/auth/actor';
import { requireAdmin, ownerEmails } from '@/lib/auth/admin';
import { AdminDeletionError, deleteAdminAccount } from '@/lib/auth/adminDeletion';
import { canChangeRole, isOwner, type AdminActor } from '@/lib/auth/adminAccess';
import { listAccounts } from '@/lib/auth/adminDirectory';

// Keep account search terms (which can be email addresses) out of URL logs.
export async function POST(request: NextRequest) {
  const actor = await resolveActor(request);
  const admin = await requireAdmin(actor);
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const params = new URLSearchParams(await request.text());
  return directoryResponse(admin, params);
}

export async function GET(request: NextRequest) {
  const actor = await resolveActor(request);
  const admin = await requireAdmin(actor);
  if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  return directoryResponse(admin, request.nextUrl.searchParams);
}

async function directoryResponse(admin: AdminActor, params: URLSearchParams) {
  try {
    const directory = await listAccounts(admin, params);
    return NextResponse.json({
      ...directory,
      actor: { id: admin.id, email: admin.email, isOwner: isOwner(admin, ownerEmails()) },
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    console.error('[admin] Could not load account directory');
    return NextResponse.json({ error: 'Failed to list users' }, { status: 500 });
  }
}

/** Change one account's role. */
export async function PATCH(request: NextRequest) {
  try {
    const actor = await resolveActor(request);
    const admin = await requireAdmin(actor);
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { profileId, role } = await request.json();
    if (!profileId || typeof role !== 'string') {
      return NextResponse.json({ error: 'profileId and role are required' }, { status: 400 });
    }

    const target = await queryOne<{ id: string; role: string; email: string }>(
      `SELECT p.id, p.role, u.email FROM profiles p JOIN users u ON u.id = p.user_id WHERE p.id = ?`,
      [profileId]
    );
    if (!target) return NextResponse.json({ error: 'Account not found' }, { status: 404 });

    const decision = canChangeRole(admin, target, role, ownerEmails());
    if (!decision.ok) return NextResponse.json({ error: decision.reason }, { status: 403 });

    await query('UPDATE profiles SET role = ? WHERE id = ?', [role, profileId]);
    console.info(`[admin] ${admin.email} set role of ${target.email} to ${role}`);
    return NextResponse.json({ success: true, profileId, role });
  } catch (error: any) {
    console.error('Error changing role:', error);
    return NextResponse.json({ error: 'Failed to change role' }, { status: 500 });
  }
}

/**
 * Delete an account and everything it owns.
 *
 * Irreversible, so it refuses unless the caller passes the account's own email
 * back as `confirmEmail` — the same shape as a "type the name to confirm"
 * dialog, enforced on the server where it cannot be skipped.
 */
export async function DELETE(request: NextRequest) {
  try {
    const actor = await resolveActor(request);
    const admin = await requireAdmin(actor);
    if (!admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { profileId, confirmEmail } = await request.json();
    if (!profileId) return NextResponse.json({ error: 'profileId is required' }, { status: 400 });

    const deleted = await deleteAdminAccount(admin, {
      profileId,
      confirmEmail,
      ownerEmails: ownerEmails(),
    });
    console.warn(`[admin] ${admin.email} deleted account ${deleted.email}`);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error instanceof AdminDeletionError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Error deleting account:', error);
    return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 });
  }
}
