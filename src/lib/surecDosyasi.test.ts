import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ADIM_SIRASI, ASAMALAR, FAZ_ADIMLARI, FAZ_CUMLESI, adimDurumu } from '../components/oyun/OyunSureci';
import { fazDurumu, sureciCoz } from './surecDosyasi';
import type { Item } from '../types';

test('dosya bozuk ya da eksikse null: eski ekran gelir', () => {
  for (const ham of ['', 'bozuk', 'null', '[]', '3', '"gdd"', '{}', '{"faz":"başka"}', '{"faz":3}', '{"faz":"gdd"}', '{"faz":"gdd","fazlar":null}',
    '{"faz":"gdd","fazlar":"x"}', '{"faz":"gdd","fazlar":{"gdd":null}}', '{"faz":"gdd","fazlar":{"gdd":{"bitti":"yazı"}}}',
    '{"faz":"gdd","fazlar":{"konsept":{"bitti":["bir"]}}}']) assert.equal(sureciCoz(ham), null, ham);
});

test('yazılmamış faz ve liste boş gelir', () => {
  const s = sureciCoz('{"faz":"gdd","fazlar":{"gdd":{"bitti":[" bir ",3,""]},"dikey":null}}');
  assert.deepEqual(s?.fazlar.gdd, { bitti: ['bir'], sirada: [], sende: [] });
  assert.deepEqual(s?.fazlar.dikey, { bitti: [], sirada: [], sende: [] });
});

test('aynı anda tek faz açık: öncekiler bitti, sonrakilerin sırası gelmedi', () => {
  const s = sureciCoz('{"faz":"dikey","fazlar":{"dikey":{"sirada":["bir"]}}}')!;
  assert.deepEqual(ASAMALAR.map(a => fazDurumu(s, a.id)), ['bitti', 'bitti', 'simdi', 'sonra', 'sonra', 'sonra', 'sonra']);
});

test('13 adımın hepsi tam bir fazda, her fazın cümlesi var', () => {
  assert.deepEqual(Object.values(FAZ_ADIMLARI).flat().sort(), [...ADIM_SIRASI].sort());
  assert.ok(ASAMALAR.every(a => FAZ_CUMLESI[a.id]));
});

test('adım durumu: boş, eksik seçim, dolu', () => {
  const k = (notes: string) => ({ notes }) as Item;
  assert.equal(adimDurumu(undefined, 'ses').yazi, 'boş');
  assert.equal(adimDurumu(k('* Müzik: Lo-fi'), 'ses').yazi, '1 seçim boş');
  assert.deepEqual([adimDurumu(k('Karar notta.'), 'gorsel')].map(d => [d.dolu, d.bosluk, d.yazi]), [[false, false, 'notu var · 2 işaretsiz']]);
  assert.equal(adimDurumu(k('* Müzik: Lo-fi\n* Seslendirme: Yok'), 'ses').dolu, true);
  assert.equal(adimDurumu(k('Örnek cümle'), 'ozet').ozet, 'Örnek cümle');
});
