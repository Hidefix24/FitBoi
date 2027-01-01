import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { FORGE } from '@/constants/theme';

// Reanimated suit de lui-même le réglage « supprimer les animations » du téléphone.
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Le tampon : réservé à ce qui est gagné (série validée, record, rang). Il frappe quand `when` devient vrai,
    et dès l’affichage avec `onMount`. */
export function Stamp({ when = true, onMount, delay = 0, style, children }: {
  when?: boolean; onMount?: boolean; delay?: number; style?: StyleProp<ViewStyle>; children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const hit = useSharedValue(when && onMount && !reduceMotion ? 0 : 1);
  const before = useRef(when && !onMount);
  useEffect(() => {
    if (when && !before.current && !reduceMotion) {
      hit.value = 0;
      hit.value = withDelay(delay, withTiming(1, { duration: 300, easing: Easing.linear }));
    }
    before.current = when;
  }, [when, delay, hit, reduceMotion]);
  const motion = useAnimatedStyle(() => ({
    opacity: interpolate(hit.value, [0, 0.35], [0, 1], 'clamp'),
    transform: [{ scale: interpolate(hit.value, [0, 0.3, 0.6, 1], [1.9, 1.6, 0.9, 1]) }, { rotate: `${interpolate(hit.value, [0, 0.6], [-14, 0], 'clamp')}deg` }],
  }));
  return <Animated.View style={[style, motion]}>{children}</Animated.View>;
}

/** L’éclair qui passe sur la ligne au moment du tampon. */
export function Flash({ color }: { color: string }) {
  const light = useSharedValue(0);
  useEffect(() => { light.value = withSequence(withTiming(0.45, { duration: 160 }), withTiming(0, { duration: 380 })); }, [light]);
  const motion = useAnimatedStyle(() => ({ opacity: light.value }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: color }, motion]} />;
}

/** Secoue son contenu chaque fois que `count` augmente : il manque quelque chose ici. */
export function Shake({ count, style, children }: { count: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const x = useSharedValue(0);
  useEffect(() => {
    if (count) x.value = withSequence(...[-7, 6, -4, 2, 0].map(to => withTiming(to, { duration: 55 })));
  }, [count, x]);
  const motion = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={[style, motion]}>{children}</Animated.View>;
}

/** Zone à toucher qui s’enfonce sous le doigt. */
export function Tap({ style, depth = 0.96, onPressIn, onPressOut, ...props }: Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>; depth?: number;
}) {
  const scale = useSharedValue(1);
  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable {...props} style={[style, motion]}
      onPressIn={e => { scale.value = withTiming(depth, { duration: 90 }); onPressIn?.(e); }}
      onPressOut={e => { scale.value = withTiming(1, { duration: 260, easing: easeOut }); onPressOut?.(e); }} />
  );
}

function Segment({ index, level, color, track, height }: { index: number; level: SharedValue<number>; color: string; track: string; height: number }) {
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: interpolate(level.value, [index, index + 1], [0, 1], 'clamp') }] }));
  return (
    <View style={{ flex: 1, height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ height, backgroundColor: color, transformOrigin: 'left center' }, fill]} />
    </View>
  );
}

/** Barre en cases, remplies l’une après l’autre. */
export function Segments({ count, filled, color = FORGE.accent, track = FORGE.bg4, height = 6, gap = 4 }: {
  count: number; filled: number; color?: string; track?: string; height?: number; gap?: number;
}) {
  const level = useSharedValue(0);
  useEffect(() => { level.value = withTiming(Math.min(filled, count), { duration: 520, easing: easeOut }); }, [filled, count, level]);
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap }}>
      {Array.from({ length: count }, (_, i) => <Segment key={i} index={i} level={level} color={color} track={track} height={height} />)}
    </View>
  );
}
