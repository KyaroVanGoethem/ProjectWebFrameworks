import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { getCountryFlagUrl } from '@/constants/countryFlags';
import { useThemeStyles } from '@/context/ThemeContext';
import type { ThemeColors } from '@/constants/theme';
import type { Race } from '@/types';

interface RaceCardProps {
  race: Race;
  onPress: (race: Race) => void;
}

function formatRaceDate(dateString: string | null): string {
  if (!dateString) return 'Datum onbekend';

  const [year, month, day] = dateString.split('-').map(Number);

  if (!year || !month || !day) return dateString;

  return new Intl.DateTimeFormat('nl-BE', {
    day: 'numeric',
    month: 'long',
  }).format(new Date(year, month - 1, day));
}

export function RaceCard({ race, onPress }: RaceCardProps) {
  const { colors, styles } = useThemeStyles(createStyles);
  const flagUrl = getCountryFlagUrl(race.circuit.country);

  return (
    <Pressable style={styles.card} onPress={() => onPress(race)}>
      <View style={styles.round}>
        <Text style={styles.roundText}>R{race.round}</Text>
      </View>

      <View style={styles.info}>
        <View style={styles.countryRow}>
          <Text style={styles.name} numberOfLines={2} ellipsizeMode='tail'>
            {race.circuit.country.toUpperCase()}
          </Text>

          {flagUrl && (
            <Image source={{ uri: flagUrl }} style={styles.flag} resizeMode='contain' />
          )}
        </View>

        <Text style={styles.date}>{formatRaceDate(race.date)}</Text>
      </View>

      <Ionicons name='chevron-forward' size={24} color={colors.muted} />
    </Pressable>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: 14,
      marginBottom: 10,
    },
    round: {
      width: 48,
      height: 48,
      borderRadius: 12,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    roundText: {
      color: colors.accent,
      fontSize: 18,
      fontWeight: '700',
    },
    info: {
      flex: 1,
    },
    name: {
      flexShrink: 1,
      color: colors.text,
      fontSize: 20,
      fontWeight: '700',
    },
    date: {
      color: colors.muted,
      fontSize: 15,
      marginTop: 2,
    },
    countryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    flag: {
      width: 32,
      height: 24,
    },
  });
}
