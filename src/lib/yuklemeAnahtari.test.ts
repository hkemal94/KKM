// Yükleme anahtarı sayfası (23 Aralık; 24 Aralık: DK Lite ve Cards Club): dışarıya kapalı kalsın. `npm test`
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ANAHTAR_OYUNLARI, adrestekiOyun, sirSayfasi } from '../../public/yukleme-anahtari/oyunlar.js';
import { anahtarSayfasi } from './yayinHazirligi';

const oku = (yol: string) => readFileSync(new URL(`../../public/${yol}`, import.meta.url), 'utf8');
const html = oku('yukleme-anahtari.html');
const js = oku('yukleme-anahtari/sayfa.js');

test('sayfa ağa kapalı: CSP bağlantı ve form göndermeyi yasaklar, satır içi kod yok', () => {
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1] ?? '';
  for (const k of ["default-src 'none'", "connect-src 'none'", "form-action 'none'", "script-src 'self'"]) assert.ok(csp.includes(k), k);
  assert.ok(!/unsafe/.test(csp));
  assert.ok(!/<form|<script(?![^>]*\ssrc=)/.test(html));
});

test('kod, stil ve yazı tipi yalnız kendi adresimizden; tek dış bağlantı GitHub sır sayfası', () => {
  for (const [, a] of html.matchAll(/<(?:script|link)[^>]*(?:src|href)="([^"]+)"/g)) assert.ok(a.startsWith('/') && !a.startsWith('//'), a);
  assert.ok(!/https?:/.test(html));
  assert.equal((oku('yukleme-anahtari/oyunlar.js').match(/https?:/g) ?? []).length, 1);
  assert.deepEqual(ANAHTAR_OYUNLARI.map(sirSayfasi), [
    'https://github.com/hkemal94/DK-Lite/settings/secrets/actions/new',
    'https://github.com/hkemal94/kart-oyunu/settings/secrets/actions/new',
  ]);
  assert.ok(!/https?:|url\(\/\//.test(oku('yukleme-anahtari/sayfa.css')));
});

test('anahtar ve parola saklanmaz, yazdırılmaz, gönderilmez', () => {
  const yasak = /localStorage|sessionStorage|indexedDB|document\.cookie|console\.|fetch\(|XMLHttpRequest|sendBeacon|WebSocket/;
  assert.ok(!yasak.test(js) && !/https?:/.test(js));
  assert.ok(!yasak.test(oku('yukleme-anahtari/oyunlar.js')));
});

test('oyunlar karışmaz: kod, depo, takma ad ve dosya her oyunda ayrı; DK Lite\'ınki değişmez', () => {
  for (const alan of ['kod', 'ad', 'depo', 'takmaAd', 'dosya'] as const) {
    assert.equal(new Set(ANAHTAR_OYUNLARI.map(o => o[alan].toLowerCase())).size, ANAHTAR_OYUNLARI.length, alan);
  }
  for (const o of ANAHTAR_OYUNLARI) {
    assert.match(o.depo, /^hkemal94\/[A-Za-z0-9._-]+$/);
    assert.match(o.takmaAd, /^[a-z0-9-]+$/);
    assert.equal(o.dosya, `${o.takmaAd}.p12`);
    assert.ok(o.dosya.startsWith(o.kod));
  }
  assert.equal(adrestekiOyun('?oyun=dklite')?.dosya, 'dklite-yukleme.p12');
  assert.equal(adrestekiOyun('?oyun=cardsclub')?.dosya, 'cardsclub-yukleme.p12');
});

test('kod yoksa ya da listede değilse oyun yok; kutular kapalı başlar', () => {
  for (const s of ['', '?oyun=', '?oyun=minigolf', '?oyun=DKLITE', '?oyun=constructor', '?oyun=dklite&oyun=cardsclub', '?baska=dklite']) assert.equal(adrestekiOyun(s), null, s);
  for (const id of ['hedef', 'adim1', 'adim2', 'adim3', 'adim4']) assert.match(html, new RegExp(`id="${id}" hidden`));
});

test('KKM bağlantısı yalnız izinli oyunlarda, anahtar girilene kadar', () => {
  const m = { id: 'yukleme-anahtari', durum: 'yapilmadi' as const };
  assert.equal(anahtarSayfasi('hkemal94/DK-Lite', m), '/yukleme-anahtari.html?oyun=dklite');
  assert.equal(anahtarSayfasi('hkemal94/kart-oyunu', m), '/yukleme-anahtari.html?oyun=cardsclub');
  assert.equal(anahtarSayfasi('hkemal94/minigolf', m), null);
  for (const { depo } of ANAHTAR_OYUNLARI) {
    assert.equal(anahtarSayfasi(depo, { ...m, durum: 'yapildi' }), null);
    assert.equal(anahtarSayfasi(depo, { ...m, id: 'ikon' }), null);
  }
});
