import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARACLAR, hakAltYazisi, haklariCoz, hakSatirlari, hakkiYaz, type AracHakki, type HakGirdisi } from './haklar';

// Uydurma haklar
const SIMDI = new Date(2027, 0, 10, 12, 0).getTime();
const an = (gun: number) => new Date(2027, 0, gun, 9, 30).toISOString();
const a = (id: string, d: Partial<AracHakki> = {}): AracHakki => ({ id, ad: id, kalan: null, yenilenme: null, okundu: null, kaynak: null, ...d });
const g = (d: Partial<HakGirdisi> = {}): HakGirdisi => ({ kalan: '', yenilenme: '', bitti: false, kaynak: 'Kol', ...d });

test('dosya yokken altı araç da "veri yok" satırıyla görünür', () => {
  const l = hakSatirlari([], undefined, SIMDI);
  assert.deepEqual(l.map(x => x.id), ARACLAR.map(x => x.id));
  assert.ok(l.every(x => x.kalan === null && !x.bitti && !x.eski && hakAltYazisi(x, SIMDI) === ''));
});

test('bozuk satır atlanır, bozuk alan boş kalır; tanınmayan araç sonda', () => {
  const l = haklariCoz({ araclar: [null, { ad: 'x' }, { id: 'canva', kalan: 12, okundu: 'bozuk' }, { id: 'yeni', ad: 'Yeni araç', kalan: ' 3 ', bitti: 'evet' }] });
  assert.deepEqual(l, [a('canva', { kalan: '12' }), a('yeni', { ad: 'Yeni araç', kalan: '3' })]);
  assert.equal(hakSatirlari(l, undefined, SIMDI).at(-1)!.ad, 'Yeni araç');
  assert.deepEqual([haklariCoz(null), haklariCoz({ araclar: 3 })], [[], []]);
});

test('eskiyen sayı: 8 günden eski ya da yenilenme günü geçmiş', () => {
  const eski = (d: Partial<AracHakki>) => hakSatirlari([a('canva', { kalan: '5', ...d })], undefined, SIMDI).find(x => x.id === 'canva')!.eski;
  assert.deepEqual([eski({ okundu: an(3) }), eski({ okundu: an(1) })], [false, true]);
  assert.deepEqual([eski({ okundu: an(8), yenilenme: '2027-01-09' }), eski({ okundu: an(9), yenilenme: '2027-01-09' }), eski({ okundu: an(8), yenilenme: '2027-02-01' }), eski({ okundu: an(8), yenilenme: 'her ay' })], [true, false, false, false]);
});

test('biten üstte; limit uyarısındaki "hakkı doldu" satırı da bitmiş sayar, başka uyarı saymaz', () => {
  const uyari = 'Kullanım sınırı yaklaştı, Canva sırada.\nGemini örnek-model hakkı doldu (10.01 09:00); yarın yenilenir.\nFlowchart hakkı doldu (x)';
  const l = hakSatirlari([a('flow', { kalan: '0', bitti: true }), a('gemini', { kalan: '10' })], uyari, SIMDI);
  assert.deepEqual(l.filter(x => x.bitti).map(x => [x.id, x.uyari]), [['gemini', 'Gemini örnek-model hakkı doldu (10.01 09:00); yarın yenilenir.'], ['flow', undefined]]);
  assert.deepEqual(l.slice(0, 2).map(x => x.id), ['gemini', 'flow']);
});

test('yazma: dosya yoksa altı araçla açılır; okundu ve kaynak kendiliğinden dolar', () => {
  const d = JSON.parse(hakkiYaz(null, 'canva', g({ kalan: ' 12 / 50 ', yenilenme: '2027-02-01' }), new Date(SIMDI)));
  assert.equal(d.araclar.length, ARACLAR.length);
  assert.deepEqual(d.araclar.find((x: AracHakki) => x.id === 'canva'), { id: 'canva', ad: 'Canva', kalan: '12 / 50', yenilenme: '2027-02-01', okundu: new Date(SIMDI).toISOString(), kaynak: 'Kol' });
  assert.equal(d.araclar.find((x: AracHakki) => x.id === 'flow').kalan, null);
});

test('yazma: yalnız o aracın satırı değişir, tanınmayan alanlar durur; boş bırakınca veri yok; tanınmayan dosyaya yazılmaz', () => {
  const ham = JSON.stringify({ ek: 1, araclar: [{ id: 'flow', ad: 'Flow', kalan: '7', not: 'dur' }, { id: 'canva', ad: 'Canva', kalan: '1', bitti: true, ozel: 'x' }] });
  const d = JSON.parse(hakkiYaz(ham, 'canva', g({ kaynak: 'Kemal' }), new Date(SIMDI)));
  assert.equal(d.ek, 1);
  assert.deepEqual(d.araclar, [{ id: 'flow', ad: 'Flow', kalan: '7', not: 'dur' }, { id: 'canva', ad: 'Canva', kalan: null, ozel: 'x', yenilenme: null, okundu: null, kaynak: null }]);
  assert.equal(JSON.parse(hakkiYaz(ham, 'gemini', g({ bitti: true }), new Date(SIMDI))).araclar[2].bitti, true);
  assert.throws(() => hakkiYaz('{bozuk', 'canva', g()), /tanınmadı/);
  assert.throws(() => hakkiYaz('{}', 'canva', g()), /tanınmadı/);
});

test('alt yazı: tarih okunur, kısa yazı aynen; kaynak ve okunduğu an', () => {
  assert.equal(hakAltYazisi(a('canva', { yenilenme: '2027-02-01', okundu: an(10), kaynak: 'Kol' }), SIMDI), 'Yenilenme: 1 Şubat · Kol, 09:30');
  assert.equal(hakAltYazisi(a('claude', { yenilenme: 'beş saatte bir', okundu: an(8), kaynak: 'Kemal' }), SIMDI), 'Yenilenme: beş saatte bir · Kemal, 8 Ocak 09:30');
});
