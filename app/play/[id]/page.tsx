import { query, queryOne } from '@/lib/mysql/server';
import { notFound } from 'next/navigation';
import { resolveCurrentActor } from '@/lib/auth/actor';
import { requireProjectView } from '@/lib/auth/access';
import GamePlayer from '@/components/player/GamePlayer';
import type { Project } from '@/types/game';
import { CommandServiceError, writePlaySnapshot } from '@/lib/projects/commandService';
import type { ProjectSnapshot } from '@/lib/projects/projectSnapshot';
import { loadPublishedSnapshot } from '@/lib/publication/service';

interface PlayPageProps {
  params: Promise<{ id: string }>;
}

export default async function PlayPage({ params }: PlayPageProps) {
  const { id } = await params;
  const actor = await resolveCurrentActor();
  let authorized;
  try {
    authorized = await requireProjectView(actor, id);
  } catch {
    notFound();
  }

  // A stranger plays the version a moderator approved, not the live graph:
  // edits after approval wait for review. The owner and moderators see the
  // live graph so they can check what they are about to publish. Projects
  // published before snapshots existed (the seeded examples) fall back to
  // the live graph.
  const rendered = authorized.access.reason === 'published'
    ? (await loadPublishedSnapshot(id)) ?? (await createRenderedPlaySnapshot(id))
    : await createRenderedPlaySnapshot(id);
  if (!rendered) notFound();

  const worldIdentity = await queryOne<{ project_id: string; template_id: string; template_version: number | string }>(
    'SELECT project_id, template_id, template_version FROM project_worlds WHERE project_id = ?',
    [id],
  );

  // Count the play. `play_count` and `last_played_at` have been rendered in the
  // UI since the initial schema but nothing ever wrote to them. Owners playing
  // their own game don't inflate the count.
  if (!authorized.access.isOwner) {
    try {
      await query(
        'UPDATE projects SET play_count = play_count + 1, last_played_at = CURRENT_TIMESTAMP WHERE id = ?',
        [id]
      );
    } catch (error) {
      console.error('[play] failed to record play count:', error);
    }
  }

  const projectData = {
    ...rendered.snapshot.project,
    scenes: rendered.snapshot.scenes.map((scene) => ({
      ...scene,
      game_objects: scene.objects,
    })),
  };

  return (
    <GamePlayer
      project={projectData as unknown as Project}
      missionReporting={worldIdentity ? { projectId: id, revision: rendered.revision, snapshotId: rendered.snapshotId } : undefined}
      worldIdentity={worldIdentity ? {
        templateId: worldIdentity.template_id,
        templateVersion: worldIdentity.template_version,
      } : undefined}
    />
  );
}

async function createRenderedPlaySnapshot(projectId: string): Promise<{
  snapshotId: string;
  revision: number;
  snapshot: ProjectSnapshot;
} | null> {
  // The revision read is merely the optimistic precondition; writePlaySnapshot
  // locks it, captures one immutable graph, and reports a conflict if an edit
  // won the race. Rendering always reads that captured graph, never live rows.
  for (let attempt = 0; attempt < 2; attempt++) {
    const project = await queryOne<{ revision: number | string }>('SELECT revision FROM projects WHERE id = ?', [projectId]);
    if (!project) return null;
    try {
      const written = await writePlaySnapshot({ projectId, expectedRevision: Number(project.revision) });
      const row = await queryOne<{ snapshot_json: unknown }>(
        'SELECT snapshot_json FROM project_play_snapshots WHERE id = ? AND project_id = ?',
        [written.snapshotId, projectId],
      );
      if (!row) return null;
      const snapshot = typeof row.snapshot_json === 'string' ? JSON.parse(row.snapshot_json) : row.snapshot_json;
      if (!snapshot || typeof snapshot !== 'object') return null;
      return { snapshotId: written.snapshotId, revision: written.revision, snapshot: snapshot as ProjectSnapshot };
    } catch (error) {
      if (error instanceof CommandServiceError && error.httpStatus === 409) continue;
      throw error;
    }
  }
  return null;
}
