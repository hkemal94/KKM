import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adayAdi, buyukPulMu, oyunAnahtariGecerli, pulAdi, pulDegistir, pulDurumu, pullariCoz, pulOyunuKimligi, pulOzeti } from './pullar';

// Tur serisi (5 Aralık, Kemal: minigolfte "Her tur kendi pullarını versin")
const ham = JSON.stringify({
  oyunlar: [
    { id: 'kart', ad: 'Kart', baslangic: '2026-01' },
    { id: 'mg', ad: 'Minigolf', duzen: 'tur', baslangic: '2027-01', turlar: [{ id: 'stadyum', ad: 'Stadyum Turu' }, { id: 'fener', ad: 'Fener' }, { id: 'Kötü Kimlik' }] },
  ],
  pullar: {
    kart: { '2026-01': { durum: 'onayli' }, 'stadyum-1': { durum: 'taslak' } },
    mg: { 'stadyum-1': { durum: 'taslak', gorsel: 'a.jpg' }, 'stadyum-buyuk': { durum: 'onayli' }, '2027-01': { durum: 'taslak' }, 'deniz-1': { durum: 'taslak' } },
  },
  adaylar: { mg: { '2027-04': { durum: 'taslak', gorsel: 'b.jpg' } } },
  ozel: 'kalır',
});

test('ay düzeni aynen kalır, tur düzeni yalnız kendi turlarının pullarını okur', () => {
  const d = pullariCoz(ham);
  assert.equal(d.oyunlar[0].duzen, 'ay');
  assert.deepEqual(Object.keys(d.pullar.kart), ['2026-01']);
  const mg = d.oyunlar[1];
  assert.equal(mg.duzen, 'tur');
  assert.equal(mg.baslangic, null);
  assert.deepEqual(mg.turlar.map(t => t.id), ['stadyum', 'fener']);
  assert.deepEqual(Object.keys(d.pullar.mg).sort(), ['stadyum-1', 'stadyum-buyuk']);
  assert.deepEqual(pulOzeti(d.pullar.mg), { tasarlandi: 2, onayli: 1, bekliyor: 1 });
  assert.equal(d.adaylar.mg['2027-04'].gorsel, 'b.jpg');
  assert.equal(d.adaylar.kart, undefined);
});

test('anahtar ve ad', () => {
  const mg = pullariCoz(ham).oyunlar[1];
  assert.equal(oyunAnahtariGecerli(mg, 'fener-3'), true);
  assert.equal(oyunAnahtariGecerli(mg, 'fener-4'), false);
  assert.equal(pulAdi('stadyum-2', mg), 'Stadyum Turu · 2. pul');
  assert.equal(pulAdi('fener-buyuk', mg), 'Fener · büyük pul');
  assert.equal(pulAdi('2026-01'), 'Ocak 2026 · aylık pul');
  assert.equal(buyukPulMu('stadyum-buyuk'), true);
  assert.equal(buyukPulMu('2027-Q2'), true);
  assert.equal(buyukPulMu('stadyum-1'), false);
  assert.equal(adayAdi('2027-04'), 'Aday · eski Nisan 2027 taslağı');
  assert.equal(adayAdi('2027-Q2'), 'Aday · eski Nisan–Haziran 2027 büyük pulu taslağı');
});

test('tur pulunu onaylamak yalnız o pulu değiştirir, öbür alanlar kalır', () => {
  const yeni = JSON.parse(pulDegistir(ham, 'mg', 'stadyum-1', { durum: 'onayli', canva: '' }, new Date('2026-12-05T00:00:00Z')));
  assert.deepEqual(yeni.pullar.mg['stadyum-1'], { durum: 'onayli', gorsel: 'a.jpg', onayTarihi: '2026-12-05T00:00:00.000Z' });
  assert.deepEqual(yeni.adaylar, JSON.parse(ham).adaylar);
  assert.equal(yeni.ozel, 'kalır');
  assert.equal(yeni.oyunlar[1].duzen, 'tur');
  assert.equal(yeni.guncellendi, '2026-12-05T00:00:00.000Z');
});

test('jenerik: adaylardaki seri dışı pul işareti okunur', () => {
  const d = pullariCoz(JSON.stringify({ oyunlar: [{ id: 'minigolf', ad: 'M', duzen: 'tur', turlar: [{ id: 'fener', ad: 'F' }] }], pullar: {}, adaylar: { minigolf: { '2027-05': { durum: 'taslak', gorsel: 'a.jpg', jenerik: true }, '2027-06': { durum: 'taslak', gorsel: 'b.jpg' } } } }));
  assert.equal(d.adaylar.minigolf['2027-05'].jenerik, true);
  assert.equal(d.adaylar.minigolf['2027-06'].jenerik, undefined);
});

test('oyun sayfasındaki pul özeti: tur düzeni, jenerik ve bağsız adaylar; ay düzeni', () => {
  const d = pullariCoz(JSON.stringify({
    oyunlar: [
      { id: 'minigolf', ad: 'M', duzen: 'tur', turlar: [{ id: 'stadyum', ad: 'Stadyum Turu' }, { id: 'fener', ad: 'Fener' }] },
      { id: 'kart-oyunu', ad: 'K', baslangic: '2027-01' },
    ],
    pullar: {
      minigolf: { 'stadyum-1': { durum: 'onayli' }, 'stadyum-2': { durum: 'onayli' }, 'stadyum-3': { durum: 'onayli' }, 'stadyum-buyuk': { durum: 'onayli' }, 'fener-1': { durum: 'onayli' }, 'fener-2': { durum: 'taslak' } },
      'kart-oyunu': { '2027-01': { durum: 'onayli' }, '2027-02': { durum: 'taslak' } },
    },
    adaylar: { minigolf: { '2027-05': { durum: 'taslak', jenerik: true }, '2027-06': { durum: 'taslak', jenerik: true }, '2027-07': { durum: 'taslak' } } },
  }));
  assert.deepEqual(pulDurumu(d, 'minigolf'), ['Stadyum Turu: 4/4 onaylı', 'Fener: 1/4 onaylı · 1 taslak', 'Jenerik pul (seri dışı): 2', 'Seriye bağlanmamış taslak: 1']);
  assert.deepEqual(pulDurumu(d, 'kart-oyunu'), ['Onaylı 1 · taslak 1', 'Başlangıç: Ocak 2027']);
  assert.deepEqual(pulDurumu(d, 'yok'), []);
  assert.equal(pulOyunuKimligi('hkemal94/DondurmaciKizlar'), 'dondurmaci-kizlar');
  assert.equal(pulOyunuKimligi('https://github.com/hkemal94/DK-Lite'), 'dk-lite');
  assert.equal(pulOyunuKimligi('hkemal94/baska'), null);
});
