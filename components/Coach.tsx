import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, FadeInDown, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { Gorilla } from '@/components/Gorilla';
import { Tap } from '@/components/ui/motion';
import { JOKES } from '@/constants/jokes';
import { FORGE, Font, Type } from '@/constants/theme';
import { useHaptics } from '@/constants/useHaptics';

const out = Easing.bezier(0.16, 1, 0.3, 1);

/** Le gorille de l’accueil : un conseil, une blague, un conseil… Change à chaque visite et à chaque toucher. */
export function Coach({ tips }: { tips: string[] }) {
  const haptic = useHaptics();
  const reduceMotion = useReducedMotion();
  const lift = useSharedValue(0);
  const [step, setStep] = useState(-1);
  const [firstJoke] = useState(() => Math.floor(Math.random() * JOKES.length));

  const next = useCallback(() => {
    setStep(s => s + 1);
    if (!reduceMotion) lift.value = withSequence(withTiming(1, { duration: 260, easing: out }), withDelay(420, withTiming(0, { duration: 340, easing: out })));
  }, [lift, reduceMotion]);
  useFocusEffect(next);

  const turn = Math.max(0, step);
  const half = Math.floor(turn / 2);
  const line = turn % 2 ? JOKES[(firstJoke + half) % JOKES.length] : tips[half % tips.length];

  return (
    <Tap depth={0.98} onPress={() => { haptic.light(); next(); }} accessibilityRole="button" accessibilityLabel={line} accessibilityHint="Entendre une autre phrase"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, alignSelf: 'stretch' }}>
      <Gorilla size={92} lift={lift} />
      <View style={{ flex: 1, minHeight: 84, justifyContent: 'center', backgroundColor: FORGE.bg3, borderRadius: 18, paddingVertical: 12, paddingLeft: 16, paddingRight: 34 }}>
        <View style={{ position: 'absolute', left: -6, top: '50%', marginTop: 2, width: 14, height: 14, borderRadius: 3, backgroundColor: FORGE.bg3, transform: [{ rotate: '45deg' }] }} />
        {/* Mot après mot, comme s’il parlait. */}
        <View key={step} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 4 }}>
          {line.split(' ').map((word, i) => (
            <Animated.View key={i} entering={reduceMotion ? undefined : FadeInDown.delay(80 + i * 32).duration(220)}>
              <Text style={{ ...Type.body, fontFamily: Font.semibold, fontSize: 15, lineHeight: 21, color: FORGE.text1 }}>{word}</Text>
            </Animated.View>
          ))}
        </View>
        <Ionicons name="refresh" size={15} color={FORGE.text3} style={{ position: 'absolute', right: 12, bottom: 11 }} />
      </View>
    </Tap>
  );
}
