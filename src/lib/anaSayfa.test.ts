import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Item } from '../types';
import { adaParcasi, ilkCumleler, secenekleriAyir, secenekNotu, unutulanlar } from './anaSayfa';
import type { YapilacakSatiri } from './yapilacaklar';

const satir = (x: Partial<YapilacakSatiri>): YapilacakSatiri => ({ code: 'A01', cat: 'A', title: 'x', ...x });

test('numaralı seçenekler soru yazısından ayrılır', () => {
  const r = secenekleriAyir('Neden.\n1) Kapalı kalsın (önerimiz)\n2) Açılsın\nNotuna numarayı yaz.');
  assert.equal(r.soru, 'Neden.');
  assert.deepEqual(r.secenekler, [{ no: 1, metin: 'Kapalı kalsın', onerilen: true }, { no: 2, metin: 'Açılsın', onerilen: false }]);
  assert.equal(secenekNotu(r.secenekler[1], 'eski not'), '2) Açılsın\neski not');
  assert.deepEqual(secenekleriAyir('Yalnız 1 şey:\n1) tek').secenekler, []);
  assert.deepEqual(secenekleriAyir(undefined), { soru: '', secenekler: [] });
});

test('unutulanlar: pazartesi sınırı, park ve bekleyenler girmez, en çok beş', () => {
  const simdi = new Date(2027, 0, 7, 12); // perşembe; pazartesi 4 Ocak, sınır 21 Aralık
  const an = (g: number) => new Date(2026, 11, g, 10).toISOString();
  const r = unutulanlar([
    satir({ code: 'A01', sent: true, sentAt: an(18) }),
    satir({ code: 'A02', sent: true, sentAt: an(10), log: [{ who: 'Kems', text: 'x', at: an(30) }] }),
    satir({ code: 'A03', sent: true, sentAt: an(22) }), // 14 günü geçti ama pazartesi geçmemişti
    satir({ code: 'A04', sent: true, bucket: 'park', sentAt: an(1) }),
    satir({ code: 'A05', bucket: 'kemal', sentAt: an(1) }),
    satir({ code: 'A06', sent: true }), // tarihi yok
    satir({ code: 'A07', handled: true, sentAt: an(1) }),
    satir({ code: 'A08', sent: true, sentAt: an(12) }),
  ], simdi);
  assert.deepEqual(r.map(x => [x.satir.code, x.gun]), [['A08', 26], ['A01', 20]]);
  assert.equal(unutulanlar(Array.from({ length: 9 }, (_, i) => satir({ code: `B0${i}`, sent: true, sentAt: an(i + 1) })), simdi).length, 5);
});

test('ilk cümleler künye satırını atlar, yarıda kesmez', () => {
  assert.equal(ilkCumleler('Kuruluş: 1954\nLimanda bir fener. Bekçisi yanında yaşardı.'), 'Limanda bir fener. Bekçisi yanında yaşardı.');
  assert.equal(ilkCumleler('Kısa cümle. Çok ' + 'uzun '.repeat(50) + '.'), 'Kısa cümle.');
  assert.equal(ilkCumleler('19. yüzyıldan kalma'), '');
});

test('ada parçası: çizimi ve yazısı olan madde, aynı gün aynı', () => {
  const madde = (id: string, x: Partial<Item> = {}) => ({ id, title: id, type: 'yer', area: 'duzada', images: [`/viki/cizim-${id}.jpg`], notes: 'Bir cümle.', tags: [], links: [], ...x }) as unknown as Item;
  const l = [madde('a'), madde('b'), madde('c', { images: ['/viki/siluet-x.jpg'] }), madde('d', { archived: true }), madde('e', { notes: '' })];
  const g1 = adaParcasi(l, new Date(2027, 0, 1, 1)), g1b = adaParcasi([...l].reverse(), new Date(2027, 0, 1, 23)), g2 = adaParcasi(l, new Date(2027, 0, 2));
  assert.equal(g1?.item.id, g1b?.item.id);
  assert.notEqual(g1?.item.id, g2?.item.id);
  assert.equal(adaParcasi([l[2]], new Date()), null);
});
