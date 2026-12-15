import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aileFotografi, hayattaDegil } from './aileAgaci';

test('aile fotoğrafı: silüet, portre ve tam boy sayılmaz; yoksa boş', () => {
  const aile = (images: string[]) => ({ id: 'a', type: 'aile', title: 'X Ailesi', images } as unknown as Item);
  assert.equal(aileFotografi(aile(['/viki/cizim-yilmaz-ailesi.jpg'])), '/viki/cizim-yilmaz-ailesi.jpg');
  assert.equal(aileFotografi(aile(['/viki/siluet-aile.png', '/viki/portre-x.jpg', '/viki/tamboy-x.jpg', '/viki/cizim-x-ailesi.jpg'])), '/viki/cizim-x-ailesi.jpg');
  assert.equal(aileFotografi(aile(['/viki/siluet-aile.png'])), undefined);
  assert.equal(aileFotografi(aile([])), undefined);
});

test('hayatta olmayan: Ölüm alanında yıl ya da onyıl yazılı; boşsa hayatta (2 Aralık)', () => {
  assert.equal(hayattaDegil("1950'ler/1960'lar"), true);
  assert.equal(hayattaDegil("1990'lar"), true);
  assert.equal(hayattaDegil('2020'), true);
  assert.equal(hayattaDegil(''), false);
  assert.equal(hayattaDegil('Bilinmiyor'), false);
  assert.equal(hayattaDegil('  '), false);
});

import { adParcalari, agacDiz, kisiHarfi } from './soyAgaci';
import { aileAgaci, kusakSayisi } from './aileAgaci';
import type { Item } from '../types';

test('adsız kişi: köşeli ayraç görünmez, yalnız soyadı kalır', () => {
  assert.deepEqual(adParcalari('[ad: Kemal] Ercan'), { ad: 'Ercan', adsiz: true });
  assert.deepEqual(adParcalari('Hasan Ercan'), { ad: 'Hasan Ercan', adsiz: false });
  assert.equal(kisiHarfi('[ad: Kemal] Özdemir'), 'Ö');
  assert.equal(kisiHarfi('Feriha (Ercan)'), 'F');
});

test('yerleşim: eşler yan yana, çocuk eşlerin ortasında, kutular binmez', () => {
  const o = { en: 100, boy: 50, araX: 20, araY: 40, esAra: 20 };
  const y = agacDiz(
    [{ id: 'baba', ad: 'Baba', dogum: 1920 }, { id: 'anne', ad: 'Anne', dogum: 1925 }, { id: 'c1', ad: 'Bir', dogum: 1950 }, { id: 'c2', ad: 'İki', dogum: 1955 }, { id: 'tek', ad: 'Tek', dogum: 1990 }],
    [{ a: 'baba', b: 'anne', tur: 'eşi' }, { a: 'c1', b: 'baba', tur: 'ebeveyni' }, { a: 'c1', b: 'anne', tur: 'ebeveyni' }, { a: 'c2', b: 'baba', tur: 'ebeveyni' }, { a: 'c2', b: 'anne', tur: 'ebeveyni' }],
    o);
  const p = (id: string) => y.konum.get(id)!;
  assert.equal(p('baba').y, p('anne').y);
  assert.equal(Math.abs(p('anne').x - p('baba').x), o.en + o.esAra);
  assert.equal(p('c1').y, o.boy + o.araY);
  const ciftOrta = (p('baba').x + p('anne').x + o.en) / 2;
  const cocukOrta = (p('c1').x + p('c2').x + o.en) / 2;
  assert.ok(Math.abs(ciftOrta - cocukOrta) < 1);
  const kutular = [...y.konum.values()];
  for (const a of kutular) for (const b of kutular) {
    if (a === b) continue;
    assert.ok(Math.abs(a.y - b.y) >= o.boy || Math.abs(a.x - b.x) >= o.en, 'kutular üst üste binmemeli');
  }
});

const kisi = (id: string, title: string, profile: Record<string, string>, relations: Array<Record<string, unknown>> = []): Item =>
  ({ id, title, type: 'kisi', area: 'duzada', status: '', priority: 'orta', tags: [], links: [], notes: '', images: [], createdAt: 0, updatedAt: 0, archived: false, isProposal: false, userId: '', metadata: { profile, relations } } as unknown as Item);
const aile = (id: string, title: string): Item =>
  ({ id, title, type: 'aile', area: 'duzada', status: '', priority: 'orta', tags: [], links: [], notes: '', images: [], createdAt: 0, updatedAt: 0, archived: false, isProposal: false, userId: '' } as unknown as Item);

test('aile ağacı: evlilikle gelen, buradan doğup giden ve torunu; gidenin eşi (damat) de girer (Kemal, 1 Aralık)', () => {
  const oku = (i: Item, id: string) => String((i.metadata?.profile as Record<string, string> | undefined)?.[id] || '');
  const items = [
    aile('ercan', 'Ercan Ailesi'), aile('demir', 'Demir Ailesi'), aile('ozdemir', 'Özdemir Ailesi'),
    kisi('hasan', 'Hasan Ercan', { aile: 'Ercan Ailesi', soyadi: 'Ercan', dogumYili: '1951' }),
    kisi('saadet', 'Saadet Ercan', { aile: 'Ercan Ailesi', soyadi: 'Ercan', dogumSoyadi: 'Demir', dogumAilesi: 'Demir Ailesi' }, [{ targetId: 'hasan', type: 'eşi' }]),
    kisi('aysel', 'Aysel Özdemir', { soyadi: 'Özdemir', aile: 'Özdemir Ailesi', dogumAilesi: 'Ercan Ailesi', dogumSoyadi: 'Ercan' },
      [{ targetId: 'hasan', type: 'ebeveyni' }, { targetId: 'saadet', type: 'ebeveyni' }, { targetId: 'ercan', type: 'üyesi' }]),
    kisi('kadir', 'Kadir Özdemir', { soyadi: 'Özdemir', aile: 'Özdemir Ailesi' }, [{ targetId: 'aysel', type: 'eşi' }]),
    kisi('derya', 'Derya Özdemir', { soyadi: 'Özdemir' }, [{ targetId: 'aysel', type: 'ebeveyni' }, { targetId: 'kadir', type: 'ebeveyni' }])
  ];
  const a = aileAgaci(items[0], items, oku, { en: 100, boy: 50, araX: 20, araY: 40, esAra: 20 });
  const yer = new Map(a.kisiler.map(k => [k.id, k.yer]));
  assert.equal(yer.get('hasan'), 'uye');
  assert.equal(yer.get('saadet'), 'gelen');
  assert.equal(yer.get('aysel'), 'dogan');
  assert.equal(yer.get('derya'), 'soy');
  assert.equal(yer.get('kadir'), 'gelen');
  assert.deepEqual(a.kisiler.find(k => k.id === 'saadet')!.baglar.map(b => b.ad), ['Demir Ailesi']);
  assert.deepEqual(a.kisiler.find(k => k.id === 'aysel')!.baglar.map(b => b.ad), ['Özdemir Ailesi']);
});

import { bagliAileler } from './aileAgaci';

test('bağlı aileler: gelinin doğduğu aile, giden kızın yeni ailesi; damat ayrıca yazılmaz; maddesi olmayan düz yazı (10 Aralık)', () => {
  const oku = (i: Item, id: string) => String((i.metadata?.profile as Record<string, string> | undefined)?.[id] || '');
  const items = [
    aile('ercan', 'Ercan Ailesi'), aile('demir', 'Demir Ailesi'), aile('ozdemir', 'Özdemir Ailesi'),
    kisi('mustafa', 'Mustafa Ercan', { aile: 'Ercan Ailesi', soyadi: 'Ercan', dogumYili: '1925' }),
    kisi('naciye', 'Naciye Ercan', { aile: 'Ercan Ailesi', soyadi: 'Ercan', dogumSoyadi: 'Aksu', dogumYili: '1929' }, [{ targetId: 'mustafa', type: 'eşi' }]),
    kisi('hasan', 'Hasan Ercan', { aile: 'Ercan Ailesi', soyadi: 'Ercan', dogumYili: '1951' }, [{ targetId: 'mustafa', type: 'ebeveyni' }, { targetId: 'naciye', type: 'ebeveyni' }]),
    kisi('feriha', 'Feriha Yıldız', { soyadi: 'Yıldız', dogumSoyadi: 'Ercan', dogumAilesi: 'Ercan Ailesi', dogumYili: '1954' }, [{ targetId: 'mustafa', type: 'ebeveyni' }, { targetId: 'naciye', type: 'ebeveyni' }]),
    kisi('saadet', 'Saadet Ercan', { aile: 'Ercan Ailesi', soyadi: 'Ercan', dogumSoyadi: 'Demir', dogumAilesi: 'Demir Ailesi', dogumYili: '1955' }, [{ targetId: 'hasan', type: 'eşi' }]),
    kisi('aysel', 'Aysel Özdemir', { soyadi: 'Özdemir', aile: 'Özdemir Ailesi', dogumAilesi: 'Ercan Ailesi', dogumSoyadi: 'Ercan', dogumYili: '1974' },
      [{ targetId: 'hasan', type: 'ebeveyni' }, { targetId: 'saadet', type: 'ebeveyni' }, { targetId: 'ercan', type: 'üyesi' }]),
    kisi('kadir', 'Kadir Özdemir', { soyadi: 'Özdemir', aile: 'Özdemir Ailesi' }, [{ targetId: 'aysel', type: 'eşi' }]),
    kisi('derya', 'Derya Özdemir', { soyadi: 'Özdemir' }, [{ targetId: 'aysel', type: 'ebeveyni' }, { targetId: 'kadir', type: 'ebeveyni' }])
  ];
  const a = aileAgaci(items[0], items, oku, { en: 100, boy: 50, araX: 20, araY: 40, esAra: 20 });
  const b = bagliAileler(items[0], a, oku, items);
  assert.deepEqual(b.map(x => [x.ad, x.aileId ?? null, x.kisiler.map(k => k.ad).join(', ')]), [
    ['Aksu Ailesi', null, 'Naciye Ercan'],
    ['Yıldız Ailesi', null, 'Feriha Yıldız'],
    ['Demir Ailesi', 'demir', 'Saadet Ercan'],
    ['Özdemir Ailesi', 'ozdemir', 'Aysel Özdemir']
  ]);
  // Üyesi olmayan ailede kart boş
  assert.deepEqual(bagliAileler(items[1], aileAgaci(items[1], [items[1]], oku, { en: 100, boy: 50, araX: 20, araY: 40, esAra: 20 }), oku, [items[1]]), []);
});

test('aile ağacı: üyenin ara yollu bağı öbür ucu ve boş kartları ağaca katar, üye sayılmaz (15 Aralık)', () => {
  const oku = (i: Item, id: string) => String((i.metadata?.profile as Record<string, string> | undefined)?.[id] || '');
  const items = [
    aile('eskibey', 'Eskibey Ailesi'),
    kisi('ali', 'Ali Eskibey', { aile: 'Eskibey Ailesi', soyadi: 'Eskibey' }),
    kisi('kenan', 'Kenan', {}, [{ targetId: 'ali', type: 'akrabası', isProposal: true, araSon: 'çocuğu', ara: [
      { tarif: "Kenan'ın ebeveyni", bag: 'ebeveyni' }, { tarif: "Ali Eskibey'in teyzesi", bag: 'ebeveyni' }, { tarif: "Ali Eskibey'in annesi", bag: 'kardeşi' }
    ] }])
  ];
  const a = aileAgaci(items[0], items, oku, { en: 100, boy: 50, araX: 20, araY: 40, esAra: 20 });
  assert.deepEqual(a.kisiler.map(k => k.id), ['ali']);
  assert.deepEqual(a.ek.map(k => k.id), ['kenan']);
  assert.equal(a.bos.length, 3);
  assert.equal(a.kusak.get('kenan')! - a.kusak.get('ali')!, 1);
  assert.ok(a.kenarlar.length >= 4 && a.kenarlar.every(k => k.oneri));
  assert.equal(kusakSayisi(a), 1);
});
