import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useThemeStyles } from '@/context/ThemeContext';
import type { ThemeColors } from '@/constants/theme';

export type StandingsTab = 'drivers' | 'teams';

interface StandingsSwitchProps {
  value: StandingsTab;
  onChange: (tab: StandingsTab) => void;
}

export function StandingsSwitch({ value, onChange }: StandingsSwitchProps) {
  const { styles } = useThemeStyles(createStyles);

  return (
    <View style={styles.track} accessibilityRole='tablist'>
      <Pressable
        accessibilityRole='tab'
        accessibilityState={{ selected: value === 'drivers' }}
        onPress={() => onChange('drivers')}
        style={({ pressed }) => [
          styles.tab,
          value === 'drivers' && styles.activeTab,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[
            styles.label,
            value === 'drivers' ? styles.activeLabel : styles.inactiveLabel,
          ]}
        >
          Coureurs
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole='tab'
        accessibilityState={{ selected: value === 'teams' }}
        onPress={() => onChange('teams')}
        style={({ pressed }) => [
          styles.tab,
          value === 'teams' && styles.activeTab,
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[
            styles.label,
            value === 'teams' ? styles.activeLabel : styles.inactiveLabel,
          ]}
        >
          Teams
        </Text>
      </Pressable>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    track: {
      flexDirection: 'row',
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 4,
      marginBottom: 20,
    },
    tab: {
      flex: 1,
      paddingVertical: 11,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    activeTab: {
      backgroundColor: colors.accent,
    },
    pressed: {
      opacity: 0.88,
    },
    label: {
      fontSize: 15,
      fontWeight: '600',
    },
    activeLabel: {
      color: colors.onAccent,
    },
    inactiveLabel: {
      color: colors.muted,
    },
  });
}
