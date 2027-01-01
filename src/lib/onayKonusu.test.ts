// Onay bekleyenler'in konu sekmeleri ve İşler'in öbekleri (8 Aralık, Kemal'in soru turu): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ajanKonusu, ajanOnerisiKonusu, kararKonulari, kararTuruKonusu, kitapBasligiMi
} from './onayKonusu';
import { oebekle, type AjansIsi } from './isler';

test('ajan adından konu', () => {
  assert.equal(ajanKonusu('oyun-tasarimcisi'), 'oyun');
  assert.equal(ajanKonusu('oyun-gelistiricisi'), 'oyun');
  assert.equal(ajanKonusu('merch-konseptcisi'), 'merch');
  assert.equal(ajanKonusu('merch-tasarimcisi'), 'merch');
  assert.equal(ajanKonusu('sosyal-medya-yapimcisi'), 'sosyal');
  assert.equal(ajanKonusu('video-editoru'), 'sosyal');
  assert.equal(ajanKonusu('viki-editoru'), 'viki');
  assert.equal(ajanKonusu('lore-arastirmacisi'), 'viki');
  assert.equal(ajanKonusu('kanon-denetcisi'), 'viki');
  assert.equal(ajanKonusu('kod-gelistiricisi'), 'diger');
  assert.equal(ajanKonusu('Kems'), 'diger');
  assert.equal(ajanKonusu(''), 'diger');
});

test('başlığında kitap geçen iş Kitap sekmesine', () => {
  assert.ok(kitapBasligiMi('Kitap 2. bölüm taslağı'));
  assert.ok(kitapBasligiMi('KİTABIN dizini'));
  assert.ok(!kitapBasligiMi('Liman maddesi'));
  assert.equal(ajanOnerisiKonusu({ ajan: 'lore-arastirmacisi', baslik: 'Kitap için bölüm taslağı' }), 'kitap');
  assert.equal(ajanOnerisiKonusu({ ajan: 'lore-arastirmacisi', baslik: 'Liman maddesi' }), 'viki');
  assert.equal(ajanOnerisiKonusu({ ajan: 'merch-tasarimcisi', baslik: 'Tişört çizimi' }), 'merch');
});

test('karar türünden konu', () => {
  for (const t of ['kitapBolumu', 'kitapBolumuSil', 'kitapBirlestir', 'bolumTasi']) assert.equal(kararTuruKonusu(t), 'kitap');
  for (const t of ['oyunKarti', 'gddBolumu', 'yeniOyun']) assert.equal(kararTuruKonusu(t), 'oyun');
  for (const t of ['bolumYaz', 'alanaYaz', 'baslikDegistir', 'yeniMadde', 'donem', 'sil']) assert.equal(kararTuruKonusu(t), 'viki');
  assert.equal(kararTuruKonusu('ilhamEkle'), 'merch');
  assert.equal(kararTuruKonusu('markaKarti'), 'merch');
  assert.equal(kararTuruKonusu('bilinmeyen'), 'diger');
});

test('karar dosyasının konuları sekme sırasıyla, tekrarsız', () => {
  assert.deepEqual(kararKonulari(['bolumYaz', 'kitapBolumu', 'oyunKarti', 'bolumSil']), ['oyun', 'viki', 'kitap']);
  assert.deepEqual(kararKonulari(['ilhamEkle']), ['merch']);
  assert.deepEqual(kararKonulari([]), ['diger']);
});

test('İşler: Kemal yazan açık iş gösterilmez, ajansın işleri ve bitenler ayrı', () => {
  const is = (id: string, kimde: string, ek: Partial<AjansIsi> = {}): AjansIsi => ({ id, metin: id, durum: 'yeni', kimde, ...ek } as AjansIsi);
  const o = oebekle([
    is('a', 'Kemal'), is('b', 'Kemal', { konu: 'Bekletilen' }), is('c', 'viki-editoru'),
    is('d', 'Kemal', { durum: 'bitti' }), is('e', 'Kems')
  ], new Set(['e']));
  assert.deepEqual(o.ajansta.map(i => i.id), ['c']);
  assert.deepEqual(o.biten.map(i => i.id).sort(), ['d', 'e']);
});
