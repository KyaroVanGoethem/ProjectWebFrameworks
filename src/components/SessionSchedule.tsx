import { StyleSheet, Text, View } from 'react-native';

import { SESSION_LABELS } from '@/constants/sessionLabels';
import { useThemeStyles } from '@/context/ThemeContext';
import type { ThemeColors } from '@/constants/theme';
import type { RaceSession } from '@/types';

interface Session {
  label: string;
  startsAt: Date;
}

interface SessionDay {
  key: string;
  weekday: string;
  sessions: Session[];
}

const TIME_ZONE = 'Europe/Brussels';

function getSessions(sessions: RaceSession[]): Session[] {
  return sessions
    .map((session) => ({
      label: SESSION_LABELS[session.type],
      startsAt: new Date(session.startsAt),
    }))
    .filter((session) => !Number.isNaN(session.startsAt.getTime()))
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

function getSessionDays(sessions: RaceSession[]): SessionDay[] {
  const groups = new Map<string, SessionDay>();

  for (const session of getSessions(sessions)) {
    const dateParts = new Intl.DateTimeFormat('en-CA', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(session.startsAt);
    const dateValues = Object.fromEntries(
      dateParts.map((part) => [part.type, part.value]),
    );
    const key = `${dateValues.year}-${dateValues.month}-${dateValues.day}`;
    let group = groups.get(key);

    if (!group) {
      const weekday = new Intl.DateTimeFormat('nl-BE', {
        weekday: 'long',
        timeZone: TIME_ZONE,
      }).format(session.startsAt);

      group = {
        key,
        weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1),
        sessions: [],
      };
      groups.set(key, group);
    }

    group.sessions.push(session);
  }

  return [...groups.values()];
}

function formatSessionTime(date: Date): string {
  return new Intl.DateTimeFormat('nl-BE', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

export function SessionSchedule({ sessions }: { sessions: RaceSession[] }) {
  const { styles } = useThemeStyles(createStyles);
  const sessionsByDay = getSessionDays(sessions);

  if (sessionsByDay.length === 0) {
    return <Text style={styles.empty}>Geen sessietijden beschikbaar.</Text>;
  }

  return sessionsByDay.map((day, index) => (
    <View
      key={day.key}
      style={[styles.row, index < sessionsByDay.length - 1 && styles.rowBorder]}
    >
      <Text style={styles.weekday}>{day.weekday}</Text>
      <View style={styles.sessionList}>
        {day.sessions.map((session) => (
          <Text key={session.label} style={styles.sessionText}>
            {session.label} ({formatSessionTime(session.startsAt)})
          </Text>
        ))}
      </View>
    </View>
  ));
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 14,
      padding: 16,
    },
    rowBorder: {
      borderBottomColor: colors.border,
      borderBottomWidth: 1,
    },
    weekday: {
      width: 92,
      color: colors.muted,
      fontSize: 15,
      fontWeight: '600',
    },
    sessionList: {
      flex: 1,
      gap: 8,
    },
    sessionText: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '600',
    },
    empty: {
      color: colors.muted,
      padding: 16,
    },
  });
}
