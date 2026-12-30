import { useEffect, useState } from 'react';
import { AppState, Linking, Platform, Pressable, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { FORGE, Type } from '@/constants/theme';
import { findUpdate } from '@/constants/update';
import { Card } from '@/components/ui/kit';

/** Vérifie les versions publiées sur GitHub à l'ouverture et à chaque retour dans l'app. */
export function UpdateBanner() {
  const [update, setUpdate] = useState<Awaited<ReturnType<typeof findUpdate>>>(null);

  useEffect(() => {
    if (Platform.OS !== 'android' || __DEV__) return;
    // Hors ligne : on réessaiera au prochain retour dans l'app.
    const check = () => { findUpdate(Constants.expoConfig?.version ?? '').then(setUpdate).catch(() => {}); };
    check();
    const sub = AppState.addEventListener('change', state => { if (state === 'active') check(); });
    return () => sub.remove();
  }, []);

  if (!update) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityHint="Télécharge la nouvelle version" onPress={() => Linking.openURL(update.url)}>
      <Card style={{ marginHorizontal: 16, marginBottom: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, borderColor: FORGE.accent }}>
        <Ionicons name="cloud-download-outline" size={24} color={FORGE.accent} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={Type.headline}>Mise à jour disponible</Text>
          <Text style={Type.body}>Version {update.version} · Appuie pour télécharger</Text>
        </View>
      </Card>
    </Pressable>
  );
}
