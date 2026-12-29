import { useColorScheme } from 'react-native';
import { useStore } from './store';
import { FORGE, FORGE_LIGHT } from './theme';

export function useTheme() {
  const { profile } = useStore();
  const sys = useColorScheme();
  const mode = profile.themeMode ?? 'dark';
  if (mode === 'light') return FORGE_LIGHT;
  if (mode === 'dark') return FORGE;
  return sys === 'light' ? FORGE_LIGHT : FORGE;
}
