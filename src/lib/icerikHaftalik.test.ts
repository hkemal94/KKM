// Haftalık taslak sayacı (İçerik → Profiller, Kems Company kartı): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haftaTaslakSayisi, isoHaftaAnahtari } from './icerikHaftalik';

const s = (tarih: string, ek: Partial<{ profil: string; tur: string; kaynak: string }> = {}) =>
  ({ profil: 'kems-company', tur: 'gonderi', kaynak: 'sosyal-medya-yapimcisi', tarih, ...ek });

test('icerikHaftalik: ISO hafta Pazartesi başlar, yıl sınırında doğru yıl', () => {
  assert.equal(isoHaftaAnahtari(new Date(2026, 11, 3)), '2026-H49');  // Perşembe
  assert.equal(isoHaftaAnahtari(new Date(2026, 10, 30)), '2026-H49'); // Pazartesi
  assert.equal(isoHaftaAnahtari(new Date(2026, 11, 6)), '2026-H49');  // Pazar
  assert.equal(isoHaftaAnahtari(new Date(2026, 11, 7)), '2026-H50');
  assert.equal(isoHaftaAnahtari(new Date(2027, 0, 1)), '2026-H53');   // Cuma, 2026'nın son haftası
});

test('icerikHaftalik: yalnız bu hafta ajansın açtığı gönderiler sayılır', () => {
  const simdi = new Date(2026, 11, 3, 12);
  const l = [
    s(new Date(2026, 10, 30, 3).toISOString()),                    // bu hafta
    s(new Date(2026, 11, 2, 3).toISOString(), {}),                 // bu hafta
    s(new Date(2026, 11, 2, 3).toISOString(), { kaynak: 'kemal' }), // Kemal'in, sayılmaz
    s(new Date(2026, 11, 2, 3).toISOString(), { tur: 'video' }),    // gönderi değil
    s(new Date(2026, 11, 2, 3).toISOString(), { profil: 'eylul-altunkaya' }),
    s(new Date(2026, 10, 29, 23).toISOString()),                    // geçen hafta (Pazar)
    s('bozuk tarih'),
  ];
  assert.equal(haftaTaslakSayisi(l, 'kems-company', simdi), 2);
  assert.equal(haftaTaslakSayisi(l, 'kems-company', new Date(2026, 11, 7, 9)), 0);
  assert.equal(haftaTaslakSayisi([], 'kems-company', simdi), 0);
});

test('icerikHaftalik: kaynağı yazmayan satır ajansınki sayılmaz', () => {
  const l = [{ profil: 'kems-company', tur: 'gonderi', tarih: new Date(2026, 11, 3).toISOString() }];
  assert.equal(haftaTaslakSayisi(l, 'kems-company', new Date(2026, 11, 3, 12)), 0);
});
