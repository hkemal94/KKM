import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haftalikFark, kanalSatiri, kaydedilecekler, kisaSayi } from './kanalSatiri';

test('kanalSatiri: kısa sayı', () => {
  assert.deepEqual([0, 90, 1234, 9999, 10_000, 12_345, 999_999, 1_250_000].map(kisaSayi), ['0', '90', '1.234', '9.999', '10 B', '12,3 B', '999,9 B', '1,2 Mn']);
});

test('kanalSatiri: canlı sayı elle girileni geçer; canlı yoksa son ölçüm gününü taşır', () => {
  const l = [{ tarih: '2026-12-26', takipci: 90, erisim: 40 }, { tarih: '2026-12-19', takipci: 80 }];
  assert.deepEqual(kanalSatiri(l, { takipci: 95 }, '2027-01-02'), { takipci: 95, erisim: 40, hafta: 5 });
  assert.deepEqual(kanalSatiri(l, { not: 'Bağlı değil' }, '2027-01-02'), { takipci: 90, erisim: 40, hafta: 10, olcumGunu: '2026-12-26', not: 'Bağlı değil' });
  assert.deepEqual(kanalSatiri(undefined, { takipci: 0, goruntulenme: 7 }, '2027-01-02'), { takipci: 0, goruntulenme: 7 });
  assert.deepEqual(kanalSatiri([], { takipciGizli: true }, '2027-01-02'), { takipciGizli: true });
  assert.deepEqual(kanalSatiri(undefined, undefined, '2027-01-02'), {});
});

test('kanalSatiri: 7 gün değişimi yalnız 7–13 gün eski ölçümle', () => {
  const o = (tarih: string) => [{ tarih, takipci: 10 }];
  assert.equal(haftalikFark(o('2026-12-20'), 12, '2026-12-27'), 2);
  assert.equal(haftalikFark(o('2026-12-14'), 8, '2026-12-27'), -2);
  assert.equal(haftalikFark(o('2026-12-21'), 12, '2026-12-27'), undefined);
  assert.equal(haftalikFark(o('2026-12-13'), 12, '2026-12-27'), undefined);
  assert.equal(haftalikFark(o('2026-12-20'), undefined, '2026-12-27'), undefined);
});

test('bugünkü sayıları kaydet: yalnız canlı okunan ve bugün yazılmamış takipçi; görüntülenmenin günü satıra geçer', () => {
  const l = [{ kanal: 'instagram', canli: { takipci: 20 }, olcumler: [{ tarih: '2026-12-25', takipci: 15 }] }, { kanal: 'youtube', canli: { takipci: 9 }, olcumler: [{ tarih: '2027-01-01', takipci: 9 }] }, { kanal: 'x' }];
  assert.deepEqual(kaydedilecekler(l, '2027-01-01'), [{ kanal: 'instagram', takipci: 20 }]);
  const s = kanalSatiri(l[0].olcumler, { takipci: 20, goruntulenme: 412, goruntulenmeGunu: 28 }, '2027-01-01');
  assert.deepEqual([s.hafta, s.goruntulenme, s.goruntulenmeGunu], [5, 412, 28]);
});
