// Ajans bağlantısı → boş künye soruları maddeye göre: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kunyeGruplari } from './ajansBaglantisi';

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
