// Haritada evde oturanlar: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Item } from '../types';
import { evdeOturanlar, haritaEvi } from './evdeOturanlar';

const kisi = (id: string, title: string, metadata: Record<string, unknown> = {}, ek: Partial<Item> = {}): Item => ({
  id, title, area: 'duzada', type: 'kisi', status: 'Fikir', priority: 'orta', tags: [], links: [], notes: '',
  images: [], createdAt: 1, updatedAt: 1, archived: false, isProposal: false, userId: 'u', metadata, ...ek
} as Item);

test('evdeOturanlar: maddesinde o ev yazan kişiler, ada göre; arşivdeki ve öneri olan girmez', () => {
  const items = [
    kisi('k1', 'Üç', { haritaEvi: 'ev_b' }), kisi('k2', 'Bir', { haritaEvi: 'ev_b' }), kisi('k3', 'İki', { haritaEvi: 'ev_a' }),
    kisi('k4', 'Dört', { haritaEvi: 'ev_b' }, { archived: true }), kisi('k5', 'Beş', { haritaEvi: 'ev_b' }, { isProposal: true })
  ];
  assert.deepEqual(evdeOturanlar(items, 'ev_b').map(i => i.id), ['k2', 'k1']);
  assert.deepEqual(evdeOturanlar(undefined, 'ev_b'), []);
  assert.equal(haritaEvi(kisi('k6', 'Altı')), null);
});
