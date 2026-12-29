// Exercise names adapted from https://github.com/movekit-dev/exercise-database (MoveKit, CC BY 4.0).
import names from './movekit-names.json';

export const movementNames: Record<string, string> = names;

// Anciens identifiants MoveKit, encore présents dans les exercices enregistrés sur le téléphone.
const RENAMED: Record<string, string> = {
  'parralel-bar-dips': 'parallel-bar-dips',
  'machine-seated-calf-raises': 'machine-seated-calf-raise',
  'front-plank': 'front-plank-on-elbows',
  'barbell-forward-lunges': 'alternating-barbell-forward-lunges',
  'lunge-walking': 'walking-lunge',
  'step-up': 'step-up-with-knee-drive',
  'single-leg-barbell-squat': 'single-leg-barbell-squat-low-box',
  'leg-press-calf-raise': 'calf-press',
  'machine-front-military-press': 'machine-plate-loaded-front-military-press',
  'dumbbell-incline-row': 'dumbbell-incline-row-elbows-in',
  'machine-face-pulls': 'cable-rope-face-pulls',
  'cable-chop': 'standing-high-to-low-cable-chop',
  'power-clean': 'power-clean-no-overhead-press',
  'indoor-cycling-spin': 'indoor-cycling-spin-bike',
  'rowing-machine-steady-state': 'steady-state-rowing-machine',
  'sled-push': 'sled-push-pull',
};

export function currentSlug(slug: string | undefined): string | undefined {
  if (!slug) return undefined;
  const id = Object.hasOwn(RENAMED, slug) ? RENAMED[slug] : slug;
  return Object.hasOwn(movementNames, id) ? id : undefined;
}

const movements: Record<string, string> = {
  'bench-press': 'barbell-bench-press',
  'incline-press': 'barbell-incline-bench-press',
  'dumbbell-press': 'dumbbell-bench-press',
  'dumbbell-fly': 'dumbbell-chest-fly',
  'cable-fly': 'cable-pec-fly',
  'dips': 'parallel-bar-dips',
  'push-up': 'push-up',
  'pec-deck': 'machine-pec-fly',
  'deadlift': 'barbell-deadlift',
  'pull-up': 'pull-ups',
  'row': 'barbell-bent-over-row',
  'lat-pulldown': 'lat-pulldown',
  'seated-row': 'machine-seated-cable-row',
  'dumbbell-row': 'dumbbell-single-arm-row',
  'face-pull': 'cable-bar-face-pull',
  'straight-pulldown': 'cable-rope-pullover',
  'hyperextension': 'back-extension',
  'ohp': 'barbell-overhead-press',
  'lateral-raise': 'dumbbell-lateral-raise',
  'front-raise': 'dumbbell-front-raise',
  'rear-delt-fly': 'dumbbell-rear-delt-fly',
  'lateral-cable': 'cable-low-single-arm-lateral-raise',
  'arnold-press': 'arnold-press',
  'bicep-curl': 'dumbbell-curl',
  'hammer-curl': 'dumbbell-hammer-curl',
  'barbell-curl': 'barbell-curl',
  'preacher-curl': 'machine-preacher-curl',
  'incline-curl': 'dumbbell-incline-curl',
  'tricep-pushdown': 'cable-rope-pushdown',
  'skull-crusher': 'barbell-skullcrusher',
  'overhead-extension': 'dumbbell-seated-overhead-tricep-extension',
  'close-grip-bench': 'barbell-close-grip-bench-press',
  'tricep-dips': 'parallel-bar-dips',
  'squat': 'barbell-squat',
  'front-squat': 'front-squat',
  'leg-press': 'machine-leg-press',
  'leg-extension': 'machine-leg-extension',
  'lunge': 'dumbbell-alternating-forward-lunge',
  'hack-squat': 'machine-hack-squat',
  'leg-curl': 'lying-leg-curl',
  'romanian-dl': 'barbell-romanian-deadlift',
  'seated-leg-curl': 'seated-leg-curl',
  // The available demonstration is explicitly labelled as a bodyweight variation.
  'good-morning': 'good-mornings',
  'hip-thrust': 'barbell-hip-thrust',
  'glute-bridge': 'glute-bridge',
  'cable-kickback': 'cable-kickback',
  'hip-abduction': 'machine-hip-abduction',
  'calf-raise': 'standing-calf-raise-machine',
  'seated-calf': 'machine-seated-calf-raise',
  'crunch': 'crunches',
  'plank': 'front-plank-on-elbows',
  'leg-raise': 'hanging-leg-raise',
  'cable-crunch': 'kneeling-cable-crunch',
  'russian-twist': 'bodyweight-russian-twist',
  'wrist-curl': 'dumbbell-wrist-curl',
  'farmers-walk': 'dumbbell-farmer-carry',
  'burpee': 'burpee',
  'jump-rope': 'jump-rope',
  'running': 'trail-run',
};

if (__DEV__) {
  for (const id of Object.keys(movements)) {
    console.assert(Object.hasOwn(movementNames, movements[id]), `Mouvement 3D manquant pour ${id}`);
  }
}

export function movementSlug(id: string): string | undefined {
  if (Object.hasOwn(movements, id)) return movements[id];
  // Les exercices du catalogue portent déjà l’identifiant du mouvement 3D.
  return Object.hasOwn(movementNames, id) ? id : undefined;
}
