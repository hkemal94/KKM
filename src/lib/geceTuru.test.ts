import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gorselYolu } from './geceTuru';

const yol = 'gorseller/2026-12-03/pul-x.png';
const onizleme = 'onizleme/gorseller/2026-12-03/pul-x.jpg';

test('küçük yerde önizleme varsa o indirilir', () => {
  assert.equal(gorselYolu({ yol, onizleme }, 'kucuk'), onizleme);
});

test('büyük hâlde her zaman asıl görsel indirilir', () => {
  assert.equal(gorselYolu({ yol, onizleme }, 'buyuk'), yol);
  assert.equal(gorselYolu({ yol }, 'buyuk'), yol);
});

test('önizlemesi olmayan eski turda küçük yerde de asıl görsel', () => {
  assert.equal(gorselYolu({ yol }, 'kucuk'), yol);
  assert.equal(gorselYolu({ yol, onizleme: '  ' }, 'kucuk'), yol);
  assert.equal(gorselYolu({ yol, onizleme: 3 as unknown as string }, 'kucuk'), yol);
});

test('önizleme yolunun başındaki eğik çizgi ve boşluk atılır', () => {
  assert.equal(gorselYolu({ yol, onizleme: ` /${onizleme} ` }, 'kucuk'), onizleme);
});
