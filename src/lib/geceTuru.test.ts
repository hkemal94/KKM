import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gorselYolu, kuyrukKur } from './geceTuru';

const yol = 'gorseller/2026-12-03/pul-x.png';
const onizleme = 'onizleme/gorseller/2026-12-03/pul-x.jpg';

test('küçük yerde önizleme varsa o indirilir', () => {
  assert.equal(gorselYolu({ yol, onizleme }, 'kucuk'), onizleme);
});

test('büyük hâlde her zaman asıl görsel indirilir', () => {
  assert.equal(gorselYolu({ yol, onizleme }, 'buyuk'), yol);
  assert.equal(gorselYolu({ yol }, 'buyuk'), yol);
});

test('önizlemesi olmayan eski turda küçük yerde de asıl görsel', () => {
  assert.equal(gorselYolu({ yol }, 'kucuk'), yol);
  assert.equal(gorselYolu({ yol, onizleme: '  ' }, 'kucuk'), yol);
  assert.equal(gorselYolu({ yol, onizleme: 3 as unknown as string }, 'kucuk'), yol);
});

test('önizleme yolunun başındaki eğik çizgi ve boşluk atılır', () => {
  assert.equal(gorselYolu({ yol, onizleme: ` /${onizleme} ` }, 'kucuk'), onizleme);
});

// Görsel kuyruğu (3 Aralık): önce yazılar, sonra en çok 2 görsel birden
const elle = () => {
  const isler: Array<{ ad: string; bitir: () => void }> = [];
  const is = (ad: string) => () => new Promise<string>(coz => { isler.push({ ad, bitir: () => coz(ad) }); });
  return { isler, is };
};
const sonraki = () => new Promise(r => setTimeout(r, 0));

test('kapı açılmadan hiçbir görsel inmeye başlamaz', async () => {
  const k = kuyrukKur(2);
  const { isler, is } = elle();
  void k.ekle(is('a'));
  void k.ekle(is('b'));
  await sonraki();
  assert.equal(isler.length, 0);
  assert.deepEqual(k.durum(), { acik: false, calisan: 0, bekleyen: 2 });
});

test('kapı açılınca aynı anda en çok 2 görsel iner, biten yerine sıradaki girer', async () => {
  const k = kuyrukKur(2);
  const { isler, is } = elle();
  const sozler = ['a', 'b', 'c', 'd'].map(ad => k.ekle(is(ad)));
  k.ac();
  await sonraki();
  assert.deepEqual(isler.map(i => i.ad), ['a', 'b']);
  isler[0].bitir();
  assert.equal(await sozler[0], 'a');
  await sonraki();
  assert.deepEqual(isler.map(i => i.ad), ['a', 'b', 'c']);
  isler[1].bitir(); isler[2].bitir();
  await Promise.all([sozler[1], sozler[2]]);
  await sonraki();
  assert.deepEqual(isler.map(i => i.ad), ['a', 'b', 'c', 'd']);
  isler[3].bitir();
  assert.equal(await sozler[3], 'd');
  await sonraki();
  assert.deepEqual(k.durum(), { acik: true, calisan: 0, bekleyen: 0 });
});

test('inemeyen görsel sırayı tıkamaz; kapıyı ikinci açmak bir şey değiştirmez', async () => {
  const k = kuyrukKur(1);
  k.ac(); k.ac();
  const hata = k.ekle(() => Promise.reject(new Error('404')));
  const iyi = k.ekle(() => Promise.resolve('tamam'));
  await assert.rejects(hata, /404/);
  assert.equal(await iyi, 'tamam');
  const esZamanli = k.ekle(() => { throw new Error('anında'); });
  await assert.rejects(esZamanli, /anında/);
  assert.equal(await k.ekle(() => Promise.resolve('sonra')), 'sonra');
});
