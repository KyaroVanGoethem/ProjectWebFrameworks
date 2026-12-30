export interface Circuit {
  id: string;
  name: string;
  country: string;
  lengthKm: number | null;
  imageUrl: string | null;
}

export interface Race {
  id: string;
  round: number;
  name: string;
  date: string | null;
  circuitId: string;
  laps: number | null;
  winnerDriverId: string | null;
  circuit: Circuit;
}

export type RaceSessionType =
  'FP1' | 'FP2' | 'FP3' | 'Qualifying' | 'SprintQualifying' | 'SprintRace' | 'Race';

export interface RaceSession {
  id: string;
  raceId: string;
  type: RaceSessionType;
  startsAt: string;
}

export interface SessionWithRace extends RaceSession {
  race: Pick<Race, 'name'>;
}

export interface Driver {
  id: string;
  name: string;
  surname: string | null;
}

export interface DriverStanding {
  position: number;
  driverId: string;
  driverName: string;
  imageUrl: string | null;
  team: string;
  points: number;
}

export interface TeamStanding {
  position: number;
  team: string;
  teamId: string | null;
  imageUrl: string | null;
  points: number;
}

export interface DriverProfile {
  id: string;
  name: string;
  surname: string | null;
  nationality: string | null;
  birthday: string | null;
  number: number | null;
  imageUrl: string | null;
  teamId: string | null;
  team: string | null;
  teamImageUrl: string | null;
}

export interface DriverProfileStanding {
  position: number;
  points: number;
  wins: number;
}

export interface TeamProfile {
  id: string;
  name: string;
  imageUrl: string | null;
  carImageUrl: string | null;
  nationality: string | null;
  firstAppearance: number | null;
  constructorsChampionships: number | null;
  driversChampionships: number | null;
}

export interface TeamProfileStanding {
  position: number;
  points: number;
  wins: number;
}

export interface TeamDriver {
  id: string;
  name: string;
  surname: string | null;
  number: number | null;
  imageUrl: string | null;
}
