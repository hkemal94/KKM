// Çıkışa hazırlık tablosu: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cikisiCoz, cikisSayimi } from './cikisHazirlik';

const ornek = (ad: string) => JSON.parse(readFileSync(new URL(`./testVerisi/cikis-${ad}.json`, import.meta.url), 'utf-8'));

test('cikis: Cards Club örneği 8 grup, 31 madde; sayım tutar', () => {
  const d = cikisiCoz(ornek('kart-oyunu'))!;
  assert.equal(d.oyun, 'Düzada Cards Club');
  assert.equal(d.gruplar.length, 8);
  const s = cikisSayimi(d.gruplar);
  assert.equal(s.toplam, 31);
  assert.deepEqual([s.var, s.yarim, s.yok], [9, 7, 15]);
  assert.equal(d.veriler.length, 6);
});

test('cikis: Imperial örneği', () => {
  const s = cikisSayimi(cikisiCoz(ornek('imperial'))!.gruplar);
  assert.deepEqual([s.var, s.yarim, s.yok, s.toplam], [1, 3, 27, 31]);
});

test('cikis: bozuk ya da eksik dosya çökmez', () => {
  assert.equal(cikisiCoz(null), null);
  assert.equal(cikisiCoz({ oyun: 'x' }), null);
  const d = cikisiCoz({ gruplar: [{ ad: 'G', maddeler: [{ ad: 'A', durum: 'tuhaf' }, { durum: 'var' }, null] }, { ad: 'Boş', maddeler: [] }] })!;
  assert.equal(d.gruplar.length, 1);
  assert.equal(d.gruplar[0].maddeler.length, 1);
  assert.equal(d.gruplar[0].maddeler[0].durum, 'yok');
  assert.deepEqual(d.veriler, []);
});
