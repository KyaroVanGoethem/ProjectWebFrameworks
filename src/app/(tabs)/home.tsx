import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useThemeStyles } from '@/context/ThemeContext';
import { useQuery } from '@/hooks/useQuery';
import type { ThemeColors } from '@/constants/theme';
import { useFavorites } from '@/context/FavoritesContext';
import { fetchHomeSummary, fetchHomeSummaryForSeason } from '@/services/home';
import { fetchDrivers } from '@/services/standings';
import { savePrediction } from '@/services/predictions';

const fetch2026HomeSummary = () => fetchHomeSummary();
const fetch2027HomeSummary = () => fetchHomeSummaryForSeason(2027);

function getCountdown(startsAt: string, now: number) {
  const remainingMinutes = Math.max(
    0,
    Math.floor((new Date(startsAt).getTime() - now) / 60_000),
  );
  const days = Math.floor(remainingMinutes / (24 * 60));
  const hours = Math.floor((remainingMinutes % (24 * 60)) / 60);
  const minutes = remainingMinutes % 60;

  return [
    { value: days, label: 'DAGEN' },
    { value: hours, label: 'UREN' },
    { value: minutes, label: 'MIN' },
  ];
}

function formatDriverName(fullName: string): string {
  const [firstName, ...lastNames] = fullName.trim().split(/\s+/);
  if (lastNames.length === 0) return fullName.toUpperCase();
  return `${firstName.charAt(0)}. ${lastNames.join(' ')}`.toUpperCase();
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }
  return 'Voorspelling opslaan is mislukt.';
}

export default function HomeScreen() {
  const router = useRouter();
  const { colors, styles } = useThemeStyles(createStyles);
  const { profilePhotoUri, favoriteDriverId, isLoaded: favoritesLoaded } = useFavorites();
  const { data: data2026, loading: loading2026 } = useQuery(fetch2026HomeSummary);
  const {
    data: data2027,
    loading: loading2027,
    error: error2027,
  } = useQuery(fetch2027HomeSummary);
  const {
    data: drivers,
    loading: driversLoading,
    error: driversError,
  } = useQuery(fetchDrivers);
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(
    () => favoriteDriverId,
  );
  const [predictionSaved, setPredictionSaved] = useState(false);
  const [predictionSaving, setPredictionSaving] = useState(false);
  const [predictionError, setPredictionError] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const initialTimer = setTimeout(() => setNow(Date.now()), 0);
    const interval = setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, []);

  const countdown =
    data2027?.nextGrandPrix && now !== null
      ? getCountdown(data2027.nextGrandPrix.startsAt, now)
      : [];
  const activeDriverId =
    selectedDriverId ??
    (favoritesLoaded ? favoriteDriverId : null) ??
    drivers?.[0]?.id ??
    null;

  async function handleSavePrediction() {
    const raceId = data2027?.nextGrandPrix?.race.id;
    if (!raceId || !activeDriverId) return;

    setPredictionSaving(true);
    setPredictionSaved(false);
    setPredictionError(null);

    try {
      await savePrediction(raceId, activeDriverId);
      setPredictionSaved(true);
    } catch (saveError) {
      setPredictionError(getErrorMessage(saveError));
    } finally {
      setPredictionSaving(false);
    }
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.brand}>
          <View style={styles.brandIcon}>
            <Ionicons name='pulse' size={30} color={colors.onAccent} />
          </View>
          <Text style={styles.brandName}>F1 PULSE</Text>
        </View>

        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Open instellingen'
          style={styles.profileButton}
          onPress={() => router.push('/settings')}
        >
          {profilePhotoUri ? (
            <Image source={{ uri: profilePhotoUri }} style={styles.profileImage} />
          ) : (
            <Ionicons name='person-outline' size={30} color={colors.text} />
          )}
        </Pressable>
      </View>

      <Pressable
        style={({ pressed }) => [styles.nextRaceCard, pressed && styles.pressed]}
        disabled={!data2027?.nextGrandPrix}
        onPress={() => {
          const race = data2027?.nextGrandPrix?.race;
          if (race) {
            router.push({
              pathname: '/circuit/[id]',
              params: { id: race.circuitId, season: '2027' },
            });
          }
        }}
      >
        <Text style={styles.eyebrow}>NEXT GRAND PRIX</Text>
        {loading2027 ? (
          <Text style={styles.emptyTitle}>Kalender laden...</Text>
        ) : error2027 ? (
          <Text style={styles.cardError}>{error2027.message}</Text>
        ) : data2027?.nextGrandPrix ? (
          <>
            <Text style={styles.raceName} numberOfLines={1}>
              {data2027.nextGrandPrix.race.circuit.country.toUpperCase()}
            </Text>
            {countdown.length > 0 ? (
              <View style={styles.countdownRow}>
                {countdown.map((unit) => (
                  <View key={unit.label} style={styles.countdownCell}>
                    <Text style={styles.countdownValue}>{unit.value}</Text>
                    <Text style={styles.countdownLabel}>{unit.label}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.winnerDescription}>Aftelling laden...</Text>
            )}
          </>
        ) : (
          <Text style={styles.emptyTitle}>Geen volgende race beschikbaar</Text>
        )}
      </Pressable>

      <View>
        <Text style={styles.sectionTitle}>LAATSTE UITSLAG / WINNAAR</Text>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={
            data2026?.latestWinner
              ? `Bekijk coureur ${data2026.latestWinner.driverName}`
              : 'Laatste winnaar niet beschikbaar'
          }
          disabled={!data2026?.latestWinner}
          style={({ pressed }) => [styles.winnerCard, pressed && styles.pressed]}
          onPress={() => {
            const winner = data2026?.latestWinner;
            if (winner) {
              router.push({
                pathname: '/driver/[id]',
                params: { id: winner.driverId },
              });
            }
          }}
        >
          <View style={styles.winnerAvatar}>
            {data2026?.latestWinner?.imageUrl ? (
              <ExpoImage
                source={{ uri: data2026.latestWinner.imageUrl }}
                style={styles.winnerPhoto}
                contentFit='cover'
                contentPosition='top'
                accessibilityLabel={`Foto van ${data2026.latestWinner.driverName}`}
              />
            ) : (
              <Ionicons name='person' size={54} color={colors.muted} />
            )}
          </View>
          {loading2026 ? (
            <Text style={styles.winnerName}>Uitslag laden...</Text>
          ) : data2026?.latestWinner ? (
            <View style={styles.winnerInfo}>
              <Text style={styles.winnerName} numberOfLines={1}>
                {formatDriverName(data2026.latestWinner.driverName)}
              </Text>
              <Text style={styles.winnerDescription} numberOfLines={2}>
                Winnaar - {data2026.latestWinner.raceName}
              </Text>
            </View>
          ) : (
            <View style={styles.winnerInfo}>
              <Text style={styles.winnerName}>Nog geen winnaar beschikbaar</Text>
              <Text style={styles.winnerDescription}>
                De uitslag verschijnt zodra die in de kalender staat.
              </Text>
            </View>
          )}
        </Pressable>
      </View>

      <View>
        <Text style={styles.sectionTitle}>VOORSPELLING VOLGENDE RACE</Text>
        <View style={styles.predictionCard}>
          {loading2027 ? (
            <Text style={styles.predictionText}>Volgende race laden...</Text>
          ) : !data2027?.nextGrandPrix ? (
            <Text style={styles.predictionText}>Geen volgende race beschikbaar.</Text>
          ) : (
            <>
              <Text style={styles.predictionRaceName}>
                {data2027.nextGrandPrix.race.name}
              </Text>
              <Text style={styles.predictionDescription}>Wie wordt de winnaar?</Text>

              {driversLoading ? (
                <Text style={styles.predictionText}>Coureurs laden...</Text>
              ) : driversError ? (
                <Text style={styles.predictionError}>{driversError.message}</Text>
              ) : (
                <View style={styles.driverChoices}>
                  {(drivers ?? []).map((driver) => {
                    const isSelected = activeDriverId === driver.id;
                    const fullName = `${driver.name} ${driver.surname ?? ''}`.trim();

                    return (
                      <Pressable
                        key={driver.id}
                        accessibilityRole='button'
                        accessibilityState={{ selected: isSelected }}
                        style={[
                          styles.driverChoice,
                          isSelected && styles.driverChoiceSelected,
                        ]}
                        onPress={() => {
                          setSelectedDriverId(driver.id);
                          setPredictionSaved(false);
                          setPredictionError(null);
                        }}
                      >
                        <Text
                          style={[
                            styles.driverChoiceText,
                            isSelected && styles.driverChoiceTextSelected,
                          ]}
                        >
                          {fullName}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              <Pressable
                accessibilityRole='button'
                disabled={!activeDriverId || predictionSaving}
                style={({ pressed }) => [
                  styles.savePredictionButton,
                  (!activeDriverId || predictionSaving) &&
                    styles.savePredictionButtonDisabled,
                  pressed && styles.pressed,
                ]}
                onPress={() => void handleSavePrediction()}
              >
                <Text style={styles.savePredictionButtonText}>
                  {predictionSaving ? 'Opslaan...' : 'Voorspelling opslaan'}
                </Text>
              </Pressable>

              {predictionSaved && (
                <Text style={styles.predictionSaved}>Voorspelling opgeslagen.</Text>
              )}
              {predictionError && (
                <Text style={styles.predictionError}>{predictionError}</Text>
              )}
            </>
          )}
        </View>
      </View>
    </ScrollView>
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
      paddingTop: 56,
      paddingBottom: 28,
      gap: 28,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    brand: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    brandIcon: {
      width: 52,
      height: 52,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accent,
      borderRadius: 15,
    },
    brandName: {
      color: colors.text,
      fontSize: 27,
      fontWeight: '900',
      letterSpacing: -1,
    },
    profileButton: {
      width: 56,
      height: 56,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 28,
    },
    profileImage: {
      width: '100%',
      height: '100%',
    },
    nextRaceCard: {
      minHeight: 280,
      justifyContent: 'space-between',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 24,
      padding: 22,
    },
    pressed: {
      opacity: 0.9,
    },
    eyebrow: {
      color: colors.accent,
      fontSize: 17,
      fontWeight: '700',
      letterSpacing: 2,
    },
    raceName: {
      color: colors.text,
      fontSize: 50,
      fontWeight: '900',
      letterSpacing: -2,
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 25,
      fontWeight: '800',
    },
    cardError: {
      color: colors.accent,
      fontSize: 16,
    },
    countdownRow: {
      flexDirection: 'row',
      gap: 12,
    },
    countdownCell: {
      flex: 1,
      minHeight: 112,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
      borderRadius: 18,
    },
    countdownValue: {
      color: colors.text,
      fontSize: 38,
      fontWeight: '900',
    },
    countdownLabel: {
      color: colors.muted,
      fontSize: 14,
      marginTop: 2,
      letterSpacing: 1,
    },
    sectionTitle: {
      color: colors.muted,
      fontSize: 17,
      fontWeight: '700',
      letterSpacing: 1.4,
      marginBottom: 14,
    },
    winnerCard: {
      minHeight: 150,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 18,
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 22,
      padding: 16,
    },
    winnerAvatar: {
      width: 88,
      height: 112,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
      borderRadius: 18,
      overflow: 'hidden',
    },
    winnerPhoto: {
      width: '100%',
      height: '100%',
    },
    winnerInfo: {
      flex: 1,
      gap: 8,
    },
    winnerName: {
      flex: 1,
      color: colors.text,
      fontSize: 22,
      fontWeight: '900',
    },
    winnerDescription: {
      color: colors.muted,
      fontSize: 16,
    },
    predictionCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 22,
      padding: 16,
      gap: 12,
    },
    predictionRaceName: {
      color: colors.text,
      fontSize: 22,
      fontWeight: '900',
    },
    predictionDescription: {
      color: colors.muted,
      fontSize: 16,
    },
    predictionText: {
      color: colors.muted,
      fontSize: 16,
    },
    driverChoices: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    driverChoice: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    driverChoiceSelected: {
      borderColor: colors.accent,
      backgroundColor: colors.accent,
    },
    driverChoiceText: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    driverChoiceTextSelected: {
      color: colors.onAccent,
    },
    savePredictionButton: {
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 14,
      backgroundColor: colors.accent,
    },
    savePredictionButtonDisabled: {
      opacity: 0.5,
    },
    savePredictionButtonText: {
      color: colors.onAccent,
      fontSize: 16,
      fontWeight: '900',
    },
    predictionSaved: {
      color: colors.accent,
      fontSize: 15,
      fontWeight: '700',
    },
    predictionError: {
      color: colors.accent,
      fontSize: 15,
    },
  });
}
