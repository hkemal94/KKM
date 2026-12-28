import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Icerik, IcerikTuru, Platform, Profil } from './icerikProfilleri';
import { ICERIK_TURLERI } from './icerikProfilleri';
import { MECRALAR, TURLER } from './icerikEsleme';
import { gorunenKanallar, nereyeGidecek } from './nereyeGidecek';

// Yazılar uydurma örnek
const g = (profil: string, tur: string, ek: Partial<Icerik> = {}): Icerik =>
  ({ id: 'ic-1', profil, tur: tur as IcerikTuru, kanallar: [], baslik: 'Örnek', asama: 'hazir', tarih: '2026-12-26', ...ek });
const yerler = (i: Icerik, p: Profil[] = []) => nereyeGidecek(i, p)!.hedefler.map(h => `${h.platform} ${h.hesap}${h.acik ? '' : ' (yok)'}`);
const uyari = (i: Icerik, k: Platform) => nereyeGidecek(i, [])!.hedefler.find(h => h.platform === k)!.uyarilar;

test('oyun kısa videosu: kendi Instagram\'ı, TikTok ve YouTube\'da Kems Company', () => {
  assert.deepEqual(yerler(g('duzada-games', 'short')), ['instagram @duzadagames', 'tiktok @kemscompany', 'youtube @kemscompany']);
});

test('X ve Threads\'e yalnız duyuru gider; Pinterest\'e yalnız Kems Company görselleri', () => {
  for (const [tur, k] of Object.entries(TURLER)) for (const [profil, l] of Object.entries(k.hedefler)) for (const h of l) {
    if (/^(x|threads)(:|$)/.test(h)) assert.equal(tur, 'duyuru');
    if (h.startsWith('pinterest')) assert.ok(profil === 'kems-company' && (tur === 'gonderi' || tur === 'karusel'));
  }
  assert.deepEqual(yerler(g('duzada-games', 'duyuru')).slice(2), ['x @KemsCompany', 'threads @kemscompany (yok)']);
});

test('her türün, her hedefin mecrası, hesabı ve açık hesapta ölçüsü var', () => {
  assert.deepEqual([...ICERIK_TURLERI].sort(), Object.keys(TURLER).sort());
  for (const [tur, k] of Object.entries(TURLER)) for (const [profil, l] of Object.entries(k.hedefler)) {
    const n = nereyeGidecek(g(profil, tur), [])!;
    assert.equal(n.hedefler.length, l.length, `${tur} ${profil}`);
    for (const h of n.hedefler) if (h.acik) assert.ok(h.olcu && h.mecra.arac, `${tur} ${h.platform}`);
  }
});

test('hesabın açık olup olmadığı ve adı önce dosyadaki kanaldan', () => {
  const p: Profil[] = [{ id: 'kems-company', ad: 'Kems Company', kanallar: [{ platform: 'facebook', hesap: 'Örnek Sayfa', acik: true }] }];
  assert.deepEqual(yerler(g('kems-company', 'hikaye'), p), ['instagram @kemscompany', 'facebook Örnek Sayfa']);
});

test('bilinmeyen tür ya da profilde liste çıkmaz, kanallar kayıttan', () => {
  for (const i of [g('kems-company', 'podcast', { kanallar: ['x'] }), g('baska', 'gonderi', { kanallar: ['x'] }), g('constructor', 'constructor', { kanallar: ['x'] })]) {
    assert.equal(nereyeGidecek(i, []), null);
    assert.deepEqual(gorunenKanallar(i, []), ['x']);
  }
  const { kanallar: _, ...eksik } = g('baska', 'gonderi');
  assert.deepEqual(gorunenKanallar(eksik as Icerik, []), []);
});

test('Eylül\'ün görsel gönderisinin hedefi yok', () => assert.deepEqual(nereyeGidecek(g('eylul-altunkaya', 'gonderi'), [])!.hedefler, []));

test('kayıtta farklı: açılmamış hesap fark sayılmaz, boş kayıt işaretlenmez', () => {
  const f = (profil: string, kanallar: Platform[]) => nereyeGidecek(g(profil, 'gonderi', { kanallar }), [])!.kayittaFarkli;
  assert.equal(f('duzada-games', ['instagram']), null);
  assert.equal(f('kems-company', ['instagram', 'facebook', 'pinterest']), null);
  assert.deepEqual(f('duzada-games', ['instagram', 'facebook']), ['instagram', 'facebook']); // Facebook listede yok (28 Aralık)
  assert.equal(f('duzada-games', []), null);
  assert.deepEqual(f('kems-company', ['instagram']), ['instagram']);
  assert.deepEqual(f('duzada-games', ['instagram', 'x']), ['instagram', 'x']);
});

test('görünen kanallar: tablodaki açık hesaplar; paylaşılmış gönderide kayıttaki', () => {
  assert.deepEqual(gorunenKanallar(g('kems-company', 'gonderi', { kanallar: ['instagram'] }), []), ['instagram', 'pinterest']);
  assert.deepEqual(gorunenKanallar(g('kems-company', 'gonderi', { kanallar: ['instagram'], asama: 'paylasildi' }), []), ['instagram']);
});

test('yazı sınırı: tam sınırda uyarı yok, bir fazlasında var; yazı değişmez', () => {
  const i = (n: number, ek: Partial<Icerik> = {}) => g('kems-company', 'duyuru', { ozet: 'a'.repeat(n), ...ek });
  assert.deepEqual(uyari(i(280), 'x'), []);
  assert.deepEqual(uyari(i(281), 'x'), ['Yazı 281 harf; sınır 280.']);
  assert.deepEqual(uyari(i(281), 'instagram'), []);
  assert.deepEqual(uyari(i(281, { asama: 'fikir' }), 'x'), []); // düz özet henüz gönderi yazısı değil
  const iki = g('kems-company', 'duyuru', { ozet: `her zaman. TR: ${'a'.repeat(150)} — EN: ${'b'.repeat(150)} — #örnek`, asama: 'fikir' });
  assert.deepEqual(uyari(iki, 'x'), ['Yazı 310 harf; sınır 280.']); // iki dil, etiket ve aralar
});

test('hikâyede yazı ve etiket sayılmaz; etiket ve görsel sayısı uyarısı', () => {
  const ozet = `TR: ${'a'.repeat(3000)} — #a #b #c #d #e #f`;
  assert.deepEqual(uyari(g('kems-company', 'hikaye', { ozet }), 'instagram'), []);
  assert.equal(uyari(g('kems-company', 'gonderi', { ozet }), 'instagram').length, 2);
  const onizlemeler = Array.from({ length: 6 }, (_, n) => `icerik-onizleme/ornek-${n}.jpg`);
  assert.deepEqual(uyari(g('kems-company', 'karusel', { onizlemeler }), 'pinterest'), ['6 görsel var; en çok 5.']);
});

test('Pinterest ayrı boy ister', () => {
  assert.ok(TURLER.gonderi.olculer.pinterest!.ayriBoy && TURLER.karusel.olculer.pinterest!.ayriBoy);
  assert.equal(MECRALAR.facebook.metin, null);
});
