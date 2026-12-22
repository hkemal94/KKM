import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kartGorseli, kitBosMu, kitiCoz, markaGrubu, markaKartiGruplari } from './markaKiti';

const logo = (ad: string, varyant: string | null, durum = 'onayli', bicim = 'png') => ({ yol: `marka-kiti/x/${ad}-${varyant}.${bicim}`, ad, varyant, durum, bicim });
const marka = (klasor: string, ad: string, tur: string, ek = {}) => ({ klasor, ad, tur, logolar: [], ikonlar: [], renkler: [{ hex: '#0E1C4F' }], ...ek });
const kit = kitiCoz(JSON.stringify({ markalar: [
  marka('ana', 'Örnek Ana', 'marka', { board: { pdf: 'marka-kiti/ana/b.pdf', sayfalar: ['s/1.webp', 's/2.webp', 3] } }),
  marka('evren', 'Örnek Evren', 'evren', { brandBoard: 'marka-kiti/evren/b.pdf' }),
  marka('alt', 'Örnek Alt', 'Kems Company merch alt markası'),
  marka('semsiye', 'Örnek Şemsiye', 'oyun şemsiyesi'), marka('oyun', 'Örnek Oyun', 'oyun'),
  marka('kurum', 'Örnek Kurum', 'kurum'), marka('urun', 'Örnek Ürün', 'kurum ürünü'),
  marka('kanal', 'Örnek Kanal', 'içerik kanalı'), marka('yeni', 'Örnek Yeni', 'bilinmeyen tür'),
  { klasor: 'bos', ad: 'Örnek Boş', tur: 'boş', logolar: [], ikonlar: [], renkler: [] },
] }));

test('kartlar gruplu: kökte Kems Company, boş klasör kart olmaz, tanınmayan tür kaybolmaz', () => {
  const g = markaKartiGruplari(kit, []);
  assert.deepEqual(g.map(x => [x.id, x.kartlar.map(k => k.kit!.klasor)]), [
    ['kems', ['ana', 'alt']], ['duzada', ['evren', 'kurum', 'urun']], ['oyun', ['semsiye', 'oyun']], ['kanal', ['kanal']], ['diger', ['yeni']],
  ]);
  assert.equal(kitBosMu(kit.markalar.at(-1)!), true);
  assert.equal(markaGrubu({ tur: null }), 'diger');
});

test('KKM kaydı adıyla kartına bağlanır; kitte olmayan kayıt da kart olur; her kayıt bir kez', () => {
  const g = markaKartiGruplari(kit, [
    { id: 'k1', baslik: 'ÖRNEK ANA', tur: 'ana' }, { id: 'k2', baslik: 'Örnek Kurum', tur: 'kurum' },
    { id: 'k3', baslik: 'Kitte Olmayan Kurum', tur: 'kurum' }, { id: 'k4', baslik: 'Kitte Olmayan', tur: 'diger' },
  ]);
  const hepsi = g.flatMap(x => x.kartlar);
  assert.equal(hepsi.length, 11);
  assert.equal(hepsi.find(k => k.kit?.klasor === 'ana')!.kayitId, 'k1');
  assert.equal(hepsi.find(k => k.kit?.klasor === 'oyun')!.kayitId, null);
  assert.deepEqual(hepsi.map(k => k.kayitId).filter(Boolean).sort(), ['k1', 'k2', 'k3', 'k4']);
});

test('kit okunamazsa kayıtlar yine görünür', () => {
  assert.deepEqual(markaKartiGruplari(null, [{ id: 'k1', baslik: 'A', tur: 'ana' }]).map(g => g.id), ['kems']);
});

test('board: sayfalar `board` alanından; alan yoksa eski brandBoard PDF\'i', () => {
  assert.deepEqual(kit.markalar[0].boardSayfalari, ['s/1.webp', 's/2.webp']);
  assert.equal(kit.markalar[0].brandBoard, 'marka-kiti/ana/b.pdf');
  assert.deepEqual(kit.markalar[1].boardSayfalari, []);
  assert.equal(kit.markalar[1].brandBoard, 'marka-kiti/evren/b.pdf');
});

test('kart görseli: onaylı ana logo önce, sonra ikon; öneri logosu görünmez', () => {
  const m = (logolar: unknown[], ikonlar: unknown[] = []) => kitiCoz(JSON.stringify({ markalar: [{ klasor: 'x', logolar, ikonlar }] })).markalar[0];
  assert.equal(kartGorseli(m([logo('amblem', 'ters'), logo('harf', null), logo('yazi-logo', null), logo('ana-logo', 'tekrenk')]))!.ad, 'yazi-logo');
  assert.equal(kartGorseli(m([logo('oneri', null, 'oneri')], [logo('ikon', null)]))!.ad, 'ikon');
  assert.equal(kartGorseli(m([logo('oneri', null, 'oneri')])), null);
});
