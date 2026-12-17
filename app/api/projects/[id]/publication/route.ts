import { NextRequest, NextResponse } from 'next/server';
import { queryOne, withTransaction } from '@/lib/mysql/server';
import { resolveActor } from '@/lib/auth/actor';
import { AccessError, requireProjectEdit } from '@/lib/auth/access';
import { capturePublicationSnapshot, loadPublicationState } from '@/lib/publication/service';

/**
 * GET: what the share dialog tells the owner — which revision strangers are
 * playing, whether an update is waiting for review, whether one was rejected.
 *
 * POST: "Update the public version". Captures the current graph as a pending
 * publication snapshot. Only for a project that is already published; a
 * first publication goes through the visibility toggle and the admin queue.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const actor = await resolveActor(request);
    await requireProjectEdit(actor, id);
    const [state, row] = await Promise.all([
      loadPublicationState(id),
      queryOne<{ revision: number | string }>('SELECT revision FROM projects WHERE id = ?', [id]),
    ]);
    return NextResponse.json({ ...state, currentRevision: Number(row?.revision ?? 0) });
  } catch (error) {
    if (error instanceof AccessError) {
      return NextResponse.json({ error: 'Project not found' }, { status: error.status });
    }
    console.error('[publication] state failed:', error);
    return NextResponse.json({ error: 'Failed to read publication state' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const actor = await resolveActor(request);
    const authorized = await requireProjectEdit(actor, id);
    const project = authorized.project;
    const published =
      project.visibility === 'public' &&
      (project.is_published === true || project.is_published === 1) &&
      project.moderation_status === 'published';
    if (!published) {
      return NextResponse.json(
        { error: 'not_published', reason: 'Share the game publicly first; updates are for games that are already public.' },
        { status: 409 },
      );
    }
    const captured = await withTransaction((connection) => capturePublicationSnapshot(connection, id, 'moderation_pending'));
    return NextResponse.json({ ok: true, pendingRevision: captured.revision, reused: captured.reused });
  } catch (error) {
    if (error instanceof AccessError) {
      return NextResponse.json({ error: 'Project not found' }, { status: error.status });
    }
    console.error('[publication] resubmit failed:', error);
    return NextResponse.json({ error: 'Failed to submit the update' }, { status: 500 });
  }
}
