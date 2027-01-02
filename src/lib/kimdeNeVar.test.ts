import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ajanIzleme, berisiYazisi, calisanAjanSayisi, isinSatiri, KADRO, kisaMetin, kisiyeCevir, saatYazisi } from './kimdeNeVar';
import type { TakipSatiri } from './ajansta';
import { oebekle, type AjansIsi } from './isler';
import type { YapilacakSatiri } from './yapilacaklar';

// Uydurma işler ve satırlar; gerçekleri gizli depodadır
const is = (id: string, kimde: string, d: Partial<AjansIsi> = {}): AjansIsi => ({ id, kimde, metin: `Uydurma iş ${id}`, durum: 'yeni', ...d });
const satir = (code: string, d: Partial<YapilacakSatiri> = {}): YapilacakSatiri => ({ code, cat: code[0], title: `Uydurma satır ${code}`, status: 'acik', sent: true, ...d });
const kol = { takenBy: 'Kol', bucket: 'kol' }, kems = { takenBy: 'Kems', bucket: 'kems' };
const surer = (saat: string, d: Partial<AjansIsi> = {}): Partial<AjansIsi> => ({ durum: 'calisiyor', basladi: `2027-01-02T${saat}:00Z`, ...d });
/** Sabit an: sonuç testin koştuğu saate bağlı olmasın (uzun süredir ses gelmeyen iş çalışıyor sayılmaz) */
const SIMDI = Date.parse('2027-01-02T11:00:00Z');
const izle = (isler: AjansIsi[], satirlar: YapilacakSatiri[] = [], takip: TakipSatiri[] = []) => {
  const o = oebekle(isler, new Set());
  const l = ajanIzleme(o.ajansta, o.biten, satirlar, takip, SIMDI);
  return { ...l, kart: (kim: string) => l.ajanlar.find(k => k.kim === kim)! };
};
const kimlikler = (l: Array<{ is?: AjansIsi; satir?: YapilacakSatiri }>) => l.map(i => i.is?.id || i.satir!.code);

test('şu an: yalnız başlama anı yazılı çalışan iş; aynı ajanın iki işi ikisi de, bir ajan sayılır', () => {
  const isler = [
    is('a', 'oyun-gelistiricisi', surer('10:30', { suan: 'Uydurma cümle' })), is('b', 'oyun-gelistiricisi', surer('09:00')),
    is('c', 'illustrator', { durum: 'calisiyor' }), is('d', 'illustrator', { durum: 'calisiyor', basladi: 'bozuk' }),
    is('e', 'antigravity', surer('08:00')), is('f', 'viki-editoru', { basladi: '2027-01-02T08:00:00Z' }), is('g', 'Kemal', surer('08:00'))
  ];
  const l = izle(isler, [satir('A01', { ...kems, status: 'suruyor' })]);
  const o = l.kart('oyun-gelistiricisi');
  assert.deepEqual(o.suan.map(i => [i.is!.id, i.kisa, i.basladi]), [['b', 'Uydurma iş b', '2027-01-02T09:00:00Z'], ['a', 'Uydurma cümle', '2027-01-02T10:30:00Z']]);
  assert.deepEqual([l.kart('illustrator').suan.length, kimlikler(l.kart('illustrator').ustlendi)], [0, ['c', 'd']]);
  assert.deepEqual([l.kart('viki-editoru').suan.length, l.kart('Kems').suan.length], [0, 0]); // başlamamış iş, tablodaki "sürüyor"
  assert.equal(l.calisan, 2);
  assert.equal(calisanAjanSayisi(isler, SIMDI), 2);
});

test('kartların sırası: çalışanlar, işi olanlar, boştakiler; kadronun hepsi görünür', () => {
  const l = izle([is('a', 'harita-ajani'), is('b', 'bulten-ajani', { oncelik: 1 }), is('c', 'Kems', surer('10:00')), is('d', 'Kemal')], [satir('A01', kol)]);
  assert.deepEqual(l.ajanlar.slice(0, 4).map(k => k.kim), ['Kems', 'bulten-ajani', 'Kol', 'harita-ajani']);
  assert.equal(l.ajanlar.length, KADRO.length);
  assert.ok(l.ajanlar.slice(4).every(k => !k.suan.length && !k.ustlendi.length));
  assert.ok(!l.ajanlar.some(k => k.kim === 'Kemal'));
});

test('üstlendiği işler: öncelik 1, 2, 3, önceliksiz; eşitse eskisi önde', () => {
  const l = izle([
    is('a', 'illustrator'), is('b', 'illustrator', { oncelik: 3 }), is('c', 'illustrator', { oncelik: 1, tarih: '2027-01-02' }),
    is('d', 'illustrator', { oncelik: 1, tarih: '2027-01-01' }), is('e', 'illustrator', surer('10:00')), is('f', 'illustrator', { oncelik: 2 })
  ]);
  assert.deepEqual(kimlikler(l.kart('illustrator').ustlendi.slice(0, 3)), ['d', 'c', 'f']);
  assert.equal(l.kart('illustrator').ustlendi.length, 5);
});

test('son biten: en yenisi, saati bitişten; yalnız açılış tarihi varsa saat yok', () => {
  const l = izle([
    is('a', 'illustrator', { durum: 'bitti', bitti: '2027-01-02T09:00:00Z' }), is('b', 'illustrator', { durum: 'bitti', bitti: '2027-01-02T11:00:00Z', guncellendi: '2027-01-03T00:00:00Z' }),
    is('c', 'illustrator', { durum: 'bitti', guncellendi: '2027-01-02T10:00:00Z' }), is('d', 'harita-ajani', { durum: 'bitti', tarih: '2027-01-01' })
  ]);
  assert.deepEqual(l.kart('illustrator').sonBiten, { kisa: 'Uydurma iş b', metin: 'Uydurma iş b', zaman: '2027-01-02T11:00:00Z' });
  assert.deepEqual(l.kart('harita-ajani').sonBiten, { kisa: 'Uydurma iş d', metin: 'Uydurma iş d' });
  assert.equal(l.kart('Kems').sonBiten, undefined);
});

test('senden bekleyen, gönderilmemiş, parktaki ve kapanan satır girmez; üstlenilmemiş ayrı', () => {
  const l = izle([is('a', 'Kems', { metin: 'D01: x' }), is('b', 'Kems', { metin: 'D02: y', ...surer('10:00') })], [
    satir('D01', { bucket: 'kemal' }), satir('D02', { bucket: 'kemal' }), satir('A03', { bucket: 'kemal' }), satir('A04', { sent: false }),
    satir('A05', { bucket: 'park' }), satir('A06', { ...kol, handled: true }), satir('A02')
  ]);
  assert.deepEqual([kimlikler(l.kart('Kems').suan), l.kart('Kems').ustlendi.length], [['b'], 0]);
  assert.deepEqual(kimlikler(l.sahipsiz), ['A02']);
  assert.equal(l.ajanlar.reduce((n, k) => n + k.suan.length + k.ustlendi.length, 0), 1);
});

test('tablo satırının önceliği fazından; işin kendi önceliği varsa o', () => {
  const l = izle([is('a', 'Kems', { metin: 'B01: uydurma', oncelik: 3 })], [satir('B01', { ...kems, phase: '1' }), satir('B02', { ...kems, phase: '2' }), satir('B03', { ...kems, phase: 'park' })]);
  assert.deepEqual(l.kart('Kems').ustlendi.map(i => [i.satir!.code, i.oncelik]), [['B02', 2], ['B01', 3], ['B03', undefined]]);
  assert.equal(l.kart('Kems').ustlendi[0].oncelikKaynagi, 'Faz 2 · Temel');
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

  const l = izle([is('a', 'video-editoru', { metin: 'Uydurma satır (tablo C01)' }), is('b', 'Kems', { metin: 'C02: bir' }), is('c', 'Kems', { metin: 'C02: iki' })],
    [satir('C01', kems), satir('C02', kems)]);
  const video = l.kart('video-editoru').ustlendi;
  assert.deepEqual([video.length, video[0].satir!.code, video[0].kisa], [1, 'C01', 'Uydurma satır C01']);
  assert.equal(l.kart('Kems').ustlendi.length, 3); // C02 iki işe bağlı görünüyor, üçü ayrı
});

test('kaynağı satırın kodu olan iş varsa satır ayrıca görünmez, üstleneni boş olsa da', () => {
  const l = izle([is('a', 'video-editoru', { kaynak: 'C01' }), is('b', 'video-editoru', { kaynak: 'C02' }), is('c', 'Kems', { kaynak: 'tablo C02' })],
    [satir('C01', { ...kems, takenBy: '' }), satir('C02', kems), satir('C03', { ...kems, takenBy: '' })]);
  assert.equal(l.kart('video-editoru').ustlendi.length, 2);
  assert.equal(l.kart('Kems').ustlendi.length, 1);
  assert.deepEqual(l.sahipsiz.map(i => i.satir!.code), ['C03']);
  assert.deepEqual([...l.isliSatirlar].sort(), ['C01', 'C02']);
});

test('istekler: bağlı işi olan o işte, olmayan "Henüz üstlenilmedi"de, işi Kemal yazan Kems\'te', () => {
  const t = (kaynak: string, d: Partial<TakipSatiri>): TakipSatiri => ({ kaynak, tur: 'istek', baslik: 'Uydurma istek', zaman: 1, durum: { asama: 'sirada' }, ...d });
  const i = is('a', 'Kems', { kaynak: 'istek-1' });
  const l = izle([i], [], [t('istek-1', { durum: { asama: 'kems', kimde: 'Kems', is: i } }), t('istek-2', {}), t('istek-3', { durum: { asama: 'kems', kimde: 'Kemal', is: is('b', 'Kemal') } })]);
  assert.deepEqual(l.kart('Kems').ustlendi.map(x => x.takip!.kaynak).sort(), ['istek-1', 'istek-3']);
  assert.deepEqual(l.sahipsiz.map(x => x.takip!.kaynak), ['istek-2']);
});

test('saat yazısı: bugünse yalnız saat, değilse günüyle; ek son sayıya göre', () => {
  const simdi = new Date(2027, 0, 2, 23, 0).getTime();
  const an = (g: number, s: number, d: number) => new Date(2027, 0, g, s, d).toISOString();
  assert.equal(saatYazisi(an(2, 22, 8), simdi), '22:08');
  assert.equal(saatYazisi(an(1, 22, 8), simdi), '1 Ocak 22:08');
  assert.equal(saatYazisi('2027-01-01', simdi), '1 Ocak');
  assert.deepEqual([[22, 8], [22, 6], [9, 40], [22, 13], [22, 0], [20, 0], [10, 30], [0, 0]].map(([s, d]) => berisiYazisi(an(2, s, d), simdi)),
    ["22:08'den beri", "22:06'dan beri", "09:40'tan beri", "22:13'ten beri", "22:00'den beri", "20:00'den beri", "10:30'dan beri", "00:00'dan beri"]);
  assert.equal(berisiYazisi(an(1, 22, 8), simdi), "1 Ocak 22:08'den beri");
});

test('kısa metin ve kişi adı', () => {
  assert.equal(kisaMetin('E01: Uydurma uzun bir iş (Kemal 1 Ocak (iletildi)): ayrıntılar burada. Devamı.'), 'Uydurma uzun bir iş');
  assert.equal(kisaMetin('Oyun: örnek menüye ayar ekle'), 'Oyun: örnek menüye ayar ekle');
  assert.ok(kisaMetin('uydurma '.repeat(40)).length <= 91);
  assert.equal(kisiyeCevir('Kod Geliştiricisi'), 'kod-gelistiricisi');
  assert.equal(kisiyeCevir('kod-gelistiricisi'), 'kod-gelistiricisi');
  assert.equal(kisiyeCevir('Antigravity'), 'antigravity');
  assert.equal(kisiyeCevir('Kol'), 'Kol');
});
