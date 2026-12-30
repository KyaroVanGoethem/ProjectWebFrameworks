import { useRouter } from 'expo-router';
import { FlatList, Text } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { TeamItem } from '@/components/TeamItem';
import { useQuery } from '@/hooks/useQuery';
import { fetchTeamStandings } from '@/services/standings';

export function ConstructorStandings() {
  const router = useRouter();
  const { colors } = useTheme();
  const { data, loading, error } = useQuery(fetchTeamStandings);

  if (loading) {
    return <Text style={{ color: colors.muted }}>Loading...</Text>;
  }
  if (error) {
    return <Text style={{ color: colors.accent }}>Error: {error.message}</Text>;
  }

  return (
    <FlatList
      style={{ flex: 1 }}
      data={data ?? []}
      keyExtractor={(item) => item.teamId ?? `${item.position}-${item.team}`}
      renderItem={({ item }) => (
        <TeamItem
          standing={item}
          onPress={() => {
            if (item.teamId) {
              router.push({
                pathname: '/team/[id]',
                params: { id: item.teamId },
              });
            }
          }}
        />
      )}
    />
  );
}
