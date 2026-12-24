import assert from 'node:assert/strict';
import { generateKeyPairSync, sign, type KeyObject } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import express from 'express';
import { belgeyiDogrula, googleAnahtarlari, sahipKapisi } from './kimlik';

// Uydurma proje, uydurma kişiler, testte üretilen anahtar
const PROJE = 'ornek-proje';
const dogru = generateKeyPairSync('rsa', { modulusLength: 2048 });
const yabanci = generateKeyPairSync('rsa', { modulusLength: 2048 });
const SN = Math.floor(Date.now() / 1000);
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
const govde = { aud: PROJE, iss: `https://securetoken.google.com/${PROJE}`, sub: 'sahip', iat: SN - 10, auth_time: SN - 10, exp: SN + 3600 };
const belge = (ek: Record<string, unknown> = {}, bas: Record<string, unknown> = {}, anahtar: KeyObject = dogru.privateKey) => {
  const ilk = `${b64({ alg: 'RS256', kid: 'k1', ...bas })}.${b64({ ...govde, ...ek })}`;
  return `${ilk}.${sign('RSA-SHA256', Buffer.from(ilk), anahtar).toString('base64url')}`;
};
const anahtar = async (kid: string) => (kid === 'k1' ? dogru.publicKey : null);
const dogrula = (b: string) => belgeyiDogrula(b, { proje: PROJE, anahtar });

test('geçerli belge kişinin kimliğini verir', async () => assert.equal(await dogrula(belge()), 'sahip'));

test('bozuk ya da başkasının belgesi geçmez', async () => {
  const p = belge().split('.');
  const kotu: Record<string, string> = {
    'geçersiz imza': belge({}, {}, yabanci.privateKey),
    'gövdesi değiştirilmiş': `${p[0]}.${b64({ ...govde, sub: 'baskasi' })}.${p[2]}`,
    'imzasız (alg none)': `${b64({ alg: 'none', kid: 'k1' })}.${p[1]}.`,
    'başka imza türü': belge({}, { alg: 'HS256' }),
    'tanınmayan anahtar': belge({}, { kid: 'k2' }),
    'yanlış aud': belge({ aud: 'baska-proje' }),
    'yanlış iss': belge({ iss: 'https://securetoken.google.com/baska-proje' }),
    'süresi dolmuş': belge({ exp: SN - 1 }),
    'süresiz': belge({ exp: undefined }),
    'gelecekte verilmiş': belge({ iat: SN + 3600 }),
    'gelecekte girilmiş': belge({ auth_time: SN + 3600 }),
    'kişisiz': belge({ sub: '' }),
    'saçma': 'abc', 'boş gövde': `${p[0]}.${b64(null)}.${p[2]}`
  };
  for (const [ad, b] of Object.entries(kotu)) assert.equal(await dogrula(b), null, ad);
});

test('kapı: yalnız sahip geçer; ayar yoksa kapalı', async t => {
  let sahip: string | undefined = 'sahip';
  const app = express();
  app.get('/x', sahipKapisi({ proje: PROJE, anahtar, sahip: () => sahip }), (_q, r) => void r.json({ uid: r.locals.uid }));
  const s = app.listen(0); t.after(() => s.close());
  const git = async (b?: string) => {
    const y = await fetch(`http://127.0.0.1:${(s.address() as AddressInfo).port}/x`, { headers: b ? { authorization: `Bearer ${b}` } : {} });
    return [y.status, await y.json()] as [number, Record<string, string>];
  };
  assert.deepEqual(await git(belge()), [200, { uid: 'sahip' }]);
  assert.equal((await git())[0], 401);
  assert.equal((await git(belge({ exp: SN - 1 })))[0], 401);
  assert.equal((await git(belge({ sub: 'baskasi' })))[0], 403);
  for (const bos of [undefined, '', '  ']) {
    sahip = bos;
    const [durum, c] = await git(belge());
    assert.equal(durum, 503); assert.equal(c.kod, 'sahip-ayari-yok');
  }
});

test('Google anahtarları süresince bellekte; tanınmayan kid dakikada bir okutur', async () => {
  let okuma = 0, saat = 0;
  const getir = (async () => { okuma++; return new Response(JSON.stringify({ keys: [{ ...dogru.publicKey.export({ format: 'jwk' }), kid: 'k1' }] }), { headers: { 'cache-control': 'public, max-age=600' } }); }) as typeof fetch;
  const bul = googleAnahtarlari(getir, () => saat);
  assert.ok(await bul('k1')); assert.ok(await bul('k1')); assert.equal(await bul('yok'), null); assert.equal(okuma, 1);
  saat = 61_000; assert.equal(await bul('yok'), null); assert.equal(okuma, 2);
  saat = 700_000; await bul('k1'); assert.equal(okuma, 3);
});
