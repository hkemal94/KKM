// Öneri aile bağı (15 Aralık, Kemal: "Öneri olan bağlar, ör. teyze torunu, öneri işaretiyle girsin"): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gecerliIslemler, kararlariUygula, type KararIslemi } from './ajansKararlari';
import { agacCizgileri, soyVerisi, tekAgac } from './soyAgaci';
import type { Item } from '../types';

const kisi = (id: string, title: string, relations: Array<Record<string, unknown>> = []): Item => ({
  id, title, area: 'duzada', type: 'kisi', status: 'Fikir', priority: 'orta', tags: [], links: [],
  notes: '', images: [], isProposal: false, archived: false, createdAt: 0, updatedAt: 0, userId: '',
  metadata: { relations },
} as unknown as Item);

const uygula = async (items: Item[], islemler: KararIslemi[]) => {
  const yazilan: Item[] = [];
  const s = await kararlariUygula(items, islemler, { guncelle: async i => { yazilan.push(i); }, sil: async () => {} });
  return { s, yazilan };
};

const oneriKarari: KararIslemi = {
  kimlik: 'o1', tur: 'bagKur', kaynak: 'Ayşe', hedef: 'Mehmet', bag: 'akrabası', ikiYonlu: true, oneri: true,
  baslik: 'Teyze torunu', neden: 'Teyze torunu (öneri)'
};

test('bagKur + oneri: bağ iki kayda da öneri ve nedeniyle yazılır', async () => {
  const items = [kisi('a', 'Ayşe'), kisi('m', 'Mehmet')];
  const { s, yazilan } = await uygula(items, [oneriKarari]);
  assert.equal(s.atlanan.length, 0);
  const a = yazilan.find(i => i.id === 'a')!, m = yazilan.find(i => i.id === 'm')!;
  assert.deepEqual(a.metadata?.relations, [{ targetId: 'm', type: 'akrabası', isProposal: true, reason: 'Teyze torunu (öneri)' }]);
  assert.deepEqual(m.metadata?.relations, [{ targetId: 'a', type: 'akrabası', isProposal: true, reason: 'Teyze torunu (öneri)' }]);
});

test('bagKur oneri yoksa bugünkü gibi: isProposal ve reason anahtarı hiç konmaz', async () => {
  const items = [kisi('a', 'Ayşe'), kisi('m', 'Mehmet')];
  const { oneri: _o, ...duz } = oneriKarari as Extract<KararIslemi, { tur: 'bagKur' }>;
  const { yazilan } = await uygula(items, [duz]);
  for (const i of yazilan) {
    const r = (i.metadata?.relations as Array<Record<string, unknown>>)[0];
    assert.deepEqual(Object.keys(r).sort(), ['targetId', 'type']);
  }
});

test('öneri bağı yazıldıysa karar yapılmış sayılır (ikinci basışta boş)', () => {
  const items = [
    kisi('a', 'Ayşe', [{ targetId: 'm', type: 'akrabası', isProposal: true, reason: 'x' }]),
    kisi('m', 'Mehmet', [{ targetId: 'a', type: 'akrabası', isProposal: true, reason: 'x' }])
  ];
  assert.equal(gecerliIslemler(items, [oneriKarari]).length, 0);
});

test('onaylı bağ öneriye düşmez; öneri kararı onaylı bağı yapılmış sayar', async () => {
  const items = [kisi('a', 'Ayşe', [{ targetId: 'm', type: 'akrabası' }]), kisi('m', 'Mehmet', [{ targetId: 'a', type: 'akrabası' }])];
  assert.equal(gecerliIslemler(items, [oneriKarari]).length, 0);
  const { yazilan } = await uygula(items, [oneriKarari]);
  assert.equal(yazilan.length, 0);
});

test('öneri olmayan karar, öneri bağını onaylıya çevirir (reason kalır)', async () => {
  const items = [kisi('a', 'Ayşe', [{ targetId: 'm', type: 'akrabası', isProposal: true, reason: 'x' }]), kisi('m', 'Mehmet')];
  const karar: KararIslemi = { kimlik: 'd', tur: 'bagKur', kaynak: 'Ayşe', hedef: 'Mehmet', bag: 'akrabası', baslik: 'b', neden: 'n' };
  assert.equal(gecerliIslemler(items, [karar]).length, 1);
  const { yazilan } = await uygula(items, [karar]);
  assert.deepEqual(yazilan[0].metadata?.relations, [{ targetId: 'm', type: 'akrabası' }]);
});

const degerOku = () => '';
const O = { en: 100, boy: 50, araX: 20, araY: 40, esAra: 10 };

test('soy ağacı: öneri bağı veride ve çizgide öneri, nedeniyle', () => {
  const items = [
    kisi('anne', 'Anne'), kisi('baba', 'Baba', [{ targetId: 'anne', type: 'eşi', isProposal: true, reason: 'evlilik önerisi' }]),
    kisi('c1', 'Çocuk Bir', [{ targetId: 'anne', type: 'ebeveyni' }, { targetId: 'baba', type: 'ebeveyni' }]),
    kisi('c2', 'Çocuk İki', [{ targetId: 'anne', type: 'ebeveyni', isProposal: true }, { targetId: 'baba', type: 'ebeveyni', isProposal: true }])
  ];
  const v = soyVerisi(items, degerOku);
  const es = v.baglar.find(b => b.tur === 'eşi')!;
  assert.equal(es.oneri, true);
  assert.equal(es.neden, 'evlilik önerisi');
  assert.ok(v.baglar.filter(b => b.a === 'c1').every(b => !b.oneri));
  const t = tekAgac(v.kisiler, v.baglar, O);
  const esCizgi = t.cizgiler.find(c => c.tur === 'eşi')!;
  assert.equal(esCizgi.oneri, true);
  // Öneri olan çocuğun inişi ayrı, kesik çizgi; öbür çocuğunki düz
  const oneriCocuk = t.cizgiler.filter(c => c.tur === 'çocuk' && c.oneri);
  assert.equal(oneriCocuk.length, 1);
  assert.deepEqual(oneriCocuk[0].kisiler.includes('c2'), true);
  assert.ok(t.cizgiler.some(c => c.tur === 'çocuk' && !c.oneri && c.kisiler.includes('c1') && !c.kisiler.includes('c2')));
  assert.ok(oneriCocuk[0].etiket);
});

test('soy ağacı: aynı bağ hem öneri hem onaylı yazılıysa onaylı geçerli', () => {
  const items = [kisi('x', 'X', [{ targetId: 'y', type: 'kardeşi', isProposal: true }]), kisi('y', 'Y', [{ targetId: 'x', type: 'kardeşi' }])];
  const v = soyVerisi(items, degerOku);
  assert.equal(v.baglar.length, 1);
  assert.ok(!v.baglar[0].oneri);
});

test('aile ağacı çizgileri: öneri kenarı kesik çizgi olarak işaretlenir', () => {
  const konum = new Map([['a', { x: 0, y: 0 }], ['b', { x: 110, y: 0 }], ['c', { x: 50, y: 90 }]]);
  const c = agacCizgileri(konum, [
    { a: 'a', b: 'b', tur: 'eşi', oneri: true },
    { a: 'c', b: 'a', tur: 'ebeveyni', oneri: true }, { a: 'c', b: 'b', tur: 'ebeveyni', oneri: true }
  ], O);
  assert.ok(c.every(z => z.oneri));
  assert.ok(c.every(z => z.etiket));
});

// Aradaki kişiler (15 Aralık, Kemal): Kenan → akrabası → Ali Eskibey, araya maddesi olmayan üç kişi
const yol = [
  { tarif: "Kenan'ın ebeveyni", bag: 'ebeveyni' as const },
  { tarif: "Ali Eskibey'in teyzesi", bag: 'ebeveyni' as const },
  { tarif: "Ali Eskibey'in annesi", bag: 'kardeşi' as const }
];
const araKarari: KararIslemi = {
  kimlik: 'a1', tur: 'bagKur', kaynak: 'Kenan', hedef: 'Ali Eskibey', bag: 'akrabası', ikiYonlu: true, oneri: true,
  ara: yol, araSon: 'çocuğu', baslik: 'Teyze torunu', neden: 'Teyze torunu'
};

test('bagKur + ara: kaynağa yol olduğu gibi, ters kayda tersinden yazılır', async () => {
  const items = [kisi('k', 'Kenan'), kisi('al', 'Ali Eskibey')];
  const { yazilan } = await uygula(items, [araKarari]);
  const k = (yazilan.find(i => i.id === 'k')!.metadata?.relations as Array<Record<string, unknown>>)[0];
  const al = (yazilan.find(i => i.id === 'al')!.metadata?.relations as Array<Record<string, unknown>>)[0];
  assert.deepEqual(k.ara, yol);
  assert.equal(k.araSon, 'çocuğu');
  assert.equal(k.isProposal, true);
  // Ali'den: annesi (ebeveyni), teyze (annenin kardeşi), Kenan'ın ebeveyni (teyzenin çocuğu), Kenan (onun çocuğu)
  assert.deepEqual(al.ara, [
    { tarif: "Ali Eskibey'in annesi", bag: 'ebeveyni' },
    { tarif: "Ali Eskibey'in teyzesi", bag: 'kardeşi' },
    { tarif: "Kenan'ın ebeveyni", bag: 'çocuğu' }
  ]);
  assert.equal(al.araSon, 'çocuğu');
});

test('soy ağacı: ara kişiler boş kart, doğru kuşakta; bağlar öneri', async () => {
  const items = [kisi('k', 'Kenan'), kisi('al', 'Ali Eskibey')];
  const { yazilan } = await uygula(items, [araKarari]);
  for (const t of [yazilan, [yazilan[0], items[1]]]) { // iki kayıtta da ya da yalnız kaynakta yazılı
    const v = soyVerisi(t, degerOku);
    const { araKartlari } = await import('./soyAgaci');
    const g = araKartlari(v.kisiler, v.baglar);
    const bos = g.kisiler.filter(x => x.bos);
    assert.equal(bos.length, 3);
    assert.ok(bos.every(x => x.ad === '' && x.tarif));
    const a = tekAgac(g.kisiler, g.baglar, O);
    const kusak = (tarifParca: string) => a.kusak.get(bos.find(x => x.tarif!.includes(tarifParca))!.id)!;
    const ali = a.kusak.get('al')!, kenan = a.kusak.get('k')!;
    assert.equal(kusak('annesi'), ali - 1);
    assert.equal(kusak('teyzesi'), ali - 1);
    assert.equal(kusak("Kenan'ın"), ali);
    assert.equal(kenan, ali + 1);
    assert.ok(a.cizgiler.filter(c => c.kisiler.some(id => id.startsWith('ara:'))).every(c => c.oneri));
  }
});

test('ara: bir adımın yeri eksikse boş kart çizilmez', async () => {
  const { araKartlari } = await import('./soyAgaci');
  const items = [kisi('k', 'Kenan', [{ targetId: 'al', type: 'akrabası', ara: [{ tarif: 'x' }] }]), kisi('al', 'Ali')];
  const v = soyVerisi(items, degerOku);
  assert.equal(araKartlari(v.kisiler, v.baglar).kisiler.length, 2);
});
