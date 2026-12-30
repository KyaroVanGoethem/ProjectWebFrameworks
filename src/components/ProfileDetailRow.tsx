import { StyleSheet, Text, View } from 'react-native';

import { useThemeStyles } from '@/context/ThemeContext';
import type { ThemeColors } from '@/constants/theme';

interface ProfileDetailRowProps {
  label: string;
  value: string;
  last?: boolean;
}

export function ProfileDetailRow({ label, value, last = false }: ProfileDetailRowProps) {
  const { styles } = useThemeStyles(createStyles);

  return (
    <View style={[styles.row, !last && styles.border]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    row: {
      minHeight: 54,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    border: {
      borderBottomColor: colors.border,
      borderBottomWidth: 1,
    },
    label: {
      color: colors.muted,
      fontSize: 15,
    },
    value: {
      flexShrink: 1,
      color: colors.text,
      fontSize: 15,
      fontWeight: '600',
      textAlign: 'right',
    },
  });
}
