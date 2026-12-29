import { BackButton, EmptyState } from '@/components/ui/kit';
import { useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ExerciseChart } from '@/components/ExerciseChart';
import { Font, Type } from '@/constants/theme';
import { useTheme } from '@/constants/useTheme';
import { useStore } from '@/constants/store';
import { useHaptics } from '@/constants/useHaptics';
import { estimate1RM, formatKg, shortDate } from '@/constants/gamification';
import { MUSCLE_COLORS } from '@/constants/mockData';

export default function PRsScreen() {
  const FORGE = useTheme();
  const insets = useSafeAreaInsets();
  const haptic = useHaptics();
  const { workouts } = useStore();

  const bestByExercise: Record<string, { exercise: string; weight: number; reps: number; date: string; muscle: string; orm: number }> = {};
  for (const w of workouts) {
    for (const e of w.exercises) {
      for (const s of e.sets) {
        if (s.weight <= 0) continue;
        const orm = estimate1RM(s.weight, s.reps);
        if (!bestByExercise[e.name] || s.weight > bestByExercise[e.name].weight || (s.weight === bestByExercise[e.name].weight && s.reps > bestByExercise[e.name].reps)) {
          bestByExercise[e.name] = { exercise: e.name, weight: s.weight, reps: s.reps, date: w.date, muscle: e.muscle, orm };
        }
      }
    }
  }

  const ranked = Object.values(bestByExercise).sort((a, b) => b.weight - a.weight);
  const [selectedExercise, setSelectedExercise] = useState(ranked[0]?.exercise ?? '');
  const top3 = ranked.slice(0, 3);
  const selected = bestByExercise[selectedExercise];

  const podiumItems = [
    { pr: top3[1], medal: '#C0C0C0', isGold: false, minH: 88 },
    { pr: top3[0], medal: FORGE.amber, isGold: true,  minH: 118 },
    { pr: top3[2], medal: '#CD7F32', isGold: false, minH: 74 },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: FORGE.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: FORGE.border }}>
        <BackButton onPress={() => { haptic.selection(); router.back(); }} />
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Text style={Type.title}>Records personnels</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        {ranked.length === 0 ? (
          <EmptyState icon="trophy" title="Aucun record enregistré" body="Tes meilleures performances apparaîtront ici après ta première séance avec des poids." />
        ) : (
          <>
            {/* Top levées podium */}
            {top3.length >= 2 && (
              <View style={{ backgroundColor: FORGE.bg2, borderRadius: 18, borderWidth: 1, borderColor: FORGE.border, padding: 18, marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                  <Ionicons name="trophy" size={18} color={FORGE.amber} />
                  <Text style={{ ...Type.headline }}>Top levées</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
                  {podiumItems.map(({ pr, medal, isGold, minH }, idx) => pr ? (
                    <Pressable
                      key={idx}
                      onPress={() => { haptic.selection(); setSelectedExercise(pr.exercise); }}
                      style={({ pressed }) => ({
                        flex: isGold ? 1.2 : 1,
                        minHeight: minH,
                        backgroundColor: isGold ? 'rgba(255,197,61,0.16)' : 'rgba(255,255,255,0.04)',
                        borderRadius: 14,
                        borderWidth: isGold ? 1.5 : 1,
                        borderColor: isGold ? 'rgba(255,197,61,0.4)' : FORGE.border,
                        paddingVertical: 12,
                        paddingHorizontal: 6,
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: pressed ? 0.8 : 1,
                      })}
                    >
                      <Ionicons name="medal" size={isGold ? 26 : 20} color={medal} style={{ marginBottom: 6 }} />
                      <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: isGold ? 20 : 16, fontFamily: Font.black, color: isGold ? FORGE.amber : FORGE.text1, letterSpacing: -0.5 }}>
                        {formatKg(pr.weight)}
                      </Text>
                      <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, marginTop: 3, textAlign: 'center' }} numberOfLines={2}>{pr.exercise}</Text>
                      <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, marginTop: 1 }}>{pr.reps} rép.</Text>
                    </Pressable>
                  ) : <View key={idx} style={{ flex: 1 }} />)}
                </View>
              </View>
            )}

            {/* Chart for selected exercise */}
            {selected && (
              <View style={{ backgroundColor: FORGE.bg2, borderRadius: 18, borderWidth: 1, borderColor: FORGE.border, padding: 16, marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <View>
                    <Text style={{ ...Type.headline }}>{selected.exercise}</Text>
                    <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3 }}>1RM estimé : {selected.orm} kg</Text>
                  </View>
                  <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: `${FORGE.success}18`, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="trending-up" size={17} color={FORGE.success} />
                  </View>
                </View>
                <ExerciseChart sessions={workouts.flatMap(w => w.exercises.filter(e => e.name === selected.exercise).map(e => ({ date: w.date, sets: e.sets })))} />
              </View>
            )}

            {/* All records list */}
            <Text style={{ ...Type.headline, marginBottom: 10 }}>Tous les records</Text>
            {ranked.map((pr, i) => {
              const isSelected = pr.exercise === selectedExercise;
              const mColor = MUSCLE_COLORS[pr.muscle] ?? FORGE.accent;
              const rankColor = i === 0 ? FORGE.amber : i === 1 ? '#C0C0C0' : i === 2 ? '#CD7F32' : mColor;
              return (
                <Pressable
                  key={pr.exercise}
                  onPress={() => { haptic.selection(); setSelectedExercise(pr.exercise); }}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: isSelected ? 'rgba(255,197,61,0.10)' : FORGE.bg2,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: isSelected ? 'rgba(255,197,61,0.35)' : FORGE.border,
                    padding: 14,
                    marginBottom: 8,
                    gap: 10,
                    opacity: pressed ? 0.75 : 1,
                  })}
                >
                  <Text style={{ fontSize: 12, fontFamily: Font.bold, color: FORGE.text3, width: 22, textAlign: 'center' }}>#{i + 1}</Text>
                  <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: `${rankColor}20`, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="trophy" size={15} color={rankColor} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontFamily: Font.bold, color: FORGE.text1 }} numberOfLines={2}>{pr.exercise}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: mColor }} />
                      <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3 }}>{pr.muscle} · {shortDate(pr.date)}</Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 16, fontFamily: Font.black, color: isSelected ? FORGE.amber : FORGE.text1 }}>{formatKg(pr.weight)}</Text>
                    <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, marginTop: 1 }}>{pr.reps} rép. · 1RM {pr.orm} kg</Text>
                  </View>
                </Pressable>
              );
            })}
          </>
        )}
      </ScrollView>
    </View>
  );
}
