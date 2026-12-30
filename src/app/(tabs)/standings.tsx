import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useThemeStyles } from '@/context/ThemeContext';
import type { ThemeColors } from '@/constants/theme';
import { ConstructorStandings } from '@/components/ConstructorStandings';
import { DriverStandings } from '@/components/DriverStandings';
import { StandingsSwitch, StandingsTab } from '@/components/StandingsSwitch';

export default function StandingsScreen() {
  const { styles } = useThemeStyles(createStyles);
  const [selectedTab, setSelectedTab] = useState<StandingsTab>('drivers');

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>F1 PULSE</Text>
      <Text style={styles.title}>WK Standen</Text>

      <StandingsSwitch value={selectedTab} onChange={setSelectedTab} />

      {selectedTab === 'drivers' ? <DriverStandings /> : <ConstructorStandings />}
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
      fontSize: 36,
      fontWeight: '700',
      marginBottom: 12,
    },
  });
}
