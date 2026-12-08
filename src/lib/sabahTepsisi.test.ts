import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onemliSonuclar, tekSatirUyari } from './sabahTepsisi';
import type { TurAjani } from './geceTuru';

const ad = (l: TurAjani[]) => l.map(a => a.ajan);

test('onaya düşen, kararı verilmemiş iş en önde; sonra kararı verilmiş; sonra onaysız ürün', () => {
  const ajanlar: TurAjani[] = [
    { ajan: 'a', durum: 'uretti', ozet: 'onaysız' },
    { ajan: 'b', durum: 'uretti', oneri: 'o-b' },
    { ajan: 'c', durum: 'uretti', oneri: 'o-c' },
    { ajan: 'd', durum: 'uretti', oneri: 'o-d' },
  ];
  const { one, kalan } = onemliSonuclar(ajanlar, { 'o-b': { durum: 'uygula' } });
  assert.deepEqual(ad(one), ['c', 'd', 'b']);
  assert.deepEqual(ad(kalan), ['a']);
});

test('iş bulamayan ve atlanan ajan sonuç sayılmaz', () => {
  const { one, kalan } = onemliSonuclar([
    { ajan: 'x', durum: 'is-yok' },
    { ajan: 'y', durum: 'atlandi', oneri: 'o-y' },
    { ajan: 'z', durum: 'uretti' },
  ], {});
  assert.deepEqual(ad(one), ['z']);
  assert.deepEqual(kalan, []);
});

test('aynı önemde dosyadaki sıra korunur, en çok üç tane öne çıkar', () => {
  const ajanlar: TurAjani[] = ['1', '2', '3', '4', '5'].map(n => ({ ajan: n, durum: 'uretti', oneri: `o${n}` }));
  const { one, kalan } = onemliSonuclar(ajanlar, {});
  assert.deepEqual(ad(one), ['1', '2', '3']);
  assert.deepEqual(ad(kalan), ['4', '5']);
});

test('boş tur ve boş öneri kimliği', () => {
  assert.deepEqual(onemliSonuclar([], {}), { one: [], kalan: [] });
  const { one } = onemliSonuclar([
    { ajan: 'bos', durum: 'uretti', oneri: '  ' },
    { ajan: 'dolu', durum: 'uretti', oneri: 'o1' },
  ], {});
  assert.deepEqual(ad(one), ['dolu', 'bos']);
});

test('girdi dizisi değişmez', () => {
  const ajanlar: TurAjani[] = [{ ajan: 'a', durum: 'uretti' }, { ajan: 'b', durum: 'uretti', oneri: 'o' }];
  const kopya = JSON.parse(JSON.stringify(ajanlar));
  onemliSonuclar(ajanlar, {});
  assert.deepEqual(ajanlar, kopya);
});

test('uyarı tek satır olur; yoksa boş', () => {
  assert.equal(tekSatirUyari('Cloudflare görsel hakkı doldu · Canva hakkı doldu'), 'Cloudflare görsel hakkı doldu · Canva hakkı doldu');
  assert.equal(tekSatirUyari(undefined), '');
  assert.equal(tekSatirUyari('  '), '');
});
