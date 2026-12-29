import type { Workout, WorkoutExercise, ExerciseSet } from './mockData';

// Import depuis l'app Android FitNotes (export CSV).
// Format : Date,Exercise,Category,Weight,Weight Unit,Reps,Distance,Distance Unit,Time,Comment

const CATEGORY_MAP: Record<string, string> = {
  // anglais (catégories par défaut FitNotes)
  chest: 'Pectoraux', back: 'Dos', shoulders: 'Épaules', biceps: 'Biceps', triceps: 'Triceps',
  legs: 'Quadriceps', quadriceps: 'Quadriceps', hamstrings: 'Ischio-jambiers',
  calves: 'Mollets', abs: 'Abdominaux', core: 'Abdominaux', glutes: 'Fessiers',
  forearms: 'Avant-bras', neck: 'Cou', 'full body': 'Corps entier', cardio: 'Cardio',
  // français
  pectoraux: 'Pectoraux', dos: 'Dos', épaules: 'Épaules', epaules: 'Épaules',
  jambes: 'Quadriceps', mollets: 'Mollets', abdominaux: 'Abdominaux', fessiers: 'Fessiers',
  'ischio-jambiers': 'Ischio-jambiers', 'avant-bras': 'Avant-bras',
};

const fitnotesId = (name: string) => `fitnotes_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;

// Seulement les noms sans ambiguïté. Les autres restent des exercices à part.
const FITNOTES_NAMES: Record<string, string> = {
  'Flat Barbell Bench Press': 'bench-press', 'Flat Dumbbell Bench Press': 'dumbbell-press', 'Seated Machine Fly': 'pec-deck',
  'Smith Machine Incliné': 'smith-machine-incline-bench-press', 'Dips': 'dips', 'Parallel Bar Triceps Dip': 'tricep-dips',
  'Développé Militaire': 'ohp', 'Lateral Dumbbell Raise': 'lateral-raise', 'Triceps Corde Bas': 'tricep-pushdown',
  'Barbell Row': 'row', 'Dumbbell Row': 'dumbbell-row', 'Tirage Horizontal Triangle': 'seated-row', 'Shrug Smith Machine': 'smith-machine-standing-shrugs',
  'Vertical Pull-down Prise Neutre': 'neutral-grip-lat-pulldown', 'Unilateral Lat Pull-down': 'single-arm-lat-pulldown', 'Traction Supination Biceps': 'chin-ups',
  'Dumbbell Hammer Curl': 'hammer-curl', 'Hammer Curl Cordes': 'cable-rope-hammer-curl', 'Seated Incline Dumbbell Curl': 'incline-curl',
  'Barbell Squat': 'squat', 'Leg Press': 'leg-press', 'Hack Squat': 'hack-squat', 'Leg Extension Machine': 'leg-extension', 'Sissy Squats': 'sissy-squat',
  'Fentes Bulgares Smith': 'smith-machine-bulgarian-split-squat', 'Lying Leg Curl Machine': 'leg-curl', 'Seated Leg Curl Machine': 'seated-leg-curl',
  'Romanian Deadlift': 'romanian-dl', 'Stiff-Legged Deadlift': 'barbell-stiff-leg-deadlifts', 'Hip Adduction': 'machine-hip-adduction', 'Hip Abduction': 'hip-abduction',
  'Calf Press': 'calf-press', 'Seated Calf Raise Machine': 'seated-calf', 'Standing Calf Raise Machine': 'calf-raise', 'Cable Crunch': 'cable-crunch',
};
export const FITNOTES_LINKS = new Map(Object.entries(FITNOTES_NAMES).map(([name, id]) => [fitnotesId(name), id]));

// CSV avec champs entre guillemets.
function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; } else inQuotes = false;
      } else cur += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

function normalizeDate(raw: string): string | null {
  const s = raw.trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})/); // JJ/MM/AAAA
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

export function parseFitNotesCSV(text: string): Workout[] {
  const lines = text.split(/\r?\n/).filter(l => l.trim().length);
  if (lines.length < 2) return [];
  const header = parseCsvLine(lines[0]).map(h => h.trim().toLowerCase());
  const exact = (name: string) => header.findIndex(h => h === name);
  const prefix = (p: string) => header.findIndex(h => h.startsWith(p));

  const dateIdx = exact('date');
  const exIdx = exact('exercise');
  const catIdx = exact('category');
  const wIdx = prefix('weight');
  const unitIdx = prefix('weight unit');
  const rIdx = exact('reps');
  const comIdx = exact('comment');
  if (dateIdx < 0 || exIdx < 0 || rIdx < 0) return [];

  const byDate: Record<string, Record<string, { muscle: string; sets: ExerciseSet[]; notes: string[] }>> = {};

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const date = normalizeDate(cols[dateIdx] ?? '');
    const name = (cols[exIdx] ?? '').trim();
    const reps = parseInt((cols[rIdx] ?? '').trim(), 10) || 0;
    if (!date || !name || reps < 1) continue;

    let weight = wIdx >= 0 ? parseFloat((cols[wIdx] ?? '').replace(',', '.')) || 0 : 0;
    const unit = (unitIdx >= 0 ? cols[unitIdx] : '').toLowerCase();
    if (unit.includes('lb')) weight = Math.round(weight * 0.45359237 * 10) / 10;

    const cat = (catIdx >= 0 ? cols[catIdx] : '').trim();
    const muscle = CATEGORY_MAP[cat.toLowerCase()] ?? (cat || 'Autres');
    const comment = comIdx >= 0 ? (cols[comIdx] ?? '').trim() : '';

    const day = (byDate[date] ??= {});
    const ex = (day[name] ??= { muscle, sets: [], notes: [] });
    ex.sets.push({ weight, reps });
    if (comment) ex.notes.push(comment);
  }

  return Object.entries(byDate)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, exMap], idx) => {
      const exercises: WorkoutExercise[] = Object.entries(exMap).map(([name, v]) => ({
        exerciseId: fitnotesId(name),
        name,
        muscle: v.muscle,
        sets: v.sets,
        notes: v.notes.length ? v.notes.join(' · ') : undefined,
      }));
      const totalSets = exercises.reduce((s, e) => s + e.sets.length, 0);
      return {
        id: `fn_${date}_${idx}`,
        name: exercises.map(e => e.name).slice(0, 2).join(' + ') || 'Séance importée',
        date,
        duration: Math.max(1, totalSets * 3),
        exercises,
      };
    });
}
