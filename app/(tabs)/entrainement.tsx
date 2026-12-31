import Animated, { FadeIn, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { useState } from 'react';
import { ScrollView, View, Text, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { FORGE, Font, Type } from '@/constants/theme';
import { useHaptics } from '@/constants/useHaptics';
import { startWorkout, addExercise, useStore, deleteProgram } from '@/constants/store';
import { ProgramSummit } from '@/components/ProgramSummit';
import { type Program } from '@/constants/mockData';
import { shortDate } from '@/constants/gamification';
import { EmptyState } from '@/components/ui/kit';

function startProgramWorkout(dayName: string, program: Program) {
  startWorkout(`${program.name} · ${dayName}`);
  const day = program.days.find(d => d.name === dayName);
  if (day) day.exercises.forEach(ex => addExercise({ id: ex.exerciseId, name: ex.name, muscle: ex.muscle }));
  router.push('/workout');
}

export default function EntrainementScreen() {
  const insets = useSafeAreaInsets();
  const haptic = useHaptics();
  const { programs, active, workouts } = useStore();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    haptic.selection();
    setExpanded(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }

  function confirmDelete(prog: Program) {
    Alert.alert(`Supprimer « ${prog.name} » ?`, 'Cette action est irréversible.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => { haptic.warning(); deleteProgram(prog.id); } },
    ]);
  }

  const plan = programs[0];
  const shortcuts = [
    { icon: 'play-circle', color: FORGE.accent, label: active ? 'Reprendre' : 'Séance libre', press: () => { if (!active) startWorkout(); router.push('/workout'); } },
    { icon: 'pencil', color: FORGE.amber, label: plan ? 'Modifier le plan' : 'Créer un plan', press: () => router.push({ pathname: '/create-program', params: { editId: plan?.id } }) },
    { icon: 'time', color: FORGE.pink, label: 'Historique', press: () => router.push('/(tabs)/seance') },
    { icon: 'barbell', color: FORGE.success, label: 'Exercices', press: () => router.push('/(tabs)/historique') },
  ] as const;

  return (
    <View style={{ flex: 1, backgroundColor: FORGE.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 110, paddingTop: insets.top + 16 }} showsVerticalScrollIndicator={false}>
        <View style={{ marginHorizontal: 16, marginBottom: 24, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ ...Type.screenTitle, flex: 1 }}>SÉANCES</Text>
          <Pressable onPress={() => router.push('/(tabs)/seance')} accessibilityRole="button" accessibilityLabel="Historique des séances" hitSlop={10}>
            <Ionicons name="calendar-outline" size={28} color={FORGE.accent} />
          </Pressable>
        </View>

        {/* Active */}
        {active && (
          <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
            <Pressable onPress={() => { haptic.heavy(); router.push('/workout'); }} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: FORGE.orangeDim, borderWidth: 1, borderColor: 'rgba(255,122,26,0.4)', borderRadius: 16, padding: 14 }}>
                <Ionicons name="flame" size={20} color={FORGE.orange} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: Font.bold, fontSize: 14, color: FORGE.orange }}>{active.name ?? 'Séance libre'}</Text>
                  <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text2 }}>{active.exercises.length} exercices · {active.exercises.reduce((s, e) => s + e.sets.length, 0)} séries</Text>
                </View>
                <Text style={{ fontFamily: Font.bold, fontSize: 12, color: FORGE.orange }}>Reprendre</Text>
              </View>
            </Pressable>
          </View>
        )}

        <View style={{ marginHorizontal: 16, borderRadius: 22, overflow: 'hidden', backgroundColor: FORGE.accentFill }}>
          <ProgramSummit />
          <View style={{ padding: 16 }}>
            <Text style={{ ...Type.title, color: '#FFF' }}>{plan?.name ?? 'Ton premier programme'}</Text>
            <Text style={{ ...Type.body, color: '#ECF8FF', marginTop: 4 }}>{plan?.description || 'Musculation'}</Text>
            {plan ? (
              <View style={{ flexDirection: 'row', marginTop: 16 }}>
                {[
                  ['Jours', plan.days.length],
                  ['Exercices', plan.days.reduce((n, d) => n + d.exercises.length, 0)],
                  ['Programmes', programs.length],
                ].map(([label, count]) => (
                  <View key={label} style={{ flex: 1, alignItems: label === 'Programmes' ? 'flex-end' : 'flex-start' }}>
                    <Text style={{ fontFamily: Font.medium, fontSize: 13, color: '#FFF' }}>{label}</Text>
                    <Text style={{ ...Type.headline, fontVariant: ['tabular-nums'], color: '#FFF' }}>{count}</Text>
                  </View>
                ))}
              </View>
            ) : <Text style={{ fontFamily: Font.medium, color: '#FFF', marginTop: 10 }}>Crée ton plan ou lance une séance libre.</Text>}
          </View>
        </View>
        <View style={{ flexDirection: 'row', marginHorizontal: 16, marginTop: 16, marginBottom: 28, paddingVertical: 14, borderRadius: 16, backgroundColor: FORGE.bg2, borderWidth: 1, borderColor: FORGE.border }}>
          {shortcuts.map(({ icon, color, label, press }) => (
            <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} onPress={() => { haptic.selection(); press(); }} style={({ pressed }) => ({ flex: 1, alignItems: 'center', opacity: pressed ? 0.65 : 1 })}>
              <Ionicons name={icon} size={29} color={color} style={{ marginBottom: 8 }} />
              <Text style={{ fontFamily: Font.medium, color: FORGE.text1, fontSize: 12, textAlign: 'center', paddingHorizontal: 4 }}>{label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Quick start */}
        {plan && !active && plan.days.length > 0 && (
          <View style={{ paddingHorizontal: 16, marginBottom: 24 }}>
            <Text style={{ ...Type.headline, marginBottom: 10 }}>Routines</Text>
            <View style={{ borderRadius: 16, backgroundColor: FORGE.bg2, paddingHorizontal: 16 }}>
              {plan.days.map((day, i) => (
                <Pressable key={day.name} accessibilityRole="button" accessibilityLabel={`Lancer ${day.name}, ${day.exercises.length} exercices`}
                  onPress={() => { haptic.medium(); startProgramWorkout(day.name, plan); }}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10, opacity: pressed ? 0.7 : 1, borderTopWidth: i ? 1 : 0, borderColor: FORGE.border })}>
                  <Text style={{ ...Type.body, color: FORGE.text1, fontFamily: Font.semibold, flex: 1 }}>{day.name}</Text>
                  <Text style={Type.body}>{day.exercises.length} exercice{day.exercises.length > 1 ? 's' : ''}</Text>
                  <Ionicons name="play-circle" size={28} color={FORGE.accent} />
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Programs */}
        <View style={{ paddingHorizontal: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 4 }}>
            <Text style={{ ...Type.headline, flex: 1 }}>Mes programmes</Text>
            <Pressable onPress={() => { haptic.selection(); router.push('/create-program'); }} accessibilityRole="button" hitSlop={12}>
              <Text style={{ ...Type.body, fontFamily: Font.semibold, color: FORGE.accent }}>Créer</Text>
            </Pressable>
          </View>

          {(programs ?? []).map(prog => {
            const open = expanded.has(prog.id);
            return (
              <Animated.View layout={LinearTransition.duration(180).reduceMotion(ReduceMotion.System)} key={prog.id} style={{ borderBottomWidth: 1, borderBottomColor: FORGE.border }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Pressable
                    onPress={() => toggle(prog.id)}
                    onLongPress={() => confirmDelete(prog)}
                    delayLongPress={500}
                    accessibilityRole="button" accessibilityState={{ expanded: open }}
                    style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, opacity: pressed ? 0.7 : 1 })}
                  >
                    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: FORGE.cyanDim, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontFamily: Font.black, fontSize: 14, color: FORGE.cyan }}>{prog.days.length}j</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: Font.semibold, fontSize: 14, color: FORGE.text1 }}>{prog.name}</Text>
                      <Text numberOfLines={1} style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text2, marginTop: 1 }}>{prog.description}</Text>
                    </View>
                    <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={15} color={FORGE.text3} />
                  </Pressable>
                  <Pressable onPress={() => { haptic.selection(); router.push({ pathname: '/create-program', params: { editId: prog.id } }); }} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={`Modifier ${prog.name}`}>
                    <Ionicons name="pencil" size={20} color={FORGE.text2} />
                  </Pressable>
                </View>

                {open && prog.days.map((day, di) => (
                  <Animated.View entering={FadeIn.duration(170).reduceMotion(ReduceMotion.System)} key={di} style={{ paddingLeft: 52, paddingBottom: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                      <Text style={{ flex: 1, fontFamily: Font.semibold, fontSize: 12, color: FORGE.text2 }}>{day.name}</Text>
                      <Pressable
                        disabled={!!active}
                        onPress={() => { haptic.medium(); startProgramWorkout(day.name, prog); }}
                        accessibilityRole="button"
                        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, minHeight: 48, borderRadius: 8, backgroundColor: FORGE.accentDim, opacity: active ? 0.4 : pressed ? 0.7 : 1 })}
                      >
                        <Text style={{ fontFamily: Font.bold, fontSize: 12, color: FORGE.accentTint }}>Lancer</Text>
                        <Ionicons name="play" size={9} color={FORGE.accentTint} />
                      </Pressable>
                    </View>
                    <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text2 }}>
                      {day.exercises.map(e => e.name).slice(0, 3).join(' · ')}{day.exercises.length > 3 ? ` +${day.exercises.length - 3}` : ''}
                    </Text>
                  </Animated.View>
                ))}
              </Animated.View>
            );
          })}

          {(programs ?? []).length === 0 && (
            <EmptyState icon="list" title="Aucun programme" body="Appuie sur « Créer » pour construire ton premier programme." />
          )}
        </View>

        {/* Last workout */}
        {workouts.length > 0 && (
          <View style={{ paddingHorizontal: 16, marginTop: 22 }}>
            <Text style={{ ...Type.headline, marginBottom: 6 }}>Dernière séance</Text>
            <Pressable onPress={() => router.push('/(tabs)/seance')} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: FORGE.border }}>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontFamily: Font.semibold, fontSize: 13, color: FORGE.text1 }}>{workouts[0].name}</Text>
                  <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text2, marginTop: 1 }}>
                    {shortDate(workouts[0].date)} · {workouts[0].exercises.length} exercice{workouts[0].exercises.length > 1 ? 's' : ''} · {workouts[0].duration} min
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={FORGE.text3} />
              </View>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
