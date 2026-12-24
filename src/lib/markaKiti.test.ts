import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adAnahtari, gorselGruplari, kitAdlari, kitiCoz, markaIcinKit, markaKitiFarklari, farkVarMi, type KkmMarkaKarti } from './markaKiti';

/** Sınamada kullanılan küçük kit: biçim kit.json'la aynı (ajans aracı üretir) */
const KIT_YAZISI = JSON.stringify({
  _not: 'Üretilir',
  surum: 1,
  markalarKitabi: 'marka-kiti/markalar-kitabi/kitap.pdf',
  genelRenkler: [{ ad: 'Sessiz Bej', hex: '#BBA591' }],
  markalar: [
    {
      klasor: 'kucukcetmi-surek-kulubu', ad: 'Küçükçetmi Sürek Kulübü', tur: 'kurum', not: 'Maskot',
      logolar: [{ yol: 'marka-kiti/k/logo/a.png', bicim: 'png', ad: 'maskot-kangal', varyant: null, durum: 'onayli', genislik: 10, yukseklik: 20, onizleme: 'marka-kiti/_onizleme/k/logo/a.webp' }],
      ikonlar: [], renkler: [{ ad: 'Mürekkep', hex: '#131313' }, { ad: 'Krem', hex: '#f3efe8' }],
      yaziTipi: null, tipografi: [], brandBoard: null,
    },
    {
      klasor: 'kems-basics', ad: 'Basics 1 (çalışma adı "Kems Basics")', tur: 'Kems Company merch dropu', not: null,
      logolar: [{ yol: 'marka-kiti/b/logo/oneriA.png', ad: 'oneriA', durum: 'oneri', onizleme: null }],
      ikonlar: [], renkler: [], yaziTipi: 'Poppins', tipografi: [], brandBoard: 'marka-kiti/b/b.pdf',
    },
    {
      klasor: 'eylul-altunkaya', ad: 'Eylül Altunkaya', tur: 'içerik kanalı', not: null,
      logolar: [], ikonlar: [], renkler: [{ hex: '#FFB3B1' }], yaziTipi: 'Fraunces + Plus Jakarta Sans', tipografi: [], brandBoard: null,
    },
    { klasor: 'dk-lite', ad: 'DK Lite', tur: 'oyun', logolar: [], ikonlar: [], renkler: [], yaziTipi: 'Poppins (rozet dahil)' },
    { ad: 'klasörsüz satır atlanır' },
  ],
});

test('kit çözülür: klasörsüz satır atlanır, HEX büyük harfe döner, eksik alan boş gelir', () => {
  const kit = kitiCoz(KIT_YAZISI);
  assert.equal(kit.markalar.length, 4);
  assert.deepEqual(kit.markalar[0].renkler.map(r => r.hex), ['#131313', '#F3EFE8']);
  assert.equal(kit.markalar[1].logolar[0].bicim, 'png');
  assert.equal(kit.markalar[1].logolar[0].durum, 'oneri');
  assert.equal(kit.markalar[3].brandBoard, null);
  assert.deepEqual(kit.markalar[3].tipografi, []);
  assert.equal(kit.genelRenkler[0].hex, '#BBA591');
});

test('ad anahtarı Türkçe harf ve büyük-küçük farkını yok sayar', () => {
  assert.equal(adAnahtari('KÜÇÜKÇETMİ Sürek Kulübü'), adAnahtari('kucukcetmi surek kulubu'));
  assert.equal(adAnahtari('The Imperial Kemsköy'), adAnahtari('The Imperial Kemskoy'));
  assert.equal(adAnahtari('Düzada Games'), 'duzadagames');
});

test('kit adları: parantezsiz ad, tırnaklı çalışma adı ve klasör adı', () => {
  const kit = kitiCoz(KIT_YAZISI);
  assert.deepEqual(kitAdlari(kit.markalar[1]).sort(), ['basics1', 'basics1calismaadikemsbasics', 'kemsbasics'].sort());
});

test('seçili kaydın kit klasörü adla bulunur; olmayan null', () => {
  const kit = kitiCoz(KIT_YAZISI);
  assert.equal(markaIcinKit(kit, 'Küçükçetmi Sürek Kulübü')?.klasor, 'kucukcetmi-surek-kulubu');
  assert.equal(markaIcinKit(kit, 'Basics 1')?.klasor, 'kems-basics');
  assert.equal(markaIcinKit(kit, 'Kems Company'), null);
});

const kart = (baslik: string, renkler: string[], birincil: boolean, selectedFont?: string): KkmMarkaKarti =>
  ({ id: adAnahtari(baslik), baslik, tur: 'kulüp', kart: { colorPalette: renkler, ...(selectedFont ? { selectedFont } : {}) }, logo: { birincil } });

test('farklar: KKM\'de olup kitte olmayan, eşleşende renk / logo; kitte yazı tipi adı yokken KKM\'deki tarif fark değil', () => {
  const kit = kitiCoz(KIT_YAZISI);
  const f = markaKitiFarklari(kit, [
    // Sessiz Bej genel renk: KKM'de olması fark sayılmaz; krem küçük harfle yazılmış olsa da aynı
    kart('Küçükçetmi Sürek Kulübü', ['#f3efe8', '#BBA591', '#0E1C4F'], false, 'El yazısı'),
    kart('Kems Company', ['#0E1C4F'], true, 'Poppins'),
  ]);
  assert.deepEqual(f.kitsizKartlar.map(k => k.baslik), ['Kems Company']);
  assert.equal(f.eslesenler.length, 1);
  assert.deepEqual(f.eslesenler[0].satirlar, [
    "KKM'deki renk kitte yok: #0E1C4F",
    "Kitteki renk KKM'de yok: #131313 (Mürekkep)",
    'Kitte onaylı logo var, KKM kartında birincil logo yok',
  ]);
  assert.equal(farkVarMi(f), true);
});

test('yazı tipi KKM metninde geçiyorsa fark yok; kaydı olmayan kit klasörleri tek başına kartı açmaz', () => {
  const f = markaKitiFarklari(kitiCoz(KIT_YAZISI), [kart('Eylül Altunkaya', ['#FFB3B1'], false, 'Başlık Fraunces, metin Plus Jakarta Sans')]);
  assert.deepEqual(f, { kitsizKartlar: [], eslesenler: [] });
  assert.equal(farkVarMi(f), false);
});

test('oyunun kiti mekân kartıyla eşleşince kitin fazla rengi fark değil; karttaki fazla renk ve marka kartı karşılaştırması kalır', () => {
  const kit = (tur: string) => kitiCoz(JSON.stringify({ markalar: [{ klasor: 'ornek-oyun', ad: 'Örnek Oyun', tur, renkler: [{ hex: '#111111' }, { hex: '#222222', ad: 'Sahne' }] }] }));
  const satirlar = (kitTuru: string, kartTuru: string) =>
    markaKitiFarklari(kit(kitTuru), [{ ...kart('Örnek Oyun', ['#111111', '#333333'], false), tur: kartTuru }]).eslesenler.flatMap(e => e.satirlar);
  const fazla = "KKM'deki renk kitte yok: #333333", eksik = "Kitteki renk KKM'de yok: #222222 (Sahne)";
  for (const mekan of ['mekân', 'dükkân']) assert.deepEqual(satirlar('oyun', mekan), [fazla]);
  assert.deepEqual(satirlar('oyun', 'marka'), [fazla, eksik]);
  assert.deepEqual(satirlar('kurum', 'kulüp'), [fazla, eksik]);
});

test('fark yoksa kart görünmez', () => {
  const kit = kitiCoz(JSON.stringify({ markalar: [{ klasor: 'x', ad: 'X', logolar: [], ikonlar: [], renkler: [{ hex: '#000000' }] }] }));
  const f = markaKitiFarklari(kit, [kart('X', ['#000000'], false)]);
  assert.equal(farkVarMi(f), false);
});

test('aynı çizimin PNG ve SVG\'si tek kutuda; önizlemede PNG öne geçer', () => {
  const g = (yol: string, bicim: string, varyant: string | null) => ({ yol, bicim, ad: 'arma', varyant, durum: 'onayli' as const, onizleme: null });
  const gr = gorselGruplari([g('k/logo/a-ters.svg', 'svg', 'ters'), g('k/logo/a-ters.png', 'png', 'ters'), g('k/logo/a.png', 'png', null)]);
  assert.equal(gr.length, 2);
  assert.equal(gr[0].ana.bicim, 'png');
  assert.deepEqual(gr[0].dosyalar.map(d => d.bicim), ['svg', 'png']);
});
