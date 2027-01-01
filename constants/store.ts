import { useSyncExternalStore } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import type { Workout, WorkoutExercise, ExerciseSet, Exercise, Program, BodyMetric } from './mockData';
import { EXERCISES as BASE_EXERCISES, MOCK_PROGRAMS } from './mockData';
import type { Avatar } from '@/components/ProfileAvatar';
import { flagPRs, sameExercise, xpForWorkout } from './gamification';

const STORE_PATH = (FileSystem.documentDirectory ?? '') + 'fitboi-store.json';
let _persistTimer: ReturnType<typeof setTimeout> | null = null;

interface ActiveWorkout {
  exercises: WorkoutExercise[];
  startTime: number;
  name?: string;
}

export interface Profile {
  name: string;
  photoUri: string | null;
  avatar?: Avatar;
  themeMode?: 'dark' | 'light' | 'system';
  hapticsEnabled?: boolean;
  // body & goals
  sex?: 'H' | 'F';
  bodyWeight?: number;      // kg
  height?: number;         // cm
  birthYear?: number;
  goal?: 'muscle' | 'force' | 'perte' | 'forme';
  weeklyGoal?: number;     // sessions per week
  // game
  claimedQuests: string[];
  unit?: 'kg' | 'lb';
  restDefault?: number;
  onboardingDone?: boolean; // silhouette choisie dans la version 1.0.6
  onboarded?: boolean;
}

export const DEFAULT_NAME = 'Athlète';
const DEFAULT_PROFILE: Profile = {
  name: DEFAULT_NAME, photoUri: null, claimedQuests: [],
  weeklyGoal: 3, restDefault: 90, unit: 'kg', goal: 'muscle', sex: 'H',
};

let _workouts:    Workout[]               = [];
let _active:      ActiveWorkout | null   = null;
let _customEx:    Exercise[]             = [];
let _profile:     Profile               = { ...DEFAULT_PROFILE };
let _programs:    Program[]             = [...MOCK_PROGRAMS];
let _restTimers:  Record<string, number> = {};
let _bodyMetrics: BodyMetric[]          = [];
let _listeners: Array<() => void> = [];

interface StoreSnapshot {
  workouts: Workout[];
  active: ActiveWorkout | null;
  customExercises: Exercise[];
  profile: Profile;
  programs: Program[];
  restTimers: Record<string, number>;
  bodyMetrics: BodyMetric[];
}

let _snapshot: StoreSnapshot = {
  workouts: _workouts, active: _active, customExercises: _customEx, profile: _profile,
  programs: _programs, restTimers: _restTimers, bodyMetrics: _bodyMetrics,
};

function updateSnapshot() {
  _snapshot = {
    workouts: _workouts, active: _active, customExercises: _customEx, profile: _profile,
    programs: _programs, restTimers: _restTimers, bodyMetrics: _bodyMetrics,
  };
}

export function updateProfile(patch: Partial<Profile>) {
  _profile = { ..._profile, ...patch };
  notify();
}

function schedulePersist() {
  if (_persistTimer) clearTimeout(_persistTimer);
  _persistTimer = setTimeout(() => {
    const data = JSON.stringify({
      version: 2,
      workouts: _workouts,
      customEx: _customEx,
      profile: _profile,
      programs: _programs,
      active: _active,
      restTimers: _restTimers,
      bodyMetrics: _bodyMetrics,
    });
    FileSystem.writeAsStringAsync(STORE_PATH, data).catch(() => {});
  }, 500);
}

/** Avant la version 2, « Câble » et « Aucun » existaient, et des poulies étaient rangées dans « Machine ». */
function renameEquipment(e: Exercise): Exercise {
  const base = BASE_EXERCISES.find(b => b.id === e.id);
  if (base && ['Machine', 'Câble', 'Aucun'].includes(e.equipment)) return { ...e, equipment: base.equipment };
  const renamed: Record<string, string> = { Câble: 'Poulie', Aucun: 'Sans matériel', 'Poids du corps': 'Sans matériel' };
  return { ...e, equipment: renamed[e.equipment] ?? e.equipment };
}

export async function loadPersistedState(): Promise<void> {
  try {
    const info = await FileSystem.getInfoAsync(STORE_PATH);
    if (!info.exists) return;
    const raw = await FileSystem.readAsStringAsync(STORE_PATH);
    const data = JSON.parse(raw) as {
      version?: number;
      workouts?: Workout[];
      customEx?: Exercise[];
      profile?: Partial<Profile>;
      programs?: Program[];
      active?: ActiveWorkout | null;
      restTimers?: Record<string, number>;
      bodyMetrics?: BodyMetric[];
    };
    if (Array.isArray(data.workouts)) _workouts = data.workouts;
    if (Array.isArray(data.customEx)) _customEx = data.version ? data.customEx : data.customEx.map(renameEquipment);
    if (data.profile) _profile = { ...DEFAULT_PROFILE, ...data.profile, claimedQuests: data.profile.claimedQuests ?? [] };
    if (Array.isArray(data.programs)) _programs = data.programs;
    if ('active' in data) _active = data.active ?? null;
    if (data.restTimers && typeof data.restTimers === 'object') _restTimers = data.restTimers;
    if (Array.isArray(data.bodyMetrics)) _bodyMetrics = data.bodyMetrics;
    updateSnapshot();
  } catch {
    // fichier corrompu ou absent — démarrage vierge
  }
}

function notify() {
  updateSnapshot();
  _listeners.forEach(l => l());
  schedulePersist();
}

// ─── Exercices ────────────────────────────────────────────────────────────
export function getAllExercises(): Exercise[] {
  const overriddenIds = new Set(_customEx.filter(e => !e.id.startsWith('custom_')).map(e => e.id));
  const baseWithoutOverrides = BASE_EXERCISES.filter(e => !overriddenIds.has(e.id));
  return [...baseWithoutOverrides, ..._customEx];
}

export function addCustomExercise(ex: Omit<Exercise, 'id'>) {
  const newEx: Exercise = { ...ex, id: `custom_${Date.now()}` };
  _customEx = [..._customEx, newEx];
  notify();
  return newEx;
}

export function updateExercise(id: string, patch: Partial<Omit<Exercise, 'id'>>) {
  const existingOverride = _customEx.find(e => e.id === id);
  if (existingOverride) {
    _customEx = _customEx.map(e => e.id === id ? { ...e, ...patch } : e);
  } else {
    const base = BASE_EXERCISES.find(e => e.id === id);
    if (base) {
      _customEx = [..._customEx, { ...base, ...patch }];
    }
  }
  notify();
}

/** La séance en cours suit aussitôt. */
export function setExerciseRestTimer(exerciseId: string, secs: number) {
  _restTimers = { ..._restTimers, [exerciseId]: secs };
  if (_active) _active = { ..._active, exercises: _active.exercises.map(e => e.exerciseId === exerciseId ? { ...e, restSecs: secs } : e) };
  notify();
}

export function getWorkouts() { return _workouts; }
export function getActive()   { return _active;   }

// ─── Séance active ───────────────────────────────────────────────────────
export function startWorkout(name?: string) {
  _active = { exercises: [], startTime: Date.now(), name: name ?? 'Séance libre' };
  notify();
}

export function addExercise(ex: { id: string; name: string; muscle: string }) {
  if (!_active) return;
  _active = {
    ..._active,
    exercises: [..._active.exercises, { exerciseId: ex.id, name: ex.name, muscle: ex.muscle, sets: [], restSecs: _restTimers[ex.id] ?? _profile.restDefault ?? 90 }],
  };
  notify();
}

export function addSet(exIdx: number, set: ExerciseSet) {
  if (!_active) return;
  _active = { ..._active, exercises: _active.exercises.map((e, i) => i === exIdx ? { ...e, sets: [...e.sets, set] } : e) };
  notify();
}

export function removeLastSet(exIdx: number) {
  if (!_active) return;
  _active = { ..._active, exercises: _active.exercises.map((e, i) => i === exIdx ? { ...e, sets: e.sets.slice(0, -1) } : e) };
  notify();
}

export function updateActiveSet(exIdx: number, setIdx: number, patch: Partial<ExerciseSet>) {
  if (!_active) return;
  _active = {
    ..._active,
    exercises: _active.exercises.map((e, i) => i === exIdx ? flagPRs({
      ...e,
      sets: e.sets.map((s, si) => si === setIdx ? { ...s, ...patch } : s),
    }, _workouts) : e),
  };
  notify();
}

export function deleteActiveSet(exIdx: number, setIdx: number) {
  if (!_active) return;
  _active = {
    ..._active,
    exercises: _active.exercises.map((e, i) => i === exIdx ? flagPRs({
      ...e,
      sets: e.sets.filter((_, si) => si !== setIdx),
    }, _workouts) : e),
  };
  notify();
}

export function removeExercise(exIdx: number) {
  if (!_active) return;
  _active = { ..._active, exercises: _active.exercises.filter((_, i) => i !== exIdx) };
  notify();
}

export function setActiveExerciseNotes(exIdx: number, notes: string) {
  if (!_active) return;
  _active = { ..._active, exercises: _active.exercises.map((e, i) => i === exIdx ? { ...e, notes } : e) };
  notify();
}

export function swapActiveExercise(exIdx: number, ex: { id: string; name: string; muscle: string }) {
  if (!_active) return;
  _active = {
    ..._active,
    exercises: _active.exercises.map((e, i) => i === exIdx
      ? { ...e, exerciseId: ex.id, name: ex.name, muscle: ex.muscle, restSecs: _restTimers[ex.id] ?? _profile.restDefault ?? 90 }
      : e),
  };
  notify();
}

export function moveExercise(from: number, to: number) {
  if (!_active || to < 0 || to >= _active.exercises.length) return;
  const exs = [..._active.exercises];
  const [moved] = exs.splice(from, 1);
  exs.splice(to, 0, moved);
  _active = { ..._active, exercises: exs };
  notify();
}

export function finishWorkout(name: string) {
  if (!_active) return;
  const w: Workout = {
    id: `w${Date.now()}`,
    name,
    date: new Date().toISOString().split('T')[0],
    duration: Math.max(1, Math.round((Date.now() - _active.startTime) / 60000)),
    exercises: _active.exercises,
  };
  w.xp = xpForWorkout(w);
  _workouts = [w, ..._workouts];
  _active = null;
  notify();
}

export function cancelWorkout() {
  _active = null;
  notify();
}

/** Ajoute les séances absentes. Même jour et un exercice en commun : c’est la même séance, notée dans les deux applis. */
export function importWorkouts(incoming: Workout[]): number {
  const toAdd = incoming.filter(w => !_workouts.some(mine => mine.id === w.id
    || (mine.date === w.date && mine.exercises.some(a => w.exercises.some(b => sameExercise(a, b))))));
  _workouts = [..._workouts, ...toAdd].sort((a, b) => b.date.localeCompare(a.date));
  notify();
  return toAdd.length;
}

export function updateWorkoutMeta(id: string, patch: { name?: string; date?: string; duration?: number }) {
  _workouts = _workouts.map(w => w.id === id ? { ...w, ...patch } : w);
  _workouts = [..._workouts].sort((a, b) => b.date.localeCompare(a.date));
  notify();
}

export function deleteWorkout(id: string) {
  _workouts = _workouts.filter(w => w.id !== id);
  notify();
}

export function updateWorkoutSet(workoutId: string, exIdx: number, setIdx: number, patch: Partial<ExerciseSet>) {
  _workouts = _workouts.map(w => w.id === workoutId ? {
    ...w,
    exercises: w.exercises.map((e, i) => i === exIdx ? {
      ...e,
      sets: e.sets.map((s, si) => si === setIdx ? { ...s, ...patch } : s),
    } : e),
  } : w);
  notify();
}

export function deleteWorkoutSet(workoutId: string, exIdx: number, setIdx: number) {
  _workouts = _workouts.map(w => w.id === workoutId ? {
    ...w,
    exercises: w.exercises.map((e, i) => i === exIdx ? {
      ...e,
      sets: e.sets.filter((_, si) => si !== setIdx),
    } : e),
  } : w);
  _workouts = _workouts.map(w => ({
    ...w,
    exercises: w.exercises.filter(e => e.sets.length > 0),
  })).filter(w => w.exercises.length > 0);
  notify();
}

// ─── Programmes ───────────────────────────────────────────────────────────────
export function createProgram(p: Omit<Program, 'id'>): Program {
  const prog: Program = { ...p, id: `prog_${Date.now()}` };
  _programs = [..._programs, prog];
  notify();
  return prog;
}

export function deleteProgram(id: string) {
  _programs = _programs.filter(p => p.id !== id);
  notify();
}

export function updateProgram(id: string, patch: Partial<Omit<Program, 'id'>>) {
  _programs = _programs.map(p => p.id === id ? { ...p, ...patch } : p);
  notify();
}

// ─── Corps ────────────────────────────────────────────────────────────────
export function addBodyMetric(m: Omit<BodyMetric, 'id'>) {
  const metric: BodyMetric = { ...m, id: `bm_${Date.now()}` };
  _bodyMetrics = [metric, ..._bodyMetrics].sort((a, b) => b.date.localeCompare(a.date));
  if (m.weight) _profile = { ..._profile, bodyWeight: m.weight };
  notify();
}

export function deleteBodyMetric(id: string) {
  _bodyMetrics = _bodyMetrics.filter(m => m.id !== id);
  notify();
}

// ─── Quêtes ────────────────────────────────────────────────────────────────
export function claimQuest(questId: string, periodKey: string) {
  const full = `${questId}:${periodKey}`;
  if (_profile.claimedQuests.includes(full)) return;
  _profile = { ..._profile, claimedQuests: [..._profile.claimedQuests, full] };
  notify();
}

function subscribe(callback: () => void) {
  _listeners.push(callback);
  return () => {
    _listeners = _listeners.filter(l => l !== callback);
  };
}

function getSnapshot() {
  return _snapshot;
}

export function useStore() {
  return useSyncExternalStore(subscribe, getSnapshot);
}
