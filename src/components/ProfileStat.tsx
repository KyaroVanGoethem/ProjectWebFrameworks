import { StyleSheet, Text, View } from 'react-native';

import { useThemeStyles } from '@/context/ThemeContext';
import type { ThemeColors } from '@/constants/theme';

interface ProfileStatProps {
  label: string;
  value: string | number;
}

export function ProfileStat({ label, value }: ProfileStatProps) {
  const { styles } = useThemeStyles(createStyles);

  return (
    <View style={styles.card}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      flex: 1,
      minHeight: 92,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: 12,
    },
    value: {
      color: colors.text,
      fontSize: 26,
      fontWeight: '800',
    },
    label: {
      color: colors.muted,
      fontSize: 13,
      fontWeight: '600',
      marginTop: 4,
    },
  });
}
