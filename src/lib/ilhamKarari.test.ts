// Ajansın `ilhamEkle` kararı (8 Aralık): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gecerliIslemler, kararlariAyir, kararlariUygula, type KararIslemi } from './ajansKararlari';
import { ilhamEklePlani, ilhamKarariOnizleme } from './ilhamKarari';
import type { Item } from '../types';

const kayit = (id: string, title: string, type: string, ek: Partial<Item> = {}): Item => ({
  id, title, area: 'duzada', type, status: 'Fikir', priority: 'orta', tags: [], links: [],
  notes: '', images: [], isProposal: false, archived: false, createdAt: 0, updatedAt: 0, userId: '',
  metadata: {}, ...ek,
} as unknown as Item);

const kems = kayit('m1', 'Kems Company', 'marka');
const dirlik = kayit('k1', 'Dirlik Spor Kulübü', 'kulüp');
const drop = kayit('d1', 'Dirlik SK', 'drop', { archived: true });
const kabotaj = kayit('o1', 'Denizcilik ve Kabotaj Bayramı', 'olay');
const items = [kems, dirlik, drop, kabotaj];

const paen: KararIslemi = {
  kimlik: 'ilham-1', tur: 'ilhamEkle', baslik: 'Paen', ilhamTuru: 'ilham', baglanti: 'https://paen.com',
  not: 'Yalın ürün adı.', etiketler: ['Basics', ' sosyal medya dili ', 'basics'], bolum: 'moda',
  baglar: ['Kems Company', 'Olmayan Marka'], neden: 'örnek',
};

test('plan: kayıt ekranın "Kaydet"inin yazdığı biçimde', () => {
  const p = ilhamEklePlani(items, paen as Extract<KararIslemi, { tur: 'ilhamEkle' }>, 'x1');
  assert.equal(p.engel, null);
  assert.deepEqual(p.kayit, {
    id: 'x1', title: 'Paen', area: 'ilham', type: 'ilham_madde', status: 'Fikir', priority: 'orta', links: [],
    isProposal: false, archived: false, notes: 'Yalın ürün adı.', tags: ['Basics', 'sosyal medya dili'], images: [],
    metadata: { ilhamTuru: 'ilham', baglar: ['m1'], baglanti: 'https://paen.com', ilhamBolumu: 'moda' },
  });
  assert.deepEqual(p.atlanan, ['bağ kurulmadı: Olmayan Marka bulunamadı ya da aynı adla birden çok var']);
});

test('plan: boş alan yazılmaz; kimlik, arşivli drop ve viki maddesi bağ olur', () => {
  const i = { kimlik: 'k', tur: 'ilhamEkle', baslik: 'Kaynak', ilhamTuru: 'kaynak', baglar: ['k1', 'Dirlik SK', 'denizcilik ve kabotaj bayramı'] } as const;
  const p = ilhamEklePlani(items, { ...i, baglar: [...i.baglar] }, 'x2');
  assert.deepEqual(p.kayit.metadata, { ilhamTuru: 'kaynak', baglar: ['k1', 'd1', 'o1'] });
  assert.equal(p.kayit.notes, '');
  assert.deepEqual(p.kayit.tags, []);
  assert.equal(Object.values(p.kayit).some(v => v === undefined), false);
});

test('plan: geçersiz tür ya da bölüm çakışmadır', () => {
  const tur = ilhamEklePlani(items, { ...paen, ilhamTuru: 'x' } as unknown as Extract<KararIslemi, { tur: 'ilhamEkle' }>, 'x');
  assert.match(tur.engel || '', /tür değil/);
  const bolum = ilhamEklePlani(items, { ...paen, bolum: 'x' } as unknown as Extract<KararIslemi, { tur: 'ilhamEkle' }>, 'x');
  assert.match(bolum.engel || '', /bölümü değil/);
});

test('uygula: kayıt açılır, bulunamayan bağ notla atlanır; ikinci basışta bir şey yapmaz', async () => {
  const eklenen: Item[] = [];
  const u = await kararlariUygula(items, gecerliIslemler(items, [paen]), {
    guncelle: async () => {}, sil: async () => {}, ekle: async i => { eklenen.push(i as Item); },
  });
  assert.equal(eklenen.length, 1);
  assert.equal(eklenen[0].type, 'ilham_madde');
  assert.match(eklenen[0].id, /^ilham_madde_/);
  assert.deepEqual(u.uygulanan.map(i => i.kimlik), ['ilham-1']);
  assert.equal(u.atlanan.length, 1);
  // Kayıt açıldıktan sonra karar yapılmış sayılır, listede durmaz
  const sonra = [...items, { ...eklenen[0], createdAt: 1, updatedAt: 1, userId: '' }];
  assert.equal(gecerliIslemler(sonra, [paen]).length, 0);
});

test('ayrım: kısmen atlanan bağ kararı uygulanabilir kılar; ekran ekleyemiyorsa çakışma', async () => {
  const a = await kararlariAyir(items, [paen]);
  assert.deepEqual(a.uygulanabilir.map(i => i.kimlik), ['ilham-1']);
  const b = await kararlariAyir(items, [paen], false);
  assert.deepEqual(b.cakismali.map(c => c.islem.kimlik), ['ilham-1']);
});

test('aynı dosyada aynı başlık iki kez: ikincisi atlanır', async () => {
  const eklenen: Item[] = [];
  const u = await kararlariUygula(items, [paen, { ...paen, kimlik: 'ilham-2' }], {
    guncelle: async () => {}, sil: async () => {}, ekle: async i => { eklenen.push(i as Item); },
  });
  assert.equal(eklenen.length, 1);
  assert.ok(u.atlanan.some(a => a.islem.kimlik === 'ilham-2' && /zaten var/.test(a.neden)));
});

test('önizleme: okunur satır', () => {
  const s = ilhamKarariOnizleme(items, paen as Extract<KararIslemi, { tur: 'ilhamEkle' }>);
  assert.equal(s, 'İlham · Moda ve merch · paen.com · etiketler: Basics, sosyal medya dili · bağlar: Kems Company · bağ kurulmadı: Olmayan Marka bulunamadı ya da aynı adla birden çok var → Yalın ürün adı.');
});
