import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BodyMap } from '@/components/BodyMap';
import { updateProfile } from '@/constants/store';
import { Type } from '@/constants/theme';
import { useTheme } from '@/constants/useTheme';

/** Premier lancement : le choix des silhouettes de toute l’app. */
export function Onboarding() {
  const FORGE = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: FORGE.bg, justifyContent: 'center', padding: 20 }}>
      <Text accessibilityRole="header" style={{ ...Type.display, color: FORGE.text1 }}>Choisis ta silhouette</Text>
      <Text style={{ ...Type.body, color: FORGE.text2, marginTop: 8, marginBottom: 24 }}>
        Elle te montrera les exercices et tes muscles. Tu pourras en changer dans ton profil.
      </Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {([['F', 'Femme'], ['H', 'Homme']] as const).map(([sex, label]) => (
          <Pressable key={sex} accessibilityRole="button" accessibilityLabel={label}
            onPress={() => updateProfile({ sex, onboardingDone: true })}
            style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 16, paddingVertical: 20, borderRadius: 20, borderWidth: 1,
              backgroundColor: FORGE.bg2, borderColor: pressed ? FORGE.accent : FORGE.border2 })}>
            <BodyMap muscleRanks={{}} side="front" size={120} sex={sex} />
            <Text style={{ ...Type.headline, color: FORGE.text1 }}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}
