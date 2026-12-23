// Eski Yol haritası'nın işleri kaybolmasın: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Item } from '../types';
import { eskiYolIsleri } from './kkmAyari';

const kayit = (metadata: unknown) => [{ id: 'a', type: 'kkm_ayar', metadata } as unknown as Item];

test('eskiYolIsleri: Kemal\'in eklediği bitmemiş işler; bitenler ve bozuk satır girmez', () => {
  const isler = [{ id: 'x1', ad: 'Örnek iş', paket: 'H' }, { id: 'x2', ad: 'Biten örnek', paket: 'K' }, null, { id: 'x3' }];
  assert.deepEqual(eskiYolIsleri(kayit({ isler, bitenler: ['x2'] })).map(i => i.id), ['x1']);
  assert.deepEqual(eskiYolIsleri(kayit({ isler })).map(i => i.id), ['x1', 'x2']);
});

test('eskiYolIsleri: kayıt ya da alan yoksa boş', () => {
  assert.deepEqual(eskiYolIsleri([]), []);
  assert.deepEqual(eskiYolIsleri(kayit({ donemler: [] })), []);
});
