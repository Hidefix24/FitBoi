import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  Inter_900Black,
} from '@expo-google-fonts/inter';
import { useTheme } from '@/constants/useTheme';
import { loadPersistedState, useStore } from '@/constants/store';
import { Onboarding } from '@/components/Onboarding';

SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const FORGE = useTheme();
  const { profile } = useStore();
  const [ready, setReady] = useState(false);
  const [fontsLoaded, fontsError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    Inter_900Black,
  });

  useEffect(() => {
    if (!fontsLoaded && !fontsError) return;
    loadPersistedState().finally(() => {
      setReady(true);
      SplashScreen.hideAsync();
    });
  }, [fontsLoaded, fontsError]);

  if (!ready) return null;
  const FitBoiTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background:   FORGE.bg,
      card:         FORGE.nav,
      text:         FORGE.text1,
      border:       FORGE.border2,
      primary:      FORGE.accent,
      notification: FORGE.accent,
    },
  };
  if (!profile.onboarded) return <><Onboarding /><StatusBar style="light" /></>;
  return (
    <ThemeProvider value={FitBoiTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="workout"  options={{ headerShown: false, animation: 'slide_from_bottom' }} />
        <Stack.Screen name="prs" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
        <Stack.Screen name="create-program" options={{ headerShown: false }} />
        <Stack.Screen name="modal"    options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="light" />
    </ThemeProvider>
  );
}
