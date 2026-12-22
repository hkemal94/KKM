import test from 'node:test';
import assert from 'node:assert/strict';
import { aciklikTasi } from './modelHazirla';
import { MODEL_KIRPMA } from './tek/modelEsleme';

const a = MODEL_KIRPMA['binalar/the-imperial-kemskoy.glb'].aciklik!;
const yuvarla = (p: Float32Array) => Array.from(p, v => Math.round(v * 100) / 100);

test('korkuluk açıklığı: baba taş merdivenin başına gider, oradaki çubuk eski açıklığa gelir', () => {
  const p = new Float32Array([29.7, 1, 21, 13.92, 0.5, 21]);
  aciklikTasi(p, a);
  assert.deepEqual(yuvarla(p), [14.02, 1, 21, 29.6, 0.5, 21]);
});

test('korkuluk açıklığı: aralığın ve korkuluk hattının dışındaki köşeler yerinde kalır', () => {
  const p = new Float32Array([25, 1, 21, 30, 1, 19, 30, 8, 21, 30, -2, 22]);
  const once = yuvarla(p);
  aciklikTasi(p, a);
  assert.deepEqual(yuvarla(p), once);
});
