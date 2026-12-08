// Yalnız büyük / küçük harf düzelten karar (8 Aralık, İskele Koyu "Adın kökeni"): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gecerliIslemler, kararlariUygula, type KararIslemi } from './ajansKararlari';
import type { Item } from '../types';

const madde = (id: string, title: string, type: string, metadata: Record<string, unknown> = {}): Item => ({
  id, title, area: 'duzada', type, status: 'Fikir', priority: 'orta', tags: [], links: [],
  notes: '', images: [], isProposal: false, archived: false, createdAt: 0, updatedAt: 0, userId: '',
  metadata,
} as unknown as Item);

const koy = (kok: string) => madde('y1', 'İskele Koyu', 'yer_adi', { profile: { adinKokeni: kok } });
const harf: Extract<KararIslemi, { tur: 'alaniDegistir' }> = {
  kimlik: 'h', tur: 'alaniDegistir', madde: 'y1', alan: 'adinKokeni',
  eski: 'Bulunduğu Mahalleden', deger: 'Bulunduğu mahalleden', baslik: 'Yazım', neden: 'yazım',
};

test('harf kararı: kayıt eski yazımdayken listede durur (zaten yapılmış sayılmaz)', () => {
  assert.deepEqual(gecerliIslemler([koy('Bulunduğu Mahalleden')], [harf]).map(i => i.kimlik), ['h']);
});

test('harf kararı: Uygula yeni yazımı kayda yazar; sonra listeden düşer', async () => {
  const yazilan: Item[] = [];
  const u = await kararlariUygula([koy('Bulunduğu Mahalleden')], [harf], { guncelle: async i => { yazilan.push(i); }, sil: async () => {} });
  assert.deepEqual(u.uygulanan.map(i => i.kimlik), ['h']);
  assert.equal((yazilan[0].metadata?.profile as Record<string, unknown>).adinKokeni, 'Bulunduğu mahalleden');
  assert.deepEqual(gecerliIslemler(yazilan, [harf]), []);
});

test('harf farkı olmayan karar eskisi gibi: harf farkıyla yazılmış değer yapılmış sayılır', () => {
  const baska: KararIslemi = { ...harf, kimlik: 'b', eski: 'Eski köken', deger: 'Bulunduğu mahalleden' };
  assert.deepEqual(gecerliIslemler([koy('BULUNDUĞU MAHALLEDEN')], [baska]), []);
  assert.deepEqual(gecerliIslemler([koy('Eski köken')], [baska]).map(i => i.kimlik), ['b']);
});
