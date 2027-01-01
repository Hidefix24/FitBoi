import type { Exercise, Workout, WorkoutExercise, ExerciseSet } from './mockData';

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

function parseFitNotesCSV(text: string): Workout[] {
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

// Import depuis Liftoff (export CSV en français). Poids toujours en livres, distance telle que saisie (km).
// Date,Durée,Nom de la séance,Nom de l'exercice,Ordre des séries,Poids,Réps,Distance,Secondes,RPE,Notes

// Nom Liftoff → exercice de la bibliothèque. Les noms identiques se retrouvent seuls.
const LIFTOFF_NAMES: Record<string, string> = {
  'Développé couché avec haltères': 'dumbbell-press', 'Développé décliné pectoraux iso-latéral': 'decline-machine-chest-press', 'Écartés bas-haut à la poulie': 'cable-low-to-high-fly',
  'Développé épaules assis avec haltères': 'dumbbell-seated-overhead-press', 'Élévations latérales haltères': 'lateral-raise', 'Élévations latérales assis avec haltères': 'dumbbell-seated-lateral-raises',
  'Élévations frontales haltères': 'front-raise', 'Écartés inversés avec haltères': 'rear-delt-fly',
  'Tirage assis unilatéral à la poulie': 'cable-seated-single-arm-row', 'Pull-over poulie bras tendus': 'straight-pulldown', 'Rowing T-bar': 'machine-plate-loaded-t-bar-row',
  'Tirage vertical prise neutre': 'neutral-grip-lat-pulldown', 'Tractions prise neutre': 'neutral-grip-pull-up',
  'Curl incliné avec haltères': 'incline-curl', 'Curl marteau assis': 'hammer-curl',
  'Extension triceps à la corde': 'tricep-pushdown', 'Extension triceps à la poulie haute': 'cable-bar-pushdown', 'Extension triceps couché à la barre EZ': 'ez-bar-skullcrusher',
  'Extension des jambes': 'leg-extension', 'Leg curl allongé': 'leg-curl',
  'Mollets à la machine': 'calf-raise', 'Élévation des mollets assis': 'seated-calf', 'Donkey calf raise': 'bodyweight-donkey-calf-raise',
  'Crunch à la poulie': 'cable-crunch', 'Relevé de jambes suspendu': 'leg-raise',
  'Tapis de course': 'treadmill-run', 'Vélo indoor': 'indoor-cycling-spin-bike', 'Machine à escaliers': 'stair-climber',
};
// Sans équivalent sûr : ils restent à part, rangés dans le bon muscle.
const LIFTOFF_MUSCLES: Record<string, string> = {
  'Goblet Smith': 'Quadriceps', 'Soulevé de terre roumain smith': 'Ischio-jambiers', 'poulie haut pec Unilateral': 'Pectoraux',
  'Câble archer': 'Épaules', 'Tirage poulie épaules': 'Épaules', 'Oiseau à la poulie un bras': 'Épaules', 'Tirage corde poulie': 'Dos',
  'Curl à la barre EZ': 'Biceps', 'Curl biceps unilatéral à la poulie': 'Biceps', 'Sit-up décliné': 'Abdominaux',
};
const plain = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_');

function parseLiftoffCSV(text: string, library: Exercise[]): Workout[] {
  const [head, ...lines] = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  const header = parseCsvLine(head).map(h => h.trim());
  const byId = new Map(library.map(e => [e.id, e]));
  const byName = new Map(library.map(e => [plain(e.name), e]));
  const sessions = new Map<string, Workout>();

  for (const line of lines) {
    const cols = parseCsvLine(line);
    const get = (column: string) => (cols[header.indexOf(column)] ?? '').trim();
    const num = (column: string) => parseFloat(get(column).replace(',', '.')) || 0;
    const start = get('Date'), date = normalizeDate(start), name = get("Nom de l'exercice");
    const reps = Math.round(num('Réps')), secs = Math.round(num('Secondes'));
    if (!date || !name || (reps < 1 && secs < 1)) continue;

    let session = sessions.get(start);
    if (!session) {
      const [h = 0, m = 0, s = 0] = (get('Durée').match(/\d+/g) ?? []).map(Number);
      session = { id: `liftoff_${start}`, date, name: get('Nom de la séance'), duration: Math.max(1, Math.round(h * 60 + m + s / 60)), exercises: [] };
      sessions.set(start, session);
    }
    const known = byId.get(LIFTOFF_NAMES[name] ?? '') ?? byName.get(plain(name));
    const exerciseId = known?.id ?? `liftoff_${plain(name)}`;
    let exercise = session.exercises.find(e => e.exerciseId === exerciseId);
    if (!exercise) {
      exercise = { exerciseId, name: known?.name ?? name, muscle: known?.muscle ?? LIFTOFF_MUSCLES[name] ?? (reps < 1 ? 'Cardio' : 'Autres'), sets: [] };
      session.exercises.push(exercise);
    }
    exercise.sets.push(reps < 1
      ? { weight: 0, reps: 0, secs, km: num('Distance') || undefined }
      : { weight: Math.round(num('Poids') * 0.45359237 * 10) / 10, reps });
    const note = get('Notes');
    if (note) exercise.notes = exercise.notes ? `${exercise.notes} · ${note}` : note;
  }
  return [...sessions.values()].sort((a, b) => b.id.localeCompare(a.id));
}

/** Reconnaît seul un export Liftoff ou FitNotes. Vide si le fichier n’est ni l’un ni l’autre. */
export function parseWorkoutsCSV(text: string, library: Exercise[]): Workout[] {
  return text.split('\n', 1)[0].includes("Nom de l'exercice") ? parseLiftoffCSV(text, library) : parseFitNotesCSV(text);
}
