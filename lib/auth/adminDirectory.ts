import 'server-only';
import { query, queryOne } from '../mysql/server';
import { isDisposableAccount, isOwner, type AdminActor } from './adminAccess';
import { ownerEmails } from './admin';

const PAGE_SIZE = 20;
const ACCOUNT_JOIN = `FROM users u LEFT JOIN profiles p ON p.user_id = u.id AND p.profile_kind = 'user'`;
const TEST_ACCOUNT = "(u.email LIKE '%@example.com' OR u.email LIKE '%@temp.local')";

interface DirectoryRow {
  user_id: string;
  profile_id: string | null;
  email: string;
  display_name: string | null;
  username: string | null;
  role: string | null;
  created_at: Date;
  last_edit: Date | null;
  project_count: number;
  published_count: number;
  plays: number;
}

export type AdminUser = Omit<DirectoryRow, 'created_at' | 'last_edit'> & {
  created_at: string;
  last_edit: string | null;
  is_owner: boolean;
  is_disposable: boolean;
  is_self: boolean;
};

export type Directory = {
  users: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
  summary: {
    accounts: number; joined: number; guests: number; projects: number;
    published: number; reports: number; tests: number;
  };
};

/** Only called after requireAdmin. Guest sessions have no account and are counted separately. */
export async function listAccounts(admin: AdminActor, params = new URLSearchParams()): Promise<Directory> {
  const owners = ownerEmails();
  const term = params.get('q')?.trim().slice(0, 255);
  const role = params.get('role');
  const filters: string[] = [];
  const bindings: string[] = [];
  if (term) {
    filters.push('(LOCATE(?, u.email) > 0 OR LOCATE(?, p.username) > 0 OR LOCATE(?, p.display_name) > 0)');
    bindings.push(term, term, term);
  }
  if (role === 'owner') {
    filters.push(owners.length ? `LOWER(u.email) IN (${owners.map(() => '?').join(',')})` : 'FALSE');
    bindings.push(...owners);
  } else if (role) {
    filters.push('p.role = ?');
    bindings.push(role);
  }
  if (params.get('hideTests') === '1') filters.push(`NOT ${TEST_ACCOUNT}`);
  const hasProjects = 'EXISTS (SELECT 1 FROM projects owned WHERE owned.owner_id = p.id)';
  switch (params.get('segment')) {
    case 'new': filters.push('u.created_at >= NOW() - INTERVAL 7 DAY'); break;
    case 'builders': filters.push(hasProjects); break;
    case 'empty': filters.push(`NOT ${hasProjects}`); break;
    case 'published': filters.push(`EXISTS (SELECT 1 FROM projects game WHERE game.owner_id = p.id
        AND game.visibility = 'public' AND game.moderation_status = 'published')`); break;
  }
  const where = filters.length ? 'WHERE ' + filters.join(' AND ') : '';
  let order = 'u.created_at DESC';
  switch (params.get('sort')) {
    case 'name': order = "COALESCE(NULLIF(p.display_name, ''), NULLIF(p.username, ''), u.email) ASC"; break;
    case 'oldest': order = 'u.created_at ASC'; break;
    case 'projects': order = 'project_count DESC'; break;
    case 'plays': order = 'plays DESC'; break;
    case 'edits': order = 'last_edit DESC'; break;
  }

  const [count, totals] = await Promise.all([
    queryOne<{ n: number }>(`SELECT COUNT(*) AS n ${ACCOUNT_JOIN} ${where}`, bindings),
    queryOne<Directory['summary']>(`
      SELECT COUNT(*) AS accounts, SUM(u.created_at >= NOW() - INTERVAL 7 DAY) AS joined,
             SUM(${TEST_ACCOUNT}) AS tests,
             (SELECT COUNT(DISTINCT profile_id) FROM guest_sessions
               WHERE revoked_at IS NULL AND expires_at > NOW()) AS guests,
             (SELECT COUNT(*) FROM reports WHERE status = 'open') AS reports,
             (SELECT COUNT(*) FROM projects) AS projects,
             (SELECT COUNT(*) FROM projects WHERE visibility = 'public'
                AND moderation_status = 'published') AS published
        FROM users u`),
  ]);
  const total = Number(count?.n ?? 0);
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.max(1, Math.min(lastPage, Math.floor(Number(params.get('page')) || 1)));
  // Aggregate separately so many edits never multiply project or play counts.
  // Committed commands identify their author. A visitor playing a game does
  // not count as its creator making an edit.
  const rows = await query<DirectoryRow>(`
    SELECT u.id AS user_id, p.id AS profile_id, u.email, p.display_name, p.username, p.role, u.created_at,
           COALESCE(g.project_count, 0) AS project_count, COALESCE(g.published_count, 0) AS published_count,
           COALESCE(g.plays, 0) AS plays, e.last_edit
      ${ACCOUNT_JOIN}
      LEFT JOIN (
        SELECT pr.owner_id, COUNT(*) AS project_count, SUM(pr.play_count) AS plays,
               SUM(pr.visibility = 'public' AND pr.moderation_status = 'published') AS published_count
          FROM projects pr GROUP BY pr.owner_id
      ) g ON g.owner_id = p.id
      LEFT JOIN (
        SELECT actor_key, MAX(created_at) AS last_edit FROM project_commands
          WHERE status = 'committed' AND created_at >= NOW() - INTERVAL 30 DAY GROUP BY actor_key
      ) e ON e.actor_key = CONCAT('user:', u.id)
      ${where}
      ORDER BY ${order}, u.id ASC
      LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`, bindings);

  return {
    total, page, pageSize: PAGE_SIZE,
    summary: {
      accounts: Number(totals?.accounts ?? 0), guests: Number(totals?.guests ?? 0),
      joined: Number(totals?.joined ?? 0), tests: Number(totals?.tests ?? 0),
      projects: Number(totals?.projects ?? 0), published: Number(totals?.published ?? 0),
      reports: Number(totals?.reports ?? 0),
    },
    users: rows.map(row => ({
      ...row,
      created_at: new Date(row.created_at).toISOString(),
      last_edit: row.last_edit ? new Date(row.last_edit).toISOString() : null,
      project_count: Number(row.project_count), published_count: Number(row.published_count), plays: Number(row.plays),
      is_owner: isOwner(row, owners), is_disposable: isDisposableAccount(row.email), is_self: admin.id === row.profile_id,
    })),
  };
}
