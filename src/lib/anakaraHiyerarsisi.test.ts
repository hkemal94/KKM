// Ada dışı gerçek yerlerin ağacı: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anakaraAgaci, agactakiKimlikler } from './anakaraHiyerarsisi';
import type { Item } from '../types';

const madde = (id: string, title: string, metadata: Record<string, unknown> = {}): Item => ({
  id, title, area: 'duzada', type: 'yer_adi', status: 'Fikir', priority: 'orta', tags: [], links: [],
  notes: '', images: [], isProposal: false, archived: false, createdAt: 0, updatedAt: 0, userId: '',
  metadata,
} as unknown as Item);
const gercek = { kaynak: 'gercek' };

test('gerçek yerler tablodaki yerine oturur, tabloda olmayan "diğer"e düşer', () => {
  const a = anakaraAgaci([
    madde('ay', 'Ayvacık', gercek), madde('kk', 'küçükkuyu', gercek), madde('kz', 'Kaz Dağı', gercek),
    madde('x', 'Gökçeada', gercek), madde('ada', 'Ada Tepesi')
  ])!;
  const canakkale = a.kok.alt.find(d => d.ad === 'Çanakkale')!;
  assert.equal(canakkale.madde, null);
  const ayvacik = canakkale.alt.find(d => d.ad === 'Ayvacık')!;
  assert.equal(ayvacik.madde?.id, 'ay');
  assert.equal(ayvacik.alt.find(d => d.ad === 'Küçükkuyu')?.madde?.id, 'kk');
  const kaz = a.kok.alt.find(d => d.ad === 'Balıkesir')!.alt.find(d => d.ad === 'Kaz Dağı')!;
  assert.equal(kaz.not, 'iki ile yayılıyor');
  assert.deepEqual(a.diger.map(i => i.id), ['x']);
  assert.equal(a.eslesen, 3);
  assert.deepEqual([...agactakiKimlikler(a)].sort(), ['ay', 'kk', 'kz', 'x']);
});

test('gerçek yer yoksa ağaç yok; gerçek olmayan aynı adlı madde eşleşmez', () => {
  assert.equal(anakaraAgaci([madde('b', 'Bozcaada')]), null);
});
