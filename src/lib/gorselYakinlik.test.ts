// Büyük görünüm: açılış ölçüsü, yakınlaşma ve sınırlar: `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acilisOlcusu, acilisYeri, enCok, sinirda, yakinlastir } from './gorselYakinlik';

const TELEFON = { w: 374, h: 640 }, MASA = { w: 1300, h: 760 };

test('ince uzun görsel telefonda ene oturur ve üstünden başlar', () => {
  const g = acilisOlcusu(TELEFON, { w: 1080, h: 5400 });
  assert.deepEqual(g, { w: 374, h: 1870, uzun: true });
  const y = acilisYeri(TELEFON, g);
  assert.equal(y.y, (1870 - 640) / 2);
  assert.deepEqual(sinirda(y, TELEFON, g), y); // üst kenar tam sınırda
  assert.equal(sinirda({ s: 1, x: 90, y: -5000 }, TELEFON, g).y, -y.y); // en alta kadar iner, boşluğa kaçmaz
  assert.equal(sinirda({ s: 1, x: 90, y: 0 }, TELEFON, g).x, 0);
});

test('masaüstünde ince uzun: küçük dosya 720\'ye kadar, büyük dosya kendi eni ya da sahne kadar', () => {
  assert.deepEqual([acilisOlcusu(MASA, { w: 300, h: 1500 }).w, acilisOlcusu(MASA, { w: 1080, h: 5400 }).w, acilisOlcusu(MASA, { w: 3000, h: 9000 }).w], [720, 1080, 1300]);
});

test('geniş, kare ve telefon ekranı görselleri bütün hâlde sığar', () => {
  for (const s of [TELEFON, MASA]) for (const d of [{ w: 4000, h: 900 }, { w: 1000, h: 1000 }, { w: 1080, h: 1440 }, { w: 780, h: 1688 }, { w: 0, h: 0 }]) {
    const g = acilisOlcusu(s, d);
    assert.equal(g.uzun, false);
    assert.ok(g.w <= s.w + 0.01 && g.h <= s.h + 0.01 && (Math.abs(g.w - s.w) < 0.01 || Math.abs(g.h - s.h) < 0.01));
    assert.ok(acilisYeri(s, g).y < 0.01);
  }
});

test('küçük resim açılışta en çok iki katına büyür', () => {
  assert.deepEqual(acilisOlcusu(MASA, { w: 120, h: 80 }), { w: 240, h: 160, uzun: false });
});

test('yakınlaşma: noktanın altı yerinde kalır, 1 ile en çok arasında durur, küçülünce ortalanır', () => {
  const g = acilisOlcusu(TELEFON, { w: 1000, h: 1000 }), p = { x: 60, y: 40 };
  const y = yakinlastir({ s: 1, x: 0, y: 0 }, 4, p, TELEFON, g);
  assert.deepEqual([y.s, (p.x - y.x) / y.s, (p.y - y.y) / y.s], [4, 60, 40]);
  assert.equal(yakinlastir(y, 99, p, TELEFON, g).s, 6);
  assert.deepEqual(yakinlastir(y, 0.2, p, TELEFON, g), { s: 1, x: 0, y: 0 });
  assert.equal(enCok({ w: 374, h: 100 }, { w: 7480, h: 2000 }), 30); // geniş ve büyük dosyada yazılar okunana kadar
});
