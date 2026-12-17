import { randomUUID } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import type { TransactionConnection } from '../mysql/transaction';

/** Only accept a single, bare mailbox for transactional delivery. */
export function accountEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return null;
  return email;
}

/**
 * Some installations have the original after_user_insert trigger. Use the
 * profile it created for this specific user. A collision on username must
 * roll back enrollment, never update another user's profile.
 */
export async function enrollmentProfile(connection: TransactionConnection, userId: string) {
  const [rows] = await connection.execute<RowDataPacket[]>(
    'SELECT id FROM profiles WHERE user_id = ? FOR UPDATE', [userId],
  );
  if (rows[0]) return String(rows[0].id);
  const profileId = randomUUID();
  await connection.execute('INSERT INTO profiles (id, user_id) VALUES (?, ?)', [profileId, userId]);
  return profileId;
}
