import { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, ScrollView, TextInput, Modal, Keyboard, KeyboardAvoidingView } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, FadeOutUp, LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ExerciseModal } from '@/components/ExerciseModal';
import { ExerciseThumb } from '@/components/ExerciseThumb';
import { Movement } from '@/components/Movement';
import { ExerciseResults, MuscleGrid, buildGroups } from '@/components/MuscleGrid';
import { EquipmentFilter } from '@/components/EquipmentFilter';
import { movementSlug } from '@/constants/movekit';
import { NeonButton } from '@/components/ui/kit';
import { PrCelebration, type Pr } from '@/components/PrCelebration';
import { PlateCalculator } from '@/components/PlateCalculator';
import { SetEditModal } from '@/components/SetEditModal';
import { EMPTY_ENTRY, SetEntry, type EntryDraft } from '@/components/SetEntry';
import { RestBar, RestSettings, restClock } from '@/components/RestTimer';
import { FinishCarton, type CartonPr } from '@/components/FinishCarton';
import { cancelRestNotice, scheduleRestNotice } from '@/constants/restNotice';
import { adviseSet, autoName, clock, comma, isCardio, readDraft, setText, toNumber } from '@/constants/sets';
import { FORGE, Font, Type } from '@/constants/theme';
import { useHaptics } from '@/constants/useHaptics';
import { Flash, Stamp, Tap } from '@/components/ui/motion';
import { MUSCLE_COLORS, type Exercise, type Workout, type WorkoutExercise, type ExerciseSet } from '@/constants/mockData';
import {
  addExercise, addSet, removeLastSet, removeExercise, finishWorkout, cancelWorkout, useStore,
  updateActiveSet, deleteActiveSet, getAllExercises, setActiveExerciseNotes, swapActiveExercise, setExerciseRestTimer,
} from '@/constants/store';
import { estimate1RM, sameExercise, xpForWorkout, lastWorkoutForExercise, computePlayer } from '@/constants/gamification';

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

export default function WorkoutScreen() {
  const haptic = useHaptics();
  const insets = useSafeAreaInsets();
  const { active, workouts, restTimers, profile } = useStore();
  const [showAddEx, setShowAddEx] = useState(false);
  const [exSearch, setExSearch] = useState('');
  const [equipment, setEquipment] = useState<string | null>(null);
  // Heure d'ouverture du bilan. Lire Date.now() pendant le rendu resterait figé par React Compiler.
  const [finishAt, setFinishAt] = useState<number | null>(null);
  const [showCancel, setShowCancel] = useState(false);
  // null : nom tiré des muscles travaillés. Une routine garde le sien.
  const [typedName, setTypedName] = useState(active?.name && active.name !== 'Séance libre' ? active.name : null);
  const [inputs, setInputs] = useState<Record<number, EntryDraft>>({});
  // Accordéon : un seul exercice déplié à la fois, les autres restent en bande.
  const [openExIdx, setOpenExIdx] = useState<number | null>(() => (active?.exercises.length ? active.exercises.length - 1 : null));
  const closeGroup = useRef<(() => void) | null>(null);
  const [editSet, setEditSet] = useState<{ exIdx: number; setIdx: number } | null>(null);
  const [deleteExIdx, setDeleteExIdx] = useState<number | null>(null);
  const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(null);
  const [restSecs, setRestSecs] = useState(0);
  const [restFor, setRestFor] = useState<number | null>(null);
  const [prFlash, setPrFlash] = useState<Pr | null>(null);
  const [plateFor, setPlateFor] = useState<number | null>(null);
  const [swapIdx, setSwapIdx] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  const [confirmedSet, setConfirmedSet] = useState<ExerciseSet | null>(null);
  const [creating, setCreating] = useState(false);
  const navigated = useRef(false);
  const scroll = useRef<ScrollView>(null);
  const scrollY = useRef(0);
  const entry = useRef<View>(null);
  const typing = useRef(false);

  // Clavier ouvert : le conseil, les deux cases et Valider remontent ensemble au-dessus.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => setTimeout(() => {
      if (!typing.current) return;
      (scroll.current as unknown as View | null)?.measureInWindow((_x, top) =>
        entry.current?.measureInWindow((_ex, y) => scroll.current?.scrollTo({ y: Math.max(0, scrollY.current + y - top - 8) })));
    }, 60));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!active && !navigated.current) { navigated.current = true; cancelRestNotice(); router.back(); }
  }, [active]);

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
    if (!prFlash || prFlash.before) return;
    const t = setTimeout(() => setPrFlash(null), 3000);
    return () => clearTimeout(t);
  }, [prFlash]);

  if (!active) return null;

  const getInp = (i: number) => inputs[i] ?? EMPTY_ENTRY;
  const setInp = (i: number, patch: Partial<EntryDraft>) =>
    setInputs(prev => ({ ...prev, [i]: { ...(prev[i] ?? EMPTY_ENTRY), ...patch } }));

  const confirmSet = (exIdx: number) => {
    const inp = getInp(exIdx);
    const read = readDraft(inp, isCardio(active.exercises[exIdx]));
    if (!read) { haptic.warning(); return false; }
    const { weight, reps } = read;

    let isNewPR = false;
    if (weight > 0 && inp.type === 'normal') {
      const exName = active.exercises[exIdx]?.name ?? '';
      const new1RM = estimate1RM(weight, reps);
      const histBest = getHistoricBest1RM(active.exercises[exIdx], workouts);
      const sessionBest = (active.exercises[exIdx]?.sets ?? []).reduce((b, s) => Math.max(b, estimate1RM(s.weight, s.reps)), 0);
      isNewPR = new1RM > Math.max(histBest, sessionBest);
      if (isNewPR) {
        // Grande fête pour un record battu. Un exercice jamais fait n’a rien à battre : simple bandeau.
        if (histBest) Keyboard.dismiss(); else haptic.success();
        setPrFlash({ name: exName, weight, reps, oneRM: new1RM, before: histBest && Math.max(histBest, sessionBest) });
      }
    }

    const set: ExerciseSet = { ...read, isNewPR, rir: inp.rir ?? undefined, type: inp.type };
    setConfirmedSet(set);
    addSet(exIdx, set);
    if (!isNewPR) haptic.medium();
    setInputs(prev => ({ ...prev, [exIdx]: EMPTY_ENTRY }));
    if (inp.type === 'normal') {
      const secs = active.exercises[exIdx]?.restSecs ?? restTimers?.[active.exercises[exIdx]?.exerciseId] ?? profile.restDefault ?? 90;
      const endsAt = Date.now() + secs * 1000;
      setRest({ endsAt, total: secs });
      setRestSecs(secs);
      scheduleRestNotice(endsAt, active.exercises[exIdx].name);
    }
    return true;
  };

  const edited = editSet && active.exercises[editSet.exIdx]?.sets[editSet.setIdx];
  const addRest = () => {
    if (!rest) return;
    const endsAt = rest.endsAt + 30000;
    setRest({ endsAt, total: rest.total + 30 });
    scheduleRestNotice(endsAt, expandedIdx !== null ? active.exercises[expandedIdx].name : active.name ?? 'ta séance');
  };
  const skipRest = () => { haptic.selection(); cancelRestNotice(); setRest(null); };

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

  const muscleName = autoName(active.exercises);
  const workoutName = typedName ?? muscleName;
  const totalSets = active.exercises.reduce((s, e) => s + e.sets.length, 0);
  const cardioSets = active.exercises.flatMap(e => e.sets).filter(st => st.secs != null);
  const totalVolume = active.exercises.reduce((s, e) => s + e.sets.reduce((a, st) => a + st.weight * st.reps, 0), 0);
  const prs: CartonPr[] = active.exercises
    .flatMap(e => e.sets.filter(st => st.isNewPR).map(st => ({ name: e.name, weight: st.weight, reps: st.reps, oneRM: estimate1RM(st.weight, st.reps) })))
    .sort((a, b) => b.oneRM - a.oneRM);
  const previewWorkout: Workout = {
    id: 'preview', name: workoutName, date: new Date().toISOString().split('T')[0],
    duration: Math.max(1, Math.round(((finishAt ?? active.startTime) - active.startTime) / 60000)),
    exercises: active.exercises,
  };
  const xpPreview = xpForWorkout(previewWorkout);
  const player = computePlayer(workouts, profile);
  const after = finishAt !== null ? computePlayer([previewWorkout, ...workouts], profile) : player;
  const expandedIdx = openExIdx !== null && openExIdx < active.exercises.length ? openExIdx : null;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: FORGE.bg }} behavior="padding">
      {/* Header */}
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={() => { haptic.selection(); router.back(); }} hitSlop={10} accessibilityRole="button" accessibilityLabel="Réduire la séance" style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="chevron-down" size={29} color={FORGE.text1} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Timer startTime={active.startTime} />
          <Text numberOfLines={1} style={{ fontSize: 13, fontFamily: Font.medium, color: FORGE.text2 }}>{workoutName}</Text>
        </View>
        <Tap depth={0.88} onPress={() => { haptic.heavy(); setFinishAt(Date.now()); }} hitSlop={4} accessibilityRole="button" accessibilityLabel="Terminer la séance" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: FORGE.accentFill, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: '#3D1F6C' }}>
          <Ionicons name="checkmark" size={25} color={FORGE.onAccentFill} />
        </Tap>
      </View>

      {rest && <RestBar secs={restSecs} total={rest.total} endsAt={rest.endsAt} onAdd={addRest} onSkip={skipRest} />}

      {prFlash && prFlash.before > 0 && <PrCelebration pr={prFlash} onClose={() => setPrFlash(null)} />}
      {prFlash && !prFlash.before && (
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

      <ScrollView ref={scroll} onScroll={e => { scrollY.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={16}
        contentContainerStyle={{ padding: 14, paddingBottom: 140 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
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
          const thumb = <ExerciseThumb exercise={{ id: ex.exerciseId, movement, photo }} color={color} size={76} plain />;
          const cardio = isCardio(ex);
          const isOpen = expandedIdx === exIdx;
          const lastSet = ex.sets[ex.sets.length - 1];
          const summary = ex.sets.length === 0
            ? 'Aucune série'
            : `${ex.sets.length} série${ex.sets.length > 1 ? 's' : ''} · ${setText(lastSet)}`;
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
                {movement ? <Movement slug={movement}>{thumb}</Movement> : photo && thumb}
                <Pressable onPress={() => { haptic.selection(); setOpenExIdx(null); }} hitSlop={6}
                  accessibilityRole="button" accessibilityState={{ expanded: true }} accessibilityLabel={`Réduire ${ex.name}`}
                  style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text numberOfLines={3} style={[Type.headline, { flexShrink: 1 }]}>{ex.name}</Text>
                    <Ionicons name="chevron-up" size={16} color={FORGE.text3} />
                  </View>
                  <Text style={{ ...Type.caption, color: FORGE.text2, marginTop: 3 }}>
                    <Ionicons name="ellipse" size={9} color={color} /> {ex.muscle}{last ? ` · dernière fois : ${last.sets.slice(0, 3).map(s => s.secs != null ? setText(s) : `${comma(s.weight)}×${s.reps}`).join('  ')}` : ''}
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

              {/* Column header */}
              {ex.sets.length > 0 && (
                <View style={{ flexDirection: 'row', paddingHorizontal: 13, paddingBottom: 4 }}>
                  <Text style={{ width: 24, fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, }}>#</Text>
                  <Text style={{ flex: 1, fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, textAlign: 'center' }}>{cardio ? 'TEMPS' : 'KG'}</Text>
                  <Text style={{ flex: 1, fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, textAlign: 'center' }}>{cardio ? 'KM' : 'RÉPS'}</Text>
                  <Text style={{ width: 46, fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, textAlign: 'center' }}>{cardio ? '' : 'RIR'}</Text>
                  <View style={{ width: 34 }} />
                </View>
              )}

              {/* Sets */}
              {ex.sets.map((set, si) => {
                const typeColor = set.type === 'warmup' ? FORGE.cyan : set.type === 'drop' ? FORGE.cyan : set.type === 'failure' ? FORGE.danger : set.isNewPR ? FORGE.amber : FORGE.text1;
                const fresh = set === confirmedSet && !reduceMotion;
                return (
                  <Animated.View key={si} entering={fresh ? FadeInDown.duration(220) : undefined}>
                  <Pressable onPress={() => { haptic.selection(); setEditSet({ exIdx, setIdx: si }); }} accessibilityRole="button" accessibilityLabel={`Modifier la série ${si + 1}, ${setText(set)}`} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, paddingVertical: 7, backgroundColor: set.isNewPR ? '#453815' : '#233820' }}>
                    {fresh && <Flash color={set.isNewPR ? FORGE.amber : '#79DF72'} />}
                    <View style={{ width: 24 }}>
                      <Text style={{ fontSize: 17, fontFamily: Font.medium, color: set.type === 'warmup' ? FORGE.cyan : typeColor }}>
                        {set.type === 'warmup' ? 'W' : set.type === 'drop' ? 'D' : set.type === 'failure' ? 'F' : si + 1 - ex.sets.filter((s, i2) => i2 < si && s.type === 'warmup').length}
                      </Text>
                    </View>
                    <Text style={{ flex: 1, fontSize: 19, fontFamily: Font.medium, fontVariant: ['tabular-nums'], color: FORGE.text1, textAlign: 'center' }}>{set.secs != null ? clock(set.secs) : set.weight > 0 ? comma(set.weight) : 'PC'}</Text>
                    <Text style={{ flex: 1, fontSize: 19, fontFamily: Font.medium, fontVariant: ['tabular-nums'], color: FORGE.text1, textAlign: 'center' }}>{set.secs != null ? (set.km ? comma(set.km) : '–') : set.reps}</Text>
                    <Text style={{ width: 46, fontSize: 16, fontFamily: Font.medium, color: FORGE.text1, textAlign: 'center' }}>{set.secs != null ? '' : set.rir ?? '–'}</Text>
                    <Stamp when={fresh} onMount delay={60} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#79DF72', borderBottomWidth: 3, borderColor: '#56B654', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="checkmark" size={21} color={FORGE.bg} />
                    </Stamp>
                  </Pressable>
                  </Animated.View>
                );
              })}

              <SetEntry ref={entry} number={ex.sets.length + 1} draft={inp} cardio={cardio} notes={ex.notes ?? ''}
                advice={cardio ? null : adviseSet(ex.sets, last?.sets ?? [], profile.goal)}
                onChange={patch => setInp(exIdx, patch)} onConfirm={() => confirmSet(exIdx)}
                onUndo={ex.sets.length > 0 ? () => { haptic.light(); removeLastSet(exIdx); } : undefined}
                onPlates={() => { haptic.selection(); setPlateFor(exIdx); }} onNotes={text => setActiveExerciseNotes(exIdx, text)}
                onFocus={() => { typing.current = true; }} onBlur={() => { typing.current = false; }} />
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
            <Tap depth={0.97} onPress={() => { haptic.selection(); setCreating(true); }} accessibilityRole="button"
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, marginTop: 8, paddingHorizontal: 12, borderRadius: 12, backgroundColor: FORGE.accentDim }}>
              <Ionicons name="add" size={18} color={FORGE.accentTint} />
              <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: Font.bold, fontSize: 14, color: FORGE.accentTint }}>{query ? `Créer « ${exSearch.trim()} »` : 'Créer un exercice'}</Text>
            </Tap>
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
        {creating && <ExerciseModal exercise={null} initialName={exSearch.trim()} onCreated={pickExercise} onClose={() => setCreating(false)} />}
      </Modal>

      {/* Bilan : rien n'est enregistré avant le bouton Enregistrer */}
      <Modal visible={finishAt !== null} statusBarTranslucent navigationBarTranslucent animationType={reduceMotion ? "none" : "fade"} onRequestClose={() => setFinishAt(null)}>
        <FinishCarton name={workoutName} autoName={muscleName} onName={setTypedName}
          volume={totalVolume} minutes={previewWorkout.duration} sets={totalSets} xp={xpPreview} prs={prs}
          cardioSecs={cardioSets.reduce((sum, st) => sum + st.secs!, 0)} cardioKm={cardioSets.reduce((sum, st) => sum + (st.km ?? 0), 0)}
          levelBefore={player.level.level} levelAfter={after.level.level} progressAfter={after.level.progress}
          onSave={() => { haptic.heavy(); setFinishAt(null); finishWorkout(workoutName.trim() || muscleName); }}
          onContinue={() => { haptic.selection(); setFinishAt(null); }} />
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

      {editSet && edited && (
        <SetEditModal set={edited} withType note={rest ? `Repos en cours · ${restClock(restSecs)}` : undefined}
          onSave={patch => { updateActiveSet(editSet.exIdx, editSet.setIdx, patch); setPrFlash(null); }}
          onDelete={() => { deleteActiveSet(editSet.exIdx, editSet.setIdx); setPrFlash(null); }}
          onClose={() => setEditSet(null)} />
      )}

      {/* Plate calculator */}
      <PlateCalculator visible={plateFor !== null} initial={plateFor !== null ? toNumber(getInp(plateFor).kg) : 0} onClose={() => setPlateFor(null)} />

      {restFor !== null && active.exercises[restFor] && (
        <RestSettings initial={active.exercises[restFor].restSecs ?? 90} exercise={active.exercises[restFor].name}
          onSave={secs => { haptic.selection(); setExerciseRestTimer(active.exercises[restFor].exerciseId, secs); setRestFor(null); }}
          onClose={() => setRestFor(null)} />
      )}
    </KeyboardAvoidingView>
  );
}
