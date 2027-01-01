import exerciseCatalog from './exerciseCatalog.json';

// ─── Types ────────────────────────────────────────────────────────────────────
export type SetType = 'normal' | 'warmup' | 'drop' | 'failure';

export interface ExerciseSet {
  weight: number;
  reps: number;
  completed?: boolean;
  isNewPR?: boolean;
  rir?: number;              // reps in reserve (0-5)
  type?: SetType;
  secs?: number;             // cardio : durée, avec poids et réps à 0
  km?: number;
}

export interface WorkoutExercise {
  exerciseId: string;
  name: string;
  muscle: string;
  sets: ExerciseSet[];
  notes?: string;
  restSecs?: number;
}

export interface Workout {
  id: string;
  date: string;              // YYYY-MM-DD
  name: string;
  duration: number;          // minutes
  exercises: WorkoutExercise[];
  xp?: number;               // xp snapshot at completion
  feeling?: 1 | 2 | 3 | 4 | 5;
}

export interface Exercise {
  movement?: string;
  id: string;
  name: string;
  muscle: string;
  category: string;
  equipment: string;
  photo?: string;            // nom du fichier, voir constants/photo.ts
  description?: string;
  compound?: boolean;        // big lift → counts more for ranks
}

export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
  date: string;
  estimated1RM: number;
  muscle: string;
}

export interface ProgramExercise {
  exerciseId: string;
  name: string;
  sets: number;
  reps: string;
  muscle: string;
}

export interface Program {
  id: string;
  name: string;
  description: string;
  days: { name: string; exercises: ProgramExercise[] }[];
}

export interface BodyMetric {
  id: string;
  date: string;              // YYYY-MM-DD
  weight?: number;           // kg
  bodyFat?: number;          // %
  chest?: number;            // cm
  waist?: number;
  arms?: number;
  thighs?: number;
}

// ─── Muscles ─────────────────────────────────────────────────────────────────
// Une couleur par geste, une nuance par muscle : les graphiques restent lisibles.
export const MUSCLE_FAMILIES: { name: string; colors: Record<string, string> }[] = [
  { name: 'Pousser', colors: { Pectoraux: '#FF6B4A', Épaules: '#FF9068', Triceps: '#FFB396' } },
  { name: 'Tirer', colors: { Dos: '#3D8BFF', Biceps: '#6FA9FF', 'Avant-bras': '#A3C8FF' } },
  { name: 'Jambes', colors: { Quadriceps: '#2FCB7E', Fessiers: '#5BD998', 'Ischio-jambiers': '#87E6B4', Mollets: '#B2F1CF' } },
  { name: 'Abdos et cardio', colors: { Abdominaux: '#9D6BFF', Cardio: '#B892FF', 'Corps entier': '#D2BAFF' } },
];
export const MUSCLE_COLORS: Record<string, string> = Object.assign({}, ...MUSCLE_FAMILIES.map(family => family.colors));

export const EQUIPMENTS = [
  'Barre', 'Haltères', 'Poulie', 'Machine', 'Barre guidée', 'Kettlebell', 'Sans matériel', 'Barre fixe', 'Barre parallèles',
  'Élastique', 'Sangles', 'Banc', 'Disque', 'Ballon', 'Corde', 'Sac à dos', 'Appareil de cardio',
];

export const MUSCLE_ORDER = [
  'Pectoraux', 'Dos', 'Épaules', 'Biceps', 'Triceps',
  'Quadriceps', 'Ischio-jambiers', 'Fessiers', 'Mollets', 'Abdominaux', 'Avant-bras',
];

// ─── Exercise library ────────────────────────────────────────────────────────
export const EXERCISES: Exercise[] = [
  // Pectoraux
  { id: 'bench-press',        name: 'Développé couché',         muscle: 'Pectoraux', category: 'Force',          equipment: 'Barre',    compound: true },
  { id: 'incline-press',      name: 'Développé incliné',        muscle: 'Pectoraux', category: 'Force',          equipment: 'Barre',    compound: true },
  { id: 'dumbbell-press',     name: 'Développé haltères',       muscle: 'Pectoraux', category: 'Force',          equipment: 'Haltères', compound: true },
  { id: 'dumbbell-fly',       name: 'Écarté haltères',          muscle: 'Pectoraux', category: 'Isolation',      equipment: 'Haltères' },
  { id: 'cable-fly',          name: 'Écarté poulie',            muscle: 'Pectoraux', category: 'Isolation',      equipment: 'Poulie' },
  { id: 'dips',               name: 'Dips',                     muscle: 'Pectoraux', category: 'Poids du corps', equipment: 'Barre parallèles', compound: true },
  { id: 'push-up',            name: 'Pompes',                   muscle: 'Pectoraux', category: 'Poids du corps', equipment: 'Sans matériel' },
  { id: 'pec-deck',           name: 'Pec deck',                 muscle: 'Pectoraux', category: 'Isolation',      equipment: 'Machine' },
  // Dos
  { id: 'deadlift',           name: 'Soulevé de terre',         muscle: 'Dos',       category: 'Force',          equipment: 'Barre',    compound: true },
  { id: 'pull-up',            name: 'Tractions',                muscle: 'Dos',       category: 'Poids du corps', equipment: 'Barre fixe', compound: true },
  { id: 'row',                name: 'Rowing barre',             muscle: 'Dos',       category: 'Force',          equipment: 'Barre',    compound: true },
  { id: 'lat-pulldown',       name: 'Tirage vertical',          muscle: 'Dos',       category: 'Force',          equipment: 'Poulie',   compound: true },
  { id: 'seated-row',         name: 'Rowing assis',             muscle: 'Dos',       category: 'Force',          equipment: 'Poulie',   compound: true },
  { id: 'dumbbell-row',       name: 'Rowing haltère',           muscle: 'Dos',       category: 'Force',          equipment: 'Haltères', compound: true },
  { id: 'face-pull',          name: 'Face pull',                muscle: 'Dos',       category: 'Isolation',      equipment: 'Poulie' },
  { id: 'straight-pulldown',  name: 'Pull-over poulie',         muscle: 'Dos',       category: 'Isolation',      equipment: 'Poulie' },
  { id: 'hyperextension',     name: 'Extensions lombaires',     muscle: 'Dos',       category: 'Poids du corps', equipment: 'Banc' },
  // Épaules
  { id: 'ohp',               name: 'Développé militaire',      muscle: 'Épaules',   category: 'Force',          equipment: 'Barre',    compound: true },
  { id: 'lateral-raise',     name: 'Élévations latérales',     muscle: 'Épaules',   category: 'Isolation',      equipment: 'Haltères' },
  { id: 'front-raise',       name: 'Élévations frontales',     muscle: 'Épaules',   category: 'Isolation',      equipment: 'Haltères' },
  { id: 'rear-delt-fly',     name: 'Oiseau haltères',          muscle: 'Épaules',   category: 'Isolation',      equipment: 'Haltères' },
  { id: 'lateral-cable',     name: 'Élévations latérales poulie', muscle: 'Épaules', category: 'Isolation',     equipment: 'Poulie' },
  { id: 'arnold-press',      name: 'Développé Arnold',         muscle: 'Épaules',   category: 'Force',          equipment: 'Haltères', compound: true },
  // Biceps
  { id: 'bicep-curl',        name: 'Curl biceps',              muscle: 'Biceps',    category: 'Isolation',      equipment: 'Haltères' },
  { id: 'hammer-curl',       name: 'Curl marteau',             muscle: 'Biceps',    category: 'Isolation',      equipment: 'Haltères' },
  { id: 'barbell-curl',      name: 'Curl barre',               muscle: 'Biceps',    category: 'Isolation',      equipment: 'Barre' },
  { id: 'preacher-curl',     name: 'Curl au pupitre',          muscle: 'Biceps',    category: 'Isolation',      equipment: 'Machine' },
  { id: 'incline-curl',      name: 'Curl incliné',             muscle: 'Biceps',    category: 'Isolation',      equipment: 'Haltères' },
  // Triceps
  { id: 'tricep-pushdown',   name: 'Extension triceps poulie', muscle: 'Triceps',   category: 'Isolation',      equipment: 'Poulie' },
  { id: 'skull-crusher',     name: 'Barre au front',           muscle: 'Triceps',   category: 'Isolation',      equipment: 'Barre' },
  { id: 'overhead-extension',name: 'Extension overhead',       muscle: 'Triceps',   category: 'Isolation',      equipment: 'Haltères' },
  { id: 'close-grip-bench',  name: 'Développé couché serré',   muscle: 'Triceps',   category: 'Force',          equipment: 'Barre',    compound: true },
  { id: 'tricep-dips',       name: 'Dips triceps',             muscle: 'Triceps',   category: 'Poids du corps', equipment: 'Barre parallèles', compound: true },
  // Quadriceps
  { id: 'squat',            name: 'Squat',                     muscle: 'Quadriceps', category: 'Force',         equipment: 'Barre',    compound: true },
  { id: 'front-squat',      name: 'Squat avant',               muscle: 'Quadriceps', category: 'Force',         equipment: 'Barre',    compound: true },
  { id: 'leg-press',        name: 'Presse à cuisses',          muscle: 'Quadriceps', category: 'Force',         equipment: 'Machine',  compound: true },
  { id: 'leg-extension',    name: 'Leg extension',             muscle: 'Quadriceps', category: 'Isolation',     equipment: 'Machine' },
  { id: 'lunge',            name: 'Fentes',                    muscle: 'Quadriceps', category: 'Force',         equipment: 'Haltères', compound: true },
  { id: 'hack-squat',       name: 'Hack squat',                muscle: 'Quadriceps', category: 'Force',         equipment: 'Machine',  compound: true },
  // Ischio-jambiers
  { id: 'leg-curl',         name: 'Leg curl couché',           muscle: 'Ischio-jambiers', category: 'Isolation', equipment: 'Machine' },
  { id: 'romanian-dl',      name: 'Soulevé roumain',           muscle: 'Ischio-jambiers', category: 'Force',     equipment: 'Barre',    compound: true },
  { id: 'seated-leg-curl',  name: 'Leg curl assis',            muscle: 'Ischio-jambiers', category: 'Isolation', equipment: 'Machine' },
  { id: 'good-morning',     name: 'Good morning',              muscle: 'Ischio-jambiers', category: 'Force',     equipment: 'Barre',    compound: true },
  // Fessiers
  { id: 'hip-thrust',       name: 'Hip thrust',                muscle: 'Fessiers',   category: 'Force',         equipment: 'Barre',    compound: true },
  { id: 'glute-bridge',     name: 'Pont fessier',              muscle: 'Fessiers',   category: 'Poids du corps', equipment: 'Sans matériel' },
  { id: 'cable-kickback',   name: 'Kickback poulie',           muscle: 'Fessiers',   category: 'Isolation',     equipment: 'Poulie' },
  { id: 'hip-abduction',    name: 'Abduction hanche',          muscle: 'Fessiers',   category: 'Isolation',     equipment: 'Machine' },
  // Mollets
  { id: 'calf-raise',       name: 'Élévation mollets',         muscle: 'Mollets',    category: 'Isolation',     equipment: 'Machine' },
  { id: 'seated-calf',      name: 'Mollets assis',             muscle: 'Mollets',    category: 'Isolation',     equipment: 'Machine' },
  // Abdominaux
  { id: 'crunch',           name: 'Crunch',                    muscle: 'Abdominaux', category: 'Poids du corps', equipment: 'Sans matériel' },
  { id: 'plank',            name: 'Planche',                   muscle: 'Abdominaux', category: 'Poids du corps', equipment: 'Sans matériel' },
  { id: 'leg-raise',        name: 'Relevé de jambes',          muscle: 'Abdominaux', category: 'Poids du corps', equipment: 'Barre fixe' },
  { id: 'cable-crunch',     name: 'Crunch poulie',             muscle: 'Abdominaux', category: 'Isolation',     equipment: 'Poulie' },
  { id: 'russian-twist',    name: 'Russian twist',             muscle: 'Abdominaux', category: 'Poids du corps', equipment: 'Sans matériel' },
  // Avant-bras / cardio
  { id: 'wrist-curl',       name: 'Curl poignets',             muscle: 'Avant-bras', category: 'Isolation',     equipment: 'Haltères' },
  { id: 'farmers-walk',     name: 'Marche du fermier',         muscle: 'Avant-bras', category: 'Force',         equipment: 'Haltères', compound: true },
  { id: 'burpee',           name: 'Burpees',                   muscle: 'Cardio',     category: 'Cardio',        equipment: 'Sans matériel' },
  { id: 'jump-rope',        name: 'Corde à sauter',            muscle: 'Cardio',     category: 'Cardio',        equipment: 'Corde' },
  { id: 'running',          name: 'Course',                    muscle: 'Cardio',     category: 'Cardio',        equipment: 'Sans matériel' },
  // Exercices de talktofit-3d-exercises (MIT), noms français adaptés de MoveKit (CC BY 4.0)
  ...(exerciseCatalog as Exercise[]),
];

export const MOCK_WORKOUTS: Workout[] = [];
export const MOCK_PERSONAL_RECORDS: PersonalRecord[] = [];

export const MOCK_PROGRAMS: Program[] = [
  {
    id: 'prog1',
    name: 'PPL — Push Pull Legs',
    description: 'Programme 6 jours, idéal pour prise de masse',
    days: [
      {
        name: 'Push A',
        exercises: [
          { exerciseId: 'bench-press',     name: 'Développé couché',         sets: 4, reps: '5-8',   muscle: 'Pectoraux' },
          { exerciseId: 'incline-press',   name: 'Développé incliné',        sets: 3, reps: '8-10',  muscle: 'Pectoraux' },
          { exerciseId: 'ohp',             name: 'Développé militaire',      sets: 3, reps: '8-10',  muscle: 'Épaules' },
          { exerciseId: 'lateral-raise',   name: 'Élévations latérales',     sets: 3, reps: '12-15', muscle: 'Épaules' },
          { exerciseId: 'tricep-pushdown', name: 'Extension triceps poulie', sets: 3, reps: '10-12', muscle: 'Triceps' },
        ],
      },
      {
        name: 'Pull A',
        exercises: [
          { exerciseId: 'deadlift',    name: 'Soulevé de terre', sets: 3, reps: '3-5',  muscle: 'Dos' },
          { exerciseId: 'pull-up',     name: 'Tractions',        sets: 3, reps: '6-10', muscle: 'Dos' },
          { exerciseId: 'row',         name: 'Rowing barre',     sets: 3, reps: '8-10', muscle: 'Dos' },
          { exerciseId: 'bicep-curl',  name: 'Curl biceps',      sets: 3, reps: '10-12',muscle: 'Biceps' },
          { exerciseId: 'hammer-curl', name: 'Curl marteau',     sets: 2, reps: '10-12',muscle: 'Biceps' },
        ],
      },
      {
        name: 'Jambes A',
        exercises: [
          { exerciseId: 'squat',         name: 'Squat',             sets: 4, reps: '5-8',   muscle: 'Quadriceps' },
          { exerciseId: 'leg-press',     name: 'Presse à cuisses',  sets: 3, reps: '10-12', muscle: 'Quadriceps' },
          { exerciseId: 'leg-curl',      name: 'Leg curl couché',   sets: 3, reps: '10-12', muscle: 'Ischio-jambiers' },
          { exerciseId: 'calf-raise',    name: 'Élévation mollets', sets: 4, reps: '15-20', muscle: 'Mollets' },
        ],
      },
    ],
  },
  {
    id: 'prog2',
    name: 'Full Body 3x',
    description: 'Programme 3 jours full body pour débutants',
    days: [
      {
        name: 'Séance A',
        exercises: [
          { exerciseId: 'squat',       name: 'Squat',               sets: 3, reps: '8-10', muscle: 'Quadriceps' },
          { exerciseId: 'bench-press', name: 'Développé couché',    sets: 3, reps: '8-10', muscle: 'Pectoraux' },
          { exerciseId: 'row',         name: 'Rowing barre',        sets: 3, reps: '8-10', muscle: 'Dos' },
          { exerciseId: 'ohp',         name: 'Développé militaire', sets: 3, reps: '8-10', muscle: 'Épaules' },
        ],
      },
      {
        name: 'Séance B',
        exercises: [
          { exerciseId: 'deadlift',    name: 'Soulevé de terre',    sets: 3, reps: '5-8',  muscle: 'Dos' },
          { exerciseId: 'incline-press', name: 'Développé incliné', sets: 3, reps: '8-10', muscle: 'Pectoraux' },
          { exerciseId: 'lat-pulldown', name: 'Tirage vertical',    sets: 3, reps: '10-12', muscle: 'Dos' },
          { exerciseId: 'leg-press',   name: 'Presse à cuisses',    sets: 3, reps: '10-12', muscle: 'Quadriceps' },
        ],
      },
    ],
  },
];

export const MOCK_PROGRESS_DATA: Record<string, Array<{ date: string; weight: number; reps: number; estimated1RM: number }>> = {};
export const WEEKLY_VOLUME: Array<{ week: string; pectoraux: number; dos: number; jambes: number; epaules: number; bras: number }> = [];
