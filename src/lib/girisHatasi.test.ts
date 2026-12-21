import { test } from 'node:test';
import assert from 'node:assert/strict';
import { girisHatasiMetni, yonlendirmeyeDusulsunMu, HEMEN_KAPANDI_MS } from './girisHatasi';

test('ham Firebase kodu ana metinde görünmez, ayrıntı satırında kalır', () => {
  for (const kod of ['auth/popup-closed-by-user', 'auth/popup-blocked', 'auth/network-request-failed', 'auth/unauthorized-domain', 'auth/bilinmeyen-sey']) {
    const h = girisHatasiMetni(kod);
    assert.ok(!h.metin.includes('auth/'), kod);
    assert.equal(h.ayrinti, `Ayrıntı: ${kod}`);
  }
});

test('Kemal pencereyi kendisi kapattıysa: yeniden dene, yönlendirmeye geçilmez', () => {
  const h = girisHatasiMetni('auth/popup-closed-by-user', { gecenMs: 25_000 });
  assert.equal(h.metin, 'Giriş penceresi kapandı. Yeniden dene.');
  assert.equal(h.yonlendir, false);
});

test('pencere açılır açılmaz kapandıysa bu sayfada devam edilir', () => {
  const h = girisHatasiMetni('auth/popup-closed-by-user', { gecenMs: 10_100 });
  assert.equal(h.yonlendir, true);
  assert.match(h.metin, /Bu sayfada devam/);
  assert.equal(yonlendirmeyeDusulsunMu('auth/popup-closed-by-user', HEMEN_KAPANDI_MS), false);
});

test('engellenen ya da desteklenmeyen pencerede yönlendirmeye geçilir', () => {
  assert.equal(girisHatasiMetni('auth/popup-blocked').metin, 'Tarayıcı giriş penceresini engelledi. Bu sayfada devam ediyoruz…');
  for (const kod of ['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request']) {
    assert.equal(yonlendirmeyeDusulsunMu(kod, 60_000), true, kod);
  }
  assert.equal(yonlendirmeyeDusulsunMu('auth/network-request-failed', 100), false);
  assert.equal(yonlendirmeyeDusulsunMu(undefined, 100), false);
});

test('bağlantı, alan adı ve bilinmeyen kod mesajları', () => {
  assert.equal(girisHatasiMetni('auth/network-request-failed').metin, 'Bağlantı yok gibi görünüyor. İnternetini kontrol edip yeniden dene.');
  const alan = girisHatasiMetni('auth/unauthorized-domain', { adres: 'kemskomutamerkezi.cloud.run' }).metin;
  assert.match(alan, /^Bu adres giriş için tanımlı değil\./);
  assert.match(alan, /Authorized domains/);
  assert.match(alan, /kemskomutamerkezi\.cloud\.run/);
  assert.equal(girisHatasiMetni('auth/bilinmeyen-sey').metin, 'Giriş olmadı. Yeniden dene.');
  const bos = girisHatasiMetni(undefined);
  assert.equal(bos.metin, 'Giriş olmadı. Yeniden dene.');
  assert.equal(bos.ayrinti, undefined);
});
