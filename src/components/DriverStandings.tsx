import { useRouter } from 'expo-router';
import { FlatList, Text } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { useFavorites } from '@/context/FavoritesContext';
import { DriverItem } from '@/components/DriverItem';
import { useQuery } from '@/hooks/useQuery';
import { fetchDriverStandings } from '@/services/standings';

export function DriverStandings() {
  const router = useRouter();
  const { colors } = useTheme();
  const { favoriteDriverId, isLoaded } = useFavorites();
  const { data, loading, error } = useQuery(fetchDriverStandings);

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
      keyExtractor={(item) => item.driverId}
      renderItem={({ item }) => (
        <DriverItem
          standing={item}
          isFavorite={isLoaded && item.driverId === favoriteDriverId}
          onPress={() =>
            router.push({
              pathname: '/driver/[id]',
              params: { id: item.driverId },
            })
          }
        />
      )}
    />
  );
}
