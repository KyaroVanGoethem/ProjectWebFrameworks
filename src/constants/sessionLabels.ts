import type { RaceSessionType } from '@/types';

export const SESSION_LABELS: Record<RaceSessionType, string> = {
  FP1: 'Vrije Training 1',
  FP2: 'Vrije Training 2',
  FP3: 'Vrije Training 3',
  Qualifying: 'Kwalificatie',
  SprintQualifying: 'Sprintkwalificatie',
  SprintRace: 'Sprintrace',
  Race: 'Race',
};
