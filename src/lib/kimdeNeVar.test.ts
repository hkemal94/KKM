import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isinSatiri, kimdeNeVar, kisaMetin, kisiyeCevir } from './kimdeNeVar';
import type { TakipSatiri } from './ajansta';
import type { AjansIsi } from './isler';
import type { YapilacakSatiri } from './yapilacaklar';

// Uydurma işler ve satırlar; gerçekleri gizli depodadır
const is = (id: string, kimde: string, d: Partial<AjansIsi> = {}): AjansIsi => ({ id, kimde, metin: `Uydurma iş ${id}`, durum: 'yeni', ...d });
const satir = (code: string, d: Partial<YapilacakSatiri> = {}): YapilacakSatiri => ({ code, cat: code[0], title: `Uydurma satır ${code}`, status: 'acik', sent: true, ...d });
const kol = { takenBy: 'Kol', bucket: 'kol' }, kems = { takenBy: 'Kems', bucket: 'kems' };

test('kişinin işleri: önce çalışılan, sonra öncelik 1, 2, 3, önceliksiz; eşitse eskisi önde', () => {
  const l = kimdeNeVar([
    is('a', 'illustrator'), is('b', 'illustrator', { oncelik: 3 }), is('c', 'illustrator', { oncelik: 1, tarih: '2027-01-02' }),
    is('d', 'illustrator', { oncelik: 1, tarih: '2027-01-01' }), is('e', 'illustrator', { durum: 'calisiyor' }), is('f', 'illustrator', { oncelik: 2 })
  ], []);
  assert.deepEqual(l.ajanlar[0].isler.map(i => i.is!.id), ['e', 'd', 'c', 'f', 'b', 'a']);
  assert.equal(l.ajanlar[0].calisan, 1);
  assert.equal(l.ajanlar[0].ad, 'İllüstratör');
});

test('ajanlar: işi süren önde, sonra en öncelikli işi olan; Kemal, Kol ve sahipsiz ayrı grupta', () => {
  const l = kimdeNeVar([is('a', 'harita-ajani'), is('b', 'bulten-ajani', { oncelik: 1 }), is('c', 'Kems', { durum: 'calisiyor' }), is('d', 'Kemal'), is('e', 'Kol')],
    [satir('A01', kol), satir('A02'), satir('A03', { bucket: 'kemal' }), satir('A04', { sent: false }), satir('A05', { bucket: 'park' }), satir('A06', { ...kol, handled: true })]);
  assert.deepEqual(l.ajanlar.map(k => k.kim), ['Kems', 'bulten-ajani', 'harita-ajani']);
  assert.deepEqual(l.kol!.isler.map(i => i.satir?.code || i.is!.id).sort(), ['A01', 'e']);
  assert.deepEqual(l.sahipsiz!.isler.map(i => i.satir!.code), ['A02']);
  assert.deepEqual(l.sende!.isler.map(i => i.satir?.code || i.is!.id).sort(), ['A03', 'A04', 'd']);
  assert.equal(l.toplam, 9);
});

test('tablo satırının önceliği fazından; işin kendi önceliği varsa o', () => {
  const l = kimdeNeVar([is('a', 'Kems', { metin: 'B01: uydurma', oncelik: 3 })], [satir('B01', { ...kems, phase: '1' }), satir('B02', { ...kems, phase: '2' }), satir('B03', { ...kems, phase: 'park' })]);
  assert.deepEqual(l.ajanlar[0].isler.map(i => [i.satir!.code, i.oncelik]), [['B02', 2], ['B01', 3], ['B03', undefined]]);
  assert.equal(l.ajanlar[0].isler[0].oncelikKaynagi, 'Faz 2 · Temel');
});

test('aynı iş bir kez: yalnız kesin bağ birleşir', () => {
  const kodla = new Map([['C01', satir('C01', { title: 'Uydurma afiş için renk seçimi' })]]);
  const bagli = (d: Partial<AjansIsi>) => isinSatiri(is('x', 'Kems', d), kodla)?.code ?? null;
  assert.equal(bagli({ metin: 'C01: başka sözlerle' }), 'C01');
  assert.equal(bagli({ kaynak: 'C01' }), 'C01');
  assert.equal(bagli({ metin: 'Uydurma afişin rengi (tablo C01): ayrıntı' }), 'C01');
  assert.equal(bagli({ metin: 'Uydurma afişin rengi (Kemal 1 Ocak, C01; sonra)' }), 'C01');
  // Satırdan doğmuş başka iş, yalnız anılan kod, birden çok kod, tabloda olmayan kod: emin değil
  assert.equal(bagli({ metin: 'Menüye düğme eklensin (Kemal 1 Ocak, C01)' }), null);
  assert.equal(bagli({ metin: "Uydurma afiş, Kemal'in C01'de seçtiği renkle" }), null);
  assert.equal(bagli({ metin: 'C01: uydurma, C02 ile birlikte' }), null);
  assert.equal(bagli({ metin: 'C09: uydurma' }), null);

  const l = kimdeNeVar([is('a', 'video-editoru', { metin: 'Uydurma satır (tablo C01)' }), is('b', 'Kems', { metin: 'C02: bir' }), is('c', 'Kems', { metin: 'C02: iki' })],
    [satir('C01', kems), satir('C02', kems)]);
  assert.equal(l.toplam, 4); // C01 ile a tek; C02 iki işe bağlı görünüyor, üçü ayrı
  const video = l.ajanlar.find(k => k.kim === 'video-editoru')!.isler;
  assert.deepEqual([video.length, video[0].satir!.code, video[0].kisa], [1, 'C01', 'Uydurma satır C01']);
});

test('birleşen işte satır Kemal\'i bekliyorsa Kemal\'de; iş Kemal\'de yazıp satır ajanstaysa ajansta', () => {
  const l = kimdeNeVar([is('a', 'Kems', { metin: 'D01: x' }), is('b', 'Kemal', { metin: 'D02: y' })], [satir('D01', { bucket: 'kemal' }), satir('D02', kol)]);
  assert.deepEqual(l.sende!.isler.map(i => i.is!.id), ['a']);
  assert.deepEqual(l.kol!.isler.map(i => i.is!.id), ['b']);
});

test('istekler: bağlı işi olan o işte, olmayan "Henüz üstlenilmedi"de', () => {
  const i = is('a', 'Kems', { kaynak: 'istek-1' });
  const t = (kaynak: string, d: Partial<TakipSatiri>): TakipSatiri => ({ kaynak, tur: 'istek', baslik: 'Uydurma istek', zaman: 1, durum: { asama: 'sirada' }, ...d });
  const l = kimdeNeVar([i], [], [t('istek-1', { durum: { asama: 'kems', kimde: 'Kems', is: i } }), t('istek-2', {}), t('kapat-3', { kapat: true })]);
  assert.equal(l.ajanlar[0].isler[0].takip!.kaynak, 'istek-1');
  assert.deepEqual(l.sahipsiz!.isler.map(x => x.takip!.kaynak), ['istek-2']);
  assert.equal(l.toplam, 2);
});

test('kısa metin ve kişi adı', () => {
  assert.equal(kisaMetin('E01: Uydurma uzun bir iş (Kemal 1 Ocak (iletildi)): ayrıntılar burada. Devamı.'), 'Uydurma uzun bir iş');
  assert.equal(kisaMetin('Oyun: örnek menüye ayar ekle'), 'Oyun: örnek menüye ayar ekle');
  assert.ok(kisaMetin('uydurma '.repeat(40)).length <= 91);
  assert.equal(kisiyeCevir('Kod Geliştiricisi'), 'kod-gelistiricisi');
  assert.equal(kisiyeCevir('kod-gelistiricisi'), 'kod-gelistiricisi');
  assert.equal(kisiyeCevir('Kol'), 'Kol');
});
