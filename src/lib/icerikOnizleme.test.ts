// İçerik kartlarının taslak önizlemesi (İçerik → Profiller): `npm test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onizlemeAdimi, onizlemeAdimiMi, onizlemeYokGoster, sayfaGec, sayfaSirasi, taslakBaglantisi } from './icerikOnizleme';

test('icerikOnizleme: "Önizleme yok" yalnız taslağı beklenen aşamada', () => {
  assert.equal(onizlemeYokGoster('fikir', 0), false);
  assert.equal(onizlemeYokGoster('beklemede', 0), false);
  assert.equal(onizlemeYokGoster('taslak', 0), true);
  assert.equal(onizlemeYokGoster('hazir', 0), true);
  assert.equal(onizlemeYokGoster('paylasildi', 0), true);
  assert.equal(onizlemeYokGoster('taslak', 2), false);
});

test('icerikOnizleme: sayfa sırası ve geçiş', () => {
  assert.equal(sayfaSirasi(0, 0), 0);
  assert.equal(sayfaSirasi(-3, 4), 0);
  assert.equal(sayfaSirasi(9, 4), 3);
  assert.equal(sayfaSirasi(2.7, 4), 2);
  assert.equal(sayfaSirasi(Number.NaN, 4), 0);
  assert.equal(sayfaGec(0, -1, 4), 3);
  assert.equal(sayfaGec(3, 1, 4), 0);
  assert.equal(sayfaGec(1, 1, 4), 2);
  assert.equal(sayfaGec(0, 1, 1), 0);
});

test('icerikOnizleme: taslak bağlantısı yalnız web adresi', () => {
  assert.equal(taslakBaglantisi('https://www.canva.com/design/x/edit'), 'https://www.canva.com/design/x/edit');
  assert.equal(taslakBaglantisi('  http://a.b/c '), 'http://a.b/c');
  assert.equal(taslakBaglantisi(undefined), null);
  assert.equal(taslakBaglantisi(''), null);
  assert.equal(taslakBaglantisi('javascript:alert(1)'), null);
  assert.equal(taslakBaglantisi('oneriler/taslak.md'), null);
});

test('icerikOnizleme: geri hareketi için geçmiş adımı', () => {
  assert.equal(onizlemeAdimiMi(null), false);
  assert.equal(onizlemeAdimiMi({ kkm: true }), false);
  const a = onizlemeAdimi({ kkm: true, tab: 'icerik' });
  assert.deepEqual(a, { kkm: true, tab: 'icerik', icerikOnizleme: true });
  assert.equal(onizlemeAdimiMi(a), true);
  assert.deepEqual(onizlemeAdimi(null), { icerikOnizleme: true });
});
