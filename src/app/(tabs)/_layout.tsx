import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { useTheme } from '@/context/ThemeContext';

export default function TabLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen
        name='home'
        options={{
          title: 'Home',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name='home-outline'
              color={focused ? colors.accent : colors.muted}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name='calendar'
        options={{
          title: 'Kalender',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name='calendar-outline'
              color={focused ? colors.accent : colors.muted}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name='standings'
        options={{
          title: 'Stand',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name='stats-chart-outline'
              color={focused ? colors.accent : colors.muted}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name='settings'
        options={{
          title: 'Inst.',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name='settings-outline'
              color={focused ? colors.accent : colors.muted}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}
