// Lancer : node --test scripts/importers.test.ts
import assert from 'node:assert';
import test from 'node:test';
// @ts-ignore Node exige l'extension
import { parseWorkoutsCSV } from '../constants/importers.ts';

const library = [
  { id: 'squat', name: 'Squat', muscle: 'Quadriceps', category: 'Force', equipment: 'Barre' },
  { id: 'leg-extension', name: 'Leg extension', muscle: 'Quadriceps', category: 'Isolation', equipment: 'Machine' },
  { id: 'treadmill-run', name: 'Course sur tapis', muscle: 'Cardio', category: 'Cardio', equipment: 'Appareil de cardio' },
];
const HEAD = "\uFEFFDate,Durée,Nom de la séance,Nom de l'exercice,Ordre des séries,Poids,Réps,Distance,Secondes,RPE,Notes";

test('Liftoff : livres en kilos, exercices reliés, cardio en temps, une séance par heure de début', () => {
  const [late, early, ...rest] = parseWorkoutsCSV([HEAD,
    '2026-12-12 09:49:20,00 hours 00 minutes 00 seconds,,Squat,0,330.6933932775,1,0,0,,',
    '2026-12-12 10:17:32,01 hours 42 minutes 22 seconds,,Squat,0,220.462262185,8,0,0,,"lourd, propre"',
    '2026-12-12 10:17:32,01 hours 42 minutes 22 seconds,,Extension des jambes,0,99.20801798325,16,0,0,,',
    '2026-12-12 10:17:32,01 hours 42 minutes 22 seconds,,Tirage poulie épaules ,0,74.51624461853,12,0,0,,',
    '2026-12-12 10:17:32,01 hours 42 minutes 22 seconds,,Tapis de course,0,0,0,1.94,1812,,',
    '2026-12-12 10:17:32,01 hours 42 minutes 22 seconds,,Squat,1,0,0,0,0,,',
  ].join('\r\n'), library);
  assert.equal(rest.length, 0);
  assert.deepEqual([early.duration, early.exercises[0].sets], [1, [{ weight: 150, reps: 1 }]]);
  assert.deepEqual([late.date, late.duration], ['2026-12-12', 102]);
  assert.deepEqual(late.exercises.map(e => [e.exerciseId, e.muscle, e.sets]), [
    ['squat', 'Quadriceps', [{ weight: 100, reps: 8 }]],
    ['leg-extension', 'Quadriceps', [{ weight: 45, reps: 16 }]],
    ['liftoff_tirage_poulie_epaules', 'Épaules', [{ weight: 33.8, reps: 12 }]],
    ['treadmill-run', 'Cardio', [{ weight: 0, reps: 0, secs: 1812, km: 1.94 }]],
  ]);
  assert.equal(late.exercises[0].notes, 'lourd, propre');
});

test('FitNotes reste reconnu, un autre fichier non', () => {
  const [w] = parseWorkoutsCSV('Date,Exercise,Category,Weight,Weight Unit,Reps\n2026-12-01,Barbell Squat,Legs,100,kgs,5', library);
  assert.deepEqual([w.date, w.exercises[0].sets], ['2026-12-01', [{ weight: 100, reps: 5 }]]);
  assert.deepEqual(parseWorkoutsCSV('a,b\n1,2', library), []);
});
