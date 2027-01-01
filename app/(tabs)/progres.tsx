import { useEffect, useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { FORGE, Font, Type } from '@/constants/theme';
import { useStore, startWorkout } from '@/constants/store';
import { useHaptics } from '@/constants/useHaptics';
import { computePlayer, workoutVolume, totalVolume, startOfWeek, toDateKey, shortDate, formatKg, formatVolume } from '@/constants/gamification';
import { MUSCLE_COLORS } from '@/constants/mockData';
import { Card, ProgressBar, EmptyState, NeonButton } from '@/components/ui/kit';

/** Une semaine du graphique : elle pousse depuis le bas. */
function WeekBar({ index, height, color }: { index: number; height: number; color: string }) {
  const grow = useSharedValue(0);
  useEffect(() => { grow.value = withDelay(index * 35, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })); }, [index, grow]);
  const motion = useAnimatedStyle(() => ({ transform: [{ scaleY: grow.value }] }));
  return <Animated.View style={[{ width: '100%', height, borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: color, transformOrigin: 'bottom' }, motion]} />;
}

export default function ProgresScreen() {
  const [weekIdx, setWeekIdx] = useState(7);
  const insets = useSafeAreaInsets();
  const haptic = useHaptics();
  const { workouts, profile, active } = useStore();
  const player = computePlayer(workouts, profile);
  const volDisplay = formatVolume(totalVolume(workouts));

  // weekly volume (8 weeks)
  const weeks: { key: string; label: string; volume: number; sessions: number }[] = [];
  for (let i = 7; i >= 0; i--) {
    const from = startOfWeek(); from.setDate(from.getDate() - i * 7);
    const to = new Date(from); to.setDate(to.getDate() + 7);
    const ws = workouts.filter(w => { const d = new Date(w.date + 'T12:00:00'); return d >= from && d < to; });
    weeks.push({
      key: toDateKey(from),
      label: `${from.getDate()}/${from.getMonth() + 1}`,
      volume: ws.reduce((s, w) => s + workoutVolume(w), 0),
      sessions: ws.length,
    });
  }
  const maxWeek = Math.max(1, ...weeks.map(w => w.volume));
  const activeWeeks = weeks.filter(w => w.volume > 0).length;

  // sets per muscle
  const muscleSets: Record<string, number> = {};
  for (const w of workouts) for (const e of w.exercises) muscleSets[e.muscle] = (muscleSets[e.muscle] ?? 0) + e.sets.length;
  const muscleList = Object.entries(muscleSets).sort((a, b) => b[1] - a[1]);
  const maxMuscle = Math.max(1, ...muscleList.map(([, v]) => v));

  // 10-week heatmap
  const done = new Set(workouts.map(w => w.date));
  const heat: { key: string; done: boolean }[][] = [];
  const start = startOfWeek(); start.setDate(start.getDate() - 9 * 7);
  for (let wk = 0; wk < 10; wk++) {
    const col: { key: string; done: boolean }[] = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(start); day.setDate(start.getDate() + wk * 7 + d);
      const key = toDateKey(day);
      col.push({ key, done: done.has(key) });
    }
    heat.push(col);
  }

  const today = toDateKey(new Date());
  const regularity = (
    <Card style={{ padding: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <Text style={{ ...Type.headline, flex: 1 }}>Régularité</Text>
        <Text style={Type.caption}>10 semaines</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        <View style={{ gap: 5 }}>
          {['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'].map(label => (
            <Text key={label} style={{ ...Type.caption, lineHeight: 16 }}>{label}</Text>
          ))}
        </View>
        {heat.map(col => (
          <View key={col[0].key} style={{ flex: 1, gap: 5 }}>
            {col.map(d => (
              <View key={d.key} accessible={d.done || undefined} accessibilityLabel={d.done ? `Séance du ${d.key}` : undefined}
                style={{ flex: 1, borderRadius: 4, backgroundColor: d.done ? FORGE.accent : FORGE.bg3,
                  borderWidth: d.key === today ? 1.5 : 0, borderColor: FORGE.accent, opacity: d.key > today ? 0.4 : 1 }} />
            ))}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: FORGE.accent }} />
        <Text style={{ ...Type.caption, marginRight: 10 }}>Jour de séance</Text>
        <View style={{ width: 12, height: 12, borderRadius: 3, borderWidth: 1, borderColor: FORGE.accent }} />
        <Text style={Type.caption}>Aujourd’hui</Text>
      </View>
    </Card>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: FORGE.bg }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 52, paddingTop: insets.top + 16, gap: 24 }}
      showsVerticalScrollIndicator={false}>
      <Text style={Type.screenTitle}>PROGRÈS</Text>
      {workouts.length === 0 ? (
        <>
          {regularity}
          <View style={{ gap: 8, paddingVertical: 8 }}>
            <Text style={Type.title}>Ta première séance</Text>
            <Text style={Type.body}>Termine ta séance pour voir le poids total soulevé, tes records et les muscles travaillés.</Text>
          </View>
          <NeonButton label={active ? "Reprendre la séance" : "Démarrer une séance"} icon="play" onPress={() => { haptic.heavy(); if (!active) startWorkout(); router.push('/workout'); }} />
        </>
      ) : (
        <>
          <View>
            <View style={{ flexDirection: 'row', paddingVertical: 4 }}>
              {([
                { v: String(workouts.length), l: 'séances' },
                { v: volDisplay, l: 'soulevés' },
                { v: String(player.prs.length), l: 'records' },
              ]).map((s, i) => (
                <View key={s.l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i > 0 ? 1 : 0, borderLeftColor: FORGE.border }}>
                  <Text style={{ fontFamily: Font.black, fontSize: 20, color: FORGE.text1, letterSpacing: -0.5, fontVariant: ['tabular-nums'] }}>{s.v}</Text>
                  <Text style={{ ...Type.caption, marginTop: 4 }}>{s.l}</Text>
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', marginTop: 12, justifyContent: 'center', flexWrap: 'wrap', gap: 12 }}>
              <Text style={{ ...Type.caption }}>
                <Text style={{ color: FORGE.orange, fontFamily: Font.bold }}>{player.streak.current} j</Text> de série
              </Text>
              <Text style={{ ...Type.caption }}>
                record <Text style={{ color: FORGE.text2, fontFamily: Font.bold }}>{player.streak.longest} j</Text>
              </Text>
              <Text style={{ ...Type.caption }}>
                niveau <Text style={{ color: FORGE.accentTint, fontFamily: Font.bold }}>{player.level.level}</Text>
              </Text>
            </View>
          </View>

          {/* Weekly volume */}
          <Card style={{ padding: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 12 }}>
              <Text style={{ flex: 1, ...Type.headline }}>Volume</Text>
              <Text accessibilityLiveRegion="polite" style={{ ...Type.caption, fontVariant: ['tabular-nums'] }}>
                {activeWeeks < 2 ? '8 semaines' : `Semaine du ${weeks[weekIdx].label} · ${Math.round(weeks[weekIdx].volume).toLocaleString('fr-FR')} kg · ${weeks[weekIdx].sessions} séance${weeks[weekIdx].sessions > 1 ? 's' : ''}`}
              </Text>
            </View>
            {activeWeeks < 2 ? (
              <View style={{ paddingVertical: 18, alignItems: 'center', gap: 5 }}>
                <Text style={{ fontFamily: Font.bold, fontSize: 15, color: FORGE.text1 }}>
                  Cette semaine : {Math.round(weeks[weeks.length - 1].volume)} kg
                </Text>
                <Text style={{ ...Type.body, textAlign: 'center' }}>Le graphique apparaît après deux semaines avec des charges.</Text>
              </View>
            ) : (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 124, gap: 4 }}>
                  {weeks.map((w, i) => {
                    const h = Math.max(4, (w.volume / maxWeek) * 92);
                    const picked = i === weekIdx;
                    return (
                      <Pressable key={w.key} onPress={() => { haptic.selection(); setWeekIdx(i); }} accessibilityRole="button" accessibilityState={{ selected: picked }}
                        accessibilityLabel={`Semaine du ${w.label}, ${Math.round(w.volume)} kilos`} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                        <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: Font.semibold, fontSize: 11, color: picked ? FORGE.accent : FORGE.text2, marginBottom: 4 }}>
                          {w.volume >= 1000 ? `${(w.volume / 1000).toFixed(0)} t` : w.volume > 0 ? Math.round(w.volume) : ''}
                        </Text>
                        <WeekBar index={i} height={h} color={picked ? FORGE.accent : w.volume ? FORGE.accentFill : FORGE.bg4} />
                      </Pressable>
                    );
                  })}
                </View>
                <View style={{ flexDirection: 'row', gap: 4, marginTop: 6 }}>
                  {weeks.map(w => <Text key={w.key} numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, ...Type.caption, fontSize: 11, textAlign: 'center' }}>{w.label}</Text>)}
                </View>
              </>
            )}
          </Card>

          {regularity}

          {/* Muscle balance */}
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 12 }}>
              <Text style={{ flex: 1, ...Type.headline }}>Équilibre musculaire</Text>
              <Pressable onPress={() => { haptic.selection(); router.push('/(tabs)/programmes'); }} accessibilityRole="button" hitSlop={14}>
                <Text style={{ fontFamily: Font.semibold, fontSize: 14, color: FORGE.accent }}>Analyse</Text>
              </Pressable>
            </View>
            {muscleList.slice(0, 8).map(([m, n]) => (
              <View key={m} style={{ marginBottom: 14 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={{ fontFamily: Font.medium, fontSize: 14, color: FORGE.text2 }}>{m}</Text>
                  <Text style={{ fontFamily: Font.semibold, fontSize: 12, color: FORGE.text2 }}>{n} série{n === 1 ? '' : 's'}</Text>
                </View>
                <ProgressBar value={n / maxMuscle} color={MUSCLE_COLORS[m] ?? FORGE.accent} height={6} />
              </View>
            ))}
            {muscleList.length === 0 && <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, textAlign: 'center', paddingVertical: 12 }}>Pas encore de données.</Text>}
          </View>

          {/* PRs */}
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 6 }}>
              <Text style={{ flex: 1, ...Type.headline }}>Records personnels</Text>
              <Pressable onPress={() => { haptic.selection(); router.push('/prs'); }} accessibilityRole="button" hitSlop={14}>
                <Text style={{ fontFamily: Font.semibold, fontSize: 14, color: FORGE.accent }}>Tout voir</Text>
              </Pressable>
            </View>
            {player.prs.slice(0, 6).map((pr, i) => (
              <View key={pr.exerciseId} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: i < Math.min(6, player.prs.length) - 1 ? 1 : 0, borderBottomColor: FORGE.border }}>
                <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: `${MUSCLE_COLORS[pr.muscle] ?? FORGE.amber}18`, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                  <Ionicons name="trophy" size={13} color={MUSCLE_COLORS[pr.muscle] ?? FORGE.amber} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontFamily: Font.semibold, fontSize: 14, color: FORGE.text1 }}>{pr.name}</Text>
                  <Text style={{ ...Type.caption, marginTop: 4 }}>{shortDate(pr.date)} · {formatKg(pr.weight)} × {pr.reps}</Text>
                </View>
                <Text style={{ fontFamily: Font.black, fontSize: 18, color: FORGE.amber, letterSpacing: -0.5 }}>{pr.oneRM}<Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text2 }}> kg</Text></Text>
              </View>
            ))}
            {player.prs.length === 0 && <EmptyState icon="trophy" title="Aucun record" body="Termine une séance pour voir tes records ici." />}
          </View>
        </>
      )}
    </ScrollView>
  );
}
