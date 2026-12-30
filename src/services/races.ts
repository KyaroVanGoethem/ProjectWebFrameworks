import { supabase } from '@/services/supabase';
import { CURRENT_SEASON } from '@/constants/season';
import { loadOfflineCalendar } from '@/services/offlineCalendar';
import type { Race, RaceSession, SessionWithRace } from '@/types';

export async function fetchRacesForSeason(season: number): Promise<Race[]> {
  const { data, error } = await supabase
    .from('races')
    .select(
      'id, round, name, date, circuitId:circuit_id, laps, winnerDriverId:winner_driver_id',
    )
    .eq('season', season)
    .order('round', { ascending: true });
  if (error) throw error;

  if (data.length === 0) return [];

  const { data: circuits, error: circuitsError } = await supabase
    .from('circuits')
    .select('id, name, country, lengthKm:length_km, imageUrl:image_url')
    .in('id', [...new Set(data.map((race) => race.circuitId))]);
  if (circuitsError) throw circuitsError;

  const circuitsById = new Map(circuits.map((circuit) => [circuit.id, circuit]));

  return data.map((race) => {
    const circuit = circuitsById.get(race.circuitId);
    if (!circuit) {
      throw new Error(`Circuit ${race.circuitId} ontbreekt in Supabase.`);
    }
    return { ...race, circuit };
  }) as Race[];
}

export async function fetchRaces(): Promise<Race[]> {
  try {
    return await fetchRacesForSeason(CURRENT_SEASON);
  } catch (onlineError) {
    try {
      const offlineRaces = await loadOfflineCalendar();
      if (offlineRaces !== null) return offlineRaces;
    } catch (offlineError) {
      throw new Error(
        `Kalender online laden mislukt (${getErrorMessage(onlineError)}). ` +
          `Offline bestand laden mislukt (${getErrorMessage(offlineError)}).`,
      );
    }

    throw onlineError;
  }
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
  return 'Onbekende fout';
}

export async function fetchCircuitDetail(
  circuitId: string,
  season: number = CURRENT_SEASON,
): Promise<{ race: Race; sessions: RaceSession[] }> {
  const { data, error } = await supabase
    .from('races')
    .select(
      'id, round, name, date, circuitId:circuit_id, laps, winnerDriverId:winner_driver_id',
    )
    .eq('season', season)
    .eq('circuit_id', circuitId)
    .single();
  if (error) throw error;

  const { data: circuit, error: circuitError } = await supabase
    .from('circuits')
    .select('id, name, country, lengthKm:length_km, imageUrl:image_url')
    .eq('id', circuitId)
    .single();
  if (circuitError) throw circuitError;

  const { data: sessions, error: sessionsError } = await supabase
    .from('sessions')
    .select('id, raceId:race_id, type, startsAt:starts_at')
    .eq('race_id', data.id)
    .order('starts_at', { ascending: true });
  if (sessionsError) throw sessionsError;

  return {
    race: { ...data, circuit } as Race,
    sessions: sessions as RaceSession[],
  };
}

export async function fetchSeasonSessions(): Promise<SessionWithRace[]> {
  return fetchSeasonSessionsForSeason(CURRENT_SEASON);
}

export async function fetchSeasonSessionsForSeason(
  season: number,
): Promise<SessionWithRace[]> {
  const { data, error } = await supabase
    .from('sessions')
    .select('id, raceId:race_id, type, startsAt:starts_at, race:races!inner(name)')
    .eq('race.season', season)
    .order('starts_at', { ascending: true });
  if (error) throw error;
  return data as unknown as SessionWithRace[];
}
