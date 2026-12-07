// Ajans bağlantısı → "Senden beklenen": künye soruları maddeye göre, Kemal'deki açık işler: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kemaldeBekletilenler, kemaldekiIsler, kunyeGruplari } from './ajansBaglantisi';

test('kunyeGruplari: maddeye göre toplar, çok boşu olan üstte, aynı alan bir kez', () => {
  const g = kunyeGruplari([
    { maddeId: 'b', baslik: 'Bozcaada', tur: 'yer_adi', etiket: 'Adın kökeni', soru: '?' },
    { maddeId: 'a', baslik: 'Ayşe', tur: 'kisi', etiket: 'Evi', soru: '?' },
    { maddeId: 'a', baslik: 'Ayşe', tur: 'kisi', etiket: 'Lakabı', soru: '?' },
    { maddeId: 'a', baslik: 'Ayşe', tur: 'kisi', etiket: 'Lakabı', soru: '?' },
    { maddeId: 'c', baslik: 'Çınar', tur: 'kisi', etiket: 'Evi', soru: '?' },
  ]);
  assert.deepEqual(g.map(x => x.maddeId), ['a', 'b', 'c']);
  assert.deepEqual(g[0].alanlar.map(a => a.etiket), ['Evi', 'Lakabı']);
});

test('kemaldekiIsler: yalnız Kemal\'deki açık işler, en yeni üstte', () => {
  const l = kemaldekiIsler([
    { id: '1', metin: 'eski', durum: 'yeni', kimde: 'Kemal', tarih: '2026-11-01' },
    { id: '2', metin: 'bitti', durum: 'bitti', kimde: 'Kemal', tarih: '2026-12-01' },
    { id: '3', metin: 'Kems', durum: 'yeni', kimde: 'Kems', tarih: '2026-12-01' },
    { id: '4', metin: 'yeni', durum: 'calisiyor', kimde: 'Kemal', tarih: '2026-11-01', guncellendi: '2026-12-02' },
  ]);
  assert.deepEqual(l.map(i => i.id), ['4', '1']);
});

test('kemaldekiIsler: bekletilenler sayılmaz, ayrı listede', () => {
  const isler = [
    { id: '1', metin: 'karar', durum: 'yeni' as const, kimde: 'Kemal', tarih: '2026-12-01' },
    { id: '2', metin: 'sonra', durum: 'yeni' as const, kimde: 'Kemal', konu: 'bekletilen', tarih: '2026-12-02' },
    { id: '3', metin: 'sonra', durum: 'bitti' as const, kimde: 'Kemal', konu: 'bekletilen', tarih: '2026-12-02' },
  ];
  assert.deepEqual(kemaldekiIsler(isler).map(i => i.id), ['1']);
  assert.deepEqual(kemaldeBekletilenler(isler).map(i => i.id), ['2']);
});
