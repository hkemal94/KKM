import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boyOku, figurSiniriBul, seritBoyu, seritOlcegi, tamBoyGorseli, VARSAYILAN_COCUK_BOYU, VARSAYILAN_YETISKIN_BOYU } from './aileSeridi';

test('boy: yalnız cm sayısı okunur', () => {
  assert.equal(boyOku('172'), 172);
  assert.equal(boyOku(' 165 cm '), 165);
  assert.equal(boyOku('1,72 m'), undefined);
  assert.equal(boyOku('uzun'), undefined);
  assert.equal(boyOku(''), undefined);
  assert.equal(boyOku('900'), undefined);
});

test('şerit boyu: künyedeki boy önce; yoksa yaşa göre varsayılan', () => {
  assert.deepEqual(seritBoyu('181', 1960, false, 2026), { cm: 181, kaynak: 'kunye' });
  assert.deepEqual(seritBoyu('', 1960, false, 2026), { cm: VARSAYILAN_YETISKIN_BOYU, kaynak: 'varsayilan' });
  assert.deepEqual(seritBoyu('', 2022, false, 2026), { cm: VARSAYILAN_COCUK_BOYU, kaynak: 'varsayilan' });
  assert.deepEqual(seritBoyu('', undefined, false, 2026), { cm: VARSAYILAN_YETISKIN_BOYU, kaynak: 'varsayilan' });
  // Hayatta olmayan yetişkin sayılır
  assert.equal(seritBoyu('', 2020, true, 2026).cm, VARSAYILAN_YETISKIN_BOYU);
});

test('tam boy çizim: yalnız /viki/tamboy-…', () => {
  assert.equal(tamBoyGorseli(['/viki/portre-x.jpg', '/viki/tamboy-x.jpg']), '/viki/tamboy-x.jpg');
  assert.equal(tamBoyGorseli(['/viki/portre-x.jpg']), undefined);
  assert.equal(tamBoyGorseli(undefined), undefined);
});

test('figür sınırı: zemin dışındaki alan', () => {
  const en = 10, boy = 20;
  const v = new Uint8ClampedArray(en * boy * 4).fill(240);
  for (let y = 4; y < 18; y++) for (let x = 3; x < 7; x++) { const p = (y * en + x) * 4; v[p] = v[p + 1] = v[p + 2] = 20; }
  assert.deepEqual(figurSiniriBul(v, en, boy, 1), { ust: 4 / 20, alt: 18 / 20, sol: 3 / 10, sag: 7 / 10 });
  assert.equal(figurSiniriBul(new Uint8ClampedArray(en * boy * 4).fill(240), en, boy), undefined);
});

test('ölçek: geniş ekranda şerit sığar, en çok sınırda kalır', () => {
  assert.equal(seritOlcegi([170, 170], [0.4, 0.4], 2000, 12, 76, 1.35), 1.35);
  const boylar = [182, 170, 165, 120, 175, 160, 170, 168];
  const s = seritOlcegi(boylar, boylar.map(() => 0.4), 800, 12, 76, 1.35);
  assert.ok(s < 1.35);
  const toplam = boylar.reduce((t: number, b: number) => t + Math.max(76, b * 0.4 * s), 0) + 7 * 12;
  assert.ok(toplam <= 800.5, String(toplam));
});
