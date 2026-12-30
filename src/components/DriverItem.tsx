import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useThemeStyles } from '@/context/ThemeContext';
import type { ThemeColors } from '@/constants/theme';
import type { DriverStanding } from '@/types';

interface DriverItemProps {
  standing: DriverStanding;
  isFavorite: boolean;
  onPress: () => void;
}

export function DriverItem({ standing, isFavorite, onPress }: DriverItemProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const { colors, styles } = useThemeStyles(createStyles);

  return (
    <Pressable
      accessibilityRole='button'
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text style={styles.position}>{standing.position}.</Text>

      <View style={styles.avatar}>
        {standing.imageUrl && failedImageUrl !== standing.imageUrl ? (
          <Image
            source={{ uri: standing.imageUrl }}
            style={styles.avatarImage}
            contentFit='cover'
            contentPosition='top'
            accessibilityLabel={`Foto van ${standing.driverName}`}
            onError={() => setFailedImageUrl(standing.imageUrl)}
          />
        ) : (
          <Ionicons name='person' size={20} color={colors.muted} />
        )}
      </View>

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text numberOfLines={1} style={[styles.name, isFavorite && styles.favorite]}>
            {standing.driverName}
          </Text>
          {isFavorite && <Ionicons name='star' size={15} color={colors.accent} />}
        </View>
        <Text style={styles.team} numberOfLines={1}>
          {standing.team}
        </Text>
      </View>

      <Text style={styles.points}>{standing.points}p</Text>
    </Pressable>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: 10,
      marginBottom: 8,
    },
    pressed: { opacity: 0.8 },
    position: {
      width: 30,
      color: colors.muted,
      fontSize: 18,
      fontWeight: '700',
    },
    avatar: {
      width: 38,
      height: 38,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      backgroundColor: colors.background,
      borderRadius: 19,
    },
    avatarImage: {
      width: '100%',
      height: '100%',
    },
    favorite: { color: colors.accent },
    info: { flex: 1 },
    name: { color: colors.text, fontSize: 16, fontWeight: '700' },
    team: { color: colors.muted, fontSize: 12 },
    points: { color: colors.text, fontSize: 18, fontWeight: '700' },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
  });
}
