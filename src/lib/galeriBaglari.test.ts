// Galeri ↔ marka / drop bağları: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bagsizGorseller, bagHedefleri, adTahmini, bagliKaydi, gorselGrubu,
  markaGaleriGruplari, markaGaleriGorselleri, sadelestir, anahtarVar
} from './galeriBaglari';
import type { Item } from '../types';

const kayit = (id: string, type: string, title: string, metadata: Record<string, unknown> = {}, ek: Partial<Item> = {}): Item => ({
  id, title, area: 'merch', type, status: 'Fikir', priority: 'orta', tags: [], links: [],
  notes: '', images: [], isProposal: false, archived: false, createdAt: 0, updatedAt: 0, userId: '',
  metadata, ...ek,
} as unknown as Item);
const gorsel = (id: string, title: string, metadata: Record<string, unknown> = {}, ek: Partial<Item> = {}) =>
  kayit(id, 'ilham_gorsel', title, { gorselTuru: 'logo', ...metadata }, { images: ['data:x'], tags: ['galeri', 'logo'], ...ek });

const kems = kayit('kems_company', 'marka', 'Kems Company');
const dirlikKurum = kayit('marka_dirlik', 'kulüp', 'Dirlik Spor Kulübü');
const dirlikDrop = kayit('drop_d', 'drop', 'Dirlik Spor Kulübü', { brandId: 'kems_company', kurumId: 'marka_dirlik' });
const basics = kayit('drop_b', 'drop', 'Basics 1', { brandId: 'kems_company' });
const atki = kayit('urun_a', 'merch_urun', 'Atkı', { dropId: 'drop_b', brandId: 'kems_company' });
const kisi = kayit('kisi_1', 'kisi', 'Bir kişi', {}, { area: 'duzada' });
const temel = [kems, dirlikKurum, dirlikDrop, basics, atki, kisi];

test('sadelestir ve anahtarVar: Türkçe harfler, kelime başı', () => {
  assert.equal(sadelestir('Küçükçetmi_Sürek-Arma.PNG'), 'kucukcetmi surek arma png');
  assert.equal(anahtarVar('dirlik pullar', 'pul'), true);
  assert.equal(anahtarVar('kapul', 'pul'), false);
  assert.equal(anahtarVar('dirlik teknik cizim v3', 'teknik çizim'), true);
});

test('bagsizGorseller: bağı olmayan ve bağlı kaydı silinmiş görseller; arşiv ve görselsiz dışarıda', () => {
  const items = [
    ...temel,
    gorsel('g1', 'dirlik-arma'),
    gorsel('g2', 'basics-on', { bagliId: 'drop_b' }),
    gorsel('g3', 'eski', { bagliId: 'silinmis' }),
    gorsel('g4', 'kisi foto', { bagliId: 'kisi_1' }),
    gorsel('g5', 'arsivde', {}, { archived: true }),
    gorsel('g6', 'gorselsiz', {}, { images: [] })
  ];
  assert.deepEqual(bagsizGorseller(items).map(g => g.id), ['g1', 'g3']);
});

test('bagHedefleri: yalnız marka, kurum, drop, ürün', () => {
  assert.deepEqual(bagHedefleri(temel).map(h => h.id).sort(), ['drop_b', 'drop_d', 'kems_company', 'marka_dirlik', 'urun_a']);
});

test('adTahmini: addan öneri, drop önce; tabloda olmayan ad öneri getirmez', () => {
  const h = bagHedefleri(temel);
  assert.deepEqual(adTahmini(gorsel('g', 'Dirlik_v3_teknik_cizim'), h).map(x => x.id), ['drop_d', 'marka_dirlik']);
  assert.deepEqual(adTahmini(gorsel('g', 'basics on yuz'), h).map(x => x.id), ['drop_b']);
  assert.deepEqual(adTahmini(gorsel('g', 'gün batımı'), h), []);
  // "arma" tek başına: kurumlar önerilir
  assert.deepEqual(adTahmini(gorsel('g', 'yeni arma'), h).map(x => x.id), ['marka_dirlik']);
  // Ada özel eşleşme varsa genel arma önerisi eklenmez
  const h2 = [...h, kayit('kc', 'kulüp', 'Küçükçetmi Sürek Kulübü')];
  assert.deepEqual(adTahmini(gorsel('g', 'dirlik arma'), h2).map(x => x.id), ['drop_d', 'marka_dirlik']);
  assert.deepEqual(adTahmini(gorsel('g', 'arma'), h2).map(x => x.id), ['marka_dirlik', 'kc']);
  // Etiket ve kaynak dosya da okunur
  assert.deepEqual(adTahmini(gorsel('g', 'IMG_01', { kaynakDosya: 'minigolf-logo.png' }), [...h, kayit('mg', 'marka', 'Düzada Minigolf Club')]).map(x => x.id), ['mg']);
  assert.deepEqual(adTahmini(gorsel('g', 'IMG_02', {}, { tags: ['galeri', 'dirlik'] }), h)[0].id, 'drop_d');
});

test('bagliKaydi: tek kaydın yeni hâli; aynı bağda ikinci basış bir şey yapmaz; boş değer yazılmaz', () => {
  const g = gorsel('g1', 'dirlik-arma', { kaynakDosya: 'dirlik-arma.png' });
  const yeni = bagliKaydi(g, 'drop_d', 5);
  assert.ok(yeni);
  assert.equal(yeni!.metadata!.bagliId, 'drop_d');
  assert.equal(yeni!.metadata!.kaynakDosya, 'dirlik-arma.png');
  assert.equal(yeni!.updatedAt, 5);
  assert.ok(!Object.values(yeni!.metadata!).includes(undefined));
  assert.equal(bagliKaydi(yeni!, 'drop_d', 6), null);
  assert.equal(bagliKaydi(g, '', 6), null);
  // Başka kayda geçiş olur
  assert.equal(bagliKaydi(yeni!, 'drop_b', 7)!.metadata!.bagliId, 'drop_b');
});

test('gorselGrubu: addan, etiketten ya da bağlı kaydın adından; reddedilen ayrı', () => {
  const items = [...temel];
  assert.equal(gorselGrubu(gorsel('a', 'dirlik v3 on'), items).kod, 'dirlik-v3');
  assert.equal(gorselGrubu(gorsel('a', 'Dirlik teknik çizim'), items).kod, 'dirlik-v3');
  assert.equal(gorselGrubu(gorsel('a', 'dirlik gemi'), items).kod, 'dirlik-gemi');
  // Adında "dirlik" yok ama Dirlik drop'una bağlı
  assert.equal(gorselGrubu(gorsel('a', 'arma 2', { bagliId: 'drop_d' }), items).kod, 'dirlik-arma');
  const red = gorselGrubu(gorsel('a', 'dirlik v2 arma'), items);
  assert.equal(red.kod, 'reddedilen');
  assert.equal(red.reddedilen, true);
  assert.equal(gorselGrubu(gorsel('a', 'eski', {}, { tags: ['galeri', 'reddedildi'] }), items).kod, 'reddedilen');
  assert.equal(gorselGrubu(gorsel('a', 'minigolf ikincil'), items).kod, 'minigolf-logo');
  assert.equal(gorselGrubu(gorsel('a', 'pul 2027 q1'), items).kod, 'pullar');
  assert.equal(gorselGrubu(gorsel('a', 'VecFashion tişört'), items).kod, 'vecfashion');
  assert.equal(gorselGrubu(gorsel('a', 'on yuz', { bagliId: 'drop_b' }), items).kod, 'gruplanmamis');
});

test('markaGaleriGruplari: çatı markada drop, ürün ve kurum görselleri; sıra tablo → gruplanmamış → reddedilen', () => {
  const items = [
    ...temel,
    gorsel('r', 'dirlik v2', { bagliId: 'drop_d' }),
    gorsel('t', 'v3 teknik', { bagliId: 'drop_d' }),
    gorsel('k', 'arma', { bagliId: 'marka_dirlik' }),
    gorsel('u', 'atki on', { bagliId: 'urun_a' }),
    gorsel('p', 'pul', { bagliId: 'kems_company' }),
    gorsel('x', 'kisi', { bagliId: 'kisi_1' }),
    gorsel('b', 'bagsiz dirlik')
  ];
  const gruplar = markaGaleriGruplari('kems_company', items);
  assert.deepEqual(gruplar.map(g => [g.kod, g.gorseller.map(x => x.id)]), [
    ['dirlik-v3', ['t']], ['dirlik-arma', ['k']], ['pullar', ['p']], ['gruplanmamis', ['u']], ['reddedilen', ['r']]
  ]);
  // Kurumun kendi sayfasında yalnız kendi ve drop'unun görselleri
  assert.deepEqual(markaGaleriGorselleri('marka_dirlik', items).map(g => g.id).sort(), ['k', 'r', 't']);
});
