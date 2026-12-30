import { supabase } from '@/services/supabase';
import { fetchRacesForSeason, fetchSeasonSessionsForSeason } from '@/services/races';
import { CURRENT_SEASON } from '@/constants/season';
import type { Race } from '@/types';

export interface NextGrandPrix {
  race: Race;
  startsAt: string;
}

export interface LatestWinner {
  driverId: string;
  driverName: string;
  imageUrl: string | null;
  raceName: string;
}

export interface HomeSummary {
  nextGrandPrix: NextGrandPrix | null;
  latestWinner: LatestWinner | null;
}

export async function fetchHomeSummary(): Promise<HomeSummary> {
  return fetchHomeSummaryForSeason(CURRENT_SEASON);
}

export async function fetchHomeSummaryForSeason(season: number): Promise<HomeSummary> {
  const [races, sessions] = await Promise.all([
    fetchRacesForSeason(season),
    fetchSeasonSessionsForSeason(season),
  ]);
  const now = new Date();
  const nextRaceSession = sessions.find(
    (session) =>
      session.type === 'Race' && new Date(session.startsAt).getTime() > now.getTime(),
  );
  const nextRace = nextRaceSession
    ? races.find((race) => race.id === nextRaceSession.raceId)
    : undefined;

  const today = now.toISOString().slice(0, 10);
  const lastCompletedRace = races
    .filter(
      (race) => race.winnerDriverId !== null && race.date !== null && race.date <= today,
    )
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))[0];

  if (!lastCompletedRace?.winnerDriverId) {
    return {
      nextGrandPrix:
        nextRace && nextRaceSession
          ? { race: nextRace, startsAt: nextRaceSession.startsAt }
          : null,
      latestWinner: null,
    };
  }

  const { data: driver, error } = await supabase
    .from('drivers')
    .select('name, surname, imageUrl:image_url')
    .eq('id', lastCompletedRace.winnerDriverId)
    .single();
  if (error) throw error;

  const driverName = `${driver.name} ${driver.surname ?? ''}`.trim();

  return {
    nextGrandPrix:
      nextRace && nextRaceSession
        ? { race: nextRace, startsAt: nextRaceSession.startsAt }
        : null,
    latestWinner: {
      driverId: lastCompletedRace.winnerDriverId,
      driverName,
      imageUrl: driver.imageUrl,
      raceName: lastCompletedRace.name,
    },
  };
}
