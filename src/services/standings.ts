import { supabase } from '@/services/supabase';
import { CURRENT_SEASON } from '@/constants/season';
import type { Driver, DriverStanding, TeamStanding } from '@/types';

export async function fetchDrivers(): Promise<Driver[]> {
  const { data, error } = await supabase
    .from('drivers')
    .select('id, name, surname')
    .order('name', { ascending: true });
  if (error) throw error;
  return data as Driver[];
}

export async function fetchDriverStandings(): Promise<DriverStanding[]> {
  const [standingsResult, driversResult] = await Promise.all([
    supabase
      .from('driver_standings')
      .select('position, driverId:driver_id, driverName:driver_name, team, points')
      .eq('season', CURRENT_SEASON)
      .order('position', { ascending: true }),
    supabase.from('drivers').select('id, imageUrl:image_url'),
  ]);
  if (standingsResult.error) throw standingsResult.error;
  if (driversResult.error) throw driversResult.error;

  const imageUrls = new Map(
    driversResult.data.map((driver) => [driver.id, driver.imageUrl]),
  );
  return standingsResult.data.map((standing) => ({
    ...standing,
    imageUrl: imageUrls.get(standing.driverId) ?? null,
  })) as DriverStanding[];
}

export async function fetchTeamStandings(): Promise<TeamStanding[]> {
  const [standingsResult, teamsResult] = await Promise.all([
    supabase
      .from('team_standings')
      .select('position, team, teamId:team_id, points')
      .eq('season', CURRENT_SEASON)
      .order('position', { ascending: true }),
    supabase.from('teams').select('id, imageUrl:image_url'),
  ]);
  if (standingsResult.error) throw standingsResult.error;
  if (teamsResult.error) throw teamsResult.error;

  const imageUrls = new Map(teamsResult.data.map((team) => [team.id, team.imageUrl]));
  return standingsResult.data.map((standing) => ({
    ...standing,
    imageUrl: standing.teamId ? (imageUrls.get(standing.teamId) ?? null) : null,
  })) as TeamStanding[];
}
