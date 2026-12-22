import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bolumlereAyir, markdownuAyir, sadeBaslik } from './depoBelgesi';

const md = '# Örnek belge\n\nBaş yazı.\n\n## 0. Kararlar\n\n### a\n\nbir\n\n### b\n\n- iki\n- üç\n\n## 1. Özet\n\ndört\n';

test('belge "## " başlıklarından bölünür, hiçbir yazı kaybolmaz (22 Aralık)', () => {
  const bloklar = markdownuAyir(md);
  const l = bolumlereAyir(bloklar);
  assert.deepEqual(l.map(x => [x.baslik, x.altBaslik]), [['Giriş', 0], ['0. Kararlar', 2], ['1. Özet', 0]]);
  // Belgenin adı ve bölüm başlıkları dışındaki her blok bir bölümde
  assert.equal(l.reduce((n, x) => n + x.bloklar.length, 0), bloklar.length - 3);
  assert.deepEqual(bolumlereAyir(l[1].bloklar, 3).map(x => x.baslik), ['a', 'b']);
});

test('başında yazı olmayan belgede Giriş çıkmaz', () => {
  assert.deepEqual(bolumlereAyir(markdownuAyir('# Ad\n\n## Bir\n\nx\n')).map(x => x.baslik), ['Bir']);
});

test('kapalı satırın başlığında iş notu görünmez', () => {
  assert.equal(sadeBaslik('1.06 Örnek karar (22 Aralık 2026; öneri, `ajans/ornek-dal`)'), '1.06 Örnek karar (22 Aralık 2026)');
  assert.equal(sadeBaslik('Örnek (`ajans/ornek`)'), 'Örnek');
  assert.equal(sadeBaslik('Örnek `kod` başlığı (öneri)'), 'Örnek `kod` başlığı (öneri)');
});
