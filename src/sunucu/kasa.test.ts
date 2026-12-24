import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { KasaHatasi, firestoreKasasi, hizmetHesabi } from './kasa';

const kasa = (cevap: () => Response | Promise<Response>, gorulen: string[] = []) => firestoreKasasi({
  proje: 'ornek-proje', veritabani: 'ornek', belirtec: async () => 'b',
  getir: (async (u: string) => { gorulen.push(u); return cevap(); }) as unknown as typeof fetch
});
const hata = (status: string, kod: number, message = '') => () => new Response(JSON.stringify({ error: { status, message } }), { status: kod });
const kodu = (kod: string) => (h: unknown) => h instanceof KasaHatasi && h.kod === kod;

test('hata türleri ayrılır, çökmez', async () => {
  await assert.rejects(kasa(hata('PERMISSION_DENIED', 403)).oku('a/b'), kodu('yetki'));
  await assert.rejects(kasa(hata('ALREADY_EXISTS', 409)).yaz('a/b', {}, 'yeni'), kodu('cakisma'));
  await assert.rejects(kasa(hata('FAILED_PRECONDITION', 400)).sil('a/b', 't'), kodu('cakisma'));
  await assert.rejects(kasa(hata('NOT_FOUND', 404)).sil('a/b', 't'), kodu('cakisma'));
  await assert.rejects(kasa(hata('NOT_FOUND', 404, 'The database ornek does not exist')).oku('a/b'), kodu('erisim'));
  await assert.rejects(kasa(() => { throw new Error('ağ'); }).oku('a/b'), kodu('erisim'));
  assert.equal(await kasa(hata('NOT_FOUND', 404, 'Document "projects/p/databases/ornek/documents/a/b" not found.')).oku('a/b'), null);
});

test('yazma koşulu isteğin içinde gider', async () => {
  let govde = '';
  const k = firestoreKasasi({ proje: 'ornek-proje', veritabani: 'ornek', belirtec: async () => 'b', getir: (async (u: string, o: RequestInit) => { assert.ok(u.endsWith('/databases/ornek/documents:commit')); govde = String(o.body); return new Response('{"writeResults":[{"updateTime":"t2"}]}'); }) as unknown as typeof fetch });
  assert.equal(await k.yaz('a/b', { x: 1 }, 'yeni'), 't2');
  assert.deepEqual(JSON.parse(govde), { writes: [{ update: { name: 'projects/ornek-proje/databases/ornek/documents/a/b', fields: { x: { integerValue: '1' } } }, currentDocument: { exists: false } }] });
  await k.sil('a/b', 't2');
  assert.deepEqual(JSON.parse(govde).writes[0].currentDocument, { updateTime: 't2' });
});

test('Cloud Run dışında hizmet hesabı yok: anlaşılır hata', async () =>
  assert.rejects(hizmetHesabi((async () => { throw new Error('x'); }) as unknown as typeof fetch)(), kodu('erisim')));

test('veritabanı kuralı sunucu alanlarını tarayıcıya açmaz', () => {
  const k = readFileSync('firestore.rules', 'utf8').replace(/\/\/.*$/gm, '');
  assert.ok(!k.includes('yayin_'), 'sunucu alanına kural yazılmamalı');
  // Kökte yalnız bilinen yollar; her şeyi kapsayan tek eşleşme kapalı
  assert.deepEqual([...k.matchAll(/^ {4}match (\S+)/gm)].map(m => m[1]), ['/{document=**}', '/duzada/{docId}', '/users/kems_public/items/{itemId}', '/users/{userId}']);
  assert.match(k, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
});
