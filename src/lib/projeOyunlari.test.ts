import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Item } from '../types';
import { projeOyunlari } from './projeOyunlari';

const oyun = (id: string, title: string, depo?: string, archived = false) =>
  ({ id, title, type: 'oyun_tanitim', archived, metadata: depo ? { depo } : {} }) as unknown as Item;

test('odaktaki iki oyun en üstte; deposuz Cards Club da görünür; sınır yok, tekrar yok', () => {
  const l = projeOyunlari([
    oyun('a', 'Dondurmacı Kızlar', 'hkemal94/DondurmaciKizlar'),
    oyun('b', 'Kart oyunu'),
    oyun('c', 'Düzada Minigolf Club', 'hkemal94/minigolf'),
    oyun('d', 'DK Lite', 'https://github.com/hkemal94/dk-lite'),
    oyun('e', 'The Imperial Kemskoy', 'hkemal94/TheImperialKemskoy'),
    oyun('f', 'Eski', 'hkemal94/eski', true),
  ]);
  assert.deepEqual(l.map(o => o.depo), [
    'hkemal94/kart-oyunu', 'https://github.com/hkemal94/dk-lite', 'hkemal94/DondurmaciKizlar', 'hkemal94/minigolf', 'hkemal94/TheImperialKemskoy',
  ]);
  assert.equal(l[0].ad, 'Düzada Cards Club');
  assert.equal(l[1].ad, 'DK Lite');
});
