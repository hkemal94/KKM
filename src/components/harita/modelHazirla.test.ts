import test from 'node:test';
import assert from 'node:assert/strict';
import { aciklikTasi, kutuyuIndir } from './modelHazirla';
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

test('kumsal eşyası: şemsiye direği çizilir ve şemsiyeyle aynı kadar iner; otelin ahşabı yerinde kalır', () => {
  const k = MODEL_KIRPMA['binalar/the-imperial-kemskoy.glb'];
  assert.equal(k.kutu!.adlar.has('ahsap'), false);
  assert.equal(k.indirKutu!.iner, k.indir!.y);
  // direğin dibi ve tepesi, büfe çatısının köşesi; kumsalın üstündeki korkuluk, otelin ahşabı
  const p = new Float32Array([38.6, -16.1, 33.1, 38.6, -13.7, 33.1, 46.65, -13.6, 27.85, 36.3, -10, 27.7, 38.6, 5, 30]);
  kutuyuIndir(p, k.indirKutu!);
  assert.deepEqual([1, 4, 7, 10, 13].map(i => Math.round(p[i] * 10) / 10), [-19.6, -17.2, -17.1, -10, 5]);
});
