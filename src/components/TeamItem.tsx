import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useThemeStyles } from '@/context/ThemeContext';
import type { ThemeColors } from '@/constants/theme';
import type { TeamStanding } from '@/types';

interface TeamItemProps {
  standing: TeamStanding;
  onPress: () => void;
}

export function TeamItem({ standing, onPress }: TeamItemProps) {
  const { colors, styles } = useThemeStyles(createStyles);

  return (
    <Pressable
      accessibilityRole='button'
      accessibilityState={{ disabled: !standing.teamId }}
      disabled={!standing.teamId}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text style={styles.position}>{standing.position}.</Text>
      <View style={styles.logoBadge}>
        {standing.imageUrl ? (
          <Image
            source={{ uri: standing.imageUrl }}
            style={styles.logo}
            contentFit='contain'
            accessibilityLabel={`${standing.team} logo`}
          />
        ) : (
          <Ionicons name='people-outline' size={22} color={colors.muted} />
        )}
      </View>
      <Text style={styles.name}>{standing.team}</Text>
      <Text style={styles.points}>{standing.points}p</Text>
    </Pressable>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: 14,
      marginBottom: 10,
    },
    logoBadge: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
      borderRadius: 10,
    },
    logo: {
      width: '80%',
      height: '80%',
    },
    pressed: { opacity: 0.8 },
    position: { width: 45, color: colors.muted, fontSize: 28, fontWeight: '700' },
    name: { flex: 1, color: colors.text, fontSize: 20, fontWeight: '700' },
    points: { color: colors.text, fontSize: 24, fontWeight: '700' },
  });
}
