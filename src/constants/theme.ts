export type ThemeMode = 'dark' | 'light';

export interface ThemeColors {
  background: string;
  card: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  onAccent: string;
}

export const themeColors: Record<ThemeMode, ThemeColors> = {
  dark: {
    background: '#0E0F13',
    card: '#181A21',
    border: '#2A2D38',
    text: '#F4F5F7',
    muted: '#A3A7B3',
    accent: '#FF4B4B',
    onAccent: '#111317',
  },
  light: {
    background: '#E7E9ED',
    card: '#F1F2F5',
    border: '#CDD1D9',
    text: '#191B20',
    muted: '#626875',
    accent: '#D92732',
    onAccent: '#FFFFFF',
  },
};
