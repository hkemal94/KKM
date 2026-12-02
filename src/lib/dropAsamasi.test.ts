// Drop kartının aşama eşlemesi: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adimAdi, dropOzeti } from './dropAsamasi';
import type { Item } from '../types';

const kayit = (id: string, status: string, metadata: Record<string, unknown> = {}): Item => ({
  id, title: id, area: 'merch', type: 'merch_urun', status, priority: 'orta', tags: [], links: [],
  notes: '', images: [], isProposal: false, archived: false, createdAt: 0, updatedAt: 0, userId: '',
  metadata,
} as unknown as Item);

test('dropAsamasi: hayat çizgisi sırayla dört adıma eşlenir', () => {
  assert.equal(adimAdi('Konsept'), 'Fikir');
  assert.equal(adimAdi('Tasarım'), 'Teknik çizim');
  assert.equal(adimAdi('Üretim'), 'Fotoğraf');
  assert.equal(adimAdi('Satışta'), 'Numune');
  assert.equal(adimAdi('Örnek/numune'), 'Numune');
  assert.equal(adimAdi(''), 'Fikir');
  assert.equal(adimAdi('bilinmeyen'), 'Fikir');
});

test('dropAsamasi: özet ürünleri adımlara sayar, Canva bağlantısını okur', () => {
  const drop = kayit('d', 'Tasarım', { canvaTasarim: ' https://www.canva.com/design/X ' });
  const o = dropOzeti(drop, [kayit('a', 'Konsept'), kayit('b', 'Tasarım'), kayit('c', 'Konsept')]);
  assert.equal(o.adim, 1);
  assert.equal(o.urunSayisi, 3);
  assert.deepEqual(o.adimdakiUrun, [2, 1, 0, 0]);
  assert.equal(o.canva, 'https://www.canva.com/design/X');
  assert.equal(dropOzeti(kayit('e', 'Konsept'), []).canva, '');
});
