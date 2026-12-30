import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { SESSION_LABELS } from '@/constants/sessionLabels';
import type { SessionWithRace } from '@/types';

export type EnableRemindersResult =
  | { status: 'enabled'; count: number }
  | { status: 'unavailable' }
  | { status: 'permission-denied' }
  | { status: 'no-sessions' };

interface UpcomingReminder {
  title: string;
  body: string;
  date: Date;
  raceId: string;
}

function isSettingsReminder(notification: Notifications.NotificationRequest) {
  const data = notification.content.data;
  return (
    data?.reminderSource === 'settings' ||
    (data?.reminderSource == null && data?.raceId == null)
  );
}

function createUpcomingReminders(sessions: SessionWithRace[]): UpcomingReminder[] {
  const now = Date.now();
  const reminders: UpcomingReminder[] = [];

  for (const session of sessions) {
    const startsAt = new Date(session.startsAt);
    if (Number.isNaN(startsAt.getTime())) continue;

    const reminderAt = new Date(startsAt.getTime() - 15 * 60 * 1000);
    if (reminderAt.getTime() <= now) continue;

    reminders.push({
      title: `${SESSION_LABELS[session.type]} begint binnenkort`,
      body: session.race.name,
      date: reminderAt,
      raceId: session.raceId,
    });
  }

  return reminders.sort((a, b) => a.date.getTime() - b.date.getTime());
}

async function cancelSettingsReminders() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter(isSettingsReminder)
      .map((notification) =>
        Notifications.cancelScheduledNotificationAsync(notification.identifier),
      ),
  );
}

export async function disableSessionReminders(): Promise<void> {
  await cancelSettingsReminders();
}

export async function enableSessionReminders(
  sessions: SessionWithRace[],
): Promise<EnableRemindersResult> {
  if (Platform.OS === 'web') return { status: 'unavailable' };

  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) {
    permission = await Notifications.requestPermissionsAsync();
  }

  if (!permission.granted) return { status: 'permission-denied' };

  const reminders = createUpcomingReminders(sessions);
  if (reminders.length === 0) return { status: 'no-sessions' };

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const existingSettingsReminders = scheduled.filter(isSettingsReminder);
  const newReminderIds: string[] = [];

  try {
    for (const reminder of reminders.slice(0, 60)) {
      const identifier = await Notifications.scheduleNotificationAsync({
        content: {
          title: reminder.title,
          body: reminder.body,
          data: {
            raceId: reminder.raceId,
            reminderSource: 'settings',
          },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminder.date,
        },
      });
      newReminderIds.push(identifier);
    }

    await Promise.all(
      existingSettingsReminders.map((notification) =>
        Notifications.cancelScheduledNotificationAsync(notification.identifier),
      ),
    );
  } catch (error) {
    await Promise.all(
      newReminderIds.map((identifier) =>
        Notifications.cancelScheduledNotificationAsync(identifier),
      ),
    );
    throw error;
  }

  return { status: 'enabled', count: Math.min(reminders.length, 60) };
}
