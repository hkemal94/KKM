import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ajaninKati, binaKur, bugunBiten, odadakiSiradaki, odaMetni, odaYazisi, satirlaraBol, type Kat } from './ajanBinasi';
import { buGece, type AjanBilgisi, type Zamanlayici } from './ajanlar';
import { oebekle, type AjansIsi } from './isler';
import { ajanIzleme, calisanAjanSayisi } from './kimdeNeVar';

// Uydurma işler; gerçekleri gizli depodadır. 6 Ocak 2027 Çarşamba, yerel saatle 14:00
const simdi = new Date(2027, 0, 6, 14).getTime();
const once = (saat: number) => new Date(simdi - saat * 3_600_000).toISOString();
const is = (id: string, kimde: string, d: Partial<AjansIsi> = {}): AjansIsi => ({ id, kimde, metin: `Uydurma iş ${id}`, durum: 'yeni', ...d });
const surer = (saat: number, d: Partial<AjansIsi> = {}): Partial<AjansIsi> => ({ durum: 'calisiyor', basladi: once(saat), ...d });
const ajan = (ad: string, baslik: string, hat = 'Diğer'): AjanBilgisi => ({ ad, baslik, hat, aciklama: '', model: '', ekran: '—' });
const AJANLAR = [ajan('kod-gelistiricisi', 'Kod Geliştiricisi', 'Kod'), ajan('illustrator', 'İllüstratör', 'Görsel'), ajan('viki-editoru', 'Viki Editörü', 'Evren')];
const zaman = (d: Partial<Zamanlayici> = {}): Zamanlayici => ({ turSaati: '03:00', turAcik: true, ajanlar: {}, ...d });
const izle = (l: AjansIsi[]) => { const o = oebekle(l, new Set()); return ajanIzleme(o.ajansta, o.biten, [], [], simdi); };
const oda = (k: Kat[], kod: string) => k.flatMap(x => x.odalar).find(o => o.kod === kod);

test('çalışan: suan cümlesi, yoksa metnin ilk parçası; en son başlanan iş görünür', () => {
  const l = [is('a', 'illustrator', surer(3)), is('b', 'illustrator', surer(1, { suan: 'Uydurma cümle yazıyor' })), is('c', 'viki-editoru', surer(1, { metin: 'Uydurma maddenin girişi: uzun ayrıntı' }))];
  const k = binaKur(AJANLAR, izle(l), zaman(), simdi);
  assert.deepEqual([oda(k, 'illustrator')!.durum, oda(k, 'illustrator')!.is, oda(k, 'illustrator')!.baskaIs], ['calisiyor', 'Uydurma cümle yazıyor', 1]);
  assert.equal(oda(k, 'viki-editoru')!.is, 'Uydurma maddenin girişi');
});

test('altı saati geçen iş çalışıyor sayılmaz; her yerdeki sayı aynı', () => {
  const l = [is('a', 'illustrator', surer(7)), is('b', 'viki-editoru', surer(5)), is('c', 'kod-gelistiricisi', surer(9)), is('d', 'kod-gelistiricisi', surer(1))];
  const iz = izle(l), k = binaKur(AJANLAR, iz, zaman(), simdi);
  assert.deepEqual(['illustrator', 'viki-editoru', 'kod-gelistiricisi'].map(a => oda(k, a)!.durum), ['yanitsiz', 'calisiyor', 'calisiyor']);
  assert.equal(oda(k, 'kod-gelistiricisi')!.basladi, once(1));
  assert.equal(oda(k, 'illustrator')!.basladi, once(7));
  assert.deepEqual([iz.calisan, calisanAjanSayisi(l, simdi)], [2, 2]);
});

test('bu gece: gün, iş olunca, tek tarih, bir kerelik ekleme, atlanan gece ve duran tur', () => {
  const ajanlar: Zamanlayici['ajanlar'] = {
    a: { acik: true, tur: 'gunler', gunler: ['TH'] }, b: { acik: true, tur: 'kosul' }, c: { acik: true, tur: 'gunler', gunler: ['WE'] },
    d: { acik: false, tur: 'hergun' }, e: { acik: true, tur: 'tarih', tarih: '2027-01-07' }
  };
  const bak = (d: Partial<Zamanlayici> = {}) => ['a', 'b', 'c', 'd', 'e'].map(x => buGece(zaman({ ajanlar, ...d }), x, new Date(simdi)));
  assert.deepEqual(bak(), ['gece', 'kosul', null, null, 'gece']); // saat 14:00, tur perşembe 03:00'te
  assert.deepEqual(bak({ ekstra: { '2027-01-07': ['b', 'c', 'd'] } }), ['gece', 'gece', 'gece', 'gece', 'gece']);
  assert.deepEqual(bak({ atla: ['2027-01-07'] }), [null, null, null, null, null]);
  assert.deepEqual(bak({ turAcik: false }), [null, null, null, null, null]);
});

test('kadro listeden gelir: yeni ajan uygun kata düşer, tanınmayan Diğer katına', () => {
  const k = binaKur([...AJANLAR, ajan('oyun-denemecisi', 'Oyun Denemecisi'), ajan('uydurma', 'Uydurma')], izle([]), zaman(), simdi);
  const kati = (kod: string) => k.find(x => x.odalar.some(o => o.kod === kod))?.kod;
  assert.deepEqual(['Kems', 'illustrator', 'viki-editoru', 'oyun-denemecisi', 'uydurma'].map(kati), ['kod', 'marka', 'evren', 'oyun', 'diger']);
  assert.equal(oda(k, 'video-editoru'), undefined); // dosyası da işi de yok
  assert.equal(ajaninKati('video-editoru'), 'medya');
});

test('dosyası olmayan ama işi olan ajan da görünür: odadaki işlerin toplamı izlemeyle tutar', () => {
  const iz = izle([is('a', 'video-editoru'), is('b', 'illustrator'), is('c', 'yeni-ajan', surer(1))]);
  const l = binaKur(AJANLAR, iz, zaman(), simdi).flatMap(k => k.odalar);
  assert.equal(l.reduce((t, o) => t + o.sirada, 0), iz.ajanlar.reduce((t, a) => t + a.sirada.length, 0));
  assert.equal(l.filter(o => o.durum === 'calisiyor').length, iz.calisan);
});

test('okunamayan iş listesi boşta diye görünmez', () => {
  const o = oda(binaKur(AJANLAR, null, zaman(), simdi), 'illustrator')!;
  assert.deepEqual([o.durum, odaYazisi(o)], ['okunamadi', 'İşleri okunamadı']);
  assert.ok(oda(binaKur(null, izle([]), null, simdi), 'video-editoru')); // ajan listesi yoksa izlemenin kadrosu
});

test('kısa yazı kesik görünmez; çok uzun sıradaki iş odada yazılmaz', () => {
  assert.equal(odaMetni('Uydurma bir işin oldukça uzun ilk bölümü, ardından gelen ikinci uzun bölümü de burada'), 'Uydurma bir işin oldukça uzun ilk bölümü');
  const uzun = 'uydurma '.repeat(20).trim();
  assert.equal(odaMetni(uzun), uzun);
  const o = oda(binaKur(AJANLAR, izle([is('a', 'illustrator', { metin: uzun })]), zaman(), simdi), 'illustrator')!;
  assert.deepEqual([odadakiSiradaki(o), odaYazisi(o)], [undefined, 'Boşta, 1 iş sırada']);
});

test('bugün biten: yalnız bugün, ajanların işi, en yeni üstte', () => {
  const l = [is('a', 'illustrator', { durum: 'bitti', bitti: once(3) }), is('b', 'Kol', { durum: 'bitti', bitti: once(1) }), is('c', 'illustrator', { durum: 'bitti', bitti: once(20) }), is('d', 'Kemal', { durum: 'bitti', bitti: once(1) })];
  assert.deepEqual(bugunBiten(oebekle(l, new Set()).biten, izle(l), simdi).map(b => [b.id, b.kim, b.saat]), [['b', 'Ajan Kolu', '13:00'], ['a', 'İllüstratör', '11:00']]);
});

test('odalar satırlara dengeli bölünür', () => {
  const boy = (n: number, enCok: number) => satirlaraBol(Array.from({ length: n }, (_, i) => i), enCok).map(s => s.length);
  assert.deepEqual([boy(0, 3), boy(3, 3), boy(4, 3), boy(5, 3), boy(7, 5)], [[], [3], [2, 2], [3, 2], [4, 3]]);
});
