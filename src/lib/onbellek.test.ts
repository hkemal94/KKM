// Paylaşılan kısa önbellek (ajansın dosyaları bir kez okunur, paylaşılır): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onbellekKur } from './onbellek';

/** Elle ilerleyen saat ve sayaçlı getirici */
function kur(sure = 1000) {
  let simdi = 0;
  const ob = onbellekKur<string>(sure, () => simdi);
  let sayac = 0;
  const getir = (deger = 'v') => () => { sayac += 1; return Promise.resolve(`${deger}${sayac}`); };
  return { ob, getir, ileri: (ms: number) => { simdi += ms; }, sayac: () => sayac };
}

test('uçuştaki istek paylaşılır: aynı anda beş isteyen tek istek', async () => {
  const { ob, getir, sayac } = kur();
  const sonuclar = await Promise.all([1, 2, 3, 4, 5].map(() => ob.al('a', getir())));
  assert.equal(sayac(), 1);
  assert.deepEqual(new Set(sonuclar), new Set(['v1']));
});

test('süre dolmadan bellekten, dolunca yeniden okunur', async () => {
  const { ob, getir, ileri, sayac } = kur(1000);
  assert.equal(await ob.al('a', getir()), 'v1');
  ileri(999);
  assert.equal(await ob.al('a', getir()), 'v1');
  ileri(1);
  assert.equal(await ob.al('a', getir()), 'v2');
  assert.equal(sayac(), 2);
});

test('ayrı anahtarlar ayrı okunur', async () => {
  const { ob, getir, sayac } = kur();
  await Promise.all([ob.al('a', getir()), ob.al('b', getir())]);
  assert.equal(sayac(), 2);
});

test('taze: bellektekini atlar, sonra gelenler yenisini paylaşır', async () => {
  const { ob, getir, sayac } = kur();
  await ob.al('a', getir());
  const taze = ob.al('a', getir(), { taze: true });
  const ardindan = ob.al('a', getir());
  assert.equal(await taze, 'v2');
  assert.equal(await ardindan, 'v2');
  assert.equal(sayac(), 2);
});

test('hata önbelleğe alınmaz: sonraki isteyen yeniden dener', async () => {
  const { ob } = kur();
  let deneme = 0;
  const bozuk = () => { deneme += 1; return deneme === 1 ? Promise.reject(new Error('GitHub 403')) : Promise.resolve('tamam'); };
  await assert.rejects(ob.al('a', bozuk), /403/);
  assert.equal(ob.boyut(), 0);
  assert.equal(await ob.al('a', bozuk), 'tamam');
  assert.equal(deneme, 2);
});

test('uçuştaki istek düşerse onu bekleyenlerin hepsi hatayı alır, kayıt kalmaz', async () => {
  const { ob } = kur();
  let deneme = 0;
  const bozuk = () => { deneme += 1; return Promise.reject(new Error('GitHub 404')); };
  const iki = [ob.al('a', bozuk), ob.al('a', bozuk)];
  for (const p of iki) await assert.rejects(p, /404/);
  assert.equal(deneme, 1);
  assert.equal(ob.boyut(), 0);
});

test('temizle: sonraki okuma sunucudan; yalnız istenen anahtar', async () => {
  const { ob, getir, sayac } = kur();
  await Promise.all([ob.al('kkm/isler.json\u0000k', getir()), ob.al('kkm/oneriler.json\u0000k', getir())]);
  ob.temizle(a => a.startsWith('kkm/isler.json\u0000'));
  await ob.al('kkm/isler.json\u0000k', getir());
  await ob.al('kkm/oneriler.json\u0000k', getir());
  assert.equal(sayac(), 3);
  ob.temizle();
  assert.equal(ob.boyut(), 0);
});

test('temizlenmeden önce başlamış eski okuma, sonradan bitse de belleğe yazılmaz', async () => {
  const { ob, getir, sayac } = kur();
  let birak: (v: string) => void = () => {};
  const bekleyen = new Promise<string>(r => { birak = r; });
  const eski = ob.al('a', () => bekleyen);
  ob.temizle('a'); // ör. arada yazıldı
  birak('eski');
  assert.equal(await eski, 'eski');
  assert.equal(await ob.al('a', getir()), 'v1');
  assert.equal(sayac(), 1);
});
