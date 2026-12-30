import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ProfileDetailRow } from '@/components/ProfileDetailRow';
import { ProfileStat } from '@/components/ProfileStat';
import { useThemeStyles } from '@/context/ThemeContext';
import type { ThemeColors } from '@/constants/theme';
import { useQuery } from '@/hooks/useQuery';
import { fetchTeamProfile } from '@/services/profiles';
import type { TeamDriver } from '@/types';

function TeamDriverAvatar({ driver }: { driver: TeamDriver }) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const { styles } = useThemeStyles(createStyles);

  return (
    <View style={styles.driverAvatar}>
      {driver.imageUrl && failedImageUrl !== driver.imageUrl ? (
        <Image
          source={{ uri: driver.imageUrl }}
          style={styles.driverAvatarImage}
          contentFit='cover'
          contentPosition='top'
          accessibilityLabel={`Foto van ${driver.name} ${driver.surname ?? ''}`}
          onError={() => setFailedImageUrl(driver.imageUrl)}
        />
      ) : (
        <View style={styles.driverNumber}>
          <Text style={styles.driverNumberText}>{driver.number ?? '—'}</Text>
        </View>
      )}
    </View>
  );
}

export default function TeamDetailScreen() {
  const router = useRouter();
  const { colors, styles } = useThemeStyles(createStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const loadProfile = useCallback(() => fetchTeamProfile(id), [id]);
  const { data, loading, error } = useQuery(loadProfile);
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const [failedCarImageUrl, setFailedCarImageUrl] = useState<string | null>(null);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name='chevron-back' size={24} color={colors.accent} />
          <Text style={styles.backText}>Terug naar standen</Text>
        </Pressable>

        {loading ? (
          <Text style={styles.message}>Teamgegevens laden...</Text>
        ) : error ? (
          <Text style={styles.error}>Laden mislukt: {error.message}</Text>
        ) : !data ? (
          <Text style={styles.message}>Team niet gevonden.</Text>
        ) : (
          <>
            <View style={styles.profile}>
              <View style={styles.teamBadge}>
                {data.team.imageUrl && failedLogoUrl !== data.team.imageUrl ? (
                  <Image
                    source={{ uri: data.team.imageUrl }}
                    style={styles.teamLogo}
                    contentFit='contain'
                    accessibilityLabel={`${data.team.name} logo`}
                    onError={() => setFailedLogoUrl(data.team.imageUrl)}
                  />
                ) : (
                  <Text style={styles.teamInitial}>
                    {data.team.name.charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>
              <View style={styles.nameBlock}>
                <Text style={styles.eyebrow}>CONSTRUCTEUR</Text>
                <Text style={styles.name}>{data.team.name}</Text>
                <Text style={styles.subtitle}>
                  {data.team.nationality ?? 'Nationaliteit onbekend'}
                </Text>
              </View>
            </View>

            <View style={styles.stats}>
              <ProfileStat label='POSITIE' value={data.standing?.position ?? '—'} />
              <ProfileStat label='PUNTEN' value={data.standing?.points ?? '—'} />
              <ProfileStat label='ZEGES' value={data.standing?.wins ?? '—'} />
            </View>

            {data.team.carImageUrl && (
              <>
                <Text style={styles.sectionTitle}>AUTO</Text>
                <View style={styles.carImageFrame}>
                  {failedCarImageUrl === data.team.carImageUrl ? (
                    <Ionicons name='car-sport-outline' size={64} color={colors.muted} />
                  ) : (
                    <Image
                      source={{ uri: data.team.carImageUrl }}
                      style={styles.carImage}
                      contentFit='contain'
                      accessibilityLabel={`${data.team.name} auto`}
                      onError={() => setFailedCarImageUrl(data.team.carImageUrl)}
                    />
                  )}
                </View>
              </>
            )}

            <Text style={styles.sectionTitle}>TEAMINFO</Text>
            <View style={styles.detailsCard}>
              <ProfileDetailRow
                label='Eerste deelname'
                value={data.team.firstAppearance?.toString() ?? 'Onbekend'}
              />
              <ProfileDetailRow
                label='Constructeurstitels'
                value={data.team.constructorsChampionships?.toString() ?? 'Onbekend'}
              />
              <ProfileDetailRow
                label='Coureurstitels'
                value={data.team.driversChampionships?.toString() ?? 'Onbekend'}
                last
              />
            </View>

            <Text style={styles.sectionTitle}>COUREURS</Text>
            {data.drivers.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.message}>Geen coureurs gekoppeld aan dit team.</Text>
              </View>
            ) : (
              <View style={styles.driversList}>
                {data.drivers.map((driver) => (
                  <Pressable
                    key={driver.id}
                    accessibilityRole='button'
                    style={({ pressed }) => [
                      styles.driverCard,
                      pressed && styles.pressed,
                    ]}
                    onPress={() =>
                      router.push({
                        pathname: '/driver/[id]',
                        params: { id: driver.id },
                      })
                    }
                  >
                    <TeamDriverAvatar driver={driver} />
                    <Text style={styles.driverName}>
                      {driver.name} {driver.surname}
                    </Text>
                    <Ionicons name='chevron-forward' size={22} color={colors.muted} />
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    container: {
      flexGrow: 1,
      padding: 20,
      paddingTop: 44,
      paddingBottom: 36,
    },
    backButton: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      marginBottom: 26,
    },
    backText: {
      color: colors.accent,
      fontSize: 16,
      fontWeight: '600',
    },
    profile: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 18,
      marginBottom: 24,
    },
    teamBadge: {
      width: 112,
      height: 112,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 24,
    },
    teamInitial: {
      color: colors.accent,
      fontSize: 54,
      fontWeight: '900',
    },
    teamLogo: {
      width: '80%',
      height: '80%',
    },
    carImageFrame: {
      width: '100%',
      height: 210,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 18,
      marginBottom: 24,
      overflow: 'hidden',
    },
    carImage: {
      width: '100%',
      height: '100%',
    },
    nameBlock: {
      flex: 1,
    },
    eyebrow: {
      color: colors.accent,
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 1.6,
      marginBottom: 6,
    },
    name: {
      color: colors.text,
      fontSize: 27,
      fontWeight: '800',
    },
    subtitle: {
      color: colors.muted,
      fontSize: 16,
      marginTop: 6,
    },
    stats: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 28,
    },
    sectionTitle: {
      color: colors.muted,
      fontSize: 15,
      fontWeight: '700',
      letterSpacing: 1.4,
      marginBottom: 12,
    },
    detailsCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 18,
      paddingHorizontal: 16,
      marginBottom: 24,
    },
    driversList: {
      gap: 10,
    },
    driverCard: {
      minHeight: 68,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: 12,
    },
    driverNumber: {
      width: '100%',
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
    },
    driverAvatar: {
      width: 44,
      height: 44,
      overflow: 'hidden',
      backgroundColor: colors.background,
      borderRadius: 22,
    },
    driverAvatarImage: {
      width: '100%',
      height: '100%',
    },
    driverNumberText: {
      color: colors.accent,
      fontSize: 18,
      fontWeight: '800',
    },
    driverName: {
      flex: 1,
      color: colors.text,
      fontSize: 17,
      fontWeight: '700',
    },
    pressed: {
      opacity: 0.8,
    },
    emptyCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: 16,
    },
    message: {
      color: colors.muted,
      fontSize: 16,
    },
    error: {
      color: colors.accent,
      fontSize: 16,
    },
  });
}
