import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haklariCoz, type AracHakki } from './aracHaklari';
import { ARACLAR, genelUyarilar, hakAltYazisi, hakSatirlari } from './haklar';

// Uydurma haklar
const SIMDI = new Date(2027, 0, 10, 12, 0).getTime();
const an = (gun: number, saat = 9) => new Date(2027, 0, gun, saat, 30).toISOString();
const a = (arac: string, d: Partial<AracHakki> = {}): AracHakki => ({ arac, kalan: null, yenilenme: null, guncellendi: null, kaynak: null, ...d });

test('eski dosyada haklar yok: altı araç da "veri yok" satırıyla görünür', () => {
  const l = hakSatirlari(haklariCoz(undefined), undefined, SIMDI);
  assert.deepEqual(l.map(x => x.arac), ARACLAR);
  assert.ok(l.every(x => x.kalan === null && !x.eski && !x.uyarilar.length && hakAltYazisi(x, SIMDI) === ''));
});

test('bozuk satır atlanır, bozuk alan boş kalır; tanınmayan araç sonda', () => {
  const l = haklariCoz([null, { kalan: 'x' }, { arac: 'Canva', kalan: 12, guncellendi: 'bozuk' }, { arac: 'Yeni araç', kalan: ' 3 ' }]);
  assert.deepEqual(l, [a('Canva', { kalan: '12' }), a('Yeni araç', { kalan: '3' })]);
  assert.equal(hakSatirlari(l, undefined, SIMDI).at(-1)!.arac, 'Yeni araç');
  assert.deepEqual(haklariCoz({ arac: 'Canva' }), []);
});

test('eski: 7 günü geçti, tarihi yok ya da yenilenme zamanı geçti', () => {
  const eski = (d: Partial<AracHakki>) => hakSatirlari([a('Canva', { kalan: '5', ...d })], undefined, SIMDI).find(x => x.arac === 'Canva')!.eski;
  const tam = SIMDI - 7 * 86_400_000;
  assert.deepEqual([eski({ guncellendi: new Date(tam).toISOString() }), eski({ guncellendi: new Date(tam - 1000).toISOString() }), eski({})], [false, true, true]);
  assert.deepEqual([
    eski({ guncellendi: an(8), yenilenme: '2027-01-09' }), eski({ guncellendi: an(9), yenilenme: '2027-01-09' }), eski({ guncellendi: an(8), yenilenme: 'her ay' }),
    eski({ guncellendi: an(9), yenilenme: an(10, 11) }), eski({ guncellendi: an(9), yenilenme: an(10, 13) })
  ], [true, false, false, true, false]);
});

test('"hakkı doldu" satırı aracın satırına gider, üstteki kutuda tekrar etmez', () => {
  const uyari = 'Kullanım sınırı yaklaştı, Canva sırada.\nGemini örnek-model hakkı doldu (10.01 09:00); yarın yenilenir.\nFlowchart hakkı doldu (x)';
  const l = hakSatirlari([a('Gemini', { kalan: '10' })], uyari, SIMDI);
  assert.equal(l[0].arac, 'Gemini');
  assert.deepEqual(l.filter(x => x.uyarilar.length).map(x => x.uyarilar), [['Gemini örnek-model hakkı doldu (10.01 09:00); yarın yenilenir.']]);
  assert.equal(genelUyarilar(uyari), 'Kullanım sınırı yaklaştı, Canva sırada.\nFlowchart hakkı doldu (x)');
  assert.equal(genelUyarilar(undefined), '');
});

test('alt yazı: tarih okunur, kısa yazı aynen, bilinmeyen "veri yok"', () => {
  assert.equal(hakAltYazisi(a('Canva', { yenilenme: '2027-02-01', guncellendi: an(10), kaynak: 'Kol' }), SIMDI), 'Yenilenme: 1 Şubat · Güncelleme: 09:30 (Kol)');
  assert.equal(hakAltYazisi(a('Claude', { yenilenme: 'beş saatte bir', guncellendi: an(8) }), SIMDI), 'Yenilenme: beş saatte bir · Güncelleme: 8 Ocak 09:30');
  assert.equal(hakAltYazisi(a('Flow', { kalan: '7' }), SIMDI), 'Yenilenme: veri yok · Güncelleme: veri yok');
});
