import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kucukResim, pulDegistir, pullariCoz } from './pullar';
import {
  bugunMu, kararUygulaKayit, kisaPulAdi, onayPanosu, onaylananlar, onaylananlarMetni, panoSayaci,
  pulKararlariniUygula, yenidenBekleyenler, yenidenIstekMetni,
} from './pulOnayPanosu';

// Onay panosu (7 Aralık, Kemal; Ajan Kolu: taslak pulları hızlı onaylasın)
const ham = JSON.stringify({
  _aciklama: 'kalır',
  oyunlar: [
    { id: 'kart', ad: 'Kart', baslangic: '2027-01' },
    { id: 'mg', ad: 'Minigolf', duzen: 'tur', turlar: [{ id: 'stadyum', ad: 'Stadyum Turu' }, { id: 'fener', ad: 'Fener' }] },
  ],
  pullar: {
    kart: {
      '2028-Q4': { durum: 'taslak', gorsel: 'q4.jpg', onizleme: 'pullar-onizleme/kart/2028-Q4.jpg', canva: 'https://www.canva.com/x', not: 'n' },
      '2028-10': { durum: 'taslak', gorsel: 'ekim.jpg' },
      '2028-12': { durum: 'taslak', gorsel: 'aralik.jpg', yeniden: true, yenidenTarihi: '2026-12-06T10:00:00.000Z' },
      '2028-01': { durum: 'onayli', onayTarihi: '2026-12-07T09:00:00.000Z', canva: 'https://www.canva.com/y' },
      '2028-02': { durum: 'onayli', onayTarihi: '2026-12-01T09:00:00.000Z' },
      '2028-03': { durum: 'onayli' },
    },
    mg: {
      'fener-1': { durum: 'taslak' },
      'stadyum-buyuk': { durum: 'taslak' },
      'stadyum-2': { durum: 'taslak' },
    },
  },
});

test('pano yalnız yeniden istenmemiş taslakları, takvim ve tur sırasıyla gösterir', () => {
  const d = pullariCoz(ham);
  const l = onayPanosu(d);
  assert.deepEqual(l.map(p => `${p.oyun.id}:${p.anahtar}`), ['kart:2028-10', 'kart:2028-Q4', 'mg:stadyum-2', 'mg:stadyum-buyuk', 'mg:fener-1']);
  assert.equal(l[0].baslik, 'Ekim 2028');
  assert.equal(l[0].buyuk, false);
  assert.equal(l[1].baslik, 'Ekim–Aralık 2028');
  assert.equal(l[1].buyuk, true);
  assert.deepEqual(l[2].tur, { ad: 'Stadyum Turu', sira: 1, pulSirasi: 2 });
  assert.deepEqual(l[3].tur, { ad: 'Stadyum Turu', sira: 1 });
  assert.deepEqual(l[4].tur, { ad: 'Fener', sira: 2, pulSirasi: 1 });
  assert.deepEqual(yenidenBekleyenler(d).map(p => p.anahtar), ['2028-12']);
});

test('okuma yeni alanları taşır; küçük resimde önce önizleme', () => {
  const d = pullariCoz(ham);
  assert.equal(d.pullar.kart['2028-12'].yeniden, true);
  assert.equal(d.pullar.kart['2028-01'].onayTarihi, '2026-12-07T09:00:00.000Z');
  assert.equal(kucukResim(d.pullar.kart['2028-Q4']), 'pullar-onizleme/kart/2028-Q4.jpg');
  assert.equal(kucukResim(d.pullar.kart['2028-10']), 'ekim.jpg');
  assert.equal(kucukResim(undefined), undefined);
});

test('sayaç: kalan taslak, bugün onaylanan, yeniden istenen', () => {
  const d = pullariCoz(ham);
  const bugun = new Date('2026-12-07T09:00:00.000Z');
  assert.deepEqual(panoSayaci(d, bugun), { kalan: 5, bugunOnaylanan: 1, yeniden: 1 });
  assert.equal(bugunMu(undefined, bugun), false);
  assert.equal(bugunMu('bozuk', bugun), false);
});

test('onaylananlar en yeni üstte; düz metin Canva bağlantısını taşır', () => {
  const l = onaylananlar(pullariCoz(ham));
  assert.deepEqual(l.map(p => p.anahtar), ['2028-01', '2028-02']);
  const metin = onaylananlarMetni(l).split('\n');
  assert.equal(metin.length, 2);
  assert.ok(metin[0].startsWith('Kart · Ocak 2028 · aylık pul · 2028-01 · onay '));
  assert.ok(metin[0].endsWith(' · https://www.canva.com/y'));
  assert.ok(!metin[1].includes('canva'));
});

test('kararlar tek yazmada: onay ve yeniden yazılır, taslak olmayan ve kayıtta olmayan atlanır', () => {
  const zaman = new Date('2026-12-07T12:00:00.000Z');
  const r = pulKararlariniUygula(ham, [
    { oyunId: 'kart', anahtar: '2028-10', karar: 'onay' },
    { oyunId: 'kart', anahtar: '2028-Q4', karar: 'yeniden' },
    { oyunId: 'kart', anahtar: '2028-01', karar: 'onay' },
    { oyunId: 'kart', anahtar: '2099-01', karar: 'onay' },
    { oyunId: 'yok', anahtar: '2028-10', karar: 'onay' },
  ], zaman);
  assert.equal(r.uygulanan.length, 2);
  assert.equal(r.atlanan.length, 3);
  const j = JSON.parse(r.metin);
  assert.equal(j._aciklama, 'kalır');
  assert.equal(j.guncellendi, zaman.toISOString());
  assert.deepEqual(j.pullar.kart['2028-10'], { durum: 'onayli', gorsel: 'ekim.jpg', onayTarihi: zaman.toISOString() });
  const q4 = j.pullar.kart['2028-Q4'];
  assert.equal(q4.durum, 'taslak');
  assert.equal(q4.yeniden, true);
  assert.equal(q4.yenidenTarihi, zaman.toISOString());
  assert.equal(q4.onizleme, 'pullar-onizleme/kart/2028-Q4.jpg');
  assert.equal(j.pullar.kart['2028-01'].onayTarihi, '2026-12-07T09:00:00.000Z');
  assert.ok(!('yok' in j.pullar));
  assert.ok(!r.metin.includes('undefined'));
  // hiçbir karar tutmazsa dosya olduğu gibi kalır
  assert.equal(pulKararlariniUygula(ham, [{ oyunId: 'kart', anahtar: '2028-01', karar: 'onay' }]).metin, ham);
});

test('yeniden istenmiş pul onaylanınca yeniden alanları çıkar', () => {
  const r = pulKararlariniUygula(ham, [{ oyunId: 'kart', anahtar: '2028-12', karar: 'onay' }]);
  const p = JSON.parse(r.metin).pullar.kart['2028-12'];
  assert.equal(p.durum, 'onayli');
  assert.ok(!('yeniden' in p) && !('yenidenTarihi' in p));
  const k = kararUygulaKayit({ durum: 'taslak', yeniden: true, yenidenTarihi: 'x' }, 'onay');
  assert.ok(!('yeniden' in k) && k.durum === 'onayli' && !!k.onayTarihi);
  assert.equal(kararUygulaKayit({ durum: 'taslak' }, 'yeniden').yeniden, true);
});

test('panelden onaylanınca da onay anı yazılır; onaydan çıkınca silinir', () => {
  const zaman = new Date('2026-12-07T13:00:00.000Z');
  const a = JSON.parse(pulDegistir(ham, 'kart', '2028-10', { durum: 'onayli', canva: '' }, zaman)).pullar.kart['2028-10'];
  assert.equal(a.onayTarihi, zaman.toISOString());
  const b = JSON.parse(pulDegistir(ham, 'kart', '2028-01', { durum: 'onayli', canva: 'https://www.canva.com/y' }, zaman)).pullar.kart['2028-01'];
  assert.equal(b.onayTarihi, '2026-12-07T09:00:00.000Z');
  const c = JSON.parse(pulDegistir(ham, 'kart', '2028-01', { durum: 'taslak', canva: '' }, zaman)).pullar.kart['2028-01'];
  assert.ok(!('onayTarihi' in c));
});

test('kısa ad ve istek metni', () => {
  const d = pullariCoz(ham);
  assert.equal(kisaPulAdi('2028-Q1', d.oyunlar[0]), 'Ocak–Mart 2028');
  assert.equal(kisaPulAdi('fener-buyuk', d.oyunlar[1]), 'Fener');
  assert.equal(yenidenIstekMetni(d.oyunlar[0], '2028-10'), 'Pul yeniden yapılsın: Kart 2028-10 (Ekim 2028 · aylık pul; Pullar → Onay panosu)');
});
