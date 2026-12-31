import { useState } from 'react';
import {
  View, Text, Pressable, ScrollView, TextInput,
  Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Font, Type } from '@/constants/theme';
import { BackButton } from '@/components/ui/kit';
import { useTheme } from '@/constants/useTheme';
import { useHaptics } from '@/constants/useHaptics';
import { ExerciseThumb } from '@/components/ExerciseThumb';
import { buildGroups } from '@/components/MuscleGrid';
import { getAllExercises, createProgram, updateProgram, useStore } from '@/constants/store';
import { MUSCLE_COLORS } from '@/constants/mockData';
import type { ProgramExercise } from '@/constants/mockData';

interface DayDraft {
  name: string;
  exercises: ProgramExercise[];
}

export default function CreateProgramScreen() {
  const FORGE = useTheme();
  const haptic = useHaptics();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<0 | 1>(0);
  const [progName, setProgName] = useState('');
  const [days, setDays] = useState<DayDraft[]>([{ name: 'Jour 1', exercises: [] }]);
  const [activeDay, setActiveDay] = useState(0);
  const [openMuscles, setOpenMuscles] = useState<Set<string>>(new Set());
  const allExercises = getAllExercises();
  const { programs } = useStore();
  const { editId } = useLocalSearchParams<{ editId?: string }>();
  const isEditing = !!editId;

  // Initialize from editId if present
  useState(() => {
    if (editId && programs) {
      const p = programs.find(x => x.id === editId);
      if (p) {
        setProgName(p.name);
        setDays(p.days.map(d => ({ name: d.name, exercises: [...d.exercises] })));
      }
    }
  });

  const muscles = buildGroups(allExercises).map(group => group.muscle);

  function setDayCount(n: number) {
    const clamped = Math.max(1, Math.min(7, n));
    setDays(prev => {
      if (clamped > prev.length) {
        const added = Array.from({ length: clamped - prev.length }, (_, i) => ({
          name: `Jour ${prev.length + i + 1}`,
          exercises: [],
        }));
        return [...prev, ...added];
      }
      return prev.slice(0, clamped);
    });
    if (activeDay >= clamped) setActiveDay(clamped - 1);
  }

  function updateDayName(idx: number, name: string) {
    setDays(prev => prev.map((d, i) => i === idx ? { ...d, name } : d));
  }

  function toggleExercise(exId: string, exName: string, muscle: string) {
    haptic.selection();
    setDays(prev => prev.map((d, i) => {
      if (i !== activeDay) return d;
      const exists = d.exercises.find(e => e.exerciseId === exId);
      if (exists) {
        return { ...d, exercises: d.exercises.filter(e => e.exerciseId !== exId) };
      }
      return {
        ...d,
        exercises: [...d.exercises, { exerciseId: exId, name: exName, muscle, sets: 4, reps: '8-12' }],
      };
    }));
  }

  function handleCreate() {
    if (!progName.trim()) {
      Alert.alert('Nom requis', 'Merci de saisir un nom pour le programme.');
      return;
    }
    const hasExercises = days.some(d => d.exercises.length > 0);
    if (!hasExercises) {
      Alert.alert('Exercices requis', 'Ajoute au moins un exercice à une journée.');
      return;
    }
    if (isEditing && editId) {
      updateProgram(editId, {
        name: progName.trim(),
        description: `${days.length} jour${days.length > 1 ? 's' : ''}`,
        days: days.map(d => ({ name: d.name, exercises: d.exercises })),
      });
    } else {
      createProgram({
        name: progName.trim(),
        description: `${days.length} jour${days.length > 1 ? 's' : ''}`,
        days: days.map(d => ({ name: d.name, exercises: d.exercises })),
      });
    }
    haptic.success();
    router.back();
  }

  const currentDay = days[activeDay];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: FORGE.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={{
        paddingTop: insets.top + 14, paddingBottom: 14, paddingHorizontal: 16,
        flexDirection: 'row', alignItems: 'center', gap: 12,
        borderBottomWidth: 1, borderBottomColor: FORGE.border,
      }}>
        <BackButton onPress={() => step === 1 ? setStep(0) : router.back()} />
        <Text numberOfLines={1} style={{ ...Type.title, flex: 1 }}>
          {step === 0 ? (isEditing ? 'Modifier' : 'Créer') : progName || 'Exercices'}
        </Text>
        {step === 0 ? (
          <Pressable
            onPress={() => {
              if (!progName.trim()) {
                Alert.alert('Nom requis', 'Merci de saisir un nom pour le programme.');
                return;
              }
              haptic.medium();
              setStep(1);
            }}
            style={({ pressed }) => ({
              paddingHorizontal: 16, minHeight: 48, justifyContent: 'center', borderRadius: 12,
              backgroundColor: FORGE.accentFill, opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text style={{ fontSize: 14, fontFamily: Font.bold, color: FORGE.onAccentFill }}>Suivant</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button" onPress={handleCreate}
            style={({ pressed }) => ({
              paddingHorizontal: 16, minHeight: 48, justifyContent: 'center', borderRadius: 12,
              backgroundColor: FORGE.accentFill, opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text style={{ fontSize: 14, fontFamily: Font.bold, color: FORGE.onAccentFill }}>{isEditing ? 'Sauver' : 'Créer'}</Text>
          </Pressable>
        )}
      </View>

      {step === 0 ? (
        /* ── Step 1: Name + days ── */
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={{ ...Type.label, marginBottom: 8 }}>
            Nom du programme
          </Text>
          <TextInput
            value={progName}
            onChangeText={setProgName}
            placeholder="Ex : PPL, Full Body 3x..."
            placeholderTextColor={FORGE.text3}
            style={{
              backgroundColor: FORGE.bg2, borderRadius: 14, padding: 14,
              fontSize: 16, color: FORGE.text1, borderWidth: 1,
              borderColor: progName ? FORGE.accent : FORGE.border2,
              marginBottom: 28, fontFamily: Font.medium,
            }}
          />

          <Text style={{ ...Type.label, marginBottom: 8 }}>
            Nombre de jours
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 28 }}>
            <Pressable
              onPress={() => { haptic.light(); setDayCount(days.length - 1); }}
              style={({ pressed }) => ({
                width: 44, height: 44, borderRadius: 22,
                backgroundColor: days.length <= 1 ? FORGE.bg3 : FORGE.accentDim,
                borderWidth: 1, borderColor: days.length <= 1 ? FORGE.border : 'rgba(172,139,239,0.35)',
                alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1,
              })}
            >
              <Ionicons name="remove" size={20} color={days.length <= 1 ? FORGE.text3 : FORGE.accent} />
            </Pressable>
            <Text style={{ fontSize: 36, fontFamily: Font.black, color: FORGE.text1, minWidth: 40, textAlign: 'center' }}>
              {days.length}
            </Text>
            <Pressable
              onPress={() => { haptic.light(); setDayCount(days.length + 1); }}
              style={({ pressed }) => ({
                width: 44, height: 44, borderRadius: 22,
                backgroundColor: days.length >= 7 ? FORGE.bg3 : FORGE.accentDim,
                borderWidth: 1, borderColor: days.length >= 7 ? FORGE.border : 'rgba(172,139,239,0.35)',
                alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1,
              })}
            >
              <Ionicons name="add" size={20} color={days.length >= 7 ? FORGE.text3 : FORGE.accent} />
            </Pressable>
            <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text3 }}>jour{days.length > 1 ? 's' : ''} / semaine</Text>
          </View>

          <Text style={{ ...Type.label, marginBottom: 8 }}>
            Noms des journées
          </Text>
          <View style={{ gap: 10 }}>
            {days.map((d, i) => (
              <View key={i} style={{
                flexDirection: 'row', alignItems: 'center', gap: 12,
                backgroundColor: FORGE.bg2, borderRadius: 14,
                borderWidth: 1, borderColor: FORGE.border, padding: 12,
              }}>
                <View style={{
                  width: 28, height: 28, borderRadius: 14,
                  backgroundColor: FORGE.accentDim, alignItems: 'center', justifyContent: 'center',
                }}>
                  <Text style={{ fontSize: 12, fontFamily: Font.extrabold, color: FORGE.accent }}>{i + 1}</Text>
                </View>
                <TextInput
                  value={d.name}
                  onChangeText={v => updateDayName(i, v)}
                  placeholder={`Jour ${i + 1}`}
                  placeholderTextColor={FORGE.text3}
                  style={{ flex: 1, fontSize: 15, color: FORGE.text1, fontFamily: Font.medium }}
                />
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        /* ── Step 2: Exercise selection per day ── */
        <View style={{ flex: 1 }}>
          {/* Day tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10, gap: 8 }}
          >
            {days.map((d, i) => {
              const isActive = i === activeDay;
              return (
                <Pressable
                  key={i}
                  onPress={() => setActiveDay(i)}
                  style={({ pressed }) => ({
                    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12,
                    backgroundColor: isActive ? FORGE.accentFill : FORGE.bg2,
                    borderWidth: 1, borderColor: isActive ? FORGE.accent : FORGE.border,
                    opacity: pressed ? 0.8 : 1,
                    flexDirection: 'row', alignItems: 'center', gap: 6,
                  })}
                >
                  <Text style={{ fontSize: 13, fontFamily: Font.bold, color: isActive ? FORGE.onAccentFill : FORGE.text2 }}>
                    {d.name}
                  </Text>
                  {d.exercises.length > 0 && (
                    <View style={{
                      width: 18, height: 18, borderRadius: 9,
                      backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : FORGE.accentDim,
                      alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Text style={{ fontSize: 11, fontFamily: Font.extrabold, color: isActive ? FORGE.onAccentFill : FORGE.accent }}>
                        {d.exercises.length}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 60 }}
            keyboardShouldPersistTaps="handled"
          >
            {muscles.map(muscle => {
              const exs = allExercises.filter(e => e.muscle === muscle);
              const color = MUSCLE_COLORS[muscle] ?? FORGE.accent;
              const isOpen = openMuscles.has(muscle);
              const picked = exs.filter(ex => currentDay.exercises.some(e => e.exerciseId === ex.id)).length;
              return (
                <View key={muscle} style={{ marginBottom: 10 }}>
                  <Pressable
                    accessibilityRole="button" accessibilityState={{ expanded: isOpen }} accessibilityLabel={muscle}
                    onPress={() => setOpenMuscles(prev => { const n = new Set(prev); if (!n.delete(muscle)) n.add(muscle); return n; })}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
                    <Text style={{ flex: 1, fontSize: 11, fontFamily: Font.bold, color: FORGE.text3, }}>
                      {muscle}
                    </Text>
                    <Text style={{ fontSize: 11, fontFamily: Font.bold, color: picked ? FORGE.accent : FORGE.text3 }}>
                      {picked ? `${picked} / ${exs.length}` : exs.length}
                    </Text>
                    <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={15} color={color} />
                  </Pressable>
                  {isOpen && <View style={{ backgroundColor: FORGE.bg2, borderRadius: 14, borderWidth: 1, borderColor: FORGE.border, overflow: 'hidden' }}>
                    {exs.map((ex, i) => {
                      const selected = currentDay.exercises.some(e => e.exerciseId === ex.id);
                      return (
                        <Pressable
                          key={ex.id}
                          onPress={() => toggleExercise(ex.id, ex.name, ex.muscle)}
                          style={({ pressed }) => ({
                            flexDirection: 'row', alignItems: 'center', gap: 12,
                            paddingHorizontal: 14, paddingVertical: 8,
                            borderBottomWidth: i < exs.length - 1 ? 1 : 0,
                            borderBottomColor: FORGE.border,
                            backgroundColor: pressed ? `${color}12` : selected ? `${color}0A` : 'transparent',
                          })}
                        >
                          <View style={{
                            width: 22, height: 22, borderRadius: 6,
                            backgroundColor: selected ? FORGE.accentFill : FORGE.bg3,
                            borderWidth: 1.5, borderColor: selected ? FORGE.accent : FORGE.border2,
                            alignItems: 'center', justifyContent: 'center',
                          }}>
                            {selected && <Ionicons name="checkmark" size={13} color={FORGE.onAccentFill} />}
                          </View>
                          <ExerciseThumb exercise={ex} color={color} still />
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontFamily: Font.medium, color: selected ? FORGE.text1 : FORGE.text2 }}>
                              {ex.name}
                            </Text>
                            <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, marginTop: 1 }}>
                              {ex.equipment} · {ex.category}
                            </Text>
                          </View>
                          {selected && (
                            <Text style={{ fontSize: 11, color: FORGE.accent, fontFamily: Font.semibold }}>4 × 8-12</Text>
                          )}
                        </Pressable>
                      );
                    })}
                  </View>}
                </View>
              );
            })}
          </ScrollView>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
