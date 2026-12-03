// Profil kartındaki takipçi ve erişim: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bugunGunu, dosyaCoz, farkYazisi, kanalOzeti, olcumEkle, olcumGunuYazisi, sayiOku, type SayiDosyasi } from './profilSayilari';

test('profilSayilari: ölçüm yoksa özet yok (veri yok)', () => {
  assert.equal(kanalOzeti(undefined), undefined);
  assert.equal(kanalOzeti([]), undefined);
});

test('profilSayilari: son ölçüm ve önceki ölçüme göre fark', () => {
  const o = kanalOzeti([
    { tarih: '2026-12-01', takipci: 100, erisim: 500 },
    { tarih: '2026-11-20', takipci: 90 },
    { tarih: '2026-12-03', takipci: 95 },
  ]);
  assert.deepEqual(o, {
    sonTarih: '2026-12-03',
    takipci: { deger: 95, tarih: '2026-12-03', fark: -5 },
    erisim: { deger: 500, tarih: '2026-12-01' },
  });
  assert.deepEqual(kanalOzeti([{ tarih: '2026-12-01', erisim: 7 }]), { sonTarih: '2026-12-01', erisim: { deger: 7, tarih: '2026-12-01' } });
});

test('profilSayilari: ölçüm ekleme, aynı gün üstüne yazar, boş sayı eskisi kalır', () => {
  const bos: SayiDosyasi = { profiller: {} };
  const a = olcumEkle(bos, 'p1', 'instagram', { tarih: '2026-12-01', takipci: 10, erisim: 50 });
  assert.deepEqual(a.profiller, { p1: { instagram: [{ tarih: '2026-12-01', takipci: 10, erisim: 50 }] } });
  const b = olcumEkle(a, 'p1', 'instagram', { tarih: '2026-12-01', takipci: 12 });
  assert.deepEqual(b.profiller.p1.instagram, [{ tarih: '2026-12-01', takipci: 12, erisim: 50 }]);
  const c = olcumEkle(b, 'p1', 'x', { tarih: '2026-11-30', erisim: 3 });
  assert.deepEqual(Object.keys(c.profiller.p1).sort(), ['instagram', 'x']);
  const d = olcumEkle(c, 'p1', 'instagram', { tarih: '2026-11-25', takipci: 8 });
  assert.deepEqual(d.profiller.p1.instagram.map(x => x.tarih), ['2026-11-25', '2026-12-01']);
  // sayı yok ya da gün bozuk: dosya aynen
  assert.equal(olcumEkle(a, 'p1', 'instagram', { tarih: '2026-12-02' }), a);
  assert.equal(olcumEkle(a, 'p1', 'instagram', { tarih: '3 Aralık', takipci: 1 }), a);
  assert.equal(olcumEkle(a, 'p1', 'instagram', { tarih: '2026-12-02', takipci: -1 }), a);
  assert.deepEqual(bos, { profiller: {} });
});

test('profilSayilari: dosya çözme bozuk satırları atlar', () => {
  assert.deepEqual(dosyaCoz(null), { profiller: {} });
  assert.deepEqual(dosyaCoz({ guncellendi: 'x', profiller: { p1: { instagram: [
    { tarih: '2026-12-02', takipci: 5 }, { tarih: '2026-12-01', erisim: 3, takipci: 'çok' }, { tarih: 'dün', takipci: 1 }, { tarih: '2026-12-03' },
  ], x: 'bozuk' }, p2: { tiktok: [] } } }), { guncellendi: 'x', profiller: { p1: { instagram: [{ tarih: '2026-12-01', erisim: 3 }, { tarih: '2026-12-02', takipci: 5 }] } } });
});

test('profilSayilari: kutudaki yazı, gün ve fark yazısı', () => {
  assert.equal(sayiOku(''), undefined);
  assert.equal(sayiOku(' 1.234 '), 1234);
  assert.equal(sayiOku('12 500'), 12500);
  assert.equal(sayiOku('-3'), null);
  assert.equal(sayiOku('4,5'), null);
  assert.equal(bugunGunu(new Date('2026-12-02T22:30:00Z')), '2026-12-03');
  assert.equal(olcumGunuYazisi('2026-12-03'), '3 Aralık 2026');
  assert.equal(farkYazisi(1200), '+1.200');
  assert.equal(farkYazisi(-5), '−5');
  assert.equal(farkYazisi(0), '0');
});
