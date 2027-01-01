// Lancer : node --test scripts/sets.test.ts
import assert from 'node:assert';
import test from 'node:test';
// @ts-ignore Node exige l'extension
import { adviseSet, clock, draftOf, EMPTY_DRAFT, isCardio, readDraft, setText } from '../constants/sets.ts';

const pick = (a: ReturnType<typeof adviseSet>) => a && [a.weight, a.reps];

test('conseil : première série, d’après la dernière séance', () => {
  assert.equal(adviseSet([], []), null);
  assert.deepEqual(pick(adviseSet([], [{ weight: 60, reps: 10, rir: 3 }])), [62.5, 8]);
  assert.deepEqual(pick(adviseSet([], [{ weight: 60, reps: 10 }])), [60, 11]);
  assert.deepEqual(pick(adviseSet([], [{ weight: 60, reps: 12 }])), [62.5, 10]);
  assert.deepEqual(pick(adviseSet([], [{ weight: 60, reps: 6 }], 'force')), [62.5, 4]);
  assert.deepEqual(pick(adviseSet([], [{ weight: 0, reps: 12 }])), [0, 13]);
  // échauffement et drop set ne servent pas de référence
  assert.equal(adviseSet([], [{ weight: 80, reps: 5, type: 'warmup' }]), null);
  assert.deepEqual(pick(adviseSet([], [{ weight: 60, reps: 8 }, { weight: 90, reps: 3, type: 'drop' }])), [60, 9]);
});

test('conseil : série suivante, d’après celle d’avant', () => {
  const last = [{ weight: 100, reps: 10 }];
  assert.deepEqual(pick(adviseSet([{ weight: 60, reps: 8 }], last)), [60, 8]);
  assert.deepEqual(pick(adviseSet([{ weight: 60, reps: 8, rir: 0 }], last)), [60, 7]);
  assert.deepEqual(pick(adviseSet([{ weight: 60, reps: 6, type: 'failure' }], last)), [57.5, 6]);
  assert.deepEqual(pick(adviseSet([{ weight: 20, reps: 5, type: 'warmup' }], last)), [100, 11]);
});

test('cardio : temps et distance, jamais de volume', () => {
  const run = readDraft({ ...EMPTY_DRAFT, min: '20', sec: '5', km: '3,5' }, true)!;
  assert.deepEqual(run, { weight: 0, reps: 0, secs: 1205, km: 3.5 });
  assert.equal(setText(run), '20:05 · 3,5 km');
  assert.deepEqual(readDraft(draftOf(run), true), run);
  assert.equal(readDraft({ ...EMPTY_DRAFT, km: '3' }, true), null);
  assert.equal(adviseSet([run], [run]), null);
  assert.equal(clock(3900), '1:05:00');
});

test('burpees et compagnie : en répétitions, le reste du cardio en temps', () => {
  const muscle = 'Cardio';
  for (const id of ['burpee', 'suspension-burpee', 'jumping-jack', 'squat-thrusts']) {
    assert.equal(isCardio({ id, muscle }), false);
    assert.equal(isCardio({ exerciseId: id, muscle }), false);
  }
  assert.equal(isCardio({ id: 'running', muscle }), true);
  assert.equal(isCardio({ exerciseId: 'jump-rope', muscle }), true);
  assert.equal(isCardio({ id: 'squat', muscle: 'Quadriceps' }), false);
});

test('musculation', () => {
  assert.deepEqual(readDraft({ ...EMPTY_DRAFT, kg: '62,5', reps: '8' }, false), { weight: 62.5, reps: 8 });
  assert.equal(readDraft({ ...EMPTY_DRAFT, kg: '60' }, false), null);
  // ancienne série de cardio notée en répétitions : intacte
  assert.equal(setText({ weight: 0, reps: 20 }), '20 rép.');
});
