import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haklariCoz, otomatikHaklariCoz, type AracHakki } from './aracHaklari';
import { ARACLAR, bittiMi, genelUyarilar, hakAltYazisi, hakSatirlari, hakkiYaz, type HakGirdisi } from './haklar';

// Uydurma haklar
const SIMDI = Date.parse('2027-01-10T12:00:00+03:00');
const an = (gun: number, saat = '09:30') => new Date(`2027-01-${String(gun).padStart(2, '0')}T${saat}:00+03:00`).toISOString();
const a = (id: string, d: Partial<AracHakki> = {}): AracHakki => ({ id, ad: id, kalan: null, yenilenme: null, okundu: null, kaynak: null, ...d });
const g = (d: Partial<HakGirdisi> = {}): HakGirdisi => ({ kalan: '', yenilenme: '', bitti: false, kaynak: 'Kol', ...d });
const satir = (id: string, form: AracHakki[], oto: AracHakki[] = [], uyari?: string) => hakSatirlari(form, oto, uyari, SIMDI).filter(x => x.id === id);

test('iki dosya da boşken altı araç "veri yok" satırıyla görünür', () => {
  const l = hakSatirlari([], otomatikHaklariCoz(undefined), undefined, SIMDI);
  assert.deepEqual(l.map(x => x.id), ARACLAR.map(x => x.id));
  assert.ok(l.every(x => x.kalan === null && !x.eski && !bittiMi(x) && hakAltYazisi(x, SIMDI) === ''));
});

test('bozuk satır atlanır, bozuk alan boş kalır; tanınmayan araç sonda', () => {
  const l = haklariCoz({ araclar: [null, { ad: 'x' }, { id: 'canva', kalan: 12, okundu: 'bozuk' }, { id: 'yeni', ad: 'Yeni araç', kalan: ' 3 ', bitti: 'evet' }] });
  assert.deepEqual(l, [a('canva', { kalan: '12' }), a('yeni', { ad: 'Yeni araç', kalan: '3' })]);
  assert.equal(hakSatirlari(l, [], undefined, SIMDI).at(-1)!.ad, 'Yeni araç');
  assert.deepEqual([haklariCoz(null), haklariCoz({ araclar: 3 }), otomatikHaklariCoz({}), otomatikHaklariCoz([null, { kalan: 'x' }])], [[], [], [], []]);
});

test('aynı araç iki dosyada: tek satır, yeni olan görünür', () => {
  const oto = (gun: number) => otomatikHaklariCoz([{ arac: 'Antigravity', kalan: 'oto', yenilenme: null, guncellendi: an(gun), kaynak: 'teslim' }]);
  const form = [a('antigravity', { kalan: 'form', okundu: an(8), kaynak: 'Kol' })];
  assert.deepEqual(satir('antigravity', form, oto(9)).map(x => [x.ad, x.kalan, x.kaynak]), [['Antigravity', 'oto', 'teslim']]);
  assert.deepEqual(satir('antigravity', form, oto(7)).map(x => x.kalan), ['form']);
  assert.deepEqual(satir('antigravity', [a('antigravity')], oto(7)).map(x => x.kalan), ['oto']); // formda boş satır
  assert.equal(hakSatirlari(form, oto(9), undefined, SIMDI).length, ARACLAR.length);
});

test('eski: 7 günü geçti, tarihi yok ya da yenilenme zamanı geçti', () => {
  const eski = (d: Partial<AracHakki>) => satir('canva', [a('canva', { kalan: '5', ...d })])[0].eski;
  const tam = SIMDI - 7 * 86_400_000;
  assert.deepEqual([eski({ okundu: new Date(tam).toISOString() }), eski({ okundu: new Date(tam - 1000).toISOString() }), eski({})], [false, true, true]);
  assert.deepEqual([
    eski({ okundu: an(8), yenilenme: '2027-01-09' }), eski({ okundu: an(9), yenilenme: '2027-01-09' }), eski({ okundu: an(8), yenilenme: 'her ay' }),
    eski({ okundu: an(9), yenilenme: an(10, '11:00') }), eski({ okundu: an(9), yenilenme: an(10, '13:00') })
  ], [true, false, false, true, false]);
});

test('"hakkı doldu" aracın satırında, kutuda tekrar etmez; sonra girilen kayıt onu geçer', () => {
  const doldu = 'Gemini örnek-model hakkı doldu (09.01 09:00); yarın yenilenir.';
  const uyari = `Kullanım sınırı yaklaştı, Canva sırada.\n${doldu}\nFlowchart hakkı doldu (x)`;
  const l = hakSatirlari([a('flow', { bitti: true, okundu: an(9) }), a('gemini', { kalan: '10', okundu: an(8) })], [], uyari, SIMDI);
  assert.deepEqual(l.filter(bittiMi).map(x => [x.id, x.uyarilar]), [['gemini', [doldu]], ['flow', []]]);
  assert.deepEqual(l.slice(0, 2).map(x => x.id), ['gemini', 'flow']);
  assert.equal(genelUyarilar(uyari), 'Kullanım sınırı yaklaştı, Canva sırada.\nFlowchart hakkı doldu (x)');
  const sonra = [a('gemini', { kalan: '10', okundu: an(10) })];
  assert.equal(bittiMi(satir('gemini', sonra, [], doldu)[0]), false);
  assert.equal(bittiMi(satir('gemini', sonra, [], 'Gemini hakkı doldu (bilinmiyor)')[0]), true);
  assert.equal(bittiMi(satir('gemini', sonra, [], 'Gemini hakkı doldu (31.12 09:00)')[0]), false); // geçen yıl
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

test('alt yazı: tarih okunur, kısa yazı aynen, bilinmeyen "veri yok"', () => {
  assert.match(hakAltYazisi(a('canva', { yenilenme: '2027-02-01', okundu: an(10), kaynak: 'Kol' }), SIMDI), /^Yenilenme: 1 Şubat · Güncelleme: \d\d:30 \(Kol\)$/);
  assert.match(hakAltYazisi(a('claude', { yenilenme: 'beş saatte bir', okundu: an(8) }), SIMDI), /^Yenilenme: beş saatte bir · Güncelleme: 8 Ocak \d\d:30$/);
  assert.equal(hakAltYazisi(a('flow', { kalan: '7' }), SIMDI), 'Yenilenme: veri yok · Güncelleme: veri yok');
});
