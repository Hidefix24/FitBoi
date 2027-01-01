// Lire, écrire et conseiller une série. Sans import d'écran : testé par scripts/sets.test.ts.
import type { ExerciseSet, Workout, WorkoutExercise } from './mockData';

// Classés « Cardio », mais ils se comptent : notés en répétitions.
const COUNTED = ['burpee', 'suspension-burpee', 'jumping-jack', 'squat-thrusts'];

/** Se note en temps et distance. `id` dans la bibliothèque, `exerciseId` dans une séance. */
export const isCardio = (e: { muscle: string } & ({ id: string } | { exerciseId: string })) =>
  e.muscle === 'Cardio' && !COUNTED.includes('id' in e ? e.id : e.exerciseId);

export const comma = (n: number) => String(n).replace('.', ',');
export const toNumber = (text: string) => parseFloat(text.replace(',', '.')) || 0;

/** 95 → 1:35, 3900 → 1:05:00 */
export function clock(secs: number): string {
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = String(secs % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

export function setText(s: ExerciseSet): string {
  if (s.secs != null) return clock(s.secs) + (s.km ? ` · ${comma(s.km)} km` : '');
  return s.weight > 0 ? `${comma(s.weight)} kg × ${s.reps}` : `${s.reps} rép.`;
}

/** Ce qui est tapé dans les cases. Le cardio utilise min, sec et km ; le reste kg et reps. */
export interface SetDraft { kg: string; reps: string; min: string; sec: string; km: string }
export const EMPTY_DRAFT: SetDraft = { kg: '', reps: '', min: '', sec: '', km: '' };

export const draftOf = (s: ExerciseSet): SetDraft => s.secs != null
  ? { ...EMPTY_DRAFT, min: String(Math.floor(s.secs / 60)), sec: String(s.secs % 60).padStart(2, '0'), km: s.km ? comma(s.km) : '' }
  : { ...EMPTY_DRAFT, kg: comma(s.weight), reps: String(s.reps) };

/** null s'il manque les répétitions, ou le temps en cardio. Poids et réps à 0 en cardio : ni volume ni record. */
export function readDraft(d: SetDraft, cardio: boolean): Pick<ExerciseSet, 'weight' | 'reps' | 'secs' | 'km'> | null {
  if (cardio) {
    const secs = Math.round(toNumber(d.min) * 60 + toNumber(d.sec));
    return secs > 0 ? { weight: 0, reps: 0, secs, km: Math.max(0, toNumber(d.km)) || undefined } : null;
  }
  const reps = parseInt(d.reps, 10);
  return reps > 0 ? { weight: Math.max(0, toNumber(d.kg)), reps } : null;
}

/** Muscles ayant au moins une série, du plus travaillé au moins travaillé. */
export function workedMuscles(exercises: Pick<WorkoutExercise, 'muscle' | 'sets'>[]): string[] {
  const sets = new Map<string, number>();
  for (const e of exercises) if (e.sets.length) sets.set(e.muscle, (sets.get(e.muscle) ?? 0) + e.sets.length);
  return [...sets].sort((a, b) => b[1] - a[1]).map(([muscle]) => muscle);
}

/** Nom de séance tiré des muscles travaillés : « Dos + Abdos ». */
export const autoName = (exercises: Pick<WorkoutExercise, 'muscle' | 'sets'>[]) =>
  workedMuscles(exercises).slice(0, 3).map(m => m === 'Abdominaux' ? 'Abdos' : m).join(' + ') || 'Séance libre';

// Fourchette de répétitions selon l'objectif du profil.
const REPS: Record<string, [number, number]> = { force: [3, 6], muscle: [6, 12], perte: [8, 15], forme: [8, 15] };

export interface Advice { weight: number; reps: number; why: string }

/** La série à viser, d'après la séance en cours puis la dernière séance. null sans série notée : rien n'est inventé. */
export function adviseSet(current: ExerciseSet[], last: ExerciseSet[], goal = 'muscle'): Advice | null {
  const [low, high] = REPS[goal] ?? REPS.muscle;
  const work = (sets: ExerciseSet[]) => sets.filter(s => s.reps > 0 && ['normal', 'failure'].includes(s.type ?? 'normal'));
  const before = work(current).at(-1);
  const ref = before ?? work(last).reduce<ExerciseSet | undefined>((best, s) =>
    !best || s.weight > best.weight || (s.weight === best.weight && s.reps > best.reps) ? s : best, undefined);
  if (!ref) return null;

  const spent = ref.type === 'failure' || ref.rir === 0;
  const easy = !spent && (ref.rir ?? 0) >= 3;
  const why = `${before ? 'Série d’avant' : 'Dernière fois'} : ${setText(ref)}${spent ? ', à fond' : easy ? ', facile' : ''}`;
  const step = ref.weight <= 10 ? 1 : 2.5;
  // Plus lourd : autant de répétitions que le même effort en permet.
  const heavier = () => {
    const weight = ref.weight + step;
    const reps = Math.floor(30 * (ref.weight * (1 + ref.reps / 30) / weight - 1));
    return { weight, reps: Math.min(high, Math.max(low, reps)), why };
  };

  if (before) {
    if (spent) return ref.weight > step && ref.reps <= low
      ? { weight: ref.weight - step, reps: ref.reps, why }
      : { weight: ref.weight, reps: Math.max(1, ref.reps - 1), why };
    if (easy) return ref.weight > 0 ? heavier() : { weight: 0, reps: ref.reps + 2, why };
    return { weight: ref.weight, reps: ref.reps, why };
  }
  if (ref.weight > 0 && (ref.reps >= high || (easy && ref.reps >= low))) return heavier();
  return { weight: ref.weight, reps: ref.reps + 1, why };
}

const DAY = 86400000;

/** Ce que le gorille conseille pour la prochaine séance, d'après les vraies séances. `today` : AAAA-MM-JJ. */
export function coachTips(workouts: Workout[], today: string, goal?: string): string[] {
  const age = (date: string) => Math.round((Date.parse(today) - Date.parse(date)) / DAY);
  const recent = workouts.filter(w => age(w.date) >= 0 && age(w.date) <= 45).sort((a, b) => b.date.localeCompare(a.date));
  const tips: string[] = [];

  // Muscle travaillé ces dernières semaines, puis laissé de côté.
  const seen = new Map<string, number>();
  for (const w of recent) for (const e of w.exercises)
    if (e.sets.length && !['Cardio', 'Corps entier'].includes(e.muscle) && !seen.has(e.muscle)) seen.set(e.muscle, age(w.date));
  const [muscle, days = 0] = [...seen].sort((a, b) => b[1] - a[1])[0] ?? [];
  if (days >= 8) tips.push(`${muscle} : rien depuis ${days} jours. On s’en occupe à la prochaine séance ?`);

  // La charge à viser, un exercice par séance récente.
  const told = new Set<string>();
  for (const w of recent) {
    if (told.size === 3) break;
    for (const e of w.exercises) {
      if (told.has(e.name)) continue;
      const aim = adviseSet([], e.sets, goal);
      if (!aim || aim.weight <= 0) continue;
      told.add(e.name);
      tips.push(`${e.name} : vise ${comma(aim.weight)} kg × ${aim.reps}. ${aim.why}.`);
      break;
    }
  }
  return tips;
}
