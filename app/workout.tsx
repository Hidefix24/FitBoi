import { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, ScrollView, TextInput, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, FadeOutUp, LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ExerciseThumb } from '@/components/ExerciseThumb';
import { Movement } from '@/components/Movement';
import { ExerciseResults, MuscleGrid, buildGroups } from '@/components/MuscleGrid';
import { EquipmentFilter } from '@/components/EquipmentFilter';
import { movementSlug } from '@/constants/movekit';
import { NeonButton } from '@/components/ui/kit';
import { WeightDial } from '@/components/WeightDial';
import { RestBar, RestSettings, restClock } from '@/components/RestTimer';
import { FinishCarton, type CartonPr } from '@/components/FinishCarton';
import { FORGE, BarlowFonts, Font, Type } from '@/constants/theme';
import { useHaptics } from '@/constants/useHaptics';
import { Flash, Shake, Stamp, Tap } from '@/components/ui/motion';
import { MUSCLE_COLORS, type Exercise, type Workout, type WorkoutExercise, type SetType, type ExerciseSet } from '@/constants/mockData';
import {
  addExercise, addSet, removeLastSet, removeExercise, finishWorkout, cancelWorkout, useStore,
  updateActiveSet, deleteActiveSet, getAllExercises, setActiveExerciseNotes, swapActiveExercise, setExerciseRestTimer,
} from '@/constants/store';
import { estimate1RM, sameExercise, xpForWorkout, lastWorkoutForExercise, computePlayer } from '@/constants/gamification';

const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const BARS = [20, 15, 10];

function getHistoricBest1RM(exercise: WorkoutExercise, workouts: Workout[]): number {
  let best = 0;
  for (const w of workouts) for (const e of w.exercises) {
    if (!sameExercise(e, exercise)) continue;
    for (const s of e.sets) best = Math.max(best, estimate1RM(s.weight, s.reps));
  }
  return best;
}

function Timer({ startTime }: { startTime: number }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - startTime) / 1000)), 1000);
    return () => clearInterval(id);
  }, [startTime]);
  const h = Math.floor(elapsed / 3600);
  const m = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0');
  const s = String(elapsed % 60).padStart(2, '0');
  return (
    <Text style={{ fontFamily: Font.medium, fontSize: 22, color: FORGE.text1, fontVariant: ['tabular-nums'] }}>
      {String(h).padStart(2, '0')}:{m}:{s}
    </Text>
  );
}

// ─── Plate calculator ───────────────────────────────────────────────────────
function PlateCalculator({ visible, initial, onClose }: { visible: boolean; initial: number; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [target, setTarget] = useState('');
  const [bar, setBar] = useState(20);

  useEffect(() => { if (visible) setTarget(initial > 0 ? String(initial) : ''); }, [visible, initial]);

  const total = parseFloat(target.replace(',', '.')) || 0;
  let perSide = Math.max(0, (total - bar) / 2);
  const platesOut: { plate: number; count: number }[] = [];
  for (const p of PLATES) {
    const c = Math.floor(perSide / p + 1e-9);
    if (c > 0) { platesOut.push({ plate: p, count: c }); perSide -= c * p; }
  }
  const exact = perSide < 0.01;

  return (
    <Modal visible={visible} transparent animationType={reduceMotion ? "none" : "slide"} onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' }} onPress={onClose} />
      <View style={{ backgroundColor: FORGE.bg2, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: insets.bottom + 20, borderTopWidth: 1, borderTopColor: FORGE.border }}>
        <View style={{ width: 38, height: 4, borderRadius: 2, backgroundColor: FORGE.border2, alignSelf: 'center', marginBottom: 16 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Ionicons name="disc" size={18} color={FORGE.cyan} />
          <Text style={{ fontSize: 16, fontFamily: Font.extrabold, color: FORGE.text1 }}>Calculateur de disques</Text>
        </View>
        <TextInput
          value={target}
          onChangeText={setTarget}
          placeholder="Poids total (kg)"
          placeholderTextColor={FORGE.text3}
          keyboardType="decimal-pad"
          autoFocus
          style={{ backgroundColor: FORGE.bg, borderRadius: 12, padding: 13, fontSize: 18, fontFamily: Font.bold, color: FORGE.text1, borderWidth: 1, borderColor: FORGE.border2, marginBottom: 10 }}
        />
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: 16 }}>
          {BARS.map(b => (
            <Pressable key={b} onPress={() => setBar(b)} style={{ flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center', backgroundColor: bar === b ? FORGE.cyan : 'rgba(255,255,255,0.05)' }}>
              <Text style={{ fontSize: 12, fontFamily: Font.extrabold, color: bar === b ? FORGE.onAccent : FORGE.text3 }}>Barre {b} kg</Text>
            </Pressable>
          ))}
        </View>

        {total > 0 && (
          <>
            <Text style={{ fontSize: 11, fontFamily: Font.extrabold, color: FORGE.text3, marginBottom: 8 }}>
              Par côté {exact ? '' : `(il manque ${(perSide * 2).toFixed(2)} kg)`}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {platesOut.length === 0 && <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3 }}>Barre seule ({bar} kg)</Text>}
              {platesOut.map(({ plate, count }) => (
                <View key={plate} style={{ backgroundColor: FORGE.cyanDim, borderWidth: 1, borderColor: 'rgba(34,229,255,0.4)', borderRadius: 9, paddingHorizontal: 12, paddingVertical: 7 }}>
                  <Text style={{ fontSize: 14, fontFamily: Font.black, color: FORGE.cyan }}>{count} × {plate} kg</Text>
                </View>
              ))}
            </View>
            <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text2 }}>
              Total monté : <Text style={{ fontFamily: Font.extrabold, color: FORGE.text1 }}>{(bar + platesOut.reduce((s, p) => s + p.plate * p.count, 0) * 2).toFixed(2)} kg</Text>
            </Text>
          </>
        )}
      </View>
    </Modal>
  );
}

export default function WorkoutScreen() {
  const haptic = useHaptics();
  const insets = useSafeAreaInsets();
  const { active, workouts, restTimers, profile } = useStore();
  const [showAddEx, setShowAddEx] = useState(false);
  const [exSearch, setExSearch] = useState('');
  const [equipment, setEquipment] = useState<string | null>(null);
  const [showFinish, setShowFinish] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const [workoutName, setWorkoutName] = useState(active?.name ?? 'Séance libre');
  const [inputs, setInputs] = useState<Record<number, { kg: string; reps: string; rir: number | null; type: SetType }>>({});
  // Accordéon : un seul exercice déplié à la fois, les autres restent en bande.
  const [openExIdx, setOpenExIdx] = useState<number | null>(() => (active?.exercises.length ? active.exercises.length - 1 : null));
  const closeGroup = useRef<(() => void) | null>(null);
  const [editSet, setEditSet] = useState<{ exIdx: number; setIdx: number; weight: string; reps: string } | null>(null);
  const [deleteExIdx, setDeleteExIdx] = useState<number | null>(null);
  const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(null);
  const [restSecs, setRestSecs] = useState(0);
  const [restFor, setRestFor] = useState<number | null>(null);
  const [carton, setCarton] = useState<{ volume: number; minutes: number; sets: number; xp: number; prs: CartonPr[]; levelBefore: number; levelAfter: number; progressAfter: number } | null>(null);
  const [prFlash, setPrFlash] = useState<{ name: string; weight: number; reps: number; oneRM: number } | null>(null);
  const [plateFor, setPlateFor] = useState<number | null>(null);
  const [swapIdx, setSwapIdx] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  const [confirmedSet, setConfirmedSet] = useState<ExerciseSet | null>(null);
  const [missingReps, setMissingReps] = useState(0);
  const navigated = useRef(false);
  const repsRefs = useRef<Record<number, TextInput | null>>({});

  useEffect(() => {
    if (!active && !carton && !navigated.current) { navigated.current = true; router.back(); }
  }, [active, carton]);

  // Repos calculé sur l’heure de fin : il reste juste même si le téléphone met l’appli en pause.
  useEffect(() => {
    if (!rest) return;
    const tick = () => setRestSecs(Math.max(0, Math.ceil((rest.endsAt - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [rest]);

  useEffect(() => {
    if (rest && restSecs <= 0) {
      haptic.success();
      setRest(null);
    }
  }, [rest, restSecs, haptic]);

  // PR flash
  useEffect(() => {
    if (!prFlash) return;
    const t = setTimeout(() => setPrFlash(null), 3000);
    return () => clearTimeout(t);
  }, [prFlash]);

  if (!active) {
    if (carton) return <FinishCarton {...carton} onDone={() => { haptic.selection(); setCarton(null); }} />;
    return null;
  }

  const getInp = (i: number) => inputs[i] ?? { kg: '', reps: '', rir: null, type: 'normal' as SetType };
  const setInp = (i: number, patch: Partial<{ kg: string; reps: string; rir: number | null; type: SetType }>) =>
    setInputs(prev => ({ ...prev, [i]: { ...getInp(i), ...patch } }));

  const confirmSet = (exIdx: number) => {
    const inp = getInp(exIdx);
    const kg = parseFloat(inp.kg.replace(',', '.'));
    const reps = parseInt(inp.reps, 10);
    if (isNaN(reps) || reps < 1) {
      // Il manque les répétitions : le champ le montre et s’ouvre.
      haptic.warning();
      setMissingReps(n => n + 1);
      repsRefs.current[exIdx]?.focus();
      return;
    }
    const weight = isNaN(kg) ? 0 : kg;

    let isNewPR = false;
    if (weight > 0 && inp.type === 'normal') {
      const exName = active.exercises[exIdx]?.name ?? '';
      const new1RM = estimate1RM(weight, reps);
      const histBest = getHistoricBest1RM(active.exercises[exIdx], workouts);
      const sessionBest = (active.exercises[exIdx]?.sets ?? []).reduce((b, s) => Math.max(b, estimate1RM(s.weight, s.reps)), 0);
      isNewPR = new1RM > Math.max(histBest, sessionBest);
      if (isNewPR) {
        haptic.success();
        setPrFlash({ name: exName, weight, reps, oneRM: new1RM });
      }
    }

    const set = { weight, reps, isNewPR, rir: inp.rir ?? undefined, type: inp.type };
    setConfirmedSet(set);
    addSet(exIdx, set);
    if (!isNewPR) haptic.medium();
    setInputs(prev => ({ ...prev, [exIdx]: { kg: '', reps: '', rir: null, type: 'normal' } }));
    if (inp.type === 'normal') {
      const secs = active.exercises[exIdx]?.restSecs ?? restTimers?.[active.exercises[exIdx]?.exerciseId] ?? profile.restDefault ?? 90;
      setRest({ endsAt: Date.now() + secs * 1000, total: secs });
      setRestSecs(secs);
    }
  };

  const kgText = (weight: number) => String(weight).replace('.', ',');
  const openEdit = (exIdx: number, setIdx: number) => {
    const set = active.exercises[exIdx]?.sets[setIdx];
    if (set) setEditSet({ exIdx, setIdx, weight: kgText(set.weight), reps: String(set.reps) });
  };
  const addRest = () => setRest(prev => prev ? { ...prev, endsAt: prev.endsAt + 30000, total: prev.total + 30 } : null);
  const skipRest = () => { haptic.selection(); setRest(null); };

  const allExercises = getAllExercises();
  const inSessionIds = new Set(active.exercises.map(e => e.exerciseId));
  const query = exSearch.trim().toLowerCase();
  const matching = equipment ? allExercises.filter(e => e.equipment === equipment) : allExercises;
  const filtered = matching.filter(e => e.name.toLowerCase().includes(query) || e.muscle.toLowerCase().includes(query));

  function closeAddEx() {
    setShowAddEx(false); setSwapIdx(null); setExSearch(''); setEquipment(null);
  }
  function pickExercise({ id, name, muscle }: Exercise) {
    haptic.selection();
    if (swapIdx !== null) swapActiveExercise(swapIdx, { id, name, muscle });
    else { setOpenExIdx(active!.exercises.length); addExercise({ id, name, muscle }); }
    closeAddEx();
  }

  const totalSets = active.exercises.reduce((s, e) => s + e.sets.length, 0);
  const totalVolume = active.exercises.reduce((s, e) => s + e.sets.reduce((a, st) => a + st.weight * st.reps, 0), 0);
  const prCount = active.exercises.reduce((n, e) => n + e.sets.filter(s => s.isNewPR).length, 0);
  const previewWorkout: Workout = {
    id: 'preview', name: workoutName, date: new Date().toISOString().split('T')[0],
    duration: Math.max(1, Math.round((Date.now() - active.startTime) / 60000)),
    exercises: active.exercises,
  };
  const xpPreview = xpForWorkout(previewWorkout);
  const player = computePlayer(workouts, profile);
  const expandedIdx = openExIdx !== null && openExIdx < active.exercises.length ? openExIdx : null;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: FORGE.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header */}
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={() => { haptic.selection(); router.back(); }} hitSlop={10} accessibilityRole="button" accessibilityLabel="Réduire la séance" style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="chevron-down" size={29} color={FORGE.text1} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Timer startTime={active.startTime} />
          <Text numberOfLines={1} style={{ fontSize: 13, fontFamily: Font.medium, color: FORGE.text2 }}>{workoutName}</Text>
        </View>
        <Tap depth={0.88} onPress={() => { haptic.heavy(); setShowFinish(true); }} hitSlop={4} accessibilityRole="button" accessibilityLabel="Terminer la séance" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: FORGE.accentFill, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: '#3D1F6C' }}>
          <Ionicons name="checkmark" size={25} color={FORGE.onAccentFill} />
        </Tap>
      </View>

      {rest && <RestBar secs={restSecs} total={rest.total} endsAt={rest.endsAt} onAdd={addRest} onSkip={skipRest} />}

      {prFlash && (
        <Animated.View entering={FadeInUp.duration(240)} exiting={FadeOutUp.duration(160)}>
          <Pressable onPress={() => setPrFlash(null)} accessibilityRole="button"
            accessibilityLiveRegion="polite" accessibilityHint="Masquer le record"
            style={{ marginHorizontal: 14, padding: 12, borderRadius: 14, backgroundColor: FORGE.amberDim,
              flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Stamp key={`${prFlash.name}-${prFlash.oneRM}`} onMount delay={160}>
              <Ionicons name="trophy" size={26} color={FORGE.amber} />
            </Stamp>
            <View style={{ flex: 1 }}>
              <Text style={{ ...Type.label, color: FORGE.amber }}>Nouveau record · {prFlash.name}</Text>
              <Text style={{ ...Type.body, color: FORGE.text1 }}>{prFlash.weight} kg × {prFlash.reps} · 1RM estimé à {prFlash.oneRM} kg</Text>
            </View>
            <Ionicons name="close" size={18} color={FORGE.text2} />
          </Pressable>
        </Animated.View>
      )}

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 140 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {active.exercises.length === 0 && (
          <View style={{ alignItems: 'center', paddingVertical: 50, gap: 10 }}>
            <MaterialCommunityIcons name="dumbbell" size={46} color={FORGE.text3} />
            <Text style={{ fontSize: 14, fontFamily: Font.semibold, color: FORGE.text3 }}>Ajoute ton premier exercice</Text>
          </View>
        )}

        {active.exercises.map((ex, exIdx) => {
          const inp = getInp(exIdx);
          const { movement: chosen, photo } = allExercises.find(item => item.id === ex.exerciseId) ?? {};
          const movement = movementSlug(ex.exerciseId) ?? chosen;
          const color = MUSCLE_COLORS[ex.muscle] ?? FORGE.accentTint;
          const last = lastWorkoutForExercise(workouts, ex.exerciseId);
          const isOpen = expandedIdx === exIdx;
          const lastSet = ex.sets[ex.sets.length - 1];
          const summary = ex.sets.length === 0
            ? 'Aucune série'
            : `${ex.sets.length} série${ex.sets.length > 1 ? 's' : ''} · ${lastSet.weight > 0 ? `${String(lastSet.weight).replace('.', ',')} kg` : 'poids du corps'} × ${lastSet.reps}`;
          if (!isOpen) {
            return (
              <Animated.View key={`${ex.exerciseId}-${exIdx}`} layout={LinearTransition.duration(220)}>
              <Tap depth={0.98} onPress={() => { haptic.selection(); setConfirmedSet(null); setOpenExIdx(exIdx); }}
                accessibilityRole="button" accessibilityState={{ expanded: false }}
                accessibilityLabel={`Ouvrir ${ex.name}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56,
                  backgroundColor: FORGE.bg2, borderRadius: 16, borderWidth: 1, borderColor: FORGE.border,
                  paddingHorizontal: 14, paddingVertical: 10, marginBottom: 8 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={Type.headline}>{ex.name}</Text>
                  <Text numberOfLines={1} style={{ ...Type.caption, marginTop: 2 }}>{summary}</Text>
                </View>
                <Ionicons name="chevron-down" size={18} color={FORGE.text3} />
              </Tap>
              </Animated.View>
            );
          }
          return (
            <Animated.View key={`${ex.exerciseId}-${exIdx}`} layout={LinearTransition.duration(220)} entering={FadeIn.duration(200)} style={{ backgroundColor: FORGE.bg2, borderRadius: 20, borderWidth: 1, borderColor: FORGE.border, marginBottom: 12, overflow: 'hidden' }}>
              {/* Exercise header */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 13, paddingBottom: 4 }}>
                {(movement || photo) && <ExerciseThumb exercise={{ id: ex.exerciseId, movement, photo }} color={color} size={76} plain />}
                <Pressable onPress={() => { haptic.selection(); setOpenExIdx(null); }} hitSlop={6}
                  accessibilityRole="button" accessibilityState={{ expanded: true }} accessibilityLabel={`Réduire ${ex.name}`}
                  style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text numberOfLines={3} style={[Type.headline, { flexShrink: 1 }]}>{ex.name}</Text>
                    <Ionicons name="chevron-up" size={16} color={FORGE.text3} />
                  </View>
                  <Text style={{ ...Type.caption, color: FORGE.text2, marginTop: 3 }}>
                    <Ionicons name="ellipse" size={9} color={color} /> {ex.muscle}{last ? ` · dernière fois : ${last.sets.map(s => `${String(s.weight).replace('.', ',')}×${s.reps}`).slice(0, 3).join('  ')}` : ''}
                  </Text>
                </Pressable>
                <Pressable onPress={() => { haptic.selection(); setSwapIdx(exIdx); setShowAddEx(true); }} accessibilityRole="button" accessibilityLabel="Remplacer l’exercice" style={{ width: 44, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="swap-horizontal" size={20} color={FORGE.text2} />
                </Pressable>
                <Pressable onPress={() => setDeleteExIdx(exIdx)} accessibilityRole="button" accessibilityLabel="Supprimer l’exercice" style={{ width: 44, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="trash-outline" size={20} color={FORGE.text2} />
                </Pressable>
              </View>
              <View style={{ paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexShrink: 1 }}>{movement && <Movement compact slug={movement} />}</View>
                <Pressable onPress={() => { haptic.selection(); setRestFor(exIdx); }} accessibilityRole="button" accessibilityLabel={`Régler le temps de repos, ${restClock(ex.restSecs ?? 90)}`}
                  style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: pressed ? 0.6 : 1 })}>
                  <Ionicons name="timer-outline" size={18} color={FORGE.accentTint} />
                  <Text style={{ fontFamily: Font.bold, fontSize: 14, color: FORGE.accentTint }}>Repos {restClock(ex.restSecs ?? 90)}</Text>
                </Pressable>
              </View>

              {/* Notes */}
              <View style={{ paddingHorizontal: 13, paddingBottom: 10 }}>
                <TextInput
                  value={ex.notes ?? ''}
                  onChangeText={v => setActiveExerciseNotes(exIdx, v)}
                  placeholder="Notes sur cet exercice…"
                  placeholderTextColor={FORGE.text3}
                  style={{ ...Type.body, minHeight: 48, borderBottomWidth: 1, borderBottomColor: FORGE.border, paddingVertical: 6 }}
                />
              </View>

              {/* Column header */}
              {ex.sets.length > 0 && (
                <View style={{ flexDirection: 'row', paddingHorizontal: 13, paddingBottom: 4 }}>
                  <Text style={{ width: 24, fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, }}>#</Text>
                  <Text style={{ flex: 1, fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, textAlign: 'center' }}>KG</Text>
                  <Text style={{ flex: 1, fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, textAlign: 'center' }}>REPS</Text>
                  <Text style={{ width: 46, fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, textAlign: 'center' }}>RIR</Text>
                  <View style={{ width: 34 }} />
                </View>
              )}

              {/* Sets */}
              {ex.sets.map((set, si) => {
                const typeColor = set.type === 'warmup' ? FORGE.cyan : set.type === 'drop' ? FORGE.cyan : set.type === 'failure' ? FORGE.danger : set.isNewPR ? FORGE.amber : FORGE.text1;
                const fresh = set === confirmedSet && !reduceMotion;
                return (
                  <Animated.View key={si} entering={fresh ? FadeInDown.duration(220) : undefined}>
                  <Pressable onPress={() => openEdit(exIdx, si)} accessibilityRole="button" accessibilityLabel={`Modifier la série ${si + 1}, ${kgText(set.weight)} kg, ${set.reps} répétitions`} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, paddingVertical: 7, backgroundColor: set.isNewPR ? '#453815' : '#233820' }}>
                    {fresh && <Flash color={set.isNewPR ? FORGE.amber : '#79DF72'} />}
                    <View style={{ width: 24 }}>
                      <Text style={{ fontSize: 17, fontFamily: Font.medium, color: set.type === 'warmup' ? FORGE.cyan : typeColor }}>
                        {set.type === 'warmup' ? 'W' : set.type === 'drop' ? 'D' : set.type === 'failure' ? 'F' : si + 1 - ex.sets.filter((s, i2) => i2 < si && s.type === 'warmup').length}
                      </Text>
                    </View>
                    <Text style={{ flex: 1, fontSize: 19, fontFamily: Font.medium, fontVariant: ['tabular-nums'], color: FORGE.text1, textAlign: 'center' }}>{set.weight > 0 ? String(set.weight).replace('.', ',') : 'PC'}</Text>
                    <Text style={{ flex: 1, fontSize: 19, fontFamily: Font.medium, fontVariant: ['tabular-nums'], color: FORGE.text1, textAlign: 'center' }}>{set.reps}</Text>
                    <Text style={{ width: 46, fontSize: 16, fontFamily: Font.medium, color: FORGE.text1, textAlign: 'center' }}>{set.rir != null ? set.rir : '–'}</Text>
                    <Stamp when={fresh} onMount delay={60} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#79DF72', borderBottomWidth: 3, borderColor: '#56B654', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="checkmark" size={21} color={FORGE.bg} />
                    </Stamp>
                  </Pressable>
                  </Animated.View>
                );
              })}

              {/* Input */}
              <View style={{ padding: 13, borderTopWidth: ex.sets.length > 0 ? 1 : 0, borderTopColor: FORGE.border }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
                  <Text style={{ fontFamily: Font.semibold, fontSize: 11, color: FORGE.text3 }}>
                    Série {ex.sets.length + 1}
                  </Text>
                  {(parseFloat(inp.kg.replace(',', '.')) > 0 && parseInt(inp.reps, 10) > 0) ? (
                    <Text style={{ fontFamily: Font.semibold, fontSize: 11, color: FORGE.text3 }}>
                      ≈ 1RM <Text style={{ color: FORGE.accentTint, fontFamily: Font.extrabold }}>{estimate1RM(parseFloat(inp.kg.replace(',', '.')), parseInt(inp.reps, 10))} kg</Text>
                    </Text>
                  ) : (
                    <Text style={{ fontFamily: Font.semibold, fontSize: 11, color: FORGE.text3 }}>glisse · touche pour écrire</Text>
                  )}
                </View>

                <WeightDial value={inp.kg} onChange={v => setInp(exIdx, { kg: v })} />

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 2, marginBottom: 10 }}>
                  <Shake count={missingReps} style={{ flex: 1 }}>
                  <TextInput
                    ref={el => { repsRefs.current[exIdx] = el; }}
                    value={inp.reps}
                    onChangeText={v => setInp(exIdx, { reps: v })}
                    accessibilityLabel="Répétitions" placeholder="réps"
                    placeholderTextColor={FORGE.text3}
                    keyboardType="number-pad"
                    returnKeyType="done"
                    onSubmitEditing={() => confirmSet(exIdx)}
                    style={{ minWidth: 0, minHeight: 52, backgroundColor: FORGE.bg3, borderRadius: 12, paddingVertical: 9, fontSize: 19, color: FORGE.text1, textAlign: 'center', borderWidth: 1, borderColor: FORGE.border2, fontFamily: Font.extrabold }}
                  />
                  </Shake>
                  <Tap
                    depth={0.9}
                    onPress={() => { haptic.selection(); setPlateFor(exIdx); }}
                    hitSlop={7}
                    accessibilityRole="button"
                    accessibilityLabel="Calculateur de disques"
                    style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: FORGE.cyanDim, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(34,229,255,0.3)' }}>
                    <Ionicons name="disc" size={22} color={FORGE.cyan} />
                  </Tap>
                </View>

                {/* RIR + type */}
                <View style={{ gap: 8, marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Text style={{ ...Type.label }}>RIR</Text>
                    {[0, 1, 2, 3, 4, 5].map(r => (
                      <Tap
                        key={r}
                        depth={0.86}
                        onPress={() => { haptic.selection(); setInp(exIdx, { rir: inp.rir === r ? null : r }); }}
                        hitSlop={{ top: 3, bottom: 3 }}
                        accessibilityRole="button"
                        accessibilityLabel={`RIR ${r}`}
                        accessibilityState={{ selected: inp.rir === r }}
                        style={{ flex: 1, minHeight: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: inp.rir === r ? FORGE.accentTint : 'rgba(255,255,255,0.05)' }}>
                        <Text style={{ ...Type.body, fontFamily: Font.semibold, color: inp.rir === r ? FORGE.bg : FORGE.text2 }}>{r}</Text>
                      </Tap>
                    ))}
                  </View>
                  <Text style={{ fontFamily: Font.medium, fontSize: 11, lineHeight: 15, color: FORGE.text3 }}>
                    RIR = répétitions encore possibles avant l’échec (0 = à bloc, 5 = facile)
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {([
                      { t: 'warmup' as const, icon: 'flame-outline' as const, c: FORGE.cyan, label: 'Série d’échauffement', short: 'Échauff.' },
                      { t: 'drop' as const, icon: 'trending-down' as const, c: FORGE.orange, label: 'Drop set', short: 'Drop' },
                      { t: 'failure' as const, icon: 'skull-outline' as const, c: FORGE.danger, label: 'Série à l’échec', short: 'Échec' },
                    ]).map(({ t, icon, c, label, short }) => (
                      <Tap
                        key={t}
                        depth={0.92}
                        onPress={() => { haptic.selection(); setInp(exIdx, { type: inp.type === t ? 'normal' : t }); }}
                        hitSlop={{ top: 3, bottom: 3 }}
                        accessibilityRole="button"
                        accessibilityLabel={label}
                        accessibilityState={{ selected: inp.type === t }}
                        style={{ flex: 1, minHeight: 50, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 3, backgroundColor: inp.type === t ? c : 'rgba(255,255,255,0.05)' }}>
                        <Ionicons name={icon} size={18} color={inp.type === t ? FORGE.bg : FORGE.text2} />
                        <Text style={{ fontFamily: Font.bold, fontSize: 11, color: inp.type === t ? FORGE.bg : FORGE.text2 }}>{short}</Text>
                      </Tap>
                    ))}
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Tap accessibilityRole="button" onPress={() => confirmSet(exIdx)} style={{ flex: 1, minHeight: 48, backgroundColor: FORGE.accentDim, borderRadius: 10, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <Ionicons name="add" size={20} color={FORGE.accentTint} />
                    <Text style={{ flexShrink: 1, color: FORGE.accentTint, fontFamily: Font.bold, fontSize: 14 }}>Ajouter une série</Text>
                  </Tap>
                  {ex.sets.length > 0 && (
                    <Pressable onPress={() => { haptic.light(); removeLastSet(exIdx); }} hitSlop={4} accessibilityRole="button" accessibilityLabel="Annuler la dernière série" style={{ width: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: FORGE.border2 }}>
                      <Ionicons name="arrow-undo" size={16} color={FORGE.text3} />
                    </Pressable>
                  )}
                </View>
              </View>
            </Animated.View>
          );
        })}

        <Animated.View layout={LinearTransition.duration(220)}>
        <NeonButton label="Exercices" icon="add" onPress={() => { setSwapIdx(null); setShowAddEx(true); }} />
        <Pressable accessibilityRole="button" onPress={() => { haptic.selection(); if (totalSets) setShowCancel(true); else cancelWorkout(); }}
          style={({ pressed }) => ({ minHeight: 48, marginTop: 12, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
          <Text style={{ fontFamily: Font.bold, fontSize: 14, color: FORGE.danger }}>Annuler la séance</Text>
        </Pressable>
        </Animated.View>
      </ScrollView>

      {/* Add / swap exercise modal */}
      <Modal visible={showAddEx} animationType={reduceMotion ? "none" : "slide"} onRequestClose={() => closeGroup.current ? closeGroup.current() : closeAddEx()}>
        <View style={{ flex: 1, backgroundColor: FORGE.bg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: insets.top + 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: FORGE.border }}>
            <Text style={{ fontSize: 17, fontFamily: Font.extrabold, color: FORGE.text1 }}>{swapIdx !== null ? 'Remplacer l\'exercice' : 'Ajouter un exercice'}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={closeAddEx} hitSlop={14}>
              <Ionicons name="close" size={22} color={FORGE.text2} />
            </Pressable>
          </View>
          <View style={{ paddingHorizontal: 14, paddingVertical: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: FORGE.bg2, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10, borderWidth: 1, borderColor: FORGE.border }}>
              <Ionicons name="search" size={15} color={FORGE.text3} />
              <TextInput value={exSearch} onChangeText={setExSearch} placeholder="Rechercher…" placeholderTextColor={FORGE.text3} style={{ flex: 1, fontFamily: Font.medium, fontSize: 14, color: FORGE.text1 }} autoCorrect={false} />
              {exSearch.length > 0 && <Pressable onPress={() => setExSearch('')}><Ionicons name="close-circle" size={16} color={FORGE.text3} /></Pressable>}
            </View>
            <EquipmentFilter exercises={allExercises} value={equipment} onChange={setEquipment} />
          </View>
          {query ? (
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40 }}>
              <ExerciseResults exercises={filtered} added={inSessionIds} onPress={pickExercise} />
            </ScrollView>
          ) : (
            <View style={{ flex: 1, paddingBottom: insets.bottom }}>
              <MuscleGrid groups={buildGroups(matching)} added={inSessionIds} closer={closeGroup} onPress={pickExercise} />
            </View>
          )}
        </View>
      </Modal>

      {/* Finish modal */}
      <Modal visible={showFinish} animationType={reduceMotion ? "none" : "fade"} transparent onRequestClose={() => setShowFinish(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' }} onPress={() => setShowFinish(false)}>
          <Pressable onPress={() => {}} style={{ backgroundColor: FORGE.bg2, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingBottom: insets.bottom + 22, borderTopWidth: 1, borderTopColor: FORGE.border }}>
            <View style={{ alignItems: 'center', marginBottom: 16 }}>
              <View style={{ width: 38, height: 4, borderRadius: 2, backgroundColor: FORGE.border2 }} />
            </View>
            <Text style={{ fontFamily: BarlowFonts.black, fontSize: 24, color: FORGE.text1, marginBottom: 12 }}>Terminer la séance ?</Text>

            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              {[
                { label: 'Durée', value: `${previewWorkout.duration} min`, color: FORGE.cyan },
                { label: 'Séries', value: String(totalSets), color: FORGE.accentTint },
                { label: 'Volume', value: `${Math.round(totalVolume)} kg`, color: FORGE.lime },
                { label: 'XP', value: `+${xpPreview}`, color: FORGE.amber },
              ].map(s => (
                <View key={s.label} style={{ flex: 1, backgroundColor: FORGE.bg, borderRadius: 12, paddingVertical: 9, alignItems: 'center', borderWidth: 1, borderColor: FORGE.border }}>
                  <Text style={{ fontFamily: BarlowFonts.black, fontSize: 15, color: s.color }}>{s.value}</Text>
                  <Text style={{ fontSize: 11, fontFamily: Font.bold, color: FORGE.text3, marginTop: 1 }}>{s.label}</Text>
                </View>
              ))}
            </View>

            {prCount > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,196,0,0.10)', borderWidth: 1, borderColor: 'rgba(255,196,0,0.3)', borderRadius: 12, padding: 10, marginBottom: 14 }}>
                <Ionicons name="trophy" size={16} color={FORGE.amber} />
                <Text style={{ fontSize: 12, fontFamily: Font.bold, color: FORGE.amber }}>{prCount} nouveau{prCount > 1 ? 'x' : ''} record{prCount > 1 ? 's' : ''} battu{prCount > 1 ? 's' : ''} !</Text>
              </View>
            )}

            <Text style={{ fontSize: 11, fontFamily: Font.extrabold, color: FORGE.text3, marginBottom: 6 }}>Nom de la séance</Text>
            <TextInput value={workoutName} onChangeText={setWorkoutName} style={{ backgroundColor: FORGE.bg, borderRadius: 12, padding: 13, fontSize: 15, color: FORGE.text1, marginBottom: 16, borderWidth: 1, borderColor: FORGE.border2, fontFamily: Font.semibold }} />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => setShowFinish(false)} style={{ flex: 1, padding: 15, borderRadius: 14, borderWidth: 1, borderColor: FORGE.border2, alignItems: 'center' }}>
                <Text style={{ fontSize: 14, fontFamily: Font.bold, color: FORGE.text2 }}>Continuer</Text>
              </Pressable>
              <Pressable onPress={() => {
                haptic.heavy();
                const prs: CartonPr[] = active.exercises
                  .flatMap(e => e.sets.filter(s => s.isNewPR).map(s => ({ name: e.name, weight: s.weight, reps: s.reps, oneRM: estimate1RM(s.weight, s.reps) })))
                  .sort((a, b) => b.oneRM - a.oneRM);
                const after = computePlayer([previewWorkout, ...workouts], profile);
                setCarton({
                  volume: Math.round(totalVolume),
                  minutes: previewWorkout.duration,
                  sets: totalSets,
                  xp: xpPreview,
                  prs,
                  levelBefore: player.level.level,
                  levelAfter: after.level.level,
                  progressAfter: after.level.progress,
                });
                setShowFinish(false);
                finishWorkout(workoutName.trim() || 'Séance libre');
              }} style={{ flex: 1, padding: 15, borderRadius: 14, backgroundColor: FORGE.accentFill, alignItems: 'center' }}>
                <Text style={{ fontSize: 14, fontFamily: Font.black, color: FORGE.onAccentFill }}>ENREGISTRER</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Cancel workout */}
      <Modal visible={showCancel} animationType={reduceMotion ? "none" : "fade"} transparent onRequestClose={() => setShowCancel(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' }} onPress={() => setShowCancel(false)}>
          <Pressable onPress={() => {}} style={{ backgroundColor: FORGE.bg2, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingBottom: insets.bottom + 22, borderTopWidth: 1, borderTopColor: FORGE.border2 }}>
            <View style={{ width: 38, height: 4, borderRadius: 2, backgroundColor: FORGE.border2, alignSelf: 'center', marginBottom: 16 }} />
            <Text style={{ fontSize: 17, fontFamily: Font.extrabold, color: FORGE.text1, marginBottom: 4 }}>Annuler la séance ?</Text>
            <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text3, marginBottom: 18 }}>
              {totalSets > 1 ? `Tes ${totalSets} séries seront perdues.` : 'Ta série sera perdue.'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable accessibilityRole="button" onPress={() => setShowCancel(false)} style={{ flex: 1, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: FORGE.border2, alignItems: 'center' }}>
                <Text style={{ fontFamily: Font.bold, color: FORGE.text2 }}>Continuer</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => { haptic.warning(); setShowCancel(false); cancelWorkout(); }} style={{ flex: 1, padding: 14, borderRadius: 12, backgroundColor: FORGE.danger, alignItems: 'center' }}>
                <Text style={{ fontFamily: Font.extrabold, color: FORGE.onAccent }}>Tout effacer</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Delete exercise */}
      <Modal visible={deleteExIdx !== null} animationType={reduceMotion ? "none" : "fade"} transparent onRequestClose={() => setDeleteExIdx(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' }} onPress={() => setDeleteExIdx(null)}>
          <Pressable onPress={() => {}} style={{ backgroundColor: FORGE.bg2, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingBottom: insets.bottom + 22, borderTopWidth: 1, borderTopColor: FORGE.border }}>
            <View style={{ width: 38, height: 4, borderRadius: 2, backgroundColor: FORGE.border2, alignSelf: 'center', marginBottom: 16 }} />
            <Text style={{ fontSize: 17, fontFamily: Font.extrabold, color: FORGE.text1, marginBottom: 4 }}>Supprimer l’exercice ?</Text>
            <Text style={{ fontFamily: Font.medium, fontSize: 13, color: FORGE.text3, marginBottom: 18 }}>{deleteExIdx !== null ? active.exercises[deleteExIdx]?.name : ''}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => setDeleteExIdx(null)} style={{ flex: 1, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: FORGE.border2, alignItems: 'center' }}>
                <Text style={{ fontFamily: Font.bold, color: FORGE.text2 }}>Annuler</Text>
              </Pressable>
              <Pressable onPress={() => { if (deleteExIdx !== null) { haptic.warning(); setOpenExIdx(cur => cur === null ? null : cur === deleteExIdx ? null : cur > deleteExIdx ? cur - 1 : cur); removeExercise(deleteExIdx); setDeleteExIdx(null); } }} style={{ flex: 1, padding: 14, borderRadius: 12, backgroundColor: FORGE.danger, alignItems: 'center' }}>
                <Text style={{ fontFamily: Font.extrabold, color: FORGE.onAccent }}>Supprimer</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Edit set */}
      <Modal visible={!!editSet} animationType={reduceMotion ? "none" : "fade"} transparent onRequestClose={() => setEditSet(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 }}>
            <View style={{ backgroundColor: FORGE.bg2, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: FORGE.border }}>
              <Text style={{ fontSize: 16, fontFamily: Font.extrabold, color: FORGE.text1, marginBottom: rest ? 4 : 14 }}>Modifier la série</Text>
              {rest && <Text style={{ fontFamily: Font.semibold, fontSize: 13, color: FORGE.accentTint, marginBottom: 14, fontVariant: ['tabular-nums'] }}>Repos en cours · {restClock(restSecs)}</Text>}
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, color: FORGE.text3, marginBottom: 5, fontFamily: Font.bold }}>Poids (kg)</Text>
                  <TextInput value={editSet?.weight ?? ''} onChangeText={v => setEditSet(prev => prev ? { ...prev, weight: v } : null)} keyboardType="decimal-pad" style={{ backgroundColor: FORGE.bg, borderRadius: 10, padding: 11, color: FORGE.text1, borderWidth: 1, borderColor: FORGE.border2, fontSize: 15, fontFamily: Font.bold }} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, color: FORGE.text3, marginBottom: 5, fontFamily: Font.bold }}>Reps</Text>
                  <TextInput value={editSet?.reps ?? ''} onChangeText={v => setEditSet(prev => prev ? { ...prev, reps: v } : null)} keyboardType="number-pad" style={{ backgroundColor: FORGE.bg, borderRadius: 10, padding: 11, color: FORGE.text1, borderWidth: 1, borderColor: FORGE.border2, fontSize: 15, fontFamily: Font.bold }} />
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 9 }}>
                <Pressable onPress={() => { if (editSet) { deleteActiveSet(editSet.exIdx, editSet.setIdx); setPrFlash(null); setEditSet(null); } }} style={{ flex: 1, padding: 13, borderRadius: 11, backgroundColor: FORGE.dangerDim, alignItems: 'center' }}>
                  <Text style={{ color: FORGE.danger, fontFamily: Font.bold }}>Supprimer</Text>
                </Pressable>
                <Pressable onPress={() => { if (editSet) { const w = parseFloat(editSet.weight.replace(',', '.')) || 0; const r = parseInt(editSet.reps, 10) || 0; if (r > 0) { updateActiveSet(editSet.exIdx, editSet.setIdx, { weight: w, reps: r }); setPrFlash(null); } setEditSet(null); } }} style={{ flex: 1, padding: 13, borderRadius: 11, backgroundColor: FORGE.accentFill, alignItems: 'center' }}>
                  <Text style={{ color: FORGE.onAccentFill, fontFamily: Font.extrabold }}>Enregistrer</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Plate calculator */}
      <PlateCalculator visible={plateFor !== null} initial={plateFor !== null ? parseFloat(getInp(plateFor).kg.replace(',', '.')) || 0 : 0} onClose={() => setPlateFor(null)} />

      {restFor !== null && active.exercises[restFor] && (
        <RestSettings initial={active.exercises[restFor].restSecs ?? 90} exercise={active.exercises[restFor].name}
          onSave={(secs, all) => { haptic.selection(); setExerciseRestTimer(all ? null : active.exercises[restFor].exerciseId, secs); setRestFor(null); }}
          onClose={() => setRestFor(null)} />
      )}
    </KeyboardAvoidingView>
  );
}
