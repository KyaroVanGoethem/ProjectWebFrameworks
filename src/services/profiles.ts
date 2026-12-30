import { CURRENT_SEASON } from '@/constants/season';
import { supabase } from '@/services/supabase';
import type {
  DriverProfile,
  DriverProfileStanding,
  TeamDriver,
  TeamProfile,
  TeamProfileStanding,
} from '@/types';

export async function fetchDriverProfile(driverId: string): Promise<{
  driver: DriverProfile;
  standing: DriverProfileStanding | null;
}> {
  const [driverResult, standingResult] = await Promise.all([
    supabase
      .from('drivers')
      .select(
        'id, name, surname, nationality, birthday, number, imageUrl:image_url, teamId:team_id, team',
      )
      .eq('id', driverId)
      .single(),
    supabase
      .from('driver_standings')
      .select('position, points, wins')
      .eq('season', CURRENT_SEASON)
      .eq('driver_id', driverId)
      .maybeSingle(),
  ]);

  if (driverResult.error) throw driverResult.error;
  if (standingResult.error) throw standingResult.error;

  let teamImageUrl: string | null = null;
  if (driverResult.data.teamId) {
    const { data: team, error } = await supabase
      .from('teams')
      .select('imageUrl:image_url')
      .eq('id', driverResult.data.teamId)
      .maybeSingle();
    if (error) throw error;
    teamImageUrl = team?.imageUrl ?? null;
  }

  return {
    driver: { ...driverResult.data, teamImageUrl } as DriverProfile,
    standing: standingResult.data as DriverProfileStanding | null,
  };
}

export async function fetchTeamProfile(teamId: string): Promise<{
  team: TeamProfile;
  standing: TeamProfileStanding | null;
  drivers: TeamDriver[];
}> {
  const [teamResult, standingResult, driversResult] = await Promise.all([
    supabase
      .from('teams')
      .select(
        'id, name, imageUrl:image_url, carImageUrl:car_image_url, nationality, firstAppearance:first_appearance, constructorsChampionships:constructors_championships, driversChampionships:drivers_championships',
      )
      .eq('id', teamId)
      .single(),
    supabase
      .from('team_standings')
      .select('position, points, wins')
      .eq('season', CURRENT_SEASON)
      .eq('team_id', teamId)
      .maybeSingle(),
    supabase
      .from('drivers')
      .select('id, name, surname, number, imageUrl:image_url')
      .eq('team_id', teamId)
      .order('name', { ascending: true }),
  ]);

  if (teamResult.error) throw teamResult.error;
  if (standingResult.error) throw standingResult.error;
  if (driversResult.error) throw driversResult.error;

  return {
    team: teamResult.data as TeamProfile,
    standing: standingResult.data as TeamProfileStanding | null,
    drivers: driversResult.data as TeamDriver[],
  };
}
