import { useEffect, useState } from 'react';
import { BackHandler, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BodyMap } from '@/components/BodyMap';
import { BackButton, NeonButton } from '@/components/ui/kit';
import { Segments, Tap } from '@/components/ui/motion';
import { toDateKey } from '@/constants/gamification';
import { addBodyMetric, DEFAULT_NAME, updateProfile, useStore } from '@/constants/store';
import { Font, Type } from '@/constants/theme';
import { useHaptics } from '@/constants/useHaptics';
import { useTheme } from '@/constants/useTheme';

const STEPS = [
  { title: 'Choisis ta silhouette', text: 'Elle te montrera les exercices et tes muscles.' },
  { title: 'Comment tu t’appelles ?', text: 'Ton prénom ou un surnom.' },
  { title: 'Combien tu pèses ?', text: 'Ton poids sert à calculer tes rangs.' },
  { title: 'Combien de séances par semaine ?', text: 'Ce sera ton objectif. Tu pourras le changer dans ton profil.' },
];

/** Premier lancement. Rien n’est enregistré avant la dernière réponse. */
export function Onboarding() {
  const FORGE = useTheme();
  const haptic = useHaptics();
  const { profile } = useStore();
  const [step, setStep] = useState(0);
  const [backward, setBackward] = useState(false);
  const [sex, setSex] = useState(profile.onboardingDone ? profile.sex : undefined); // « Homme » par défaut n’est pas une réponse
  const [name, setName] = useState(profile.name === DEFAULT_NAME ? '' : profile.name);
  const [weight, setWeight] = useState(profile.bodyWeight ? String(profile.bodyWeight).replace('.', ',') : '');
  const [goal, setGoal] = useState(profile.weeklyGoal ?? 3);
  const kg = Number(weight.trim().replace(',', '.'));
  const valid = [true, !!name.trim(), kg >= 30 && kg <= 300, true][step];

  useEffect(() => {
    if (!step) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => { setBackward(true); setStep(step - 1); return true; });
    return () => back.remove();
  }, [step]);

  function next() {
    if (!valid) return;
    haptic.selection();
    if (step < STEPS.length - 1) { setBackward(false); setStep(step + 1); return; }
    if (kg !== profile.bodyWeight) addBodyMetric({ date: toDateKey(new Date()), weight: kg });
    updateProfile({ sex, name: name.trim(), weeklyGoal: goal, onboarded: true });
  }

  const input = { flex: 1, minHeight: 64, padding: 16, borderRadius: 14, borderWidth: 1, borderColor: FORGE.border2,
    backgroundColor: FORGE.bg2, color: FORGE.text1, fontFamily: Font.bold, fontSize: 24, minWidth: 0 } as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: FORGE.bg }}>
      <View style={{ height: 48, flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 20, marginTop: 12 }}>
        {step > 0 && <BackButton onPress={() => { setBackward(true); setStep(step - 1); }} />}
        <View accessible accessibilityRole="progressbar" accessibilityLabel={`Étape ${step + 1} sur ${STEPS.length}`} style={{ flex: 1, flexDirection: 'row' }}>
          <Segments count={STEPS.length} filled={step + 1} track={FORGE.bg3} gap={6} />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 32 }} keyboardShouldPersistTaps="handled">
        <Animated.View key={step} entering={(backward ? FadeInLeft : FadeInRight).duration(260)}>
        <Text accessibilityRole="header" style={{ ...Type.display, color: FORGE.text1 }}>{STEPS[step].title}</Text>
        <Text style={{ ...Type.body, color: FORGE.text2, marginTop: 8, marginBottom: 24 }}>{STEPS[step].text}</Text>

        {step === 0 && (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {([['F', 'Femme'], ['H', 'Homme']] as const).map(([value, label]) => {
              const selected = sex === value;
              return (
                <Tap key={value} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }}
                  onPress={() => { setSex(value); next(); }}
                  style={{ flex: 1, alignItems: 'center', gap: 16, paddingVertical: 20, borderRadius: 20, borderWidth: 1,
                    backgroundColor: FORGE.bg2, borderColor: selected ? FORGE.accent : FORGE.border2 }}>
                  <BodyMap muscleRanks={{}} side="front" size={120} sex={value} />
                  <Text style={{ ...Type.headline, color: FORGE.text1 }}>{label}</Text>
                </Tap>
              );
            })}
          </View>
        )}

        {step === 1 && (
          <TextInput key="name" value={name} onChangeText={setName} autoFocus maxLength={30} autoCapitalize="words" autoComplete="given-name"
            returnKeyType="next" submitBehavior="submit" onSubmitEditing={next} accessibilityLabel="Prénom" style={[input, { flex: 0 }]} />
        )}

        {step === 2 && (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <TextInput key="weight" value={weight} onChangeText={setWeight} autoFocus maxLength={5} keyboardType="decimal-pad"
                submitBehavior="submit" onSubmitEditing={next} accessibilityLabel="Poids en kilos" style={input} />
              <Text style={{ ...Type.title, color: FORGE.text2 }}>kg</Text>
            </View>
            {weight.trim().length > 1 && !valid && (
              <Text accessibilityLiveRegion="polite" style={{ ...Type.body, color: FORGE.amber, marginTop: 10 }}>Entre un poids de 30 à 300 kg.</Text>
            )}
          </>
        )}

        {step === 3 && (
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[1, 2, 3, 4, 5, 6, 7].map(n => (
              <Tap depth={0.9} key={n} accessibilityRole="button" accessibilityLabel={`${n} par semaine`} accessibilityState={{ selected: goal === n }}
                onPress={() => { haptic.selection(); setGoal(n); }}
                style={{ flex: 1, minHeight: 60, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1,
                  backgroundColor: goal === n ? FORGE.accentFill : FORGE.bg2, borderColor: goal === n ? FORGE.accent : FORGE.border2 }}>
                <Text style={{ fontFamily: Font.black, fontSize: 20, color: goal === n ? FORGE.onAccentFill : FORGE.text1 }}>{n}</Text>
              </Tap>
            ))}
          </View>
        )}

        {/* Sous le champ, pour que le clavier ne le cache pas. */}
        {step > 0 && <NeonButton label={step === STEPS.length - 1 ? 'C’est parti' : 'Continuer'} onPress={next} disabled={!valid} style={{ marginTop: 24 }} />}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
