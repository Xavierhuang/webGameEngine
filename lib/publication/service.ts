/**
 * Immutable publication snapshots for ordinary projects.
 *
 * Migration 008 created `publication_snapshots` for exactly this and nothing
 * ever wrote to it: a published game was whatever the live graph happened to
 * be, so an edit after approval went public with the next play and the
 * review meant nothing a minute later.
 *
 * Now approval captures the graph. Strangers play the approved snapshot;
 * the owner keeps editing the live graph; "Update the public version"
 * captures a new snapshot as `moderation_pending`, and the previous one
 * stays public until a moderator approves or rejects the update. Exactly
 * one row per project is `published` with `stale_at IS NULL`.
 *
 * Every write here runs on a transaction connection the caller owns, so an
 * approval and its snapshot land together or not at all.
 */

import { randomUUID } from 'crypto';
import { query, queryOne } from '../mysql/server';
import type { TransactionConnection } from '../mysql/transaction';
import {
  hashProjectSnapshot,
  loadProjectSnapshot,
  type ProjectSnapshot,
} from '../projects/projectSnapshot';

export type PublicationStatus = 'moderation_pending' | 'published' | 'rejected';

export interface CapturedPublication {
  snapshotId: string;
  contentHash: string;
  revision: number;
  /** True when a row with this content already existed and was updated in place. */
  reused: boolean;
}

/**
 * Capture the project's current graph as a publication snapshot in `status`.
 * Content-addressed: re-submitting an unchanged project updates the existing
 * row rather than adding a duplicate.
 */
export async function capturePublicationSnapshot(
  connection: TransactionConnection,
  projectId: string,
  status: PublicationStatus,
): Promise<CapturedPublication> {
  const snapshot = await loadProjectSnapshot(connection, projectId);
  if (!snapshot) throw new Error(`Project ${projectId} not found while capturing a publication snapshot`);
  const contentHash = hashProjectSnapshot(snapshot);
  const revision = Number(snapshot.project.revision ?? 0);

  const [existingRows] = await connection.execute(
    'SELECT id FROM publication_snapshots WHERE project_id = ? AND content_hash = ? FOR UPDATE',
    [projectId, contentHash],
  );
  const existing = (existingRows as Array<{ id: string }>)[0];

  if (status === 'published') {
    // Exactly one current published snapshot per project.
    await connection.execute(
      `UPDATE publication_snapshots SET stale_at = CURRENT_TIMESTAMP
        WHERE project_id = ? AND moderation_status = 'published' AND stale_at IS NULL AND content_hash <> ?`,
      [projectId, contentHash],
    );
  }

  if (existing) {
    await connection.execute(
      `UPDATE publication_snapshots
          SET moderation_status = ?, stale_at = NULL,
              moderated_at = CASE WHEN ? = 'moderation_pending' THEN moderated_at ELSE CURRENT_TIMESTAMP END,
              published_at = CASE WHEN ? = 'published' THEN CURRENT_TIMESTAMP ELSE published_at END
        WHERE id = ?`,
      [status, status, status, existing.id],
    );
    return { snapshotId: existing.id, contentHash, revision, reused: true };
  }

  const snapshotId = randomUUID();
  await connection.execute(
    `INSERT INTO publication_snapshots
       (id, project_id, snapshot_json, content_hash, moderation_status, moderated_at, published_at)
     VALUES (?, ?, ?, ?, ?,
             CASE WHEN ? = 'moderation_pending' THEN NULL ELSE CURRENT_TIMESTAMP END,
             CASE WHEN ? = 'published' THEN CURRENT_TIMESTAMP ELSE NULL END)`,
    [snapshotId, projectId, JSON.stringify(snapshot), contentHash, status, status, status],
  );
  return { snapshotId, contentHash, revision, reused: false };
}

/** Decide a pending update: publish it (retiring the previous one) or reject it. */
export async function decidePublicationSnapshot(
  connection: TransactionConnection,
  snapshotId: string,
  decision: 'published' | 'rejected',
): Promise<{ projectId: string } | null> {
  const [rows] = await connection.execute(
    'SELECT id, project_id, moderation_status FROM publication_snapshots WHERE id = ? FOR UPDATE',
    [snapshotId],
  );
  const row = (rows as Array<{ id: string; project_id: string; moderation_status: string }>)[0];
  if (!row || row.moderation_status !== 'moderation_pending') return null;

  if (decision === 'published') {
    await connection.execute(
      `UPDATE publication_snapshots SET stale_at = CURRENT_TIMESTAMP
        WHERE project_id = ? AND moderation_status = 'published' AND stale_at IS NULL AND id <> ?`,
      [row.project_id, snapshotId],
    );
  }
  await connection.execute(
    `UPDATE publication_snapshots
        SET moderation_status = ?, moderated_at = CURRENT_TIMESTAMP,
            published_at = CASE WHEN ? = 'published' THEN CURRENT_TIMESTAMP ELSE published_at END
      WHERE id = ?`,
    [decision, decision, snapshotId],
  );
  return { projectId: row.project_id };
}

/** The snapshot strangers play. Null for projects published before snapshots existed. */
export async function loadPublishedSnapshot(projectId: string): Promise<{ snapshotId: string; revision: number; snapshot: ProjectSnapshot } | null> {
  const row = await queryOne<{ id: string; snapshot_json: unknown }>(
    `SELECT id, snapshot_json FROM publication_snapshots
      WHERE project_id = ? AND moderation_status = 'published' AND stale_at IS NULL
      ORDER BY published_at DESC LIMIT 1`,
    [projectId],
  );
  if (!row) return null;
  const snapshot = typeof row.snapshot_json === 'string' ? JSON.parse(row.snapshot_json) : row.snapshot_json;
  if (!snapshot || typeof snapshot !== 'object') return null;
  return { snapshotId: row.id, revision: Number((snapshot as ProjectSnapshot).project?.revision ?? 0), snapshot: snapshot as ProjectSnapshot };
}

export interface PublicationState {
  /** Revision of the snapshot strangers currently play, or null if none captured. */
  publishedRevision: number | null;
  /** Revision of an update waiting for review, or null. */
  pendingRevision: number | null;
  /** Revision of a rejected update newer than the published one, or null. */
  rejectedRevision: number | null;
}

/** What the share dialog needs to say "your latest edits are / are not public". */
export async function loadPublicationState(projectId: string): Promise<PublicationState> {
  const rows = await query<{ moderation_status: string; revision: number | string | null; stale_at: unknown }>(
    `SELECT moderation_status, stale_at,
            JSON_EXTRACT(snapshot_json, '$.project.revision') AS revision
       FROM publication_snapshots
      WHERE project_id = ?
      ORDER BY created_at DESC`,
    [projectId],
  );
  const state: PublicationState = { publishedRevision: null, pendingRevision: null, rejectedRevision: null };
  for (const row of rows) {
    const revision = row.revision === null ? null : Number(row.revision);
    if (row.moderation_status === 'published' && !row.stale_at && state.publishedRevision === null) state.publishedRevision = revision;
    if (row.moderation_status === 'moderation_pending' && state.pendingRevision === null) state.pendingRevision = revision;
    if (row.moderation_status === 'rejected' && state.rejectedRevision === null) state.rejectedRevision = revision;
  }
  if (state.rejectedRevision !== null && state.publishedRevision !== null && state.rejectedRevision <= state.publishedRevision) {
    state.rejectedRevision = null;
  }
  return state;
}

/** Pending updates for the moderation queue. */
export async function listPendingPublicationUpdates() {
  return query<{
    snapshot_id: string; project_id: string; title: string; created_at: unknown;
    author_name: string | null; author_username: string | null; revision: number | string | null;
  }>(
    `SELECT ps.id AS snapshot_id, ps.project_id, ps.created_at,
            JSON_EXTRACT(ps.snapshot_json, '$.project.revision') AS revision,
            p.title, author.display_name AS author_name, author.username AS author_username
       FROM publication_snapshots ps
       JOIN projects p ON p.id = ps.project_id
       LEFT JOIN profiles author ON author.id = p.owner_id
      WHERE ps.moderation_status = 'moderation_pending'
        AND p.visibility = 'public' AND p.moderation_status = 'published'
      ORDER BY ps.created_at ASC
      LIMIT 100`,
  );
}
