import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { adrestenDosya, anahtarlaOkunur, depodanGetir, depoErisimi, depoGorselAdresi, depoGorseliAl, dosyayiGetir, DepoOkumaHatasi, glbBaglariniCevir, hamAdres, type OkumaSorunu } from './depoOkuma';
import { belgeyiOku } from './depoBelgesi';

/** Uydurma GitHub: gerçek anahtar ve ağ yok */
let anahtar = '';
let istekler: Array<{ adres: string; yetki: string | null; onbellek?: string }> = [];
(globalThis as { localStorage?: unknown }).localStorage = { getItem: () => anahtar };
type Kural = (adres: string, yetkili: boolean) => number | Response;
function sahte(kural: Kural) {
  globalThis.fetch = (async (u: string, s: RequestInit = {}) => {
    const yetki = new Headers(s.headers).get('authorization');
    istekler.push({ adres: u, yetki, onbellek: s.cache });
    const y = kural(u, !!yetki);
    return typeof y === 'number' ? new Response(y === 200 ? 'tamam' : '{}', { status: y }) : y;
  }) as typeof fetch;
}
const API = /^https:\/\/api\.github\.com\//;
const DEPO = /\/repos\/[^/]+\/[^/]+$/;
const sorun = (s: OkumaSorunu) => (e: unknown) => e instanceof DepoOkumaHatasi && e.sorun === s && !e.message.includes('gizli-deger');
let sayac = 0;
const depo = () => `hkemal94/deneme-${++sayac}`;
beforeEach(() => { istekler = []; anahtar = `gizli-deger-${++sayac}`; });

test('gizli depo anahtarla okunur; anahtar adrese girmez, açık adrese gitmez', async () => {
  sahte((u, y) => (API.test(u) && y ? 200 : 404));
  assert.equal(await (await dosyayiGetir(depo(), 'docs/yol haritası.md')).text(), 'tamam');
  assert.equal(istekler.length, 1);
  assert.match(istekler[0].adres, /contents\/docs\/yol%20haritas%C4%B1\.md$/);
  await assert.rejects(dosyayiGetir(depo(), 'yok.md').then(() => { throw new Error('beklenmedik'); }));
  assert.ok(istekler.every(i => !i.adres.includes('gizli-deger') && (API.test(i.adres) || !i.yetki)));
});

test('anahtar yoksa ve depo açıksa eski yol; GitHub API\'sine istek gitmez', async () => {
  anahtar = '';
  sahte(u => (API.test(u) ? 500 : 200));
  const d = depo();
  assert.equal((await dosyayiGetir(d, 'a.md')).status, 200);
  assert.deepEqual(istekler.map(i => i.adres), [hamAdres(d, 'a.md')]);
});

test('anahtar depoyu göremiyor ama depo açık: eski yol yedek', async () => {
  sahte(u => (API.test(u) ? 404 : 200));
  assert.equal((await dosyayiGetir(depo(), 'a.md')).status, 200);
});

test('ikisi de olmazsa neden doğru yazılır ve oyun sayfasına bildirilir', async () => {
  sahte(() => 404);
  const d = depo();
  await assert.rejects(dosyayiGetir(d, 'a.md'), sorun('depo-gorunmuyor'));
  assert.match(depoErisimi(d) || '', /göremiyor/);
  await assert.rejects(dosyayiGetir(d, 'b.md'), sorun('depo-gorunmuyor'));
  assert.equal(istekler.filter(i => DEPO.test(i.adres)).length, 1, 'depo bir kez sorulur');
  anahtar = '';
  await assert.rejects(dosyayiGetir(d, 'a.md'), sorun('anahtar-yok'));
  // Depo yeniden okununca not kalkar
  sahte(() => 200);
  await dosyayiGetir(d, 'a.md');
  assert.equal(depoErisimi(d), null);
});

test('dosya yoksa "okunamıyor" denmez; belgeyiOku sıradaki yolu dener', async () => {
  sahte(u => (DEPO.test(u) || u.endsWith('README.md') ? 200 : 404));
  const d = depo();
  await assert.rejects(dosyayiGetir(d, 'a.md'), sorun('dosya-yok'));
  assert.equal(depoErisimi(d), null);
  assert.equal((await belgeyiOku(d)).yol, 'README.md');
});

test('geçersiz anahtar bir kez denenir, sonra açık yola geçilir', async () => {
  sahte(u => (API.test(u) ? 401 : 200));
  const d = depo();
  await dosyayiGetir(d, 'a.md');
  await dosyayiGetir(d, 'b.md');
  assert.equal(istekler.filter(i => API.test(i.adres)).length, 1);
  sahte(() => 404);
  await assert.rejects(dosyayiGetir(depo(), 'a.md'), sorun('anahtar-gecersiz'));
});

test('içerik izni olmayan anahtar "göremiyor" sayılır', async () => {
  sahte(u => (API.test(u) ? 403 : 404));
  await assert.rejects(dosyayiGetir(depo(), 'a.md'), sorun('depo-gorunmuyor'));
});

test('görsel: aynı anda isteyenler tek indirme; türü yazılır; KKM ve başkasının deposu doğrudan', async () => {
  sahte(u => (API.test(u) ? 200 : 404));
  const a = `${hamAdres(depo(), 'docs/kroki.svg')}?v=2026-12-01`;
  const [x, y] = await Promise.all([depoGorselAdresi(a), depoGorseliAl(a).istek]);
  assert.equal(x, y);
  assert.match(x, /^blob:/);
  assert.equal(istekler.length, 1);
  assert.equal(istekler[0].onbellek, 'default');
  assert.deepEqual(adrestenDosya(a)?.yol, 'docs/kroki.svg');
  for (const acik of [hamAdres('hkemal94/KKM', 'public/a.png'), hamAdres('baskasi/depo', 'a.png'), '/oyunlar/minigolf/logo.svg', 'data:image/png;base64,AA'])
    assert.equal(anahtarlaOkunur(acik), null);
  assert.equal(await depoGorselAdresi('/a.svg'), '/a.svg');
});

test('görsel kuyruğu: aynı anda en çok 4 iner', async () => {
  let acik = 0, enCok = 0;
  globalThis.fetch = (async () => { acik++; enCok = Math.max(enCok, acik); await new Promise(r => setTimeout(r, 5)); acik--; return new Response('x'); }) as typeof fetch;
  const d = depo();
  await Promise.all(Array.from({ length: 13 }, (_, i) => depoGorselAdresi(hamAdres(d, `${i}.png`))));
  assert.equal(enCok, 4);
});

test('3B modelin yanındaki doku adresi değişir, gövdesi bozulmaz', async () => {
  const j = new TextEncoder().encode(JSON.stringify({ images: [{ uri: 'Textures/colormap.png' }, { uri: 'data:x' }], buffers: [{ byteLength: 4 }] }).padEnd(120));
  const b = new Uint8Array(20 + j.length + 12);
  const g = new DataView(b.buffer);
  g.setUint32(0, 0x46546c67, true); g.setUint32(4, 2, true); g.setUint32(8, b.length, true); g.setUint32(12, j.length, true); g.setUint32(16, 0x4e4f534a, true);
  b.set(j, 20); b.set([4, 0, 0, 0, 0x42, 0x49, 0x4e, 0, 1, 2, 3, 4], 20 + j.length);
  const s = await glbBaglariniCevir(b.buffer, async u => `blob:${u}`);
  const y = new DataView(s);
  assert.equal(y.getUint32(8, true), s.byteLength);
  const boy = y.getUint32(12, true);
  assert.equal(boy % 4, 0);
  assert.deepEqual(JSON.parse(new TextDecoder().decode(new Uint8Array(s, 20, boy))).images, [{ uri: 'blob:Textures/colormap.png' }, { uri: 'data:x' }]);
  assert.deepEqual([...new Uint8Array(s, s.byteLength - 4)], [1, 2, 3, 4]);
});

// En sonda: sınır dolunca açılış saatine kadar anahtarlı istek yapılmaz
test('saatlik sınır dolunca anahtarlı istek durur, açık yol sürer', async () => {
  const dolu = () => new Response('{}', { status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 600) } });
  sahte(u => (API.test(u) ? dolu() : 200));
  const d = depo();
  await dosyayiGetir(d, 'a.md');
  await dosyayiGetir(d, 'b.md');
  assert.equal(istekler.filter(i => API.test(i.adres)).length, 1);
  sahte(() => 404);
  await assert.rejects(depodanGetir({ depo: d, dal: 'HEAD', yol: 'c.md' }), sorun('sinir'));
});
