import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ayAyGrupla, gecmisSayisi, ozelGunleriAyikla, tarihAraligi } from './ozelGunler';

const dosya = JSON.parse(readFileSync(new URL('../../public/ozel-gunler.json', import.meta.url), 'utf-8'));

test('ortak listenin her satırı geçerli, kimlikler tek', () => {
  const gunler = ozelGunleriAyikla(dosya);
  assert.equal(gunler.length, dosya.gunler.length);
  assert.equal(new Set(gunler.map(g => g.id)).size, gunler.length);
  for (const g of gunler) assert.ok(g.bitis >= g.baslangic, g.id);
});

test('Ramazan Bayramı 2027: bayramın kendisi ve arife, oyunun açılış penceresi değil', () => {
  const g = ozelGunleriAyikla(dosya).find(x => x.id === 'ramazan-bayrami-2027');
  assert.ok(g);
  assert.equal(g.baslangic, '2027-03-09');
  assert.equal(g.bitis, '2027-03-11');
  assert.equal(g.arife, '2027-03-08');
  assert.equal(g.tur, 'dini');
});

test('bozuk satır atlanır, eksik bitiş başlangıç olur', () => {
  const gunler = ozelGunleriAyikla({ gunler: [
    { id: 'a', ad: 'A', tur: 'resmi', baslangic: '2027-04-23' },
    { id: 'b', ad: 'B', tur: 'bilinmeyen', baslangic: '2027-04-23' },
    { id: 'c', ad: 'C', tur: 'ozel', baslangic: '23 Nisan' },
    null,
  ] });
  assert.deepEqual(gunler, [{ id: 'a', ad: 'A', tur: 'resmi', baslangic: '2027-04-23', bitis: '2027-04-23' }]);
  assert.deepEqual(ozelGunleriAyikla(null), []);
});

test('tarih aralığı yazısı', () => {
  assert.equal(tarihAraligi('2027-04-23', '2027-04-23'), '23 Nisan');
  assert.equal(tarihAraligi('2027-03-09', '2027-03-11'), '9–11 Mart');
  assert.equal(tarihAraligi('2027-10-01', '2027-11-30'), '1 Ekim – 30 Kasım');
  assert.equal(tarihAraligi('2027-12-31', '2028-01-01'), '31 Aralık 2027 – 1 Ocak 2028');
});

test('ay ay gruplama: biten gizli, süren gün bugünün ayında', () => {
  const gunler = ozelGunleriAyikla({ gunler: [
    { id: 'gecmis', ad: 'G', tur: 'resmi', baslangic: '2026-11-24', bitis: '2026-11-24' },
    { id: 'suren', ad: 'S', tur: 'ada', baslangic: '2026-12-01', bitis: '2026-12-31' },
    { id: 'yilbasi', ad: 'Y', tur: 'ozel', baslangic: '2027-01-01', bitis: '2027-01-01' },
  ] });
  const gruplar = ayAyGrupla(gunler, '2026-12-08');
  assert.deepEqual(gruplar.map(g => g.baslik), ['Aralık 2026', 'Ocak 2027']);
  assert.equal(gruplar[0].gunler[0].suruyor, true);
  assert.equal(gruplar[1].gunler[0].suruyor, false);
  assert.equal(gecmisSayisi(gunler, '2026-12-08'), 1);
  const hepsi = ayAyGrupla(gunler, '2026-12-08', true);
  assert.deepEqual(hepsi.map(g => g.baslik), ['Kasım 2026', 'Aralık 2026', 'Ocak 2027']);
  assert.equal(hepsi[0].gunler[0].gecmis, true);
});
