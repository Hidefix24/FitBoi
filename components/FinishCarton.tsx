import { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import Animated, { Easing, FadeInDown, useReducedMotion, useSharedValue, useAnimatedStyle, withDelay, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { FORGE, Font } from '@/constants/theme';
import { useHaptics } from '@/constants/useHaptics';

export type CartonPr = { name: string; weight: number; reps: number; oneRM: number };

export function FinishCarton({ volume, minutes, sets, xp, prs, levelBefore, levelAfter, progressAfter, onDone }: {
  volume: number;
  minutes: number;
  sets: number;
  xp: number;
  prs: CartonPr[];
  levelBefore: number;
  levelAfter: number;
  progressAfter: number;
  onDone: () => void;
}) {
  const insets = useSafeAreaInsets();
  const haptic = useHaptics();
  const reduceMotion = useReducedMotion();
  const [count, setCount] = useState(reduceMotion ? volume : 0);
  const bar = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) { setCount(volume); return; }
    const start = Date.now();
    const id = setInterval(() => {
      const t = Math.min(1, (Date.now() - start) / 850);
      setCount(Math.round(volume * (1 - Math.pow(1 - t, 3))));
      if (t >= 1) clearInterval(id);
    }, 32);
    return () => clearInterval(id);
  }, [volume, reduceMotion]);

  useEffect(() => {
    bar.value = withDelay(520, withSpring(progressAfter, { damping: 18, stiffness: 90 }));
    const thud = setTimeout(() => haptic.medium(), 850);
    const pr = setTimeout(() => { if (prs.length) haptic.heavy(); }, 1050);
    return () => { clearTimeout(thud); clearTimeout(pr); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressAfter]);

  const barStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: bar.value }] }));
  const levelUp = levelAfter > levelBefore;
  const step = (i: number) => (reduceMotion ? undefined : FadeInDown.delay(i * 90).duration(420).easing(Easing.out(Easing.cubic)));

  return (
    <View style={{ flex: 1, backgroundColor: '#0A0812', paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 24 }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={step(0)}>
          <Text style={{ fontFamily: Font.extrabold, fontSize: 13, letterSpacing: 0.2, color: FORGE.text3 }}>Séance terminée</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 7, marginTop: 10 }}>
            <Text style={{ fontFamily: Font.black, fontSize: 52, letterSpacing: -2.8, color: FORGE.text1, fontVariant: ['tabular-nums'] }}>
              {count.toLocaleString('fr-FR')}
            </Text>
            <Text style={{ fontFamily: Font.semibold, fontSize: 14, color: FORGE.text3 }}>kg soulevés</Text>
          </View>
        </Animated.View>

        <Animated.View entering={step(1)} style={{ flexDirection: 'row', marginTop: 22, borderTopWidth: 1, borderBottomWidth: 1, borderColor: FORGE.border, paddingVertical: 14 }}>
          {[{ v: `${minutes} min`, k: 'Durée' }, { v: String(sets), k: 'Séries' }, { v: `+${xp}`, k: 'XP' }].map((s, i) => (
            <View key={s.k} style={{ flex: 1, alignItems: 'center', borderRightWidth: i < 2 ? 1 : 0, borderRightColor: FORGE.border }}>
              <Text style={{ fontFamily: Font.extrabold, fontSize: 19, letterSpacing: -0.9, color: FORGE.text1, fontVariant: ['tabular-nums'] }}>{s.v}</Text>
              <Text style={{ fontFamily: Font.semibold, fontSize: 11, color: FORGE.text3, marginTop: 3 }}>{s.k}</Text>
            </View>
          ))}
        </Animated.View>

        <Animated.View entering={step(2)} style={{ marginTop: 24 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
            <Text style={{ fontFamily: Font.semibold, fontSize: 12, color: FORGE.text2 }}>
              {levelUp ? `Niveau ${levelBefore} → ${levelAfter}` : `Niveau ${levelAfter}`}
            </Text>
            <Text style={{ fontFamily: Font.extrabold, fontSize: 12, color: FORGE.accent }}>+{xp} XP</Text>
          </View>
          <View style={{ height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
            <Animated.View style={[{ height: 7, borderRadius: 4, backgroundColor: FORGE.accent, transformOrigin: 'left center' }, barStyle]} />
          </View>
        </Animated.View>

        <Animated.View entering={step(3)} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 28 }}>
          <View style={{ width: 92, height: 92, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={92} height={92} viewBox="0 0 80 80" style={{ position: 'absolute' }}>
              <Path d="M40 1 74 17 70 53 40 79 10 53 6 17Z" fill={FORGE.accent} />
              <Path d="M6 17 40 1 74 17 64 23 40 12 16 23Z" fill="#FFF" opacity={0.55} />
              <Path d="M6 17 16 23 19 48 10 53Z" fill="#FFF" opacity={0.28} />
              <Path d="M74 17 64 23 61 48 70 53 40 79 40 66 61 48Z" fill="#0A0812" opacity={0.34} />
              <Path d="M40 12 64 23 61 48 40 66 19 48 16 23Z" fill={FORGE.bg2} />
              <Path d="M40 15 61 25 58 47 40 62 22 47 19 25Z" fill={FORGE.accent} opacity={0.24} />
            </Svg>
            <Text maxFontSizeMultiplier={1.15} style={{ fontFamily: Font.extrabold, fontSize: 27, color: FORGE.text1 }}>{levelAfter}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: Font.extrabold, fontSize: 11, color: levelUp ? FORGE.success : FORGE.text3 }}>
              {levelUp ? 'Niveau gagné' : 'Niveau actuel'}
            </Text>
            <Text style={{ fontFamily: Font.bold, fontSize: 16, color: FORGE.text1, marginTop: 4 }}>
              {levelUp ? `Niveau ${levelAfter} atteint` : `${Math.round(progressAfter * 100)} % du prochain niveau`}
            </Text>
          </View>
        </Animated.View>

        {prs.length > 0 && (
          <Animated.View entering={step(4)} style={{ alignSelf: 'flex-start', marginTop: 26, transform: [{ rotate: '-6deg' }],
            borderWidth: 2, borderColor: 'rgba(255,197,61,0.75)', borderRadius: 8, paddingVertical: 7, paddingHorizontal: 12 }}>
            <Text style={{ fontFamily: Font.black, fontSize: 12, color: FORGE.amber }}>
              {prs.length === 1 ? 'RECORD' : `${prs.length} RECORDS`} · {String(prs[0].weight).replace('.', ',')} KG × {prs[0].reps}
            </Text>
            <Text numberOfLines={1} style={{ fontFamily: Font.semibold, fontSize: 11, color: FORGE.amber, opacity: 0.8, marginTop: 2 }}>
              {prs[0].name}
            </Text>
          </Animated.View>
        )}

        <Animated.View entering={step(5)} style={{ marginTop: 34 }}>
          <Pressable onPress={onDone} accessibilityRole="button" accessibilityLabel="Fermer le résumé de séance"
            style={({ pressed }) => ({ paddingVertical: 15, borderRadius: 14, borderWidth: 1, borderColor: FORGE.border2, alignItems: 'center', opacity: pressed ? 0.7 : 1 })}>
            <Text style={{ fontFamily: Font.bold, fontSize: 14, color: FORGE.text1 }}>Fermer</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </View>
  );
}
