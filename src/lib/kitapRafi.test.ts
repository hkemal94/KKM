import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Item } from '../types';
import { anaKitabiSec, sayimSorunlari, oykuTaslaklari, masaSatirlari, oncekiSurumBaglantisi, devamBolumu, sahipsizBolumler } from './kitapRafi';

const kayit = (id: string, title: string, ek: Partial<Item> = {}): Item => ({
  id, title, area: 'kitap', type: 'kitap_bolum', status: 'taslak', priority: 'orta', tags: [], links: [], notes: '', images: [],
  createdAt: 1, updatedAt: 1, archived: false, isProposal: false, userId: '', metadata: {}, ...ek,
} as Item);
const kitap = (id: string, title: string, ek: Partial<Item> = {}) => kayit(id, title, { type: 'kitap_proje', ...ek });
const bolum = (id: string, title: string, bookId: string, chapterIndex?: number, ek: Partial<Item> = {}) =>
  kayit(id, title, { metadata: { bookId, chapterIndex }, ...ek });

test('ana kitap: adıyla bulunur, yoksa en çok bölümlü', () => {
  const k = [kitap('a', 'Resepsiyon dizisi'), kitap('b', 'Yarınlara Umut Bağlayanlar')];
  assert.equal(anaKitabiSec(k, [])?.id, 'b');
  // 2 Aralık (Kemal): "Yarınlara Umut Bağlayanlar Serisi" önce, sonra bugünkü ad, sonra "Düzada öyküleri"
  assert.equal(anaKitabiSec([...k, kitap('c', 'Düzada Öyküleri')], [])?.id, 'b');
  assert.equal(anaKitabiSec([...k, kitap('d', 'Yarınlara Umut Bağlayanlar Serisi')], [])?.id, 'd');
  assert.equal(anaKitabiSec([kitap('a', 'Resepsiyon dizisi'), kitap('c', 'Düzada Öyküleri')], [])?.id, 'c');
  const iki = [kitap('x', 'Bir'), kitap('y', 'İki')];
  assert.equal(anaKitabiSec(iki, [bolum('1', 'B', 'y', 1)])?.id, 'y');
});

test('sayım: tekrar, boşluk, başlıkla tutmayan sıra', () => {
  const b = [bolum('1', 'Bölüm 1: A', 'k', 1), bolum('2', 'Bölüm 2: B', 'k', 3), bolum('3', 'Bölüm 3: C', 'k', 3), bolum('4', 'D', 'k')];
  const s = sayimSorunlari(b);
  assert.ok(s.some(x => x.includes('başlıkta 2 yazıyor, sırası 3')));
  assert.ok(s.some(x => x.includes('3. sırada 2 bölüm')));
  assert.ok(s.some(x => x.includes('Sırada boşluk: 2')));
  assert.ok(s.some(x => x.includes('"D" bölümünün sırası yok')));
  assert.deepEqual(sayimSorunlari([bolum('1', 'Bölüm 1: A', 'k', 1), bolum('2', 'Bölüm 2: B', 'k', 2)]), []);
});

test('öykü taslakları: en yüksek sürüm, önceki sürüm bağlantısı, silinen atlanır', () => {
  const v2 = 'https://github.com/x/y/blob/d/oneriler/duzada-kitabi-oyku-2-taslak-v2-01-12-2026.md';
  const t = oykuTaslaklari([
    { id: 'a', baslik: 'Düzada kitabı 2. öykü (taslak)', tarih: '2026-11-30' },
    { id: 'b', baslik: 'Düzada kitabı 2. öykü: 2. sürüm (taslak)', baglanti: v2, tarih: '2026-12-01' },
    { id: 'c', baslik: 'Düzada kitabı · gece soru turu: 3 geniş soru' },
    { id: 'd', baslik: 'Düzada kitabı 3. öykü (taslak)' },
  ], { d: { durum: 'silindi' } });
  assert.equal(t.length, 1);
  assert.equal(t[0].oneriId, 'b');
  assert.equal(t[0].surum, 2);
  assert.equal(t[0].onceki, 'https://github.com/x/y/blob/d/oneriler/duzada-kitabi-oyku-2-taslak-01-12-2026.md');
  assert.equal(oncekiSurumBaglantisi('a-v3-b.md', 3), 'a-v2-b.md');
  assert.equal(oncekiSurumBaglantisi('a.md', 2), undefined);
});

test('masa: kayıttaki bölüm ve kayda girmemiş taslak sırasıyla', () => {
  const b = [bolum('1', 'Bölüm 1: Öykü 1', 'k', 1)];
  const t = oykuTaslaklari([{ id: 'b', baslik: 'Düzada kitabı 2. öykü: 2. sürüm (taslak)' }]);
  const s = masaSatirlari(b, t);
  assert.deepEqual(s.map(x => [x.sira, x.bolum?.id, x.taslak?.oneriId]), [[1, '1', undefined], [2, undefined, 'b']]);
  const s2 = masaSatirlari([...b, bolum('2', 'Bölüm 2: Öykü 2', 'k', 2)], t);
  assert.deepEqual(s2.map(x => [x.sira, x.bolum?.id, x.taslak?.oneriId]), [[1, '1', undefined], [2, '2', 'b']]);
});

test('devam: bellekteki bölüm, yoksa en son değişen; sahipsiz bölümler', () => {
  const b = [bolum('1', 'A', 'k', 1, { updatedAt: 5 }), bolum('2', 'B', 'k', 2, { updatedAt: 9 })];
  assert.equal(devamBolumu(b, '1')?.id, '1');
  assert.equal(devamBolumu(b, 'yok')?.id, '2');
  assert.deepEqual(sahipsizBolumler([...b, bolum('3', 'C', 'gitti', 1)], [kitap('k', 'K')]).map(x => x.id), ['3']);
});
