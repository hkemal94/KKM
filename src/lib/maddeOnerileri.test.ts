// Madde önerileri ve genel ifade süzgeci (2 Aralık, Kemal, KKM gezisi 16. not): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { genelIfadeNedeni, maddeOnerileri, maddeOnerileriAyrintili, metindekiYeniAdlar } from './maddeOnerileri';
import type { Item } from '../types';

const madde = (id: string, title: string, type: string, notes = '', metadata: Record<string, unknown> = {}): Item => ({
  id, title, area: 'duzada', type, status: 'Fikir', priority: 'orta', tags: [], links: [],
  notes, images: [], isProposal: false, archived: false, createdAt: 0, updatedAt: 0, userId: '', metadata,
} as unknown as Item);
const kisi = (id: string, title: string, evi: string, aile = '') =>
  madde(id, title, 'kisi', '', { profile: { evi, ...(aile ? { aile } : {}) } });

test('genel ifadeler elenir: ev, akrabalık, iyelik, tarif', () => {
  for (const s of ['aile evinde', 'eşinin evinde', 'annesinin evi', 'evde', 'kendi evi', 'kendi evinde', 'baba ocağı',
    'ailesinin evinde', 'babaannesinin evi', 'bir evde', 'müstakil bir evde', 'oturduğu evde', 'Ercan evine geldi', 'tur şirketi',
    'Merkez Meydanı çarşısındaki bakkal'])
    assert.notEqual(genelIfadeNedeni(s), null, s);
});

test('gerçek adlar elenmez (yanlış pozitif yok)', () => {
  for (const s of ['Yıldız Ailesi', 'Küçükkuyu Belediyesi', 'Karataş Tepesi', 'Kemsköy Caddesi', 'Ercan Sokağı', 'Anne Tepesi',
    'Ev Koyu', 'Baba Burnu', 'Aile Sokak', 'Futbol Stadı', 'Dondurmacı Kızlar'])
    assert.equal(genelIfadeNedeni(s), null, s);
});

test('Kemal\'in üç örneği doğru türle önerilir; künyedeki genel ifadeler önerilmez ama sayılır', () => {
  const items = [
    kisi('f', 'Feriha Yıldız', "İskele'de, eşinin evinde", 'Yıldız Ailesi'),
    kisi('s', 'Sibel Alimyeri', "İskele'de, aile evinde"),
    kisi('o', 'Orhan Yıldız', "İskele'de, kendi evinde", "Yıldız Ailesi'nden"),
    madde('k', 'Küçükkuyu', 'yer', 'Küçükkuyu Belediyesi sınırları içindedir. Karataş Tepesi kuzeyindedir.'),
  ];
  const { oneriler, genel } = maddeOnerileriAyrintili(items);
  const tur = Object.fromEntries(oneriler.map(o => [o.ad, o.tur]));
  assert.deepEqual(tur, { 'Yıldız Ailesi': 'aile', 'Küçükkuyu Belediyesi': 'kulüp', 'Karataş Tepesi': 'yer_adi' });
  assert.deepEqual(genel.map(g => g.ad).sort(), ['aile evinde', 'eşinin evinde', 'kendi evinde']);
  assert.ok(genel.every(g => !oneriler.some(o => o.ad === g.ad)));
  // Eski giriş noktası aynı listeyi verir
  assert.deepEqual(maddeOnerileri(items).map(o => o.ad), oneriler.map(o => o.ad));
});

test('maddesi olan ad önerilmez (bugünkü davranış)', () => {
  const items = [kisi('f', 'Feriha Yıldız', "İskele'de", 'Yıldız Ailesi'), madde('a', 'Yıldız Ailesi', 'aile')];
  assert.equal(maddeOnerileri(items).length, 0);
});

test('yazım panelinde de genel ifade önerilmez, gerçek ad önerilir', () => {
  const l = metindekiYeniAdlar('Sonra Karataş Tepesi yolunda yürüdü.', []);
  assert.deepEqual(l, [{ ad: 'Karataş Tepesi', tur: 'yer_adi' }]);
});
