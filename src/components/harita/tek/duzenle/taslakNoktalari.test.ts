// Düzenle taslağının nokta bekleyenleri (2 Aralık, not 11): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bosTaslak, icIceDiziVarMi, taslakCoz, taslakSayilari, taslakYazisi, toplamDegisiklik } from './taslak';

test('nokta: yazılır, okunur, sayılır; iç içe dizi yok', () => {
  const t = bosTaslak();
  t.noktalar = { 'ev:alimyeri-aile-evi': { m: [26.0123456789, 39.5], baslik: 'Ev · İskele', kisiler: ['a', 'b'] } };
  const geri = taslakCoz(JSON.parse(taslakYazisi(t)));
  assert.deepEqual(geri.noktalar, { 'ev:alimyeri-aile-evi': { m: [26.0123457, 39.5], baslik: 'Ev · İskele', kisiler: ['a', 'b'] } });
  assert.equal(taslakSayilari(geri).nokta, 1);
  assert.equal(toplamDegisiklik(geri), 1);
  assert.equal(icIceDiziVarMi(geri), false);
});

test('nokta: bozuk ya da bilinmeyen anahtarlı satır atılır; boşsa alan yok', () => {
  const geri = taslakCoz({ noktalar: { 'baska:x': { m: [1, 2] }, 'ev:y': { m: [1] }, 'yer:z': { m: [1, 2], kisiler: [3, 'k'] } } });
  assert.deepEqual(geri.noktalar, { 'yer:z': { m: [1, 2], baslik: '', kisiler: ['k'] } });
  assert.equal('noktalar' in taslakCoz({}), false);
  assert.equal(taslakSayilari(bosTaslak()).nokta, 0);
});
