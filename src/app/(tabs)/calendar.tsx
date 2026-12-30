import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useThemeStyles } from '@/context/ThemeContext';
import { useQuery } from '@/hooks/useQuery';
import { RaceCard } from '@/components/RaceCard';
import type { ThemeColors } from '@/constants/theme';
import { CURRENT_SEASON } from '@/constants/season';
import { fetchRaces, fetchRacesForSeason } from '@/services/races';

const fetch2026Races = fetchRaces;
const fetch2027Races = () => fetchRacesForSeason(2027);

export default function CalendarScreen() {
  const router = useRouter();
  const { styles } = useThemeStyles(createStyles);
  const {
    data: races2026,
    loading: loading2026,
    error: error2026,
  } = useQuery(fetch2026Races);
  const {
    data: races2027,
    loading: loading2027,
    error: error2027,
  } = useQuery(fetch2027Races);

  const raceList2026 = races2026 ?? [];
  const raceList2027 = races2027 ?? [];

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>F1 PULSE</Text>
      <Text style={styles.title}>RACE KALENDER {CURRENT_SEASON}</Text>

      {loading2026 ? (
        <Text style={styles.message}>Kalender laden...</Text>
      ) : error2026 ? (
        <Text style={styles.error}>Kalender laden mislukt: {error2026.message}</Text>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.seasonTitle}>SEIZOEN 2026</Text>
          {raceList2026.length > 0 ? (
            raceList2026.map((race) => (
              <RaceCard
                key={race.id}
                race={race}
                onPress={(race) =>
                  router.push({
                    pathname: '/circuit/[id]',
                    params: { id: race.circuitId, season: '2026' },
                  })
                }
              />
            ))
          ) : (
            <Text style={styles.message}>Geen races gevonden.</Text>
          )}

          <Text style={styles.seasonTitle}>SEIZOEN 2027</Text>
          {loading2027 ? (
            <Text style={styles.message}>2027 laden...</Text>
          ) : error2027 ? (
            <Text style={styles.error}>2027 laden mislukt: {error2027.message}</Text>
          ) : raceList2027.length > 0 ? (
            raceList2027.map((race) => (
              <RaceCard
                key={race.id}
                race={race}
                onPress={(race) =>
                  router.push({
                    pathname: '/circuit/[id]',
                    params: { id: race.circuitId, season: '2027' },
                  })
                }
              />
            ))
          ) : (
            <Text style={styles.message}>Geen 2027-races gevonden.</Text>
          )}

          <View style={styles.scrollHint}>
            <Text style={styles.hintArrow}>⌄</Text>
            <Text style={styles.hintText}>Scroll voor meer races</Text>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      padding: 20,
      paddingTop: 64,
    },
    brand: {
      color: colors.accent,
      fontSize: 13,
      fontWeight: '600',
      letterSpacing: 2,
    },
    title: {
      color: colors.text,
      fontSize: 34,
      fontWeight: '700',
      marginBottom: 22,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingBottom: 12,
    },
    message: {
      color: colors.muted,
      fontSize: 16,
      marginTop: 12,
    },
    error: {
      color: colors.accent,
      fontSize: 16,
      marginTop: 12,
    },
    scrollHint: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingTop: 12,
      paddingBottom: 4,
    },
    hintArrow: {
      color: colors.muted,
      fontSize: 24,
    },
    hintText: {
      color: colors.muted,
      fontSize: 15,
    },
    seasonTitle: {
      color: colors.accent,
      fontSize: 16,
      fontWeight: '800',
      letterSpacing: 1,
      marginTop: 8,
      marginBottom: 8,
    },
  });
}
