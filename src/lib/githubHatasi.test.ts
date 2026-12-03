// GitHub hata iletisi ve Onay bekleyenler okuma uyarısı: `npm test` (3 Aralık)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BULUNAMADI_ILETISI, GithubHatasi, IZIN_ILETISI, bulunamadiMi, githubHataIletisi, istanbulSaati, saatEki } from './oyunAyarlari';
import { okumaHatasiYazisi } from './okumaHatasi';

// 3 Aralık 2026 11:05 UTC = 14:05 İstanbul
const ONBES_BES = Date.UTC(2026, 11, 3, 11, 5) / 1000;

test('404: bulunamadı, okuma sınırı değil', () => {
  assert.deepEqual(githubHataIletisi(404, {}, '{"message":"Not Found"}'), { mesaj: BULUNAMADI_ILETISI, sinir: false });
});

test('403 ve kalan 0: okuma sınırı, açılış saati İstanbul saatiyle', () => {
  const r = githubHataIletisi(403, { kalan: '0', sifirlanma: String(ONBES_BES) }, '{"message":"API rate limit exceeded"}');
  assert.equal(r.sinir, true);
  assert.equal(r.mesaj, "GitHub okuma sınırı doldu; 14:05'te açılır");
});

test('ikincil sınır: gövdede "rate limit", retry-after saniyesi', () => {
  const r = githubHataIletisi(403, { kalan: '4000', tekrarDene: '60' }, '{"message":"You have exceeded a secondary rate limit"}', ONBES_BES);
  assert.deepEqual(r, { mesaj: "GitHub okuma sınırı doldu; 14:06'da açılır", sinir: true });
});

test('sınır saati bilinmiyorsa "biraz sonra"', () => {
  assert.deepEqual(githubHataIletisi(429, {}, ''), { mesaj: 'GitHub okuma sınırı doldu; biraz sonra yeniden dene', sinir: true });
});

test('öbür 403: izin iletisi', () => {
  const r = githubHataIletisi(403, { kalan: '4999' }, '{"message":"Resource not accessible by personal access token"}');
  assert.deepEqual(r, { mesaj: IZIN_ILETISI, sinir: false });
});

test('401 ve öbür kodlar', () => {
  assert.equal(githubHataIletisi(401, {}, '').mesaj, 'GitHub anahtarı geçersiz ya da süresi dolmuş');
  assert.equal(githubHataIletisi(409, {}, '{"message":"is at abc"}').mesaj, 'GitHub 409: is at abc');
  assert.equal(githubHataIletisi(500, {}, 'bozuk').mesaj, 'GitHub 500');
});

test('bulunamadiMi: yalnız 404 GithubHatasi', () => {
  assert.equal(bulunamadiMi(new GithubHatasi(404, 'x')), true);
  assert.equal(bulunamadiMi(new GithubHatasi(403, 'x', true)), false);
  assert.equal(bulunamadiMi(new GithubHatasi(403, IZIN_ILETISI)), false);
  assert.equal(bulunamadiMi(new Error(BULUNAMADI_ILETISI)), false);
});

test('saatEki: okunuşa göre', () => {
  assert.equal(istanbulSaati(ONBES_BES), '14:05');
  assert.deepEqual(['14:05', '14:30', '14:40', '14:20', '15:00', '13:00', '16:00', '09:07', '00:00'].map(saatEki),
    ['te', 'da', 'ta', 'de', 'te', 'te', 'da', 'de', 'da']);
});

test('okumaHatasiYazisi: aynı ileti bir kez, farklıysa ikisi', () => {
  assert.equal(okumaHatasiYazisi(), null);
  assert.equal(okumaHatasiYazisi('a', 'a'), 'a');
  assert.equal(okumaHatasiYazisi(undefined, 'b'), 'b');
  assert.equal(okumaHatasiYazisi('a', 'b'), 'ajanların işleri: a; ajansın kararları: b');
});
