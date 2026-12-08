// Haftalık taslak sayacı (İçerik → Profiller, Kems Company kartı): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haftaAraligiYazisi, haftaKaydir, haftaKoduCoz, haftaninTaslaklari, haftaPazartesi, haftaTaslakSayisi, isoHaftaKodu } from './icerikHaftalik';

const s = (tarih: string, ek: Partial<{ profil: string; tur: string; kaynak: string; hafta: string }> = {}) =>
  ({ profil: 'kems-company', tur: 'gonderi', kaynak: 'sosyal-medya-yapimcisi', tarih, ...ek });

test('icerikHaftalik: ISO hafta Pazartesi başlar, yıl sınırında doğru yıl', () => {
  assert.equal(isoHaftaKodu(new Date(2026, 11, 3)), '2026-W49');  // Perşembe
  assert.equal(isoHaftaKodu(new Date(2026, 10, 30)), '2026-W49'); // Pazartesi
  assert.equal(isoHaftaKodu(new Date(2026, 11, 6)), '2026-W49');  // Pazar
  assert.equal(isoHaftaKodu(new Date(2026, 11, 7)), '2026-W50');
  assert.equal(isoHaftaKodu(new Date(2027, 0, 1)), '2026-W53');   // Cuma, 2026'nın son haftası
  assert.equal(isoHaftaKodu(new Date(2027, 0, 4)), '2027-W01');
});

test('icerikHaftalik: hafta alanı okunur, bozuğu null', () => {
  assert.equal(haftaKoduCoz('2026-W50'), '2026-W50');
  assert.equal(haftaKoduCoz('2026-w5'), '2026-W05');
  assert.equal(haftaKoduCoz('2026-H49'), '2026-W49');
  assert.equal(haftaKoduCoz('2026-W53'), '2026-W53');
  assert.equal(haftaKoduCoz('2027-W53'), null); // 2027'de 52 hafta
  assert.equal(haftaKoduCoz('2026-W00'), null);
  assert.equal(haftaKoduCoz('50. hafta'), null);
  assert.equal(haftaKoduCoz(50), null);
  assert.equal(haftaKoduCoz(undefined), null);
});

test('icerikHaftalik: Pazartesi, kaydırma ve aralık yazısı', () => {
  const p = haftaPazartesi('2026-W50');
  assert.deepEqual([p.getFullYear(), p.getMonth(), p.getDate()], [2026, 11, 7]);
  const p1 = haftaPazartesi('2027-W01');
  assert.deepEqual([p1.getFullYear(), p1.getMonth(), p1.getDate()], [2027, 0, 4]);
  assert.equal(haftaKaydir('2026-W53', 1), '2027-W01');
  assert.equal(haftaKaydir('2027-W01', -1), '2026-W53');
  assert.equal(haftaKaydir('2026-W49', 0), '2026-W49');
  assert.equal(haftaAraligiYazisi('2026-W50', new Date(2026, 11, 8)), '7–13 Aralık haftası');
  assert.equal(haftaAraligiYazisi('2026-W49', new Date(2026, 11, 8)), '30 Kasım–6 Aralık haftası');
  assert.equal(haftaAraligiYazisi('2026-W53', new Date(2026, 11, 8)), '28 Aralık–3 Ocak haftası 2027');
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

test('icerikHaftalik: hafta alanı varsa açılış günü yerine o sayılır', () => {
  const simdi = new Date(2026, 11, 3, 12); // 2026-W49
  const l = [
    s(new Date(2026, 11, 2).toISOString(), { hafta: '2026-W50' }), // bu hafta açıldı, gelecek haftanın
    s(new Date(2026, 10, 20).toISOString(), { hafta: '2026-W49' }), // önce açıldı, bu haftanın
    s('bozuk tarih', { hafta: '2026-W49' }),                         // gün bozuk ama hafta yazılı
    s(new Date(2026, 11, 2).toISOString(), { hafta: 'bozuk' }),       // bozuk hafta: açılış günü
  ];
  assert.equal(haftaTaslakSayisi(l, 'kems-company', simdi), 3);
  assert.equal(haftaninTaslaklari(l, 'kems-company', '2026-W50').length, 1);
});

test('icerikHaftalik: kaynağı yazmayan satır ajansınki sayılmaz', () => {
  const l = [{ profil: 'kems-company', tur: 'gonderi', tarih: new Date(2026, 11, 3).toISOString() }];
  assert.equal(haftaTaslakSayisi(l, 'kems-company', new Date(2026, 11, 3, 12)), 0);
});
