// İş akışı özeti: kimde ne var, sırada ne var, senden beklenen: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AjansIsi } from './isler';
import { isAkisiOzeti, notMetni, notNumarasi, oncelikNotlari, oncelikliMi } from './isAkisiOzeti';

const is = (id: string, d: Partial<AjansIsi> = {}): AjansIsi => ({ id, metin: id, durum: 'yeni', kimde: 'Kems', ...d });

test('oncelikNotlari: "Sıra:"dan sonra sayılan notlar, yazıldığı sırayla', () => {
  assert.deepEqual(oncelikNotlari('Her not ayrı PR (not 99 sayılmaz). Sıra: 1) not 1 logo, 2) not 22 kart, 3) not 16, not 11 (önce), not 4/5. Son.'), [1, 22, 16, 11, 4, 5]);
  assert.deepEqual(oncelikNotlari('not 3 ve not 3 yine'), [3]);
});

test('notNumarasi ve notMetni', () => {
  const i = is('a', { metin: 'KKM gezisi 2 Aralık · not 6: İş akışı sayfası' });
  assert.equal(notNumarasi(i), 6);
  assert.equal(notMetni(i), 'İş akışı sayfası');
  assert.equal(notNumarasi(is('b', { metin: 'not 6 değil' })), null);
});

test('oncelikliMi: yalnız açık iş ve büyük harfle ÖNCELİK', () => {
  assert.equal(oncelikliMi(is('a', { metin: 'SAYFA İŞLERİ ÖNCELİK' })), true);
  assert.equal(oncelikliMi(is('b', { not: 'Kemal: ÖNCELİKLİ' })), true);
  assert.equal(oncelikliMi(is('c', { metin: 'öncelik YouTube' })), false);
  assert.equal(oncelikliMi(is('d', { metin: 'ÖNCELİK', durum: 'bitti' })), false);
});

test('isAkisiOzeti: üç öbek', () => {
  const isler = [
    is('oncelik', { metin: 'GEZİ ÖNCELİK. Sıra: 1) not 2, 2) not 1, 3) not 7', konu: 'gezi' }),
    is('n1', { metin: 'Gezi · not 1: logo', konu: 'gezi', kimde: 'Kemal', durum: 'calisiyor' }),
    is('n2', { metin: 'Gezi · not 2: kart', konu: 'gezi', kimde: 'kod-gelistiricisi', durum: 'calisiyor' }),
    is('n2-baska', { metin: 'Başka · not 2: başka konu', konu: 'baska', tarih: '2026-12-02T00:00:00Z' }),
    is('eski', { tarih: '2026-11-01T00:00:00Z', kimde: 'illustrator' }),
    is('yeni', { tarih: '2026-12-01T00:00:00Z', kimde: 'illustrator' }),
    is('kemal-yeni', { kimde: 'Kemal', guncellendi: '2026-12-02T00:00:00Z' }),
    is('biten', { durum: 'bitti', kimde: 'illustrator' }),
  ];
  const o = isAkisiOzeti(isler);
  assert.equal(o.oncelikler.length, 1);
  assert.deepEqual(o.oncelikler[0].adimlar.map(a => [a.no, a.is?.id]), [[2, 'n2'], [1, 'n1'], [7, undefined]]);
  // Öncelik adımına bağlanan iş "Ardından"da ikinci kez görünmez; başka konudaki not 2 görünür
  assert.deepEqual(o.sirada.map(i => i.id), ['eski', 'yeni', 'n2-baska']);
  assert.deepEqual(o.senden.map(i => i.id), ['n1', 'kemal-yeni']);
  assert.deepEqual(o.kimde.map(k => k.kimde), ['Kems', 'kod-gelistiricisi', 'illustrator', 'Kemal']);
  assert.equal(o.kimde.find(k => k.kimde === 'illustrator')!.sirada.length, 2);
});
