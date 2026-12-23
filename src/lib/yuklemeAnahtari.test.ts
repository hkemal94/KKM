// DK Lite yükleme anahtarı sayfası (23 Aralık): dışarıya kapalı kalsın. `npm test`
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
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
  assert.deepEqual([...html.matchAll(/https?:\/\/[^"\s]+/g)].map(m => m[0]), ['https://github.com/hkemal94/DK-Lite/settings/secrets/actions/new']);
  assert.ok(!/https?:|url\(\/\//.test(oku('yukleme-anahtari/sayfa.css')));
});

test('anahtar ve parola saklanmaz, yazdırılmaz, gönderilmez', () => {
  assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|console\.|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|https?:/.test(js));
});

test('KKM bağlantısı yalnız DK Lite\'ta, anahtar girilene kadar', () => {
  const m = { id: 'yukleme-anahtari', durum: 'yapilmadi' as const };
  assert.equal(anahtarSayfasi('hkemal94/DK-Lite', m), '/yukleme-anahtari.html');
  assert.equal(anahtarSayfasi('hkemal94/minigolf', m), null);
  assert.equal(anahtarSayfasi('hkemal94/DK-Lite', { ...m, durum: 'yapildi' }), null);
  assert.equal(anahtarSayfasi('hkemal94/DK-Lite', { ...m, id: 'ikon' }), null);
});
