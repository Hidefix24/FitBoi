// Lancer : node --test scripts/update.test.ts
import assert from 'node:assert';
import test from 'node:test';
// @ts-ignore Node exige l'extension
import { findUpdate, isLeftover, isNewer } from '../constants/update.ts';

test('isNewer', () => {
  assert(isNewer('v1.0.10', '1.0.9'));
  assert(isNewer('v1.1.0', '1.0.99'));
  assert(!isNewer('v1.0.9', '1.0.9'));
  assert(!isNewer('v1.0.9', '1.0.10'));
  assert(!isNewer('test', '1.0.0'));
});

test('isLeftover', () => {
  assert(isLeftover('FitBoi-1.0.4.apk', '1.0.4'));
  assert(isLeftover('FitBoi-1.0.3.apk', '1.0.4'));
  assert(isLeftover('FitBoi-1.0.5.apk.part', '1.0.4'));
  assert(!isLeftover('FitBoi-1.0.5.apk', '1.0.4'));
});

test('findUpdate', async () => {
  const reply = (status: number, body: object) => { globalThis.fetch = async () => new Response(JSON.stringify(body), { status }); };
  reply(200, { tag_name: 'v1.0.2' });
  assert.deepEqual(await findUpdate('1.0.1'), { version: '1.0.2', url: 'https://github.com/Hidefix24/FitBoi/releases/download/v1.0.2/FitBoi.apk' });
  assert.equal(await findUpdate('1.0.2'), null);
  reply(404, {});
  assert.equal(await findUpdate('1.0.1'), null);
});
