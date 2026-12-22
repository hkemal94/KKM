// Yapılacaklar satırındaki ajans çıktıları: `npm test`
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { ciktiyiIndir, mimeTuru, satirCiktilari, type SatirCiktisi } from './satirCiktilari';
import { birlestir, bosBekleyen, gonderDegisikligi, kolCevabi, kolKapat, resimEkle, satirDegistir, tabloMetni, tabloyuCoz, type YapilacakSatiri } from './yapilacaklar';

const asilFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = asilFetch; });
const dur = () => new AbortController().signal;

test('KKM satırı yazarken ajansın `medya` alanı olduğu gibi kalır', () => {
  const medya = [{ ad: 'x-1.mp4', tur: 'video', baslik: 'Örnek', ileride: 1 }] as unknown as SatirCiktisi[];
  const s: YapilacakSatiri = { code: 'A01', cat: 'A', title: 'Örnek', sent: true, medya };
  const t = new Date('2026-12-22T09:00:00Z');
  let b = satirDegistir(bosBekleyen(), 'A01', { comment: 'ikincisi', status: 'yap' });
  b = resimEkle(satirDegistir(b, 'A01', gonderDegisikligi(t)), 'A01', 'r.jpg');
  b = kolKapat(kolCevabi(b, s, 'cevap', t), s, 'bitti', 'sonuç', t);
  const okunan = tabloyuCoz(tabloMetni({ surum: 1, guncellendi: '', satirlar: [s], notlar: [] }));
  const son = tabloyuCoz(tabloMetni(birlestir(okunan, b).dosya)).satirlar[0];
  assert.deepEqual(son.medya, medya);
  assert.equal(son.comment, 'ikincisi');
});
test('çıktı, Kemal not yazarken eklendiyse de durur (dosyanın taze hâli geçerli)', () => {
  const taze: YapilacakSatiri = { code: 'A01', cat: 'A', title: 'Örnek', medya: [{ ad: 'y.mp3', tur: 'ses' }] };
  const d = birlestir({ surum: 1, guncellendi: '', satirlar: [taze], notlar: [] }, satirDegistir(bosBekleyen(), 'A01', { comment: 'n' })).dosya;
  assert.deepEqual(d.satirlar[0].medya, taze.medya);
});
test('bozuk, tanınmayan ve yinelenen çıktı atlanır', () => {
  const medya = [null, { ad: '../a.mp4', tur: 'video' }, { ad: '..', tur: 'belge' }, { ad: 'a.mp4', tur: 'baska' }, { tur: 'ses' }, { ad: 'a.mp4', tur: 'video' }, { ad: 'a.mp4', tur: 'video' }];
  assert.deepEqual(satirCiktilari({ medya: medya as SatirCiktisi[] }).map(c => c.ad), ['a.mp4']);
  assert.deepEqual(satirCiktilari({ medya: 'x' as unknown as SatirCiktisi[] }), []);
  assert.deepEqual(satirCiktilari({}), []);
});
test('dosya türü uzantıdan; tanınmayan tür çalıştırılmaz', () => {
  const m = (ad: string, tur: SatirCiktisi['tur']) => mimeTuru({ ad, tur });
  assert.deepEqual([m('a.MP4', 'video'), m('a.mp4', 'ses'), m('a.mp3', 'ses'), m('a.m4a', 'ses'), m('a.wav', 'ses'), m('a.webp', 'gorsel'), m('a.pdf', 'belge'), m('a.html', 'belge')],
    ['video/mp4', 'audio/mp4', 'audio/mpeg', 'audio/mp4', 'audio/wav', 'image/webp', 'application/pdf', 'application/octet-stream']);
});
test('indirme: ham istek, doğru tür, yüzde; ikinci açılışta yeniden inmez', async () => {
  const istekler: Array<[string, string]> = [];
  globalThis.fetch = (async (u: string, s: RequestInit) => {
    istekler.push([u, (s.headers as Record<string, string>).Accept]);
    return new Response(new Uint8Array(2_000_000), { headers: { 'content-length': '2000000', 'content-type': 'application/vnd.github.raw+json' } });
  }) as typeof fetch;
  const c: SatirCiktisi = { ad: 'büyük 1.mp4', tur: 'video' };
  const yuzdeler: Array<number | null> = [];
  const b = await ciktiyiIndir('x', c, y => yuzdeler.push(y), dur());
  assert.deepEqual([b.size, b.type, yuzdeler.at(-1)], [2_000_000, 'video/mp4', 99]);
  assert.equal(await ciktiyiIndir('x', c, () => {}, dur()), b);
  assert.equal(istekler.length, 1);
  assert.match(istekler[0][0], /\/contents\/medya\/b%C3%BCy%C3%BCk%201\.mp4\?ref=yapilacaklar$/);
  assert.equal(istekler[0][1], 'application/vnd.github.raw+json');
});
test('hata önbelleğe girmez: yeniden denenince iner', async () => {
  let n = 0;
  globalThis.fetch = (async () => (n++ ? new Response('abc') : new Response('{}', { status: 404 }))) as typeof fetch;
  const c: SatirCiktisi = { ad: 'z.md', tur: 'belge' };
  await assert.rejects(ciktiyiIndir('x', c, () => {}, dur()), /bulunamadı/);
  assert.equal((await ciktiyiIndir('x', c, () => {}, dur())).size, 3);
});
