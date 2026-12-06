import type { Env } from '../functions/lib/types';
import { POSE_COUNT, r2PhotoKey } from '../functions/lib/security';
import { purgeRoomAssets, type RoomRow } from '../functions/lib/roomSecurity';

interface LegacySession {
  token: string;
}

export default {
  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    const now = Date.now();
    const expiredRooms = await env.DB.prepare(
      'SELECT room_id FROM rooms WHERE expires_at <= ? OR status = ? LIMIT 100',
    )
      .bind(now, 'closed')
      .all<Pick<RoomRow, 'room_id'>>();

    for (const room of expiredRooms.results ?? []) {
      await purgeRoomAssets(env, room.room_id);
      await env.DB.prepare('DELETE FROM rooms WHERE room_id = ?').bind(room.room_id).run();
    }

    await env.DB.prepare(
      `UPDATE rooms
       SET code_hash = NULL, code_expires_at = NULL, pending_session_hash = NULL,
           join_status = CASE WHEN join_status = 'pending' THEN 'rejected' ELSE join_status END,
           revoked_at = CASE WHEN join_status = 'pending' THEN ? ELSE revoked_at END
       WHERE code_expires_at <= ? AND status != 'completed' AND status != 'closed'`,
    )
      .bind(now, now)
      .run();

    await env.DB.prepare(
      'DELETE FROM room_join_attempts WHERE updated_at < ?',
    )
      .bind(now - 24 * 60 * 60 * 1000)
      .run();

    const expiredSessions = await env.DB.prepare(
      'SELECT token FROM sessions WHERE expires_at <= ? LIMIT 100',
    )
      .bind(now)
      .all<LegacySession>();
    for (const session of expiredSessions.results ?? []) {
      const keys: string[] = [];
      for (let index = 0; index < POSE_COUNT; index++) {
        keys.push(r2PhotoKey(session.token, 'creator', index), r2PhotoKey(session.token, 'friend', index));
      }
      await env.PHOTOS_BUCKET.delete(keys);
      await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(session.token).run();
    }
  },
};
