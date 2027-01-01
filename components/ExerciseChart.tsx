import { useEffect, useState } from 'react';
import { Text, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Line, Circle, Text as SvgText, Defs, LinearGradient, Stop } from 'react-native-svg';
import { FORGE, Font } from '@/constants/theme';
import { estimate1RM, shortDate, toDateKey, type ExerciseSession } from '@/constants/gamification';
import { useHaptics } from '@/constants/useHaptics';

/** Maximum estimé, séance après séance. Glisser le doigt lit chaque point. `sessions` va du plus récent au plus ancien. */
export function ExerciseChart({ sessions }: { sessions: Pick<ExerciseSession, 'date' | 'sets'>[] }) {
  const W = useWindowDimensions().width - 66; // marges de la page, de la carte et bordure
  const H = 140;
  const haptic = useHaptics();
  const [picked, setPicked] = useState<number | null>(null);
  const drawn = useSharedValue(0);
  useEffect(() => { drawn.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }); }, [drawn]);
  const reveal = useAnimatedStyle(() => ({ width: W * drawn.value }));
  const PAD = { t: 16, b: 28, l: 36, r: 18 };

  const pts: { date: Date; val: number }[] = [];
  for (const { date, sets } of [...sessions].reverse()) {
    const val = Math.max(0, ...sets.map(s => estimate1RM(s.weight, s.reps)));
    if (val > 0) pts.push({ date: new Date(date + 'T12:00:00'), val });
  }

  if (pts.length < 2) return (
    <View style={{ paddingVertical: 24, alignItems: 'center' }}>
      <Ionicons name="bar-chart-outline" size={22} color={FORGE.text3} />
      <Text style={{ color: FORGE.text3, fontFamily: Font.medium, fontSize: 12, marginTop: 6 }}>Pas assez de données pour afficher le graphique</Text>
    </View>
  );

  const rawMin = Math.min(...pts.map(p => p.val));
  const rawMax = Math.max(...pts.map(p => p.val));
  const range = rawMax - rawMin || 10;
  const yMin = Math.floor((rawMin - range * 0.15) / 10) * 10;
  const yMax = Math.ceil((rawMax + range * 0.1) / 10) * 10;
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;
  const minT = pts[0].date.getTime();
  const maxT = pts[pts.length - 1].date.getTime();
  const cx = (t: number) => PAD.l + (maxT === minT ? plotW / 2 : ((t - minT) / (maxT - minT)) * plotW);
  const cy = (v: number) => PAD.t + (1 - (v - yMin) / (yMax - yMin)) * plotH;

  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${cx(p.date.getTime()).toFixed(1)},${cy(p.val).toFixed(1)}`).join(' ');
  const fillD = lineD + ` L${cx(pts[pts.length - 1].date.getTime()).toFixed(1)},${(PAD.t + plotH).toFixed(1)} L${cx(pts[0].date.getTime()).toFixed(1)},${(PAD.t + plotH).toFixed(1)} Z`;

  const tickStep = Math.max(5, Math.ceil((yMax - yMin) / 3 / 5) * 5);
  const ticks: number[] = [];
  for (let v = yMin; v <= yMax + 0.01; v += tickStep) ticks.push(Math.round(v));
  const xIdxs = pts.length <= 4 ? pts.map((_, i) => i) : [0, Math.round(pts.length * 0.33), Math.round(pts.length * 0.66), pts.length - 1];
  // Une date trop proche de la suivante est masquée ; la dernière reste toujours.
  const labels = xIdxs.reduceRight<number[]>((kept, i) => kept.length && cx(pts[kept[0]].date.getTime()) - cx(pts[i].date.getTime()) < 36 ? kept : [i, ...kept], []);

  const current = Math.min(picked ?? pts.length - 1, pts.length - 1);
  const point = pts[current];
  const pick = (i: number) => {
    const next = Math.max(0, Math.min(pts.length - 1, i));
    if (next !== current) haptic.selection();
    setPicked(next);
  };
  const scrub = (e: GestureResponderEvent) => {
    const x = e.nativeEvent.locationX;
    pick(pts.reduce((best, p, i) => Math.abs(cx(p.date.getTime()) - x) < Math.abs(cx(pts[best].date.getTime()) - x) ? i : best, 0));
  };
  const caption = `${shortDate(toDateKey(point.date))} · ${String(point.val).replace('.', ',')} kg`;

  return (
    <View accessible accessibilityRole="adjustable" accessibilityLabel="Maximum estimé par séance" accessibilityValue={{ text: caption }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => pick(current + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}>
    <Text style={{ fontFamily: Font.bold, fontSize: 14, color: FORGE.text1, textAlign: 'right', paddingRight: PAD.r, fontVariant: ['tabular-nums'] }}>{caption}</Text>
    <View style={{ width: W, height: H }} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderGrant={scrub} onResponderMove={scrub}>
    <View pointerEvents="none">
    <Svg width={W} height={H}>
      {ticks.map(v => (
        <Line key={`g${v}`} x1={PAD.l} y1={cy(v)} x2={W - PAD.r} y2={cy(v)} stroke="rgba(255,255,255,0.07)" strokeWidth={1} />
      ))}
      {ticks.map(v => (
        <SvgText key={`t${v}`} x={PAD.l - 6} y={cy(v) + 4} fontSize={11} fontFamily={Font.medium} fill="rgba(255,255,255,0.4)" textAnchor="end">{v}</SvgText>
      ))}
      {labels.map(i => (
        <SvgText key={`x${i}`} x={cx(pts[i].date.getTime())} y={H - 4} fontSize={11} fontFamily={Font.medium} fill="rgba(255,255,255,0.4)" textAnchor="middle">
          {`${pts[i].date.getDate()}/${pts[i].date.getMonth() + 1}`}
        </SvgText>
      ))}
      <Line x1={cx(point.date.getTime())} y1={PAD.t} x2={cx(point.date.getTime())} y2={PAD.t + plotH} stroke={FORGE.success} strokeOpacity={0.45} strokeWidth={1} />
    </Svg>
    {/* Le tracé se découvre de gauche à droite. */}
    <Animated.View style={[{ position: 'absolute', top: 0, left: 0, height: H, overflow: 'hidden' }, reveal]}>
    <Svg width={W} height={H}>
      <Defs>
        <LinearGradient id="prg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={FORGE.success} stopOpacity="0.35" />
          <Stop offset="1" stopColor={FORGE.success} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path d={fillD} fill="url(#prg)" />
      <Path d={lineD} fill="none" stroke={FORGE.success} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <Circle key={i} cx={cx(p.date.getTime())} cy={cy(p.val)} r={2.5} fill={FORGE.success} stroke={FORGE.bg2} strokeWidth={1} />
      ))}
      <Circle cx={cx(point.date.getTime())} cy={cy(point.val)} r={5} fill={FORGE.success} stroke="#FFF" strokeWidth={2} />
    </Svg>
    </Animated.View>
    </View>
    </View>
    </View>
  );
}
