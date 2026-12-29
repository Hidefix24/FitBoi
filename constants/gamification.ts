// ─── Gamification engine ────────────────────────────────────────────────────
// Everything is derived from workouts + a few stored extras (claimed quests).
import type { Workout, WorkoutExercise, Exercise, ExerciseSet } from './mockData';
import { EXERCISES, MUSCLE_ORDER } from './mockData';
import { FITNOTES_LINKS } from './importers';

type Done = Pick<WorkoutExercise, 'exerciseId' | 'name'>;

/** Un exercice importé de FitNotes compte comme celui de la bibliothèque quand on sait les relier. */
function exerciseKey(e: Done): string {
  return FITNOTES_LINKS.get(e.exerciseId) ?? (e.exerciseId || e.name);
}
export function sameExercise(a: Done, b: Done): boolean {
  return exerciseKey(a) === exerciseKey(b) || a.name === b.name;
}

/** Recalcule les records d’un exercice en cours, pour qu’une série corrigée ne garde pas une fausse médaille. */
export function flagPRs(exercise: WorkoutExercise, history: Workout[]): WorkoutExercise {
  let best = Math.max(0, ...history.flatMap(w => w.exercises).filter(e => sameExercise(e, exercise)).flatMap(e => e.sets).map(s => estimate1RM(s.weight, s.reps)));
  return { ...exercise, sets: exercise.sets.map(s => {
    const orm = estimate1RM(s.weight, s.reps);
    const isNewPR = (s.type ?? 'normal') === 'normal' && orm > best;
    best = Math.max(best, orm);
    return { ...s, isNewPR };
  }) };
}

// ─── Maths ───────────────────────────────────────────────────────────────────
export function estimate1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30));
}

export function workoutVolume(w: Workout): number {
  return w.exercises.reduce((s, e) => s + e.sets.reduce((a, st) => a + st.weight * st.reps, 0), 0);
}
export function workoutSets(w: Workout): number {
  return w.exercises.reduce((s, e) => s + e.sets.length, 0);
}
export function totalVolume(workouts: Workout[]): number {
  return workouts.reduce((s, w) => s + workoutVolume(w), 0);
}

// ─── Ranks ──────────────────────────────────────────────────────────────────
export const RANK_TIERS = [
  { name: 'Terre',        color: '#9A8F86' },
  { name: 'Bronze',       color: '#C98A4B' },
  { name: 'Argent',       color: '#B8C0CC' },
  { name: 'Or',           color: '#F2C94C' },
  { name: 'Platine',      color: '#8ED0FF' },
  { name: 'Émeraude',     color: '#2DA98C' },
  { name: 'Diamant',      color: '#59B9F9' },
  { name: 'Maître',       color: '#B388FF' },
  { name: 'Grand Maître', color: '#FF7E7E' },
  { name: 'Légende',      color: '#FFDC70' },
] as const;

export const DIVISIONS = ['V', 'IV', 'III', 'II', 'I'] as const;
export const MAX_RANK_POINTS = RANK_TIERS.length * 5 - 1; // 49

// ratio of (e1RM / bodyweight) needed at each tier boundary
const RATIO_ANCHORS = [0.2, 0.3, 0.42, 0.56, 0.72, 0.9, 1.1, 1.35, 1.65, 2.0, 2.5];
const RATIO_STEPS: number[] = [];
for (let t = 0; t < RANK_TIERS.length; t++) {
  for (let d = 0; d < 5; d++) {
    RATIO_STEPS.push(RATIO_ANCHORS[t] + (RATIO_ANCHORS[t + 1] - RATIO_ANCHORS[t]) * (d / 5));
  }
}

export function exerciseFactor(ex?: Pick<Exercise, 'compound' | 'category'> | null): number {
  if (!ex) return 0.75;
  if (ex.category === 'Poids du corps') return 0.9;
  return ex.compound ? 1 : 0.45;
}

export function rankPointsFrom1RM(oneRM: number, bodyweight: number, factor: number): number {
  if (oneRM <= 0) return 0;
  const bw = bodyweight > 0 ? bodyweight : 75;
  const ratio = oneRM / bw / factor;
  let pts = 0;
  for (const step of RATIO_STEPS) if (ratio >= step) pts++;
  return Math.min(pts, MAX_RANK_POINTS);
}

export interface RankDisplay {
  points: number;
  tier: typeof RANK_TIERS[number];
  division: typeof DIVISIONS[number];
  label: string;
  nextLabel: string;
  progress: number; // 0..1 toward next division
  isMax: boolean;
}

export function rankDisplay(points: number): RankDisplay {
  const p = Math.max(0, Math.min(MAX_RANK_POINTS, Math.round(points)));
  const tier = RANK_TIERS[Math.floor(p / 5)];
  const division = DIVISIONS[p % 5];
  const isMax = p >= MAX_RANK_POINTS;
  const nextTier = isMax ? tier : RANK_TIERS[Math.floor((p + 1) / 5)];
  const nextDivision = isMax ? division : DIVISIONS[(p + 1) % 5];
  return {
    points: p,
    tier,
    division,
    label: `${tier.name} ${division}`,
    nextLabel: isMax ? 'MAX' : `${nextTier.name} ${nextDivision}`,
    progress: isMax ? 1 : (p % 5) / 5,
    isMax,
  };
}

export interface ExerciseRank {
  exerciseId: string;
  name: string;
  muscle: string;
  best1RM: number;
  points: number;
  display: RankDisplay;
  sessions: number;
}

function exerciseById(id: string): Exercise | undefined {
  return EXERCISES.find(e => e.id === id);
}

export function getExerciseRanks(workouts: Workout[], bodyweight: number): ExerciseRank[] {
  const best: Record<string, { name: string; muscle: string; oneRM: number; sessions: number }> = {};
  for (const w of workouts) {
    for (const e of w.exercises) {
      const key = exerciseKey(e);
      const top = e.sets.reduce((b, s) => Math.max(b, estimate1RM(s.weight, s.reps)), 0);
      if (!best[key]) best[key] = { name: e.name, muscle: e.muscle, oneRM: 0, sessions: 0 };
      best[key].sessions++;
      if (top > best[key].oneRM) best[key].oneRM = top;
    }
  }
  return Object.entries(best)
    .filter(([, v]) => v.oneRM > 0)
    .map(([id, v]) => {
      const ex = exerciseById(id);
      const pts = rankPointsFrom1RM(v.oneRM, bodyweight, exerciseFactor(ex));
      return { exerciseId: id, name: v.name, muscle: v.muscle, best1RM: v.oneRM, points: pts, display: rankDisplay(pts), sessions: v.sessions };
    })
    .sort((a, b) => b.points - a.points || b.best1RM - a.best1RM);
}

export interface ExerciseSession { id: string; date: string; sets: ExerciseSet[]; notes?: string }

/** Tout ce qui a été noté pour un exercice, du plus récent au plus ancien. */
export function exerciseSessions(workouts: Workout[], exercise: Pick<Exercise, 'id' | 'name'>): ExerciseSession[] {
  const target = { exerciseId: exercise.id, name: exercise.name };
  return workouts
    .flatMap(w => w.exercises.filter(e => e.sets.length && sameExercise(e, target)).map((e, i) => ({ id: `${w.id}-${i}`, date: w.date, sets: e.sets, notes: e.notes })))
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Même calcul que la page Rangs. null tant qu’aucun poids n’a été noté. */
export function exerciseRank(sessions: ExerciseSession[], exerciseId: string, bodyweight: number) {
  const best1RM = Math.max(0, ...sessions.flatMap(s => s.sets).map(s => estimate1RM(s.weight, s.reps)));
  return best1RM ? { best1RM, display: rankDisplay(rankPointsFrom1RM(best1RM, bodyweight, exerciseFactor(exerciseById(exerciseId)))) } : null;
}

export function getMuscleRanks(exerciseRanks: ExerciseRank[]): Record<string, { points: number; display: RankDisplay; count: number }> {
  const out: Record<string, { points: number; display: RankDisplay; count: number }> = {};
  for (const er of exerciseRanks) {
    const cur = out[er.muscle] ?? { points: 0, display: rankDisplay(0), count: 0 };
    cur.points += er.points;
    cur.count++;
    out[er.muscle] = cur;
  }
  for (const m of Object.keys(out)) {
    const avg = out[m].points / out[m].count;
    out[m] = { points: avg, display: rankDisplay(avg), count: out[m].count };
  }
  return out;
}

export const PLACEMENTS_REQUIRED = 5;

export function getLiftoffRank(exerciseRanks: ExerciseRank[]): {
  points: number; display: RankDisplay; placements: number; placed: boolean;
} {
  const placements = exerciseRanks.length;
  const placed = placements >= PLACEMENTS_REQUIRED;
  const points = placed ? exerciseRanks.reduce((s, r) => s + r.points, 0) / placements : 0;
  return { points, display: rankDisplay(points), placements, placed };
}

// ─── XP & levels ────────────────────────────────────────────────────────────
export function xpForWorkout(w: Workout): number {
  const sets = workoutSets(w);
  const vol = workoutVolume(w);
  const prs = w.exercises.reduce((n, e) => n + e.sets.filter(s => s.isNewPR).length, 0);
  return Math.round(sets * 8 + vol / 150 + prs * 60 + w.exercises.length * 5);
}

export const LEVELS = [
  { xp: 0,     title: 'Recrue' },
  { xp: 300,   title: 'Amateur' },
  { xp: 800,   title: 'Régulier' },
  { xp: 1600,  title: 'Acharné' },
  { xp: 2800,  title: 'Athlète' },
  { xp: 4500,  title: 'Bête' },
  { xp: 6800,  title: 'Machine' },
  { xp: 9800,  title: 'Titan' },
  { xp: 13500, title: 'Monstre' },
  { xp: 18000, title: 'Légende' },
];

export interface LevelInfo {
  level: number;
  title: string;
  xp: number;
  xpInLevel: number;
  xpForNext: number;
  progress: number;
  isMax: boolean;
}

export function levelForXP(xp: number): LevelInfo {
  const x = Math.max(0, xp);
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i++) if (x >= LEVELS[i].xp) idx = i;
  const isMax = idx === LEVELS.length - 1;
  let nextXp: number;
  if (!isMax) nextXp = LEVELS[idx + 1].xp;
  else nextXp = LEVELS[LEVELS.length - 1].xp + 5000 * Math.floor((x - LEVELS[LEVELS.length - 1].xp) / 5000 + 1);
  const base = LEVELS[idx].xp;
  const level = isMax ? LEVELS.length + Math.floor((x - base) / 5000) : idx + 1;
  const title = isMax && x >= nextXp ? `Légende ${level - LEVELS.length + 1}` : LEVELS[idx].title;
  return {
    level, title, xp: x,
    xpInLevel: x - base,
    xpForNext: nextXp - base,
    progress: Math.max(0, Math.min(1, (x - base) / (nextXp - base))),
    isMax,
  };
}

// ─── Streak ────────────────────────────────────────────────────────────────
export function uniqueWorkoutDates(workouts: Workout[]): string[] {
  return [...new Set(workouts.map(w => w.date))].sort();
}

function daysBetween(a: string, b: string): number {
  const da = new Date(a + 'T12:00:00').getTime();
  const db = new Date(b + 'T12:00:00').getTime();
  return Math.round(Math.abs(db - da) / 86400000);
}

export function computeStreak(workouts: Workout[], today = new Date()): { current: number; longest: number; activeToday: boolean } {
  const dates = uniqueWorkoutDates(workouts);
  if (!dates.length) return { current: 0, longest: 0, activeToday: false };
  const todayStr = toDateKey(today);
  let longest = 1, run = 1;
  for (let i = 1; i < dates.length; i++) {
    const gap = daysBetween(dates[i - 1], dates[i]);
    if (gap <= 3) run += gap; else run = 1;
    if (run > longest) longest = run;
  }
  // current chain: only if last workout is within 3 days
  let current = 0;
  if (daysBetween(dates[dates.length - 1], todayStr) <= 3) {
    current = 1;
    for (let i = dates.length - 1; i > 0; i--) {
      const gap = daysBetween(dates[i - 1], dates[i]);
      if (gap <= 3) current += gap; else break;
    }
  }
  return { current, longest, activeToday: dates[dates.length - 1] === todayStr };
}

export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const MONTHS_SHORT = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'];

/** « 2026-12-25 » → « 25 déc » */
export function shortDate(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]}`;
}

export function formatVolume(kg: number): string {
  return kg >= 1000 ? `${(kg / 1000).toFixed(1).replace('.', ',')} t` : `${Math.round(kg)} kg`;
}

export function formatKg(kg: number): string {
  return `${String(kg).replace('.', ',')} kg`;
}

export function startOfWeek(d = new Date()): Date {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

// ─── Quests ────────────────────────────────────────────────────────────────
export interface QuestDef {
  id: string;
  title: string;
  icon: string;
  xp: number;
  metric: 'sessions' | 'sets' | 'volume' | 'prs' | 'exercises' | 'muscles';
  target: number;
  muscle?: string;
}
export interface Quest extends QuestDef {
  progress: number;
  done: boolean;
  claimed: boolean;
  key: string;
}

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function inRange(w: Workout, from: Date, to: Date): boolean {
  const d = new Date(w.date + 'T12:00:00');
  return d >= from && d < to;
}

export function periodWorkouts(workouts: Workout[], period: 'day' | 'week' | 'month', ref = new Date()): Workout[] {
  if (period === 'day') {
    const k = toDateKey(ref);
    return workouts.filter(w => w.date === k);
  }
  if (period === 'week') {
    const from = startOfWeek(ref);
    const to = new Date(from); to.setDate(to.getDate() + 7);
    return workouts.filter(w => inRange(w, from, to));
  }
  const from = new Date(ref.getFullYear(), ref.getMonth(), 1);
  const to = new Date(ref.getFullYear(), ref.getMonth() + 1, 1);
  return workouts.filter(w => inRange(w, from, to));
}

const MUSCLE_POOL = ['Pectoraux', 'Dos', 'Épaules', 'Biceps', 'Triceps', 'Quadriceps', 'Ischio-jambiers', 'Fessiers', 'Mollets', 'Abdominaux'];

export function dailyQuests(workouts: Workout[], claimed: string[], ref = new Date()): Quest[] {
  const key = toDateKey(ref);
  const h = hashStr('daily:' + key);
  const pool: QuestDef[] = [
    { id: 'd_workout', title: 'Fais 1 séance', icon: 'flame', xp: 40, metric: 'sessions', target: 1 },
    { id: 'd_sets',    title: `Totalise ${12 + (h % 9)} séries`, icon: 'layers', xp: 30, metric: 'sets', target: 12 + (h % 9) },
    { id: 'd_volume',  title: `Soulève ${((4 + (h % 5)) * 1000).toLocaleString('fr-FR')} kg`, icon: 'barbell', xp: 40, metric: 'volume', target: (4 + (h % 5)) * 1000 },
    { id: 'd_muscle',  title: `Entraîne ${MUSCLE_POOL[h % MUSCLE_POOL.length]}`, icon: 'body', xp: 35, metric: 'muscles', target: 1, muscle: MUSCLE_POOL[h % MUSCLE_POOL.length] },
    { id: 'd_pr',      title: 'Bats 1 record', icon: 'trophy', xp: 60, metric: 'prs', target: 1 },
    { id: 'd_ex',      title: `Fais ${3 + (h % 3)} exercices différents`, icon: 'grid', xp: 30, metric: 'exercises', target: 3 + (h % 3) },
  ];
  const picked = [pool[h % pool.length], pool[(h + 2) % pool.length], pool[(h + 4) % pool.length]];
  return picked.map(q => buildQuest(q, periodWorkouts(workouts, 'day', ref), `d:${key}`, claimed));
}

export function weeklyQuests(workouts: Workout[], claimed: string[], ref = new Date()): Quest[] {
  const key = toDateKey(startOfWeek(ref));
  const pool: QuestDef[] = [
    { id: 'w_sessions', title: 'Fais 3 séances cette semaine', icon: 'calendar', xp: 120, metric: 'sessions', target: 3 },
    { id: 'w_volume',   title: 'Soulève 20 000 kg cette semaine', icon: 'barbell', xp: 150, metric: 'volume', target: 20000 },
    { id: 'w_muscles',  title: 'Travaille 4 muscles différents', icon: 'body', xp: 100, metric: 'muscles', target: 4 },
    { id: 'w_prs',      title: 'Bats 3 records', icon: 'trophy', xp: 150, metric: 'prs', target: 3 },
  ];
  return pool.map(q => buildQuest(q, periodWorkouts(workouts, 'week', ref), `w:${key}`, claimed));
}

function buildQuest(q: QuestDef, ws: Workout[], key: string, claimed: string[]): Quest {
  let value = 0;
  switch (q.metric) {
    case 'sessions':  value = ws.length; break;
    case 'sets':      value = ws.reduce((s, w) => s + workoutSets(w), 0); break;
    case 'volume':    value = Math.round(ws.reduce((s, w) => s + workoutVolume(w), 0)); break;
    case 'prs':       value = ws.reduce((n, w) => n + w.exercises.reduce((a, e) => a + e.sets.filter(st => st.isNewPR).length, 0), 0); break;
    case 'exercises': value = new Set(ws.flatMap(w => w.exercises.map(e => e.exerciseId))).size; break;
    case 'muscles':   value = q.muscle ? (ws.some(w => w.exercises.some(e => e.muscle === q.muscle)) ? 1 : 0) : new Set(ws.flatMap(w => w.exercises.map(e => e.muscle))).size; break;
  }
  const progress = Math.min(value, q.target);
  return { ...q, progress, done: progress >= q.target, claimed: claimed.includes(`${q.id}:${key}`), key };
}

export function claimedQuestXP(workouts: Workout[], claimed: string[], ref = new Date()): number {
  // claimed quests are stored as `id:periodKey`; recompute their xp by id
  const xpById: Record<string, number> = {
    d_workout: 40, d_sets: 30, d_volume: 40, d_muscle: 35, d_pr: 60, d_ex: 30,
    w_sessions: 120, w_volume: 150, w_muscles: 100, w_prs: 150,
  };
  return claimed.reduce((s, c) => s + (xpById[c.split(':')[0]] ?? 0), 0);
}

// ─── Badges ────────────────────────────────────────────────────────────────
export interface BadgeDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  color: string;
  xp: number;
  check: (stats: BadgeStats) => boolean;
}
export interface BadgeStats {
  sessions: number;
  prs: number;
  volume: number;
  streakLongest: number;
  muscles: number;
  maxDuration: number;
  earlyBird: boolean;
  nightOwl: boolean;
  level: number;
}

export const BADGES: BadgeDef[] = [
  { id: 'first',    name: 'Premier pas',   desc: 'Terminer ta première séance',      icon: 'footsteps', color: '#C6FF3D', xp: 50,  check: s => s.sessions >= 1 },
  { id: 'ten',      name: 'Dix sur dix',   desc: '10 séances terminées',             icon: 'medal',    color: '#FFC400', xp: 100, check: s => s.sessions >= 10 },
  { id: 'fifty',    name: 'Cinquante',     desc: '50 séances terminées',             icon: 'shield',   color: '#FF2E93', xp: 250, check: s => s.sessions >= 50 },
  { id: 'hundred',  name: 'Centurion',     desc: '100 séances terminées',            icon: 'ribbon',   color: '#7C5CFF', xp: 500, check: s => s.sessions >= 100 },
  { id: 'pr10',     name: 'Chasseur',      desc: '10 records battus',                icon: 'trophy',   color: '#FFC400', xp: 100, check: s => s.prs >= 10 },
  { id: 'pr50',     name: 'Roi des PR',    desc: '50 records battus',                icon: 'trophy',   color: '#FF5C1A', xp: 300, check: s => s.prs >= 50 },
  { id: 'streak7',  name: 'Semaine de feu',desc: 'Série de 7 jours',                 icon: 'flame',    color: '#FF5C1A', xp: 100, check: s => s.streakLongest >= 7 },
  { id: 'streak30', name: 'Inarrêtable',   desc: 'Série de 30 jours',                icon: 'flame',    color: '#FF2E93', xp: 400, check: s => s.streakLongest >= 30 },
  { id: 'vol100',   name: 'Cent tonnes',   desc: '100 000 kg soulevés au total',     icon: 'barbell',  color: '#22E5FF', xp: 200, check: s => s.volume >= 100000 },
  { id: 'vol500',   name: 'Demi-millier',  desc: '500 000 kg soulevés au total',     icon: 'barbell',  color: '#4DD0E1', xp: 500, check: s => s.volume >= 500000 },
  { id: 'poly',     name: 'Polyvalent',    desc: '8 muscles différents travaillés',  icon: 'body',     color: '#00E676', xp: 100, check: s => s.muscles >= 8 },
  { id: 'marathon', name: 'Marathonien',   desc: 'Une séance de plus de 90 minutes', icon: 'time',     color: '#A98BFF', xp: 80,  check: s => s.maxDuration >= 90 },
  { id: 'early',    name: 'Lève-tôt',      desc: 'Une séance avant 7 h',             icon: 'sunny',    color: '#FFC400', xp: 60,  check: s => s.earlyBird },
  { id: 'night',    name: 'Oiseau de nuit',desc: 'Une séance après 21 h',            icon: 'moon',     color: '#7C5CFF', xp: 60,  check: s => s.nightOwl },
  { id: 'lvl5',     name: 'Athlète',       desc: 'Atteindre le niveau 5',            icon: 'flash',    color: '#C6FF3D', xp: 0,   check: s => s.level >= 5 },
  { id: 'lvl10',    name: 'Légende',       desc: 'Atteindre le niveau 10',           icon: 'star',     color: '#C6FF3D', xp: 0,   check: s => s.level >= 10 },
];

export function getBadgeStats(workouts: Workout[], level: number): BadgeStats {
  const prs = workouts.reduce((n, w) => n + w.exercises.reduce((a, e) => a + e.sets.filter(s => s.isNewPR).length, 0), 0);
  const muscles = new Set(workouts.flatMap(w => w.exercises.map(e => e.muscle)));
  let earlyBird = false, nightOwl = false, maxDuration = 0;
  for (const w of workouts) {
    maxDuration = Math.max(maxDuration, w.duration);
    const d = new Date(w.date + 'T12:00:00');
    if (d.getHours() < 7) earlyBird = true;
    if (d.getHours() > 21) nightOwl = true;
  }
  return {
    sessions: workouts.length,
    prs,
    volume: Math.round(totalVolume(workouts)),
    streakLongest: computeStreak(workouts).longest,
    muscles: muscles.size,
    maxDuration,
    earlyBird,
    nightOwl,
    level,
  };
}

export function earnedBadges(stats: BadgeStats): BadgeDef[] {
  return BADGES.filter(b => b.check(stats));
}

// ─── Seasons ───────────────────────────────────────────────────────────────
export function currentSeason(ref = new Date()): { name: string; number: number; endsAt: Date; daysLeft: number } {
  const q = Math.floor(ref.getMonth() / 3);
  const endsAt = new Date(ref.getFullYear(), (q + 1) * 3, 1);
  const daysLeft = Math.max(0, Math.ceil((endsAt.getTime() - ref.getTime()) / 86400000));
  return { name: `Saison ${q + 1} · ${ref.getFullYear()}`, number: q + 1, endsAt, daysLeft };
}

// ─── PRs ──────────────────────────────────────────────────────────────────
export function personalRecords(workouts: Workout[]): Array<{ exerciseId: string; name: string; muscle: string; oneRM: number; weight: number; reps: number; date: string }> {
  const best: Record<string, { name: string; muscle: string; oneRM: number; weight: number; reps: number; date: string }> = {};
  for (const w of [...workouts].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const e of w.exercises) {
      const key = exerciseKey(e);
      for (const s of e.sets) {
        const v = estimate1RM(s.weight, s.reps);
        if (v > 0 && (!best[key] || v > best[key].oneRM)) {
          best[key] = { name: e.name, muscle: e.muscle, oneRM: v, weight: s.weight, reps: s.reps, date: w.date };
        }
      }
    }
  }
  return Object.entries(best).map(([exerciseId, v]) => ({ exerciseId, ...v })).sort((a, b) => b.oneRM - a.oneRM);
}

// ─── Aggregate stats ─────────────────────────────────────────────────────
export function muscleVolume(workouts: Workout[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const w of workouts) for (const e of w.exercises) {
    const v = e.sets.reduce((s, st) => s + st.weight * st.reps, 0);
    out[e.muscle] = (out[e.muscle] ?? 0) + v;
  }
  return out;
}

export function weekActivity(workouts: Workout[], ref = new Date()): Array<{ key: string; label: string; done: boolean; isToday: boolean }> {
  const labels = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const mon = startOfWeek(ref);
  const done = new Set(workouts.map(w => w.date));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon); d.setDate(mon.getDate() + i);
    const key = toDateKey(d);
    return { key, label: labels[i], done: done.has(key), isToday: key === toDateKey(ref) };
  });
}

export const MUSCLES_ORDER = MUSCLE_ORDER;

// ─── Player state (single source of truth for the UI) ─────────────────────
export interface PlayerState {
  exerciseRanks: ExerciseRank[];
  muscleRanks: Record<string, { points: number; display: RankDisplay; count: number }>;
  liftoff: ReturnType<typeof getLiftoffRank>;
  level: LevelInfo;
  totalXP: number;
  streak: ReturnType<typeof computeStreak>;
  badges: BadgeDef[];
  stats: BadgeStats;
  prs: ReturnType<typeof personalRecords>;
}

export function computePlayer(workouts: Workout[], profile: { bodyWeight?: number; claimedQuests?: string[] }): PlayerState {
  const bw = profile.bodyWeight ?? 75;
  const claimed = profile.claimedQuests ?? [];
  const exerciseRanks = getExerciseRanks(workouts, bw);
  const muscleRanks = getMuscleRanks(exerciseRanks);
  const liftoff = getLiftoffRank(exerciseRanks);
  const baseXP = workouts.reduce((s, w) => s + xpForWorkout(w), 0);
  const questXP = claimedQuestXP(workouts, claimed);
  // two passes so level badges see the level they unlock at
  const badges0 = earnedBadges(getBadgeStats(workouts, 0));
  const level0 = levelForXP(baseXP + questXP + badges0.reduce((s, b) => s + b.xp, 0));
  const stats = getBadgeStats(workouts, level0.level);
  const badges = earnedBadges(stats);
  const totalXP = baseXP + questXP + badges.reduce((s, b) => s + b.xp, 0);
  return {
    exerciseRanks, muscleRanks, liftoff,
    level: levelForXP(totalXP),
    totalXP,
    streak: computeStreak(workouts),
    badges, stats,
    prs: personalRecords(workouts),
  };
}

export function lastWorkoutForExercise(workouts: Workout[], exerciseId: string): WorkoutExercise | null {
  const sorted = [...workouts].sort((a, b) => b.date.localeCompare(a.date));
  for (const w of sorted) {
    const e = w.exercises.find(x => exerciseKey(x) === exerciseId);
    if (e && e.sets.length) return e;
  }
  return null;
}
