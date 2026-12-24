// Gönderi görsellerinin yerleri: `npm test`. Örnek adlar uydurma.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AJANS_DEPOSU } from './ajansDeposu';
import { asilKaynaklar, blobCoz, gosterilecekBaglanti, resimHatasi } from './gonderiGorseli';

const B = `https://github.com/${AJANS_DEPOSU}/blob`;

test('gonderiGorseli: yalnız ajans deposunun adresi çözülür', () => {
  assert.deepEqual(blobCoz(`${B}/ornek-dal/a/b%20c.jpg?raw=1`), { dal: 'ornek-dal', yol: 'a/b c.jpg' });
  assert.deepEqual(blobCoz(`${B}/ajans%2Fornek/a.jpg`), { dal: 'ajans/ornek', yol: 'a.jpg' });
  for (const a of ['https://github.com/baska/depo/blob/main/a.jpg', `https://ornek.com/${B}/main/a.jpg`, `${B}/main`, `${B}/main/../a.jpg`, `${B}/main/%E0%A4%A.jpg`, '', undefined]) assert.equal(blobCoz(a), null);
});

test('gonderiGorseli: asıl dosyalar önizlemelerle aynı sayıda', () => {
  assert.deepEqual(asilKaynaklar({ onizleme: 'o.jpg', baglanti: `${B}/d/x-tr.jpg` }), [{ dal: 'd', yol: 'x-tr.jpg' }]);
  assert.deepEqual(asilKaynaklar({ onizlemeler: ['a.jpg', 'b.jpg', 'c.jpg'], baglanti: `${B}/d/x-1.jpg` }).map(k => k?.yol), ['x-1.jpg', 'x-2.jpg', 'x-3.jpg']);
  assert.deepEqual(asilKaynaklar({ onizlemeler: ['a.jpg', 'b.jpg'], baglanti: `${B}/d/x.jpg` }), [null, null]);
  assert.deepEqual(asilKaynaklar({ onizleme: 'o.jpg', baglanti: `${B}/d/x.mp4` }), [null]);
  assert.deepEqual(asilKaynaklar({ onizleme: 'o.jpg', baglanti: 'https://www.canva.com/x' }), [null]);
  assert.deepEqual(asilKaynaklar({ baglanti: `${B}/d/x.jpg` }), []);
});

test('gonderiGorseli: GitHub adresi resmi görünen gönderide saklanır', () => {
  assert.equal(gosterilecekBaglanti({ onizleme: 'o.jpg', baglanti: `${B}/d/x.jpg` }), null);
  assert.equal(gosterilecekBaglanti({ baglanti: `${B}/d/x.jpg` }), `${B}/d/x.jpg`);
  assert.equal(gosterilecekBaglanti({ onizleme: 'o.jpg', baglanti: 'https://www.canva.com/x' }), 'https://www.canva.com/x');
  assert.equal(gosterilecekBaglanti({ baglanti: 'not' }), null);
});

test('gonderiGorseli: resim hatası sade yazılır', () => {
  assert.match(resimHatasi(new Error('görsel okunamadı (404)')), /bulunamadı/);
  assert.match(resimHatasi(new Error('görsel okunamadı (401)')), /anahtarı/);
  assert.match(resimHatasi(new TypeError('Failed to fetch')), /internet/);
});
