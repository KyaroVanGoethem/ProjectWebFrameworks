import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { useQuery } from '@/hooks/useQuery';
import { useTheme, useThemeStyles } from '@/context/ThemeContext';
import type { ThemeColors } from '@/constants/theme';
import { DriverPickerModal } from '@/components/DriverPickerModal';
import { useFavorites } from '@/context/FavoritesContext';
import {
  fetchRaces,
  fetchSeasonSessions,
  fetchSeasonSessionsForSeason,
} from '@/services/races';
import { getOfflineCalendarPath, saveOfflineCalendar } from '@/services/offlineCalendar';
import {
  disableSessionReminders,
  enableSessionReminders,
} from '@/services/reminders';
import { fetchDrivers } from '@/services/standings';
import { CURRENT_SEASON } from '@/constants/season';
import type { Race, SessionWithRace } from '@/types';

const fetchAllUpcomingSessions = async (): Promise<SessionWithRace[]> => {
  const [sessions2026, sessions2027] = await Promise.all([
    fetchSeasonSessions(),
    fetchSeasonSessionsForSeason(2027),
  ]);
  return [...sessions2026, ...sessions2027];
};

function formatCalendarDate(dateString: string | null): string {
  if (!dateString) return 'Datum onbekend';

  const [year, month, day] = dateString.split('-').map(Number);
  if (!year || !month || !day) return dateString;

  return new Intl.DateTimeFormat('nl-BE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
}

function formatSessionStartTime(startsAt: string | undefined): string {
  if (!startsAt) return 'Tijd onbekend';

  const date = new Date(startsAt);
  if (Number.isNaN(date.getTime())) return 'Tijd onbekend';

  return new Intl.DateTimeFormat('nl-BE', {
    timeZone: 'Europe/Brussels',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatReadableCalendar(races: Race[], sessions: SessionWithRace[]): string {
  const raceDetails = races.map((race) =>
    [
      `Ronde ${race.round}: ${race.name}`,
      `Land: ${race.circuit.country}`,
      `Circuit: ${race.circuit.name}`,
      `Datum: ${formatCalendarDate(race.date)}`,
      `Startuur: ${formatSessionStartTime(
        sessions.find((session) => session.raceId === race.id && session.type === 'Race')
          ?.startsAt,
      )} (Belgische tijd)`,
    ].join('\n'),
  );

  return [
    `F1 PULSE - Racekalender ${CURRENT_SEASON}`,
    '',
    ...raceDetails.flatMap((details, index) =>
      index === raceDetails.length - 1 ? [details] : [details, ''],
    ),
    '',
  ].join('\n');
}

export default function SettingsScreen() {
  const {
    mode,
    setMode,
    isLoaded: themeLoaded,
    storageError: themeStorageError,
  } = useTheme();
  const { colors, styles } = useThemeStyles(createStyles);
  const {
    favoriteDriverId,
    setFavoriteDriverId,
    remindersEnabled,
    setRemindersEnabled,
    profilePhotoUri,
    setProfilePhotoUri,
    isLoaded,
    storageError,
  } = useFavorites();

  const {
    data: drivers,
    loading: driversLoading,
    error: driversError,
  } = useQuery(fetchDrivers);
  const {
    data: races,
    loading: calendarLoading,
    error: calendarError,
  } = useQuery(fetchRaces);
  const {
    data: sessions,
    loading: sessionsLoading,
    error: sessionsError,
  } = useQuery(fetchAllUpcomingSessions);

  const [driverPickerVisible, setDriverPickerVisible] = useState(false);
  const [offlineCalendarSaved, setOfflineCalendarSaved] = useState(false);
  const [offlineError, setOfflineError] = useState<string | null>(null);

  const driverList = drivers ?? [];
  const raceList = races ?? [];
  const selectedDriver = driverList.find((driver) => driver.id === favoriteDriverId);

  useEffect(() => {
    let active = true;

    async function checkOfflineCalendar() {
      try {
        const info = await FileSystem.getInfoAsync(getOfflineCalendarPath());
        if (active) setOfflineCalendarSaved(info.exists);
      } catch (error) {
        if (active) {
          setOfflineError(
            error instanceof Error
              ? error.message
              : 'Offlinebestand controleren is mislukt.',
          );
        }
      }
    }

    void checkOfflineCalendar();

    return () => {
      active = false;
    };
  }, []);

  async function chooseProfilePhoto() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Toestemming nodig',
          'Sta toegang tot je fotobibliotheek toe om een foto te kiezen.',
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled || !result.assets[0]) return;

      const asset = result.assets[0];
      const extension = asset.uri.split('.').pop()?.split('?')[0] || 'jpg';

      if (!FileSystem.documentDirectory) {
        throw new Error('De map voor lokale bestanden is niet beschikbaar.');
      }

      const destination = `${FileSystem.documentDirectory}profile-${Date.now()}.${extension}`;
      await FileSystem.copyAsync({ from: asset.uri, to: destination });
      setProfilePhotoUri(destination);
    } catch (error) {
      Alert.alert(
        'Foto kiezen mislukt',
        error instanceof Error
          ? error.message
          : 'Er ging iets mis bij het kiezen van de foto.',
      );
    }
  }

  async function saveCalendarOffline() {
    if (calendarLoading) {
      Alert.alert('Even wachten', 'De kalender wordt nog geladen.');
      return;
    }

    if (calendarError) {
      Alert.alert('Kalender laden mislukt', calendarError.message);
      return;
    }

    if (!raceList.length) {
      Alert.alert('Geen kalender gevonden', 'Er zijn geen races om offline op te slaan.');
      return;
    }

    if (sessionsLoading) {
      Alert.alert('Even wachten', 'De sessietijden worden nog geladen.');
      return;
    }

    if (sessionsError) {
      Alert.alert('Sessietijden laden mislukt', sessionsError.message);
      return;
    }

    try {
      await saveOfflineCalendar(raceList);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'De kalender kon niet offline worden opgeslagen.';
      setOfflineError(message);
      Alert.alert('Opslaan mislukt', message);
      return;
    }

    setOfflineCalendarSaved(true);
    setOfflineError(null);

    if (Platform.OS === 'android') {
      try {
        const { StorageAccessFramework } = FileSystem;
        const permissions = await StorageAccessFramework.requestDirectoryPermissionsAsync(
          StorageAccessFramework.getUriForDirectoryInRoot('Download'),
        );

        if (!permissions.granted) {
          Alert.alert(
            'Offline opgeslagen',
            'De kalender is offline beschikbaar in de app. Je hebt geen map gekozen om ook een zichtbare kopie op te slaan.',
          );
          return;
        }

        const fileUri = await StorageAccessFramework.createFileAsync(
          permissions.directoryUri,
          `f1-calendar-${CURRENT_SEASON}`,
          'text/plain',
        );
        await StorageAccessFramework.writeAsStringAsync(
          fileUri,
          formatReadableCalendar(raceList, sessions ?? []),
          { encoding: FileSystem.EncodingType.UTF8 },
        );
        Alert.alert(
          'Opgeslagen',
          `De kalender is offline beschikbaar en als leesbaar tekstbestand opgeslagen in de gekozen map.`,
        );
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'De zichtbare kalenderkopie kon niet worden opgeslagen.';
        setOfflineError(message);
        Alert.alert(
          'Offline opgeslagen',
          `De kalender is offline beschikbaar in de app, maar exporteren naar een zichtbare map is mislukt: ${message}`,
        );
      }
      return;
    }

    Alert.alert('Opgeslagen', 'De racelijst is offline beschikbaar gemaakt.');
  }

  async function changeReminders(enabled: boolean) {
    try {
      if (!enabled) {
        await disableSessionReminders();
        setRemindersEnabled(false);
        return;
      }

      if (sessionsLoading) {
        Alert.alert('Even wachten', 'De sessies worden nog geladen.');
        return;
      }

      if (sessionsError) {
        Alert.alert('Sessies laden mislukt', sessionsError.message);
        return;
      }

      const result = await enableSessionReminders(sessions ?? []);

      switch (result.status) {
        case 'enabled':
          setRemindersEnabled(true);
          Alert.alert(
            'Herinneringen ingeschakeld',
            'Je krijgt meldingen 15 minuten voor sessies.',
          );
          return;
        case 'unavailable':
          Alert.alert(
            'Niet beschikbaar',
            'Sessieherinneringen werken alleen in de mobiele app.',
          );
          return;
        case 'permission-denied':
          Alert.alert(
            'Toestemming nodig',
            'Sta meldingen toe om herinneringen te ontvangen.',
          );
          return;
        case 'no-sessions':
          Alert.alert(
            'Geen toekomstige sessies',
            'Er zijn geen toekomstige sessies in de geladen kalender om meldingen voor te plannen.',
          );
          return;
      }
    } catch (error) {
      Alert.alert(
        'Herinneringen instellen mislukt',
        error instanceof Error ? error.message : 'Er ging iets mis met de meldingen.',
      );
    }
  }

  if (!isLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.bodyText}>Instellingen laden...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.brand}>F1 PULSE</Text>
      <Text style={styles.title}>Instellingen &amp; Profiel</Text>

      <View style={[styles.card, styles.themeCard]}>
        <Text style={[styles.sectionTitle, styles.themeSectionTitle]}>THEMA</Text>
        <View style={styles.toggleRow}>
          <Text style={[styles.toggleLabel, styles.themeToggleLabel]}>
            {mode === 'dark' ? 'DONKER' : 'LICHT'}
          </Text>
          <Switch
            disabled={!themeLoaded}
            value={mode === 'light'}
            onValueChange={(enabled) => setMode(enabled ? 'light' : 'dark')}
            trackColor={{ false: colors.border, true: colors.accent }}
            thumbColor={colors.text}
          />
        </View>
        {themeStorageError && (
          <Text style={styles.errorText}>Thema opslaan: {themeStorageError}</Text>
        )}
      </View>

      <View style={styles.profile}>
        <View style={styles.avatar}>
          {profilePhotoUri ? (
            <Image source={{ uri: profilePhotoUri }} style={styles.avatarImage} />
          ) : (
            <Ionicons name='person' size={76} color={colors.muted} />
          )}
        </View>

        <Pressable style={styles.photoButton} onPress={() => void chooseProfilePhoto()}>
          <Ionicons name='camera-outline' size={24} color={colors.text} />
          <Text style={styles.photoButtonText}>Kies foto</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>FAVORIETE COUREUR</Text>

        <Pressable
          style={styles.selectButton}
          onPress={() => setDriverPickerVisible(true)}
          accessibilityRole='button'
        >
          <Text style={styles.selectText}>
            {selectedDriver
              ? `${selectedDriver.name} ${selectedDriver.surname ?? ''}`.trim()
              : (favoriteDriverId ?? 'Kies een coureur')}
          </Text>
          <Ionicons name='chevron-down' size={24} color={colors.muted} />
        </Pressable>

        {driversError && <Text style={styles.errorText}>{driversError.message}</Text>}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>HERINNERINGEN VOOR SESSIES</Text>

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>{remindersEnabled ? 'AAN' : 'UIT'}</Text>
          <Switch
            value={remindersEnabled}
            onValueChange={(value) => void changeReminders(value)}
            trackColor={{ false: colors.border, true: colors.accent }}
            thumbColor={colors.text}
          />
        </View>
      </View>

      <Pressable style={styles.offlineButton} onPress={() => void saveCalendarOffline()}>
        <Ionicons name='download-outline' size={26} color={colors.onAccent} />
        <Text style={styles.offlineButtonText}>Kalender offline opslaan</Text>
      </Pressable>

      {offlineCalendarSaved && (
        <Text style={styles.successText}>Racelijst is offline opgeslagen.</Text>
      )}
      {offlineError && <Text style={styles.errorText}>{offlineError}</Text>}
      {storageError && (
        <Text style={styles.errorText}>Instellingen opslaan: {storageError}</Text>
      )}

      <DriverPickerModal
        visible={driverPickerVisible}
        loading={driversLoading}
        error={driversError}
        drivers={driverList}
        favoriteDriverId={favoriteDriverId}
        onSelect={(driverId) => {
          setFavoriteDriverId(driverId);
          setDriverPickerVisible(false);
        }}
        onClose={() => setDriverPickerVisible(false)}
      />
    </ScrollView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flexGrow: 1,
      backgroundColor: colors.background,
      padding: 20,
      paddingTop: 64,
      paddingBottom: 36,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.background,
    },
    brand: {
      color: colors.accent,
      fontSize: 13,
      fontWeight: '600',
      letterSpacing: 2,
    },
    title: {
      color: colors.text,
      fontSize: 36,
      fontWeight: '700',
      marginBottom: 22,
    },
    profile: {
      alignItems: 'center',
      marginBottom: 28,
    },
    avatar: {
      width: 150,
      height: 150,
      borderRadius: 75,
      backgroundColor: colors.card,
      justifyContent: 'center',
      alignItems: 'center',
      overflow: 'hidden',
      marginBottom: 16,
    },
    avatarImage: {
      width: '100%',
      height: '100%',
    },
    photoButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      paddingVertical: 14,
      paddingHorizontal: 24,
    },
    photoButtonText: {
      color: colors.text,
      fontSize: 17,
      fontWeight: '600',
      textTransform: 'capitalize',
    },
    card: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 18,
      padding: 18,
      marginBottom: 18,
    },
    themeCard: {
      paddingVertical: 12,
    },
    themeSectionTitle: {
      marginBottom: 8,
    },
    themeToggleLabel: {
      fontSize: 20,
    },
    sectionTitle: {
      color: colors.muted,
      fontSize: 15,
      fontWeight: '700',
      letterSpacing: 1.5,
      marginBottom: 16,
    },
    selectButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: 16,
    },
    selectText: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '600',
    },
    toggleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    toggleLabel: {
      color: colors.text,
      fontSize: 24,
      fontWeight: '800',
    },
    offlineButton: {
      minHeight: 64,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 14,
      backgroundColor: colors.accent,
      borderRadius: 18,
      padding: 16,
      marginTop: 4,
    },
    offlineButtonText: {
      color: colors.onAccent,
      fontSize: 18,
      fontWeight: '700',
    },
    successText: {
      color: colors.text,
      textAlign: 'center',
      marginTop: 12,
    },
    errorText: {
      color: colors.accent,
      marginTop: 10,
    },
    bodyText: {
      color: colors.muted,
      fontSize: 15,
    },
  });
}
