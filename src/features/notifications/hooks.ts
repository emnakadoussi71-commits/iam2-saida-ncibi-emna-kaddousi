import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createReminder,
  deleteReminder,
  getRemindersForUser,
  updateReminderToggle,
} from '@/db/reminderRepo';
import type { StudyReminder } from '@/types/models';
import {
  cancelScheduledNotification,
  scheduleDailyStudyNotification,
} from './notificationService';

export function useStudyReminders(userId: string | undefined) {
  return useQuery({
    queryKey: ['study-reminders', userId],
    queryFn: () => (userId ? getRemindersForUser(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  });
}

export function useCreateStudyReminder(userId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      title: string;
      hour: number;
      minute: number;
      courseId?: string | null;
      daysLabel?: string;
    }) => {
      if (!userId) throw new Error('Please sign in first.');

      const notificationId = await scheduleDailyStudyNotification({
        title: `Study time: ${input.title}`,
        body: 'Open LearnNow to continue your next lesson and keep your streak alive.',
        hour: input.hour,
        minute: input.minute,
      });

      return createReminder({
        userId,
        title: input.title,
        courseId: input.courseId ?? null,
        hour: input.hour,
        minute: input.minute,
        enabled: true,
        notificationId,
        daysLabel: input.daysLabel ?? 'Every day',
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['study-reminders', userId] });
    },
  });
}

export function useToggleStudyReminder(userId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reminder,
      enabled,
    }: {
      reminder: StudyReminder;
      enabled: boolean;
    }) => {
      let nextNotificationId: string | null = null;
      if (enabled) {
        nextNotificationId = await scheduleDailyStudyNotification({
          title: `Study time: ${reminder.title}`,
          body: 'Open LearnNow to continue your next lesson.',
          hour: reminder.hour,
          minute: reminder.minute,
        });
      } else {
        await cancelScheduledNotification(reminder.notificationId);
      }
      await updateReminderToggle(reminder.id, enabled, nextNotificationId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['study-reminders', userId] });
    },
  });
}

export function useDeleteStudyReminder(userId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (reminder: StudyReminder) => {
      await cancelScheduledNotification(reminder.notificationId);
      await deleteReminder(reminder.id);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['study-reminders', userId] });
    },
  });
}
