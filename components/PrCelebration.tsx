import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { Gorilla } from '@/components/Gorilla';
import { Stamp } from '@/components/ui/motion';
import { comma } from '@/constants/sets';
import { FORGE, Font } from '@/constants/theme';
import { useHaptics } from '@/constants/useHaptics';
import { useCountUp } from '@/hooks/use-count-up';

export type Pr = { name: string; weight: number; reps: number; oneRM: number; before: number };

const INK = '#1B1005';
const LOCK = 620;       // la barre est en haut : tout part de là
const TITLE = 780;
const END = 4600;
const out = Easing.bezier(0.16, 1, 0.3, 1);

// Éclats fixes : même gerbe à chaque record, sans hasard pendant le rendu.
const CHIPS = Array.from({ length: 18 }, (_, i) => ({
  angle: Math.PI * (1.02 + (i / 17) * 0.96), speed: 190 + ((i * 67) % 150), spin: (i % 2 ? 1 : -1) * (240 + (i * 53) % 260),
  size: 9 + (i * 5) % 12, color: ['#6A3BB4', INK, '#FFFFFF'][i % 3], side: i % 2 ? 0.34 : -0.34,
}));

function Chip({ chip, t, width }: { chip: typeof CHIPS[number]; t: SharedValue<number>; width: number }) {
  const motion = useAnimatedStyle(() => {
    const p = Math.max(0, t.value - LOCK) / 1100;
    const reach = 1 - Math.pow(1 - Math.min(1, p), 3);
    return {
      opacity: t.value < LOCK ? 0 : interpolate(p, [0.55, 1], [1, 0], 'clamp'),
      transform: [
        { translateX: chip.side * width + Math.cos(chip.angle) * chip.speed * reach },
        { translateY: Math.sin(chip.angle) * chip.speed * reach + 420 * p * p },
        { rotate: `${chip.spin * p}deg` },
      ],
    };
  });
  return <Animated.View style={[{ position: 'absolute', width: chip.size, height: chip.size * 1.7, borderRadius: 2, backgroundColor: chip.color }, motion]} />;
}

function Gain({ before, after }: { before: number; after: number }) {
  const shown = useCountUp(after, before, 700);
  return <>{shown}</>;
}

/** Record battu : le gorille arrache la barre, l’écran devient or. Se ferme seul ou d’un toucher. */
export function PrCelebration({ pr, onClose }: { pr: Pr; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const haptic = useHaptics();
  const reduceMotion = useReducedMotion();
  const size = Math.min(width * 0.7, height * 0.36);
  const t = useSharedValue(reduceMotion ? END : 0);
  const shown = useSharedValue(0);
  const lift = useSharedValue(reduceMotion ? 1 : 0);
  const [counting, setCounting] = useState(reduceMotion);

  useEffect(() => {
    shown.value = withTiming(1, { duration: 120 });
    const at = (ms: number, run: () => void) => setTimeout(run, ms);
    const timers = reduceMotion
      ? [at(0, haptic.success), at(END, onClose)]
      : [
          // L’effort : trois petits coups, puis le choc, puis le tampon du titre.
          at(60, haptic.light), at(230, haptic.light), at(400, haptic.medium),
          at(LOCK, haptic.heavy), at(TITLE + 120, haptic.heavy), at(TITLE + 420, () => setCounting(true)), at(TITLE + 1120, haptic.success),
          at(END, onClose),
        ];
    if (!reduceMotion) {
      t.value = withTiming(END, { duration: END, easing: Easing.linear });
      timers.push(at(LOCK - 170, () => { lift.value = withTiming(1, { duration: 170, easing: Easing.in(Easing.quad) }); }));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const field = useAnimatedStyle(() => ({ opacity: shown.value }));
  const radius = Math.hypot(width, height);
  const gold = useAnimatedStyle(() => ({ transform: [{ scale: out.factory()(interpolate(t.value, [LOCK, LOCK + 520], [0, 1], 'clamp')) }] }));
  const ring = useAnimatedStyle(() => {
    const p = interpolate(t.value, [LOCK + 60, LOCK + 760], [0, 1], 'clamp');
    return { opacity: p === 0 ? 0 : 0.7 * (1 - p), transform: [{ scale: 0.2 + 1.5 * (1 - Math.pow(1 - p, 3)) }] };
  });
  const scene = useAnimatedStyle(() => {
    const strain = t.value < LOCK - 170 ? Math.sin(t.value / 11) * interpolate(t.value, [0, LOCK - 170], [0.4, 3]) : 0;
    const shock = interpolate(t.value, [LOCK, LOCK + 320], [1, 0], 'clamp') * (t.value < LOCK ? 0 : 1);
    return { transform: [{ translateX: strain + Math.sin(t.value / 14) * 7 * shock }, { translateY: Math.cos(t.value / 17) * 11 * shock }] };
  });

  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityHint="Fermer" accessibilityLiveRegion="assertive"
        accessibilityLabel={`Bien joué ! Nouveau record, ${pr.name}, ${comma(pr.weight)} kg × ${pr.reps}`} style={{ flex: 1, overflow: 'hidden' }}>
        <Animated.View style={[{ flex: 1, backgroundColor: FORGE.bg, alignItems: 'center', justifyContent: 'center', padding: 24 }, field]}>
          <Animated.View style={[{ alignItems: 'center', width: '100%' }, scene]}>
            <View style={{ alignItems: 'center' }}>
              {/* L’or part de la barre et couvre tout l’écran. */}
              <Animated.View style={[{ position: 'absolute', top: size * 0.1 - radius, width: radius * 2, height: radius * 2, borderRadius: radius, backgroundColor: FORGE.amber }, gold]} />
              <Animated.View style={[{ position: 'absolute', top: size * 0.1 - width / 2, width, height: width, borderRadius: width / 2, borderWidth: 10, borderColor: '#FFFFFF' }, ring]} />
              <Gorilla size={size} lift={lift} bar />
              {!reduceMotion && (
                <View style={{ position: 'absolute', top: size * 0.08, width: 0, alignItems: 'center' }}>
                  {CHIPS.map((chip, i) => <Chip key={i} chip={chip} t={t} width={size} />)}
                </View>
              )}
            </View>
            <Stamp onMount delay={TITLE} style={{ marginTop: 20 }}>
              <Text maxFontSizeMultiplier={1.1} numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: Font.black, fontSize: 50, letterSpacing: -2, color: INK, textAlign: 'center' }}>Bien joué !</Text>
            </Stamp>
            <Stamp onMount delay={TITLE + 200} style={{ alignItems: 'center', marginTop: 8 }}>
              <Text numberOfLines={2} style={{ fontFamily: Font.bold, fontSize: 17, lineHeight: 23, color: INK, textAlign: 'center' }}>Nouveau record · {pr.name}</Text>
              <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: Font.black, fontSize: 36, letterSpacing: -1.4, color: INK, marginTop: 14, fontVariant: ['tabular-nums'] }}>{comma(pr.weight)} kg × {pr.reps}</Text>
              <Text style={{ fontFamily: Font.semibold, fontSize: 15, color: INK, marginTop: 6, fontVariant: ['tabular-nums'] }}>
                1RM estimé : {pr.before} → {counting ? <Gain before={pr.before} after={pr.oneRM} /> : pr.before} kg
              </Text>
            </Stamp>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
