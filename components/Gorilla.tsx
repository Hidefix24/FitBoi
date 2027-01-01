import { View } from 'react-native';
import Animated, { interpolate, useAnimatedProps, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { FORGE } from '@/constants/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const FUR = '#6A3BB4', SHADE = '#4A2585', SKIN = '#E7DCFF', INK = '#140D20';
const W = 220, H = 230;

/** Le gorille de l’icône. `lift` : 0 accroupi, mains aux épaules ; 1 debout, bras tendus. */
export function Gorilla({ size, lift, bar = false }: { size: number; lift: SharedValue<number>; bar?: boolean }) {
  const unit = size / W;
  const fill = { position: 'absolute', top: 0, left: 0 } as const;
  const svg = { width: size, height: size * H / W, viewBox: `0 0 ${W} ${H}`, style: fill };

  const legs = useAnimatedProps(() => {
    const hip = interpolate(lift.value, [0, 1], [184, 164]), knee = interpolate(lift.value, [0, 1], [20, 6]);
    return { d: `M92 ${hip}L${80 - knee} 192L78 216H68M128 ${hip}L${140 + knee} 192L142 216H152` };
  });
  const arms = useAnimatedProps(() => {
    const x = interpolate(lift.value, [0, 1], [34, 40]), elbow = interpolate(lift.value, [0, 1], [134, 62]), hand = interpolate(lift.value, [0, 1], [98, 20]);
    return { d: `M78 104L${x} ${elbow}L56 ${hand}M142 104L${W - x} ${elbow}L164 ${hand}` };
  });
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(lift.value, [0, 1], [20, 0]) * unit }] }));
  const barbell = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(lift.value, [0, 1], [78, 0]) * unit }] }));

  return (
    <View pointerEvents="none" accessible={false} style={{ width: size, height: size * H / W }}>
      <Svg {...svg}><AnimatedPath animatedProps={legs} stroke={SHADE} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>
      <Animated.View style={[fill, body]}>
        <Svg {...svg}>
          <Path d="M66 102Q68 82 110 82T154 102Q156 132 146 152Q138 176 110 176T74 152Q64 132 66 102Z" fill={FUR} />
          <Path d="M78 112Q82 100 96 100Q106 100 110 105Q114 100 124 100Q138 100 142 112Q142 132 110 134Q78 132 78 112Z" fill={SKIN} />
          <Ellipse cx={110} cy={62} rx={33} ry={38} fill={FUR} />
          <Path d="M110 48Q104 41 95 42Q84 43 85 56Q88 66 88 76Q88 90 110 90T132 76Q132 66 135 56Q136 43 125 42Q116 41 110 48Z" fill={SKIN} />
          <Circle cx={99} cy={57} r={4.4} fill={INK} />
          <Circle cx={121} cy={57} r={4.4} fill={INK} />
          <Path d="M98 76Q110 84 122 76" stroke={INK} strokeWidth={4} strokeLinecap="round" fill="none" />
          <AnimatedPath animatedProps={arms} stroke={FUR} strokeWidth={28} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
        {bar && (
          <Animated.View style={[fill, barbell]}>
            <Svg {...svg}>
              <Rect x={2} y={17} width={216} height={6} rx={3} fill={FORGE.text1} />
              {[[10, 0, 40], [22, 6, 28], [200, 0, 40], [188, 6, 28]].map(([x, y, h]) => <Rect key={x} x={x} y={y} width={10} height={h} rx={3} fill={INK} stroke={SKIN} strokeWidth={2} />)}
              <Circle cx={56} cy={20} r={15} fill={FUR} />
              <Circle cx={164} cy={20} r={15} fill={FUR} />
            </Svg>
          </Animated.View>
        )}
      </Animated.View>
    </View>
  );
}
