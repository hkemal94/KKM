// İçerik takvimi ve önizleme yolları (İçerik → Profiller → Takvim): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onizlemeYollari, takvimGrupla } from './icerikTakvimi';

test('icerikTakvimi: önizleme yolları', () => {
  assert.deepEqual(onizlemeYollari({}), []);
  assert.deepEqual(onizlemeYollari({ onizleme: '/icerik-onizleme/ic-a.jpg' }), ['icerik-onizleme/ic-a.jpg']);
  assert.deepEqual(onizlemeYollari({ onizleme: 'x.jpg', onizlemeler: ['a.jpg', ' b.jpg ', '', 3, 'a.jpg'] }), ['a.jpg', 'b.jpg']);
  assert.deepEqual(onizlemeYollari({ onizleme: 'x.jpg', onizlemeler: [] }), ['x.jpg']);   // boş dizi: tek resme düşer
  assert.deepEqual(onizlemeYollari({ onizleme: '  ', onizlemeler: 'a.jpg' }), []);
});

test('icerikTakvimi: hafta hafta, bu ve gelecek hafta hep başta', () => {
  const simdi = new Date(2026, 11, 6, 12); // Pazar, 2026-W49
  const r = (id: string, hafta?: string, tarih = '2026-12-01T03:00:00Z') => ({ id, tarih, ...(hafta ? { hafta } : {}) });
  const t = takvimGrupla([
    r('a', '2026-W47'), r('b', '2026-W52'), r('c', '2026-W49', '2026-12-03T03:00:00Z'), r('d', '2026-W49', '2026-12-01T03:00:00Z'),
    r('e'), r('f', 'bozuk'), r('g', '2026-W48'), r('h', '2026-W51'),
  ], simdi);
  assert.deepEqual(t.haftalar.map(h => h.kod), ['2026-W49', '2026-W50', '2026-W51', '2026-W52', '2026-W48', '2026-W47']);
  assert.deepEqual(t.haftalar.map(h => h.etiket), ['bu', 'gelecek', null, null, 'gecen', null]);
  assert.deepEqual(t.haftalar[0].satirlar.map(s => s.id), ['d', 'c']); // açılış sırası
  assert.deepEqual(t.haftalar[1].satirlar, []);                          // gelecek hafta boş da görünür
  assert.deepEqual(t.haftasiz.map(s => s.id), ['e', 'f']);
});

test('icerikTakvimi: boş liste yalnız bu ve gelecek hafta', () => {
  const t = takvimGrupla([], new Date(2026, 11, 28));
  assert.deepEqual(t.haftalar.map(h => h.kod), ['2026-W53', '2027-W01']);
  assert.deepEqual(t.haftasiz, []);
});
