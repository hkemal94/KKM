// Ajansın kitap birleştirme kararı: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bolumTasiOnizleme, bolumTasiPlani, kitapBirlestirOnizleme, kitapBirlestirPlani } from './kitapBirlestir';
import { kararlariUygula, gecerliIslemler, type KararIslemi } from './ajansKararlari';
import type { Item } from '../types';

const kayit = (id: string, title: string, type: string, metadata: Record<string, unknown> = {}, ek: Partial<Item> = {}): Item => ({
  id, title, area: 'kitap', type, status: 'taslak', priority: 'orta', tags: [], links: [],
  notes: '', images: [], isProposal: false, archived: false, createdAt: 0, updatedAt: 0, userId: '',
  metadata, ...ek,
} as unknown as Item);

const SERI = 'Yarınlara Umut Bağlayanlar Serisi', ESKI = 'Yarınlara Umut Bağlayanlar';
const deneme = () => [
  kayit('seri', SERI, 'kitap_proje'),
  kayit('eski', ESKI, 'kitap_proje'),
  kayit('b1', 'Bölüm 1: Giriş', 'kitap_bolum', { bookId: 'seri', chapterIndex: 1 }, { notes: 'giriş yazısı' }),
  kayit('b2', 'Bölüm 2: Bilmem', 'kitap_bolum', { bookId: 'seri', chapterIndex: 2 }, { notes: 'bilmem yazısı' }),
  kayit('o1', 'Bölüm 1: Öykü 1', 'kitap_bolum', { bookId: 'eski', chapterIndex: 1 }, { notes: 'Kemal\'in son yazısı', links: ['eski'] }),
];
const karar = { kitap: ESKI, hedefKitap: SERI, sonraBolum: 'Giriş' };

test('kitapBirlestir: bölüm Giriş\'ten sonra taşınır, Bilmem bir kayar; yazılar değişmez', () => {
  const p = kitapBirlestirPlani(deneme(), karar);
  assert.equal(p.cakisma, null);
  assert.equal(p.tasinan.length, 1);
  const o = p.tasinan[0];
  assert.equal(o.id, 'o1');
  assert.equal(o.metadata?.bookId, 'seri');
  assert.equal(o.metadata?.chapterIndex, 2);
  assert.equal(o.title, 'Bölüm 2: Öykü 1');
  assert.equal(o.notes, 'Kemal\'in son yazısı');
  assert.deepEqual(o.links, ['seri']);
  assert.equal(p.kayan.length, 1);
  assert.equal(p.kayan[0].yeni.id, 'b2');
  assert.equal(p.kayan[0].yeni.metadata?.chapterIndex, 3);
  assert.equal(p.kayan[0].yeni.title, 'Bölüm 3: Bilmem');
  assert.equal(p.kayan[0].yeni.notes, 'bilmem yazısı');
  assert.deepEqual(p.hedefYeni?.metadata?.eskiAdlar, [ESKI]);
  assert.match(kitapBirlestirOnizleme(deneme(), karar), /^Öykü 1 → Yarınlara Umut Bağlayanlar Serisi \(Giriş'ten sonra\); 'Yarınlara Umut Bağlayanlar' kaydı silinir, adı eski adlara girer\. Kayan: Bilmem \(2 → 3\)\.$/);
});

test('kitapBirlestir: birden çok bölüm kendi sırasıyla taşınır; sonraBolum yoksa sona eklenir', () => {
  const items = [...deneme(),
    kayit('o2', 'Bölüm 2: Öykü 2', 'kitap_bolum', { bookId: 'eski', chapterIndex: 2 }),
    kayit('o0', 'Bölüm 9: Arşivde', 'kitap_bolum', { bookId: 'eski', chapterIndex: 9 }, { archived: true })];
  const p = kitapBirlestirPlani(items, { kitap: ESKI, hedefKitap: SERI });
  assert.deepEqual(p.tasinan.map(b => [b.id, b.metadata?.chapterIndex]), [['o1', 3], ['o2', 4]]);
  assert.equal(p.kayan.length, 0);
  const s = kitapBirlestirPlani(items, karar);
  assert.deepEqual(s.tasinan.map(b => [b.id, b.metadata?.chapterIndex]), [['o1', 2], ['o2', 3]]);
  assert.deepEqual(s.kayan.map(x => [x.yeni.id, x.eski, x.yeni.metadata?.chapterIndex]), [['b2', 2, 4]]);
});

test('kitapBirlestir: önekiz başlık olduğu gibi kalır; sıradaki boşluk kaymayı gerektirmiyorsa bölüm yerinde', () => {
  const items = deneme().map(b => (b.id === 'o1' ? { ...b, title: 'Öykü 1' } : b.id === 'b2' ? { ...b, metadata: { ...b.metadata, chapterIndex: 5 } } : b));
  const p = kitapBirlestirPlani(items, karar);
  assert.equal(p.tasinan[0].title, 'Öykü 1');
  assert.equal(p.kayan.length, 1); // numara 5 kalır ama başlıktaki "Bölüm 2" 5 olur
  assert.equal(p.kayan[0].yeni.metadata?.chapterIndex, 5);
  assert.equal(p.kayan[0].yeni.title, 'Bölüm 5: Bilmem');
});

test('kitapBirlestir: eksik ya da birden çok kitap, bulunamayan bölüm çakışmadır', () => {
  assert.match(kitapBirlestirPlani(deneme(), { ...karar, hedefKitap: 'Yok' }).cakisma || '', /bulunamadı/);
  assert.match(kitapBirlestirPlani(deneme().filter(i => i.id !== 'eski'), karar).cakisma || '', /bulunamadı/);
  assert.match(kitapBirlestirPlani([...deneme(), kayit('seri2', SERI, 'kitap_proje')], karar).cakisma || '', /birden çok kitap/);
  assert.match(kitapBirlestirPlani(deneme(), { ...karar, sonraBolum: 'Yok' }).cakisma || '', /bölümü bulunamadı/);
  assert.match(kitapBirlestirPlani(deneme(), { ...karar, kitap: SERI }).cakisma || '', /aynı/);
  assert.match(kitapBirlestirOnizleme(deneme(), { ...karar, hedefKitap: 'Yok' }), /^Çakışma, uygulanmaz/);
});

test('kitapBirlestir: kitap düzeyindeki veri hedefte boşsa taşınır, doluysa dokunulmaz', () => {
  const items = deneme().map(b => (b.id === 'eski' ? { ...b, notes: 'açıklama', images: ['/kapak.jpg'] } : b.id === 'seri' ? { ...b, notes: 'Yeni kitap kurgusu notları...' } : b));
  const p = kitapBirlestirPlani(items, karar);
  assert.deepEqual(p.tasinanVeri, ['açıklama', 'kapak']);
  assert.equal(p.hedefYeni?.notes, 'açıklama');
  const dolu = items.map(b => (b.id === 'seri' ? { ...b, notes: 'kendi açıklaması', images: ['/x.jpg'] } : b));
  const q = kitapBirlestirPlani(dolu, karar);
  assert.deepEqual(q.kalanVeri, ['açıklama', 'kapak']);
  assert.equal(q.hedefYeni?.notes, 'kendi açıklaması');
});

test('kitapBirlestir: Uygula bölümü taşır, eski kaydı siler; ikinci basışta bir şey yapmaz', async () => {
  const depo = new Map(deneme().map(i => [i.id, i]));
  const yazilan: string[] = [];
  const yaz = {
    guncelle: async (i: Item) => { yazilan.push(`g:${i.id}`); depo.set(i.id, i); },
    sil: async (id: string) => { yazilan.push(`s:${id}`); depo.delete(id); },
  };
  const islem: KararIslemi = { kimlik: 'k1', tur: 'kitapBirlestir', ...karar, baslik: 'Tek kitap' };
  const u = await kararlariUygula([...depo.values()], [islem], yaz);
  assert.equal(u.uygulanan.length, 1);
  assert.deepEqual(yazilan, ['g:o1', 'g:b2', 'g:seri', 's:eski']);
  assert.equal(depo.get('o1')?.metadata?.bookId, 'seri');
  assert.deepEqual(depo.get('seri')?.metadata?.eskiAdlar, [ESKI]);
  // İkinci basış: yapılmış sayılır, listede durmaz, yazılmaz
  assert.equal(kitapBirlestirPlani([...depo.values()], karar).yapildi, true);
  assert.deepEqual(gecerliIslemler([...depo.values()], [islem]), []);
  yazilan.length = 0;
  const u2 = await kararlariUygula([...depo.values()], [islem], yaz);
  assert.equal(u2.uygulanan.length, 1);
  assert.deepEqual(yazilan, []);
});

// bolumTasi: tek bölümü bir kitaba bağlar
const dizi = () => [
  kayit('d', 'Resepsiyon dizisi · 1. sezon (taslak)', 'kitap_proje'),
  ...[1, 2, 3, 4, 5, 6].map(n => kayit(`d${n}`, `Bölüm ${n}: Kısım ${n}`, 'kitap_bolum', { bookId: 'd', chapterIndex: n })),
  kayit('m', '5. Housekeeping · Melek', 'kitap_bolum', {}, { notes: 'melek yazısı' }),
];

test('bolumTasi: kitabı olmayan bölüm 5. sıraya girer, sonrakiler bir kayar; yazısı değişmez', () => {
  const k = { bolum: '5. Housekeeping · Melek', hedefKitap: 'Resepsiyon dizisi · 1. sezon (taslak)', sira: 5 };
  const p = bolumTasiPlani(dizi(), k);
  assert.equal(p.cakisma, null);
  assert.equal(p.tasinan?.metadata?.bookId, 'd');
  assert.equal(p.tasinan?.metadata?.chapterIndex, 5);
  assert.equal(p.tasinan?.title, '5. Housekeeping · Melek');
  assert.equal(p.tasinan?.notes, 'melek yazısı');
  assert.deepEqual(p.kayan.map(x => [x.yeni.id, x.eski, x.yeni.metadata?.chapterIndex, x.yeni.title]),
    [['d5', 5, 6, 'Bölüm 6: Kısım 5'], ['d6', 6, 7, 'Bölüm 7: Kısım 6']]);
  assert.match(bolumTasiOnizleme(dizi(), k), /^'5\. Housekeeping · Melek' → 'Resepsiyon dizisi · 1\. sezon \(taslak\)', 5\. sıra; sonrakiler kayar: Kısım 5 \(5 → 6\), Kısım 6 \(6 → 7\)\.$/);
  // Kimlikle de bulunur
  assert.equal(bolumTasiPlani(dizi(), { ...k, bolum: 'm' }).tasinan?.id, 'm');
});

test('bolumTasi: aynı kitapta yer değiştirir; zaten oradaysa yapılmış', () => {
  const p = bolumTasiPlani(dizi(), { bolum: 'd6', hedefKitap: 'Resepsiyon dizisi · 1. sezon (taslak)', sira: 2 });
  assert.equal(p.tasinan?.title, 'Bölüm 2: Kısım 6');
  assert.deepEqual(p.kayan.map(x => [x.yeni.id, x.yeni.metadata?.chapterIndex]), [['d2', 3], ['d3', 4], ['d4', 5], ['d5', 6]]);
  assert.equal(bolumTasiPlani(dizi(), { bolum: 'd3', hedefKitap: 'Resepsiyon dizisi · 1. sezon (taslak)', sira: 3 }).yapildi, true);
});

test('bolumTasi: yeniAd verilirse başlık "Bölüm N: yeniAd" olur; ardından kitapBolumu aynı bölümü bulur', () => {
  const k = { bolum: 'm', hedefKitap: 'Resepsiyon dizisi · 1. sezon (taslak)', sira: 7, yeniAd: 'Housekeeping · Melek' };
  const p = bolumTasiPlani(dizi(), k);
  assert.equal(p.tasinan?.title, 'Bölüm 7: Housekeeping · Melek');
  assert.match(bolumTasiOnizleme(dizi(), k), /başlığı 'Bölüm 7: Housekeeping · Melek' olur/);
  const sonra = dizi().map(i => (i.id === 'm' ? p.tasinan! : i));
  assert.equal(bolumTasiPlani(sonra, k).yapildi, true);
  // Ad tutmuyorsa yapılmış sayılmaz
  assert.equal(bolumTasiPlani(sonra, { ...k, yeniAd: 'Başka' }).yapildi, false);
});

test('bolumTasi: bölüm ya da kitap yoksa, sıra geçersizse çakışma', () => {
  assert.match(bolumTasiPlani(dizi(), { bolum: 'yok', hedefKitap: 'Resepsiyon dizisi · 1. sezon (taslak)', sira: 1 }).cakisma || '', /bölümü bulunamadı/);
  assert.match(bolumTasiPlani(dizi(), { bolum: 'm', hedefKitap: 'Yok', sira: 1 }).cakisma || '', /kitabı bulunamadı/);
  assert.match(bolumTasiPlani(dizi(), { bolum: 'm', hedefKitap: 'Resepsiyon dizisi · 1. sezon (taslak)', sira: 0 }).cakisma || '', /sıra/);
});

test('bolumTasi: Uygula yazar, ikinci basışta bir şey yapmaz', async () => {
  const depo = new Map(dizi().map(i => [i.id, i]));
  const yazilan: string[] = [];
  const yaz = { guncelle: async (i: Item) => { yazilan.push(i.id); depo.set(i.id, i); }, sil: async () => { throw new Error('silinmemeli'); } };
  const islem: KararIslemi = { kimlik: 't1', tur: 'bolumTasi', bolum: 'm', hedefKitap: 'Resepsiyon dizisi · 1. sezon (taslak)', sira: 5, baslik: 'Melek' };
  await kararlariUygula([...depo.values()], [islem], yaz);
  assert.deepEqual(yazilan, ['m', 'd5', 'd6']);
  assert.deepEqual(gecerliIslemler([...depo.values()], [islem]), []);
  yazilan.length = 0;
  await kararlariUygula([...depo.values()], [islem], yaz);
  assert.deepEqual(yazilan, []);
});

// 3 Aralık: kitapBolumu `durum`, kitapBolumuSil
test('kitapBolumu: durum verilirse bölümün durumu değişir; aynı yazıda da uygulanır, sonra yapılmış', async () => {
  const depo = new Map(dizi().map(i => [i.id, i.id === 'd3' ? { ...i, status: 'Bitti', notes: 'üç' } : i]));
  const islem = { kimlik: 'k', tur: 'kitapBolumu', kitap: 'Resepsiyon dizisi · 1. sezon (taslak)', sira: 3, baslik: 'Kısım 3', metin: 'üç', durum: 'taslak' } as KararIslemi;
  assert.equal(gecerliIslemler([...depo.values()], [islem]).length, 1);
  const yaz = { guncelle: async (i: Item) => { depo.set(i.id, i); }, sil: async () => { throw new Error('silinmemeli'); } };
  const u = await kararlariUygula([...depo.values()], [islem], yaz);
  assert.equal(u.uygulanan.length, 1);
  assert.equal(depo.get('d3')?.status, 'taslak');
  assert.deepEqual(gecerliIslemler([...depo.values()], [islem]), []);
});

test('kitapBolumuSil: yazısı tutan bölüm silinir; tutmazsa çakışma; yoksa yapılmış', async () => {
  const liste = [...dizi(), kayit('y', 'Bölüm 8: Karanlık gece 2', 'kitap_bolum', { bookId: 'd', chapterIndex: 8 }, { notes: 'yanlış kopya' })];
  const islem = { kimlik: 's', tur: 'kitapBolumuSil', kitap: 'Resepsiyon dizisi · 1. sezon (taslak)', bolum: 'Bölüm 8: Karanlık gece 2', eski: 'yanlış kopya' } as KararIslemi;
  const silinen: string[] = [];
  const yaz = { guncelle: async () => { throw new Error('yazılmamalı'); }, sil: async (id: string) => { silinen.push(id); } };
  const u = await kararlariUygula(liste, [islem], yaz);
  assert.equal(u.uygulanan.length, 1);
  assert.deepEqual(silinen, ['y']);
  const degismis = liste.map(i => (i.id === 'y' ? { ...i, notes: 'Kemal yazdı' } : i));
  const u2 = await kararlariUygula(degismis, [islem], yaz);
  assert.match(u2.atlanan[0]?.neden || '', /değişmiş/);
  assert.deepEqual(gecerliIslemler(dizi(), [islem]), []);
});

test('kitapBolumuSil: aynı turda sonra yazılan kayıt silinen bölüme bağla geri yazılmaz (#358 kalıbı)', async () => {
  const liste = [
    ...dizi().map(i => (i.id === 'd5' ? { ...i, links: ['y', 'd4'] } : i)),
    kayit('y', 'Bölüm 8: Karanlık gece 2', 'kitap_bolum', { bookId: 'd', chapterIndex: 8 }, { notes: 'yanlış kopya' }),
  ];
  const depo = new Map(liste.map(i => [i.id, i]));
  const yaz = { guncelle: async (i: Item) => { depo.set(i.id, i); }, sil: async (id: string) => { depo.delete(id); } };
  const sil = { kimlik: 's', tur: 'kitapBolumuSil', kitap: 'Resepsiyon dizisi · 1. sezon (taslak)', bolum: 'Bölüm 8: Karanlık gece 2', eski: 'yanlış kopya' } as KararIslemi;
  const tasi: KararIslemi = { kimlik: 't', tur: 'bolumTasi', bolum: 'm', hedefKitap: 'Resepsiyon dizisi · 1. sezon (taslak)', sira: 5, baslik: 'Melek' };
  const u = await kararlariUygula(liste, [sil, tasi], yaz);
  assert.equal(u.uygulanan.length, 2);
  assert.equal(depo.has('y'), false);
  assert.deepEqual(depo.get('d5')?.links, ['d4']);
});
