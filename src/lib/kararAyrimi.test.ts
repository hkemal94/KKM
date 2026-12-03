// Ajansın kararları: uygulanabilir / çakışmalı ayrımı (3 Aralık): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gecerliIslemler, kararlariAyir, kararlariUygula, type KararIslemi } from './ajansKararlari';
import type { Item } from '../types';

const madde = (id: string, title: string, type = 'kitap', metadata: Record<string, unknown> = {}): Item => ({
  id, title, area: 'duzada', type, status: 'Fikir', priority: 'orta', tags: [], links: [],
  notes: '', images: [], isProposal: false, archived: false, createdAt: 0, updatedAt: 0, userId: '',
  metadata,
} as unknown as Item);

// 3 Aralık'taki döngü: yeni başlıkta başka bir madde zaten var
const kitap = madde('k1', 'Yarınlara Umut Bağlayanlar');
const seri = madde('k2', 'Yarınlara Umut Bağlayanlar Serisi');
const feriha = madde('f1', 'Feriha (Ercan)', 'kisi');
const cakisan: KararIslemi = { kimlik: 'c', tur: 'baslikDegistir', madde: 'Yarınlara Umut Bağlayanlar', eski: 'Yarınlara Umut Bağlayanlar', yeni: 'Yarınlara Umut Bağlayanlar Serisi', baslik: 'Kitap adı' };
const uyan: KararIslemi = { kimlik: 'u', tur: 'baslikDegistir', madde: 'f1', eski: 'Feriha (Ercan)', yeni: 'Feriha Yıldız', baslik: 'Feriha' };

test('ayrım: çakışan karar ayrı, nedeniyle; uyan karar uygulanabilir', async () => {
  const items = [kitap, seri, feriha];
  const islemler = gecerliIslemler(items, [cakisan, uyan]);
  assert.equal(islemler.length, 2); // ikisi de listede (eskisi gibi); ayrım ayrıca
  const a = await kararlariAyir(items, islemler);
  assert.deepEqual(a.uygulanabilir.map(i => i.kimlik), ['u']);
  assert.deepEqual(a.cakismali.map(c => c.islem.kimlik), ['c']);
  assert.match(a.cakismali[0].neden, /başlığında başka bir madde var/);
});

test('ayrım: hiçbir kayda yazmaz; Uygula yine çakışanı atlar (makbuz aynı)', async () => {
  const items = [kitap, seri, feriha];
  const once = JSON.stringify(items);
  await kararlariAyir(items, [cakisan, uyan]);
  assert.equal(JSON.stringify(items), once);
  const yazilan: Item[] = [];
  const u = await kararlariUygula(items, [cakisan, uyan], { guncelle: async i => { yazilan.push(i); }, sil: async () => {} });
  assert.deepEqual(u.uygulanan.map(i => i.kimlik), ['u']);
  assert.deepEqual(u.atlanan.map(a => a.islem.kimlik), ['c']);
  assert.deepEqual(yazilan.map(i => i.title), ['Feriha Yıldız']);
});

test('ayrım: yalnız çakışma varsa uygulanabilir boş; çakışma kalkınca karar uygulanabilir olur', async () => {
  const a = await kararlariAyir([kitap, seri], [cakisan]);
  assert.equal(a.uygulanabilir.length, 0);
  assert.equal(a.cakismali.length, 1);
  const b = await kararlariAyir([kitap], [cakisan]);
  assert.deepEqual(b.uygulanabilir.map(i => i.kimlik), ['c']);
  assert.equal(b.cakismali.length, 0);
});

test('ayrım: sıra gözetilir; önce açılan yeni madde sonraki kararda bulunur', async () => {
  const yeni: KararIslemi = { kimlik: 'y', tur: 'yeniMadde', baslik: 'Yeni Yer', maddeTur: 'yer', neden: '' };
  const takma: KararIslemi = { kimlik: 't', tur: 'takmaAdEkle', madde: 'Yeni Yer', deger: 'YY', baslik: 'Takma ad', neden: '' };
  const a = await kararlariAyir([], [yeni, takma]);
  assert.deepEqual(a.uygulanabilir.map(i => i.kimlik), ['y', 't']);
  // Ekran yeni kayıt açamıyorsa yeni madde de, ona bağlı karar da çakışmalı
  const b = await kararlariAyir([], [yeni, takma], false);
  assert.deepEqual(b.cakismali.map(c => c.islem.kimlik), ['y', 't']);
});
