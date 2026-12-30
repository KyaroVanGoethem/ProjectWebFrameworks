import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { themeColors } from '@/constants/theme';
import type { ThemeColors, ThemeMode } from '@/constants/theme';
import { THEME_MODE_STORAGE_KEY } from '@/services/storage';

interface ThemeContextValue {
  mode: ThemeMode;
  colors: ThemeColors;
  setMode: (mode: ThemeMode) => void;
  isLoaded: boolean;
  storageError: string | null;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('dark');
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadMode() {
      try {
        const savedMode = await AsyncStorage.getItem(THEME_MODE_STORAGE_KEY);
        if (active && (savedMode === 'dark' || savedMode === 'light')) {
          setMode(savedMode);
        }
      } catch (error) {
        if (active) {
          setStorageError(
            error instanceof Error ? error.message : 'Thema laden is mislukt.',
          );
        }
      } finally {
        if (active) setIsLoaded(true);
      }
    }

    void loadMode();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    AsyncStorage.setItem(THEME_MODE_STORAGE_KEY, mode)
      .then(() => setStorageError(null))
      .catch((error: unknown) => {
        setStorageError(
          error instanceof Error ? error.message : 'Thema opslaan is mislukt.',
        );
      });
  }, [isLoaded, mode]);

  const value = useMemo(
    () => ({
      mode,
      colors: themeColors[mode],
      setMode,
      isLoaded,
      storageError,
    }),
    [mode, isLoaded, storageError],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme moet binnen ThemeProvider gebruikt worden.');
  }

  return context;
}

export function useThemeStyles<T>(createStyles: (colors: ThemeColors) => T): {
  colors: ThemeColors;
  styles: T;
} {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors, createStyles]);
  return { colors, styles };
}
