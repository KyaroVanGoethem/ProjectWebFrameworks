import * as FileSystem from 'expo-file-system/legacy';

import { CURRENT_SEASON } from '@/constants/season';
import type { Circuit, Race } from '@/types';

export function getOfflineCalendarPath(): string {
  if (!FileSystem.documentDirectory) {
    throw new Error('De map voor lokale bestanden is niet beschikbaar.');
  }

  return `${FileSystem.documentDirectory}f1-calendar-${CURRENT_SEASON}.json`;
}

export async function saveOfflineCalendar(races: Race[]): Promise<void> {
  await FileSystem.writeAsStringAsync(getOfflineCalendarPath(), JSON.stringify(races), {
    encoding: FileSystem.EncodingType.UTF8,
  });
}

export async function loadOfflineCalendar(): Promise<Race[] | null> {
  if (!FileSystem.documentDirectory) return null;

  const filePath = getOfflineCalendarPath();
  const info = await FileSystem.getInfoAsync(filePath);
  if (!info.exists) return null;

  const content = await FileSystem.readAsStringAsync(filePath, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  const parsed: unknown = JSON.parse(content);

  if (!Array.isArray(parsed) || !parsed.every(isRace)) {
    throw new Error('Het offline kalenderbestand heeft een ongeldig formaat.');
  }

  return parsed;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || typeof value === 'number';
}

function isCircuit(value: unknown): value is Circuit {
  if (!isRecord(value)) return false;

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.country === 'string' &&
    isNullableNumber(value.lengthKm) &&
    isNullableString(value.imageUrl)
  );
}

function isRace(value: unknown): value is Race {
  if (!isRecord(value)) return false;

  return (
    typeof value.id === 'string' &&
    typeof value.round === 'number' &&
    typeof value.name === 'string' &&
    isNullableString(value.date) &&
    typeof value.circuitId === 'string' &&
    isNullableNumber(value.laps) &&
    isNullableString(value.winnerDriverId) &&
    isCircuit(value.circuit)
  );
}
