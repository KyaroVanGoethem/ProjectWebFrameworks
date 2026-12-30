import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Notifications from 'expo-notifications';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getCountryFlagUrl } from '@/constants/countryFlags';
import { SESSION_LABELS } from '@/constants/sessionLabels';
import { useThemeStyles } from '@/context/ThemeContext';
import { useQuery } from '@/hooks/useQuery';
import type { ThemeColors } from '@/constants/theme';
import { SessionSchedule } from '@/components/SessionSchedule';
import { fetchCircuitDetail } from '@/services/races';

function isCircuitReminder(
  notification: Notifications.NotificationRequest,
  raceId: string,
): boolean {
  const data = notification.content.data;
  return (
    data?.raceId === raceId &&
    (data.reminderSource === 'circuit' || data.reminderSource == null)
  );
}

function formatCircuitLength(value: number | null): string {
  return value == null ? 'Onbekend' : `${value.toFixed(3)} km`;
}

export default function CircuitDetailScreen() {
  const router = useRouter();
  const { colors, styles } = useThemeStyles(createStyles);
  const { id, season } = useLocalSearchParams<{ id: string; season?: string }>();
  const circuitSeason = Number(season) === 2027 ? 2027 : 2026;

  const loadCircuitDetail = useCallback(
    () => fetchCircuitDetail(id, circuitSeason),
    [id, circuitSeason],
  );
  const { data, loading, error } = useQuery(loadCircuitDetail);

  const race = data?.race;
  const flagUrl = getCountryFlagUrl(race?.circuit.country);
  const [reminderSet, setReminderSet] = useState(false);
  const [reminderLoading, setReminderLoading] = useState(false);
  const [reminderCheckError, setReminderCheckError] = useState<string | null>(null);
  const [failedCircuitImageUrl, setFailedCircuitImageUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function checkExistingReminder() {
      if (!race) return;

      try {
        const scheduled = await Notifications.getAllScheduledNotificationsAsync();
        const exists = scheduled.some((notification) =>
          isCircuitReminder(notification, race.id),
        );

        if (active) {
          setReminderSet(exists);
          setReminderCheckError(null);
        }
      } catch (checkError) {
        if (active) {
          setReminderCheckError(
            checkError instanceof Error
              ? checkError.message
              : 'Bestaande herinneringen controleren is mislukt.',
          );
        }
      }
    }

    void checkExistingReminder();

    return () => {
      active = false;
    };
  }, [race]);

  async function setRaceReminder() {
    if (!race) return;

    if (Platform.OS === 'web') {
      Alert.alert('Niet beschikbaar', 'Herinneringen werken alleen in de mobiele app.');
      return;
    }

    try {
      setReminderLoading(true);

      let permission = await Notifications.getPermissionsAsync();
      if (!permission.granted) {
        permission = await Notifications.requestPermissionsAsync();
      }

      if (!permission.granted) {
        Alert.alert(
          'Toestemming nodig',
          'Sta meldingen toe om herinneringen te ontvangen.',
        );
        return;
      }

      const upcomingSessions = (data?.sessions ?? [])
        .map((session) => ({
          label: SESSION_LABELS[session.type],
          startsAt: new Date(session.startsAt),
        }))
        .filter(
          (session) =>
            !Number.isNaN(session.startsAt.getTime()) &&
            session.startsAt.getTime() - 15 * 60 * 1000 > Date.now(),
        );

      if (upcomingSessions.length === 0) {
        Alert.alert(
          'Geen toekomstige sessies',
          'Er zijn geen toekomstige sessies in de kalender om voor te herinneren.',
        );
        return;
      }

      const existing = await Notifications.getAllScheduledNotificationsAsync();
      const existingForRace = existing.filter((notification) =>
        isCircuitReminder(notification, race.id),
      );

      await Promise.all(
        existingForRace.map((notification) =>
          Notifications.cancelScheduledNotificationAsync(notification.identifier),
        ),
      );

      for (const session of upcomingSessions.slice(0, 60)) {
        const reminderDate = new Date(session.startsAt.getTime() - 15 * 60 * 1000);

        await Notifications.scheduleNotificationAsync({
          content: {
            title: `${session.label} begint binnenkort`,
            body: race.name,
            data: { raceId: race.id, reminderSource: 'circuit' },
            sound: true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: reminderDate,
          },
        });
      }

      setReminderSet(true);
      Alert.alert(
        'Herinneringen ingesteld',
        'Je krijgt 15 minuten voor elke toekomstige sessie een melding.',
      );
    } catch (scheduleError) {
      Alert.alert(
        'Herinneringen instellen mislukt',
        scheduleError instanceof Error
          ? scheduleError.message
          : 'Er ging iets mis bij het plannen van meldingen.',
      );
    } finally {
      setReminderLoading(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.container}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name='chevron-back' size={25} color={colors.accent} />
          <Text style={styles.backText}>Terug</Text>
        </Pressable>

        {loading ? (
          <Text style={styles.message}>Circuitgegevens laden...</Text>
        ) : error ? (
          <Text style={styles.error}>Laden mislukt: {error.message}</Text>
        ) : !race ? (
          <Text style={styles.message}>Circuit niet gevonden.</Text>
        ) : (
          <>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
            >
              <Text style={styles.title}>
                {race.circuit.name.replace(/\s+circuit$/i, '').toUpperCase()}
              </Text>

              <View style={styles.mapCard}>
                {race.circuit.imageUrl &&
                race.circuit.imageUrl !== failedCircuitImageUrl ? (
                  <Image
                    source={{ uri: race.circuit.imageUrl }}
                    style={styles.circuitImage}
                    contentFit='contain'
                    accessibilityLabel={`${race.circuit.name} circuitkaart`}
                    onError={() => setFailedCircuitImageUrl(race.circuit.imageUrl)}
                  />
                ) : (
                  <>
                    <Ionicons name='map-outline' size={44} color={colors.muted} />
                    <Text style={styles.mapText}>
                      {race.circuit.imageUrl &&
                      failedCircuitImageUrl === race.circuit.imageUrl
                        ? 'Circuitkaart kon niet worden geladen.'
                        : 'Circuitkaart wordt later toegevoegd'}
                    </Text>
                  </>
                )}
                {flagUrl && (
                  <Image
                    source={{ uri: flagUrl }}
                    style={styles.circuitFlag}
                    contentFit='contain'
                    accessibilityLabel={`${race.circuit.country} vlag`}
                  />
                )}
              </View>

              <Text style={styles.sectionTitle}>CIRCUIT INFO</Text>

              <View style={styles.infoRow}>
                <View style={styles.infoCard}>
                  <Text style={styles.infoLabel}>Lengte</Text>
                  <Text style={styles.infoValue}>
                    {formatCircuitLength(race.circuit.lengthKm)}
                  </Text>
                </View>

                <View style={styles.infoCard}>
                  <Text style={styles.infoLabel}>Aantal rondes</Text>
                  <Text style={styles.infoValue}>{race.laps ?? 'Onbekend'}</Text>
                </View>
              </View>

              <Text style={styles.sectionTitle}>SESSIETIJDEN</Text>
              {reminderCheckError && (
                <Text style={styles.error}>{reminderCheckError}</Text>
              )}

              <View style={styles.sessionsCard}>
                <SessionSchedule sessions={data?.sessions ?? []} />
              </View>
            </ScrollView>

            <Pressable
              style={[styles.reminderButton, reminderLoading && styles.disabledButton]}
              onPress={() => void setRaceReminder()}
              disabled={reminderLoading}
            >
              <Ionicons name='notifications-outline' size={25} color={colors.onAccent} />
              <Text style={styles.reminderButtonText}>
                {reminderLoading
                  ? 'Bezig...'
                  : reminderSet
                    ? 'Herinneringen ingesteld'
                    : 'Zet herinnering'}
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: 20,
      paddingTop: 42,
      paddingBottom: 20,
    },
    backButton: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      marginBottom: 22,
    },
    backText: {
      color: colors.accent,
      fontSize: 17,
      fontWeight: '600',
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingBottom: 20,
    },
    title: {
      color: colors.text,
      fontSize: 32,
      fontWeight: '800',
      marginBottom: 20,
    },
    mapCard: {
      position: 'relative',
      minHeight: 210,
      overflow: 'hidden',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
      gap: 12,
      marginBottom: 26,
    },
    circuitFlag: {
      position: 'absolute',
      left: 12,
      bottom: 12,
      width: 64,
      height: 48,
      borderWidth: 2,
      borderColor: colors.background,
      borderRadius: 6,
      backgroundColor: colors.card,
    },
    circuitImage: {
      width: '100%',
      height: 210,
    },
    mapText: {
      color: colors.muted,
      fontSize: 15,
    },
    sectionTitle: {
      color: colors.muted,
      fontSize: 16,
      fontWeight: '700',
      letterSpacing: 1.5,
      marginBottom: 14,
    },
    infoRow: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 26,
    },
    infoCard: {
      flex: 1,
      minHeight: 100,
      justifyContent: 'center',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 18,
      padding: 16,
    },
    infoLabel: {
      color: colors.muted,
      fontSize: 15,
      marginBottom: 6,
    },
    infoValue: {
      color: colors.text,
      fontSize: 28,
      fontWeight: '800',
    },
    sessionsCard: {
      overflow: 'hidden',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 18,
      marginBottom: 18,
    },
    reminderButton: {
      minHeight: 64,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      backgroundColor: colors.accent,
      borderRadius: 18,
      padding: 16,
      marginTop: 12,
    },
    disabledButton: {
      opacity: 0.6,
    },
    reminderButtonText: {
      color: colors.onAccent,
      fontSize: 18,
      fontWeight: '700',
    },
    message: {
      color: colors.muted,
      fontSize: 16,
      marginTop: 20,
    },
    error: {
      color: colors.accent,
      fontSize: 16,
      marginTop: 20,
    },
  });
}
