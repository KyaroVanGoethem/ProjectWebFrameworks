import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { STORAGE_KEYS } from '@/services/storage';

interface FavoritesContextValue {
  favoriteDriverId: string | null;
  setFavoriteDriverId: (id: string | null) => void;
  remindersEnabled: boolean;
  setRemindersEnabled: (enabled: boolean) => void;
  profilePhotoUri: string | null;
  setProfilePhotoUri: (uri: string | null) => void;
  isLoaded: boolean;
  storageError: string | null;
}

const FavoritesContext = createContext<FavoritesContextValue | undefined>(undefined);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favoriteDriverId, setFavoriteDriverId] = useState<string | null>(null);
  const [remindersEnabled, setRemindersEnabled] = useState(false);
  const [profilePhotoUri, setProfilePhotoUri] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [canPersist, setCanPersist] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      try {
        const entries = await AsyncStorage.multiGet(Object.values(STORAGE_KEYS));
        const values = new Map(entries);

        if (!active) return;

        setFavoriteDriverId(values.get(STORAGE_KEYS.favoriteDriverId) || null);
        setRemindersEnabled(values.get(STORAGE_KEYS.remindersEnabled) === 'true');
        setProfilePhotoUri(values.get(STORAGE_KEYS.profilePhotoUri) || null);
        setCanPersist(true);
      } catch (error) {
        if (active) {
          setStorageError(
            error instanceof Error ? error.message : 'Instellingen laden is mislukt.',
          );
        }
      } finally {
        if (active) setIsLoaded(true);
      }
    }

    void loadSettings();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded || !canPersist) return;

    let active = true;

    AsyncStorage.multiSet([
      [STORAGE_KEYS.favoriteDriverId, favoriteDriverId ?? ''],
      [STORAGE_KEYS.remindersEnabled, String(remindersEnabled)],
      [STORAGE_KEYS.profilePhotoUri, profilePhotoUri ?? ''],
    ])
      .then(() => {
        if (active) setStorageError(null);
      })
      .catch((error: unknown) => {
        if (active) {
          setStorageError(
            error instanceof Error ? error.message : 'Instellingen opslaan is mislukt.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [favoriteDriverId, remindersEnabled, profilePhotoUri, isLoaded, canPersist]);

  return (
    <FavoritesContext.Provider
      value={{
        favoriteDriverId,
        setFavoriteDriverId,
        remindersEnabled,
        setRemindersEnabled,
        profilePhotoUri,
        setProfilePhotoUri,
        isLoaded,
        storageError,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);

  if (!context) {
    throw new Error('useFavorites moet binnen FavoritesProvider gebruikt worden.');
  }

  return context;
}
