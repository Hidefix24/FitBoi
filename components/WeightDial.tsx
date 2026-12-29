import { useRef, useState } from 'react';
import { View, Text, TextInput, PanResponder, Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { FORGE, Font } from '@/constants/theme';
import { useHaptics } from '@/constants/useHaptics';

// Un cran = 2,5 kg (le plus petit disque d'une salle), comme un compteur physique.
const ROW = 50;      // espacement du geste : un cran = un glissement de ROW pixels
const GHOST = 34;    // hauteur des chiffres voisins (haut / bas)
const MAIN = 108;    // hauteur du chiffre central
const HEIGHT = GHOST + MAIN + GHOST;
const STEP = 2.5;
const round1 = (n: number) => Math.round(n * 10) / 10;
const fmt = (n: number) => String(round1(n)).replace('.', ','); // virgule française

export function WeightDial({ value, onChange, color = FORGE.text1 }: {
  value: string;
  onChange: (v: string) => void;
  color?: string;
}) {
  const haptic = useHaptics();
  const [editing, setEditing] = useState(false);
  const drum = useSharedValue(0);

  const shown = value.trim() === '' ? 0 : Math.round((parseFloat(value.replace(',', '.')) || 0) * 10) / 10;
  const prev = Math.max(0, shown - STEP);
  const next = shown + STEP;

  // PanResponder est créé une seule fois : il lit ces refs pour éviter de figer les props.
  const latest = useRef({ shown, onChange, haptic, setEditing, drum });
  latest.current = { shown, onChange, haptic, setEditing, drum };
  const drag = useRef({ base: 0, steps: 0 });

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onStartShouldSetPanResponderCapture: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => {
      drag.current = { base: latest.current.shown, steps: 0 };
      drum.value = 0;
    },
    onPanResponderMove: (_, g) => {
      const steps = Math.round(-g.dy / ROW);
      drum.value = g.dy + steps * ROW; // le reste : le chiffre se cale au centre à chaque cran
      if (steps !== drag.current.steps) {
        drag.current.steps = steps;
        latest.current.haptic.selection();
        latest.current.onChange(fmt(Math.max(0, drag.current.base + steps * STEP)));
      }
    },
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dy) < 6 && Math.abs(g.dx) < 6) latest.current.setEditing(true);
      drum.value = withSpring(0, { damping: 20, stiffness: 260 });
    },
  })).current;

  const drumStyle = useAnimatedStyle(() => ({ transform: [{ translateY: drum.value }] }));

  const bump = (dir: 1 | -1) => {
    haptic.selection();
    onChange(fmt(Math.max(0, shown + dir * STEP)));
  };

  const commit = () => {
    const n = parseFloat(value.replace(',', '.'));
    onChange(Number.isFinite(n) ? fmt(Math.max(0, n)) : '');
    setEditing(false);
  };

  if (editing) {
    return (
      <View style={{ height: HEIGHT, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <TextInput
            value={value}
            onChangeText={onChange}
            onSubmitEditing={commit}
            onBlur={commit}
            autoFocus
            selectTextOnFocus
            keyboardType="decimal-pad"
            returnKeyType="done"
            accessibilityLabel="Poids exact en kilogrammes"
            accessibilityHint="Saisis n'importe quel poids, par exemple 81,5"
            style={{ fontFamily: Font.black, fontSize: 58, letterSpacing: -3, color, textAlign: 'center',
              minWidth: 150, padding: 0, borderBottomWidth: 2, borderBottomColor: FORGE.accent }}
          />
          <Text style={{ fontFamily: Font.bold, fontSize: 15, color: FORGE.text3 }}>kg</Text>
        </View>
        <Pressable onPress={commit} hitSlop={12} style={{ marginTop: 12, paddingVertical: 6, paddingHorizontal: 16 }}>
          <Text style={{ fontFamily: Font.bold, fontSize: 12, color: FORGE.accentTint }}>OK</Text>
        </Pressable>
      </View>
    );
  }

  const hasValue = value.trim() !== '';
  const decimal = hasValue && shown % 1 !== 0;
  const ghostStyle = { fontFamily: Font.extrabold, fontSize: 20, letterSpacing: -0.8, color: FORGE.text3 };

  return (
    <View style={{ height: HEIGHT }} accessible accessibilityRole="adjustable"
      accessibilityLabel="Poids en kilogrammes"
      accessibilityValue={{ text: `${shown} kilos` }}
      accessibilityHint="Glisse vers le haut ou le bas, ou touche pour écrire un poids précis"
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => bump(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      {...pan.panHandlers}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, justifyContent: 'center', overflow: 'hidden' }}>
        <Animated.View style={[{ alignItems: 'center' }, drumStyle]}>
          <View style={{ height: GHOST, justifyContent: 'center' }}>
            {shown > 0 ? <Text style={[ghostStyle, { opacity: 0.22 }]}>{fmt(prev)} kg</Text> : null}
          </View>
          <View style={{ height: MAIN, justifyContent: 'center', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
              <View style={{ width: 28 }} />
              <Text style={{ fontFamily: Font.black, fontSize: 56, lineHeight: 78, letterSpacing: -2.2, color, fontVariant: ['tabular-nums'] }}>
                {decimal ? String(Math.floor(shown)) : String(Math.round(shown))}
              </Text>
              {decimal ? (
                <Text style={{ fontFamily: Font.black, fontSize: 38, lineHeight: 50, letterSpacing: 0, color, paddingBottom: 6 }}>
                  {fmt(shown).replace(/^\d+/, '')}
                </Text>
              ) : null}
              <View style={{ width: 28, paddingBottom: 14 }}>
                <Text style={{ fontFamily: Font.bold, fontSize: 14, color: FORGE.text3 }}>kg</Text>
              </View>
            </View>
          </View>
          <View style={{ height: GHOST, justifyContent: 'center' }}>
            <Text style={[ghostStyle, { opacity: 0.14 }]}>{fmt(next)} kg</Text>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
