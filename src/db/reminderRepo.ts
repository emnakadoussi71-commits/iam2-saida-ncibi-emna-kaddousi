import type { StudyReminder } from '@/types/models';
import { getDatabase } from './database';

interface ReminderRow {
  id: string;
  user_id: string;
  title: string;
  course_id: string | null;
  hour: number;
  minute: number;
  enabled: number;
  notification_id: string | null;
  days_label: string;
  created_at: string;
  updated_at: string;
}

function mapReminderRow(row: ReminderRow): StudyReminder {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    courseId: row.course_id,
    hour: row.hour,
    minute: row.minute,
    enabled: row.enabled === 1,
    notificationId: row.notification_id,
    daysLabel: row.days_label,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getRemindersForUser(userId: string): Promise<StudyReminder[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ReminderRow>(
    'SELECT * FROM study_reminders WHERE user_id = ? ORDER BY hour ASC, minute ASC',
    [userId]
  );
  return rows.map(mapReminderRow);
}

export async function createReminder(params: {
  userId: string;
  title: string;
  courseId?: string | null;
  hour: number;
  minute: number;
  enabled: boolean;
  notificationId: string | null;
  daysLabel?: string;
}): Promise<StudyReminder> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  const id = `rem_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const daysLabel = params.daysLabel ?? 'Every day';

  await db.runAsync(
    `INSERT INTO study_reminders (
      id, user_id, title, course_id, hour, minute, enabled, notification_id,
      days_label, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      params.userId,
      params.title,
      params.courseId ?? null,
      params.hour,
      params.minute,
      params.enabled ? 1 : 0,
      params.notificationId,
      daysLabel,
      now,
      now,
    ]
  );

  return {
    id,
    userId: params.userId,
    title: params.title,
    courseId: params.courseId ?? null,
    hour: params.hour,
    minute: params.minute,
    enabled: params.enabled,
    notificationId: params.notificationId,
    daysLabel,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateReminderToggle(
  reminderId: string,
  enabled: boolean,
  notificationId: string | null
): Promise<void> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE study_reminders
     SET enabled = ?, notification_id = ?, updated_at = ?
     WHERE id = ?`,
    [enabled ? 1 : 0, notificationId, now, reminderId]
  );
}

export async function deleteReminder(reminderId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM study_reminders WHERE id = ?', [reminderId]);
}
