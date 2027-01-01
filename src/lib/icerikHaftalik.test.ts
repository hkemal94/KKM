// İçeriğin haftası: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isoHaftaKodu } from './icerikHaftalik';

test('icerikHaftalik: ISO hafta Pazartesi başlar, yıl sınırında doğru yıl', () => {
  assert.equal(isoHaftaKodu(new Date(2026, 11, 3)), '2026-W49');  // Perşembe
  assert.equal(isoHaftaKodu(new Date(2026, 10, 30)), '2026-W49'); // Pazartesi
  assert.equal(isoHaftaKodu(new Date(2026, 11, 6)), '2026-W49');  // Pazar
  assert.equal(isoHaftaKodu(new Date(2026, 11, 7)), '2026-W50');
  assert.equal(isoHaftaKodu(new Date(2027, 0, 1)), '2026-W53');   // Cuma, 2026'nın son haftası
  assert.equal(isoHaftaKodu(new Date(2027, 0, 4)), '2027-W01');
});
