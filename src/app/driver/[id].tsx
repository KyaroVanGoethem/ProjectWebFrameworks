import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ProfileStat } from '@/components/ProfileStat';
import { ProfileDetailRow } from '@/components/ProfileDetailRow';
import { getCountryFlagUrl } from '@/constants/countryFlags';
import { useThemeStyles } from '@/context/ThemeContext';
import type { ThemeColors } from '@/constants/theme';
import { useQuery } from '@/hooks/useQuery';
import { fetchDriverProfile } from '@/services/profiles';

function formatBirthday(value: string | null): string {
  if (!value) return 'Onbekend';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('nl-BE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export default function DriverDetailScreen() {
  const router = useRouter();
  const { colors, styles } = useThemeStyles(createStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const loadProfile = useCallback(() => fetchDriverProfile(id), [id]);
  const { data, loading, error } = useQuery(loadProfile);
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const [failedTeamLogoUrl, setFailedTeamLogoUrl] = useState<string | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{
    url: string;
    width: number;
    height: number;
  } | null>(null);
  const teamId = data?.driver.teamId;
  const imageIsWide =
    imageDimensions && imageDimensions.url === data?.driver.imageUrl
      ? imageDimensions.width / imageDimensions.height > 1.2
      : true;
  const flagUrl = getCountryFlagUrl(data?.driver.nationality);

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
          <Text style={styles.message}>Coureurgegevens laden...</Text>
        ) : error ? (
          <Text style={styles.error}>Laden mislukt: {error.message}</Text>
        ) : !data ? (
          <Text style={styles.message}>Coureur niet gevonden.</Text>
        ) : (
          <>
            <View style={[styles.profile, !imageIsWide && styles.portraitProfile]}>
              {data.driver.imageUrl && failedImageUrl !== data.driver.imageUrl ? (
                <Image
                  source={{ uri: data.driver.imageUrl }}
                  style={[styles.bannerImage, !imageIsWide && styles.portraitImage]}
                  contentFit='cover'
                  contentPosition={imageIsWide ? 'center' : 'top center'}
                  accessibilityLabel={`${data.driver.name} ${data.driver.surname ?? ''}`}
                  onLoad={({ source }) =>
                    setImageDimensions({
                      url: data.driver.imageUrl!,
                      width: source.width,
                      height: source.height,
                    })
                  }
                  onError={() => setFailedImageUrl(data.driver.imageUrl)}
                />
              ) : (
                <View
                  style={[styles.bannerFallback, !imageIsWide && styles.portraitImage]}
                >
                  <Ionicons name='person' size={56} color={colors.muted} />
                </View>
              )}
              {flagUrl && (
                <Image
                  source={{ uri: flagUrl }}
                  style={styles.photoFlag}
                  contentFit='contain'
                  accessibilityLabel={`${data.driver.nationality} vlag`}
                />
              )}
            </View>

            <View style={styles.nameBlock}>
              <Text style={styles.eyebrow}>COUREUR</Text>
              <Text style={styles.name}>
                {data.driver.name} {data.driver.surname}
              </Text>
              <Text style={styles.subtitle}>
                {data.driver.nationality ?? 'Nationaliteit onbekend'}
              </Text>
            </View>

            <View style={styles.stats}>
              <ProfileStat label='POSITIE' value={data.standing?.position ?? '—'} />
              <ProfileStat label='PUNTEN' value={data.standing?.points ?? '—'} />
              <ProfileStat label='ZEGES' value={data.standing?.wins ?? '—'} />
            </View>

            <Text style={styles.sectionTitle}>PROFIEL</Text>
            <View style={styles.detailsCard}>
              <ProfileDetailRow
                label='Startnummer'
                value={data.driver.number?.toString() ?? 'Onbekend'}
              />
              <ProfileDetailRow
                label='Geboortedatum'
                value={formatBirthday(data.driver.birthday)}
              />
              <ProfileDetailRow
                label='Nationaliteit'
                value={data.driver.nationality ?? 'Onbekend'}
                last
              />
            </View>

            {teamId && (
              <>
                <Text style={styles.sectionTitle}>TEAM</Text>
                <Pressable
                  accessibilityRole='button'
                  style={({ pressed }) => [styles.teamCard, pressed && styles.pressed]}
                  onPress={() =>
                    router.push({
                      pathname: '/team/[id]',
                      params: { id: teamId },
                    })
                  }
                >
                  <View style={styles.teamIcon}>
                    {data.driver.teamImageUrl &&
                    failedTeamLogoUrl !== data.driver.teamImageUrl ? (
                      <Image
                        source={{ uri: data.driver.teamImageUrl }}
                        style={styles.teamLogo}
                        contentFit='contain'
                        accessibilityLabel={`${data.driver.team ?? 'Team'} logo`}
                        onError={() => setFailedTeamLogoUrl(data.driver.teamImageUrl)}
                      />
                    ) : (
                      <Ionicons name='people-outline' size={25} color={colors.accent} />
                    )}
                  </View>
                  <Text style={styles.teamName}>
                    {data.driver.team ?? 'Team bekijken'}
                  </Text>
                  <Ionicons name='chevron-forward' size={22} color={colors.muted} />
                </Pressable>
              </>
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
      width: '100%',
      maxWidth: 600,
      height: 210,
      alignSelf: 'center',
      overflow: 'hidden',
      backgroundColor: colors.card,
      borderRadius: 18,
      marginBottom: 18,
      justifyContent: 'center',
      position: 'relative',
    },
    portraitProfile: {
      height: 360,
    },
    bannerImage: {
      width: '100%',
      maxWidth: 600,
      height: '100%',
      alignSelf: 'center',
      borderRadius: 18,
    },
    portraitImage: {
      width: '80%',
      maxWidth: 320,
      height: '100%',
    },
    bannerFallback: {
      width: '100%',
      maxWidth: 600,
      height: '100%',
      alignSelf: 'center',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
      borderRadius: 18,
    },
    photoFlag: {
      position: 'absolute',
      left: 12,
      bottom: 12,
      width: 64,
      height: 48,
      borderWidth: 2,
      borderColor: colors.background,
      borderRadius: 6,
      backgroundColor: colors.card,
    },
    nameBlock: {
      marginBottom: 24,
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
      fontSize: 28,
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
    teamCard: {
      minHeight: 68,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 18,
      padding: 14,
    },
    pressed: {
      opacity: 0.8,
    },
    teamIcon: {
      width: 42,
      height: 42,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
      borderRadius: 12,
    },
    teamLogo: {
      width: '80%',
      height: '80%',
    },
    teamName: {
      flex: 1,
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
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
