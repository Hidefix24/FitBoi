import { useEffect, useState } from 'react';
import { AppState, Platform, Pressable, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { FORGE, Type } from '@/constants/theme';
import { findUpdate } from '@/constants/update';
import { clearLeftovers, installUpdate } from '@/constants/installUpdate';
import { Card, ProgressBar } from '@/components/ui/kit';

/** Vérifie les versions publiées sur GitHub à l'ouverture et à chaque retour dans l'app. */
export function UpdateBanner() {
  const [update, setUpdate] = useState<Awaited<ReturnType<typeof findUpdate>>>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'android' || __DEV__) return;
    const current = Constants.expoConfig?.version ?? '';
    clearLeftovers(current).catch(() => {});
    // Hors ligne : on réessaiera au prochain retour dans l'app.
    const check = async () => {
      const found = await findUpdate(current);
      if (found) setUpdate(found);
    };
    check().catch(() => {});
    const sub = AppState.addEventListener('change', state => { if (state === 'active') check().catch(() => {}); });
    return () => sub.remove();
  }, []);

  if (!update) return null;

  const busy = percent !== null;
  const install = () => {
    setFailed(false);
    setPercent(0);
    installUpdate(update, ratio => setPercent(Math.round(ratio * 100)))
      .catch(() => setFailed(true))
      .finally(() => setPercent(null));
  };

  return (
    <Pressable accessibilityRole="button" accessibilityHint="Télécharge et installe la nouvelle version" accessibilityState={{ busy, disabled: busy }} disabled={busy} onPress={install}>
      <Card style={{ marginHorizontal: 16, marginBottom: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, borderColor: failed ? FORGE.danger : FORGE.accent }}>
        <Ionicons name="cloud-download-outline" size={24} color={failed ? FORGE.danger : FORGE.accent} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={Type.headline}>{failed ? 'La mise à jour a échoué' : 'Mise à jour disponible'}</Text>
          <Text style={Type.body}>
            {busy ? (percent < 100 ? `Téléchargement… ${percent} %` : 'Ouverture de l’installation…') :
              failed ? 'Vérifie ta connexion, puis appuie pour réessayer' : `Version ${update.version} · Appuie pour installer`}
          </Text>
          {busy && <ProgressBar value={percent / 100} />}
        </View>
      </Card>
    </Pressable>
  );
}
