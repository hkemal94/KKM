import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test, { type TestContext } from 'node:test';
import express from 'express';
import type { Getirici } from '../lib/sosyalCekici';
import { anahtarUyarisi, yanlisHesapUyarisi, type SosyalCevap } from '../lib/sosyalIstatistik';
import { SOSYAL_HATA_ONBELLEK_MS, SOSYAL_ONBELLEK_MS, sosyalYollari } from './sosyalYollari';

// Sahte Meta: her anahtar bir hesaba çıkar; anahtarlar ve sayılar uydurma
const KEMS = 'ORNEK-ANAHTAR-A', DUZADA = 'ORNEK-ANAHTAR-B';
const IKISI = { INSTAGRAM_TOKEN: KEMS, INSTAGRAM_TOKEN_TARIH: '2026-12-01', INSTAGRAM_TOKEN_DUZADA: DUZADA, INSTAGRAM_TOKEN_DUZADA_TARIH: '2026-10-31' };
const HESAPLAR: Record<string, { ad: string; takipci: number }> = { [KEMS]: { ad: 'kemscompany', takipci: 11 }, [DUZADA]: { ad: 'duzadagames', takipci: 22 } };

async function kur(t: TestContext, ortam: Record<string, string | undefined>, ek: { bozuk?: string } = {}) {
  const istekler: URL[] = [];
  const saat = { simdi: Date.parse('2026-12-25T09:00:00Z') };
  const getir: Getirici = async adres => {
    const u = new URL(adres);
    istekler.push(u);
    await new Promise(r => setTimeout(r, 5)); // eş zamanlı istekler üst üste binsin
    const anahtar = u.searchParams.get('access_token')!;
    const h = HESAPLAR[anahtar];
    const js = (veri: unknown, ok = true) => ({ ok, json: async () => veri });
    if (ek.bozuk === anahtar) return js({ error: { code: 1, message: `bozuk ${anahtar}` } }, false);
    if (u.pathname === '/me') return js({ username: h.ad, followers_count: h.takipci, media_count: 1 });
    if (u.pathname === '/me/media') return js({ data: [{ id: `g-${h.ad}`, caption: h.ad, media_type: 'IMAGE' }] });
    return js({ data: [{ name: 'reach', values: [{ value: h.takipci }] }] });
  };
  const app = express();
  app.use('/api/sosyal', sosyalYollari({
    kapi: (q, r, s) => { if (q.headers.authorization !== 'Bearer sahip') return void r.status(401).json({ kod: 'giris-yok' }); s(); },
    ortam: () => ortam, getir, simdi: () => saat.simdi
  }));
  const s = app.listen(0, '127.0.0.1');
  await new Promise(r => s.once('listening', r));
  t.after(() => { s.close(); });
  const kok = `http://127.0.0.1:${(s.address() as AddressInfo).port}/api/sosyal/`;
  const al = async (yol: string, sahip = true) => {
    const y = await fetch(kok + yol, sahip ? { headers: { authorization: 'Bearer sahip' } } : {});
    const metin = await y.text();
    return { durum: y.status, metin, c: JSON.parse(metin) as SosyalCevap };
  };
  /** Kaç kez hesap okundu */
  const okuma = () => istekler.filter(u => u.pathname === '/me').length;
  return { al, istekler, okuma, saat };
}
const D = 'instagram?profil=duzada-games';

test('profilsiz çağrı eskisi gibi Kems Company', async t => {
  const { al } = await kur(t, IKISI);
  const eski = await al('instagram');
  assert.equal(eski.c.hesap?.kullaniciAdi, 'kemscompany');
  assert.deepEqual((await al('instagram?profil=kems-company')).c, eski.c);
});

test('iki hesap aynı anda ve önbellekten: sayılar, gönderiler ve kalan gün karışmaz', async t => {
  const { al, okuma, saat } = await kur(t, IKISI);
  const bak = async () => {
    const [k, d] = await Promise.all([al('instagram'), al(D), al('instagram'), al(D)]);
    assert.deepEqual([k.c.hesap?.takipci, k.c.gonderiler[0].id, k.c.gonderiler[0].erisim, k.c.anahtar.kalanGun], [11, 'g-kemscompany', 11, 36]);
    assert.deepEqual([d.c.hesap?.takipci, d.c.gonderiler[0].id, d.c.gonderiler[0].erisim, d.c.anahtar.kalanGun], [22, 'g-duzadagames', 22, 5]);
    for (const x of [k, d]) assert.ok(!x.metin.includes('ORNEK-ANAHTAR') && !x.c.yanlisHesap);
  };
  await bak();
  assert.equal(okuma(), 2); // süren istek hesap başına bir
  await bak();
  assert.equal(okuma(), 2); // önbellek
  saat.simdi += SOSYAL_ONBELLEK_MS;
  await bak();
  assert.equal(okuma(), 4);
});

test('yanlış hesabın anahtarı: uyarı gelir, sayı ve gönderi gelmez; öbür hesap etkilenmez', async t => {
  const { al, okuma, saat } = await kur(t, { ...IKISI, INSTAGRAM_TOKEN_DUZADA: KEMS });
  const { c } = await al(D);
  assert.deepEqual(c, { bagli: true, gonderiler: [], anahtar: { bitis: '2026-12-30', kalanGun: 5 }, yanlisHesap: { beklenen: 'duzadagames', gelen: 'kemscompany' } });
  assert.match(yanlisHesapUyarisi('instagram', c)!, /^Yanlış hesap: .*@kemscompany.*@duzadagames olmalı/);
  assert.equal((await al('instagram')).c.hesap?.takipci, 11);
  assert.equal(okuma(), 2);
  saat.simdi += SOSYAL_HATA_ONBELLEK_MS; // yanlış hesap kısa süre bellekte kalır
  await al(D);
  assert.equal(okuma(), 3);
});

test('anahtarı girilmemiş hesap "bağlı değil"; öbürünün anahtarı kullanılmaz', async t => {
  const { al, istekler } = await kur(t, { INSTAGRAM_TOKEN: KEMS, INSTAGRAM_TOKEN_DUZADA: '  ', INSTAGRAM_TOKEN_DUZADA_TARIH: '2026-12-01' });
  assert.deepEqual((await al(D)).c, { bagli: false, gonderiler: [], anahtar: {} });
  assert.equal(istekler.length, 0);
  const ters = await kur(t, { INSTAGRAM_TOKEN_DUZADA: DUZADA });
  assert.equal((await ters.al('instagram')).c.bagli, false);
  assert.equal((await ters.al(D)).c.hesap?.takipci, 22);
});

test('bilinmeyen profil ve platform 404; girişsiz 401; Meta\'ya çıkılmaz', async t => {
  const { al, istekler } = await kur(t, IKISI);
  for (const y of ['instagram?profil=eylul-altunkaya', 'instagram?profil=', 'instagram?profil=constructor', `${D}&profil=kems-company`, 'threads?profil=duzada-games', 'x'])
    assert.equal((await al(y)).durum, 404, y);
  assert.equal((await al('instagram', false)).durum, 401);
  assert.equal((await al(D, false)).durum, 401);
  assert.equal(istekler.length, 0);
});

test('Meta hatası yalnız o hesapta; anahtar cevaba ve loga girmez', async t => {
  const log = ['log', 'warn', 'error'].map(m => t.mock.method(console, m as 'log', () => {}));
  const { al } = await kur(t, IKISI, { bozuk: DUZADA });
  const d = await al(D);
  assert.match(d.c.hata!, /okunamadı/);
  assert.ok(!d.metin.includes(DUZADA));
  assert.equal((await al('instagram')).c.hata, undefined);
  assert.ok(!JSON.stringify(log.flatMap(l => l.mock.calls.map(c => c.arguments))).includes('ORNEK-ANAHTAR'));
});

test("yeni giriş yolu (EAA): tek anahtar iki hesabı da okur, hesap adından bulunur; süresizde uyarı yok", async t => {
  const ANAHTAR = 'EAA-ORNEK-ANAHTAR';
  const dene = async (ham: { atanan?: unknown[]; sayfa?: unknown[] }, yol: string) => {
    const istekler: URL[] = [];
    const getir: Getirici = async adres => {
      const u = new URL(adres);
      istekler.push(u);
      const js = (veri: unknown, ok = true) => ({ ok, json: async () => veri });
      const p = u.pathname.replace('/v27.0', '');
      if (p === '/me/assigned_instagram_accounts') return ham.atanan ? js({ data: ham.atanan }) : js({ error: { code: 100 } }, false);
      if (p === '/me/accounts') return ham.sayfa ? js({ data: ham.sayfa }) : js({ error: { code: 200 } }, false);
      if (p === '/101') return js({ username: 'kemscompany', followers_count: 11 });
      if (p === '/202') return js({ username: 'duzadagames', followers_count: 22 });
      if (p.endsWith('/media')) return js({ data: [{ id: '9', media_type: 'IMAGE' }] });
      return js({ data: [{ name: 'reach', values: [{ value: 5 }] }] });
    };
    const app = express();
    app.use('/s', sosyalYollari({ kapi: (_q, _s, n) => n(), getir, ortam: () => ({ INSTAGRAM_TOKEN: ANAHTAR, INSTAGRAM_TOKEN_TARIH: 'suresiz', INSTAGRAM_TOKEN_DUZADA: ANAHTAR, INSTAGRAM_TOKEN_DUZADA_TARIH: 'suresiz' }) }));
    const s = app.listen(0);
    t.after(() => { s.close(); });
    const metin = await (await fetch(`http://127.0.0.1:${(s.address() as AddressInfo).port}/s/${yol}`)).text();
    assert.ok(!metin.includes(ANAHTAR));
    assert.ok(istekler.every(u => u.hostname === 'graph.facebook.com'));
    return JSON.parse(metin) as SosyalCevap;
  };
  const K = { id: '101', username: 'kemscompany' }, DZ = { id: '202', username: 'duzadagames' };
  const k = await dene({ atanan: [K, DZ] }, 'instagram');
  assert.deepEqual([k.hesap?.takipci, k.gonderiler[0].erisim, k.anahtar], [11, 5, { suresiz: true }]);
  assert.equal(anahtarUyarisi('instagram', k), null);
  assert.equal((await dene({ atanan: [K, DZ] }, D)).hesap?.takipci, 22);
  assert.equal((await dene({ sayfa: [{ id: '1', instagram_business_account: DZ }, { id: '2' }] }, D)).hesap?.takipci, 22);
  assert.match((await dene({ atanan: [K] }, D)).hata!, /@duzadagames hesabını görmüyor/);
  const h = await dene({}, D);
  assert.ok(h.hata && !h.hesap && !h.gonderiler.length);
});
