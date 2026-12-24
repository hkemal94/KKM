import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test, { type TestContext } from 'node:test';
import express from 'express';
import { KasaHatasi, type Belge, type Kasa } from './kasa';
import { eskiKayitlar, kayitIzleri, kesmeOzeti, sahipsizKanallar, type YayinIsi } from '../lib/yayin';
import { yayinYollari } from './yayinYollari';

// Sahte Google, bellekte kasa; bütün ad ve kimlikler uydurma
const KKM = 'https://kkm.ornek';
const YUKLEME = 'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=ornek-oturum';
const IZINLER = 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly';
const GIZLILER = ['ORNEK-GIZLI', 'ORNEK-YENILEME', 'ORNEK-ERISIM'];
const SIMDI = Date.parse('2026-12-25T09:00:00Z');
const ZAMAN = '2026-12-26T16:00:00.000Z';

function bellekKasasi() {
  const m = new Map<string, { veri: Belge; surum: string }>();
  let n = 0;
  const kasa: Kasa & { m: typeof m; bozuk?: boolean } = {
    m,
    async oku(y) { return m.get(y) || null; },
    async yaz(y, veri, surum) {
      const e = m.get(y);
      if (surum === 'yeni' ? e : surum !== undefined && e?.surum !== surum) throw new KasaHatasi('cakisma');
      const s = String(++n); m.set(y, { veri: structuredClone(veri), surum: s }); return s;
    },
    async sil(y, surum) { if (surum && m.get(y)?.surum !== surum) throw new KasaHatasi('cakisma'); m.delete(y); },
    async listele(k, alanlar) {
      if (kasa.bozuk) throw new KasaHatasi('yetki');
      return [...m].filter(([y]) => y.startsWith(`${k}/`)).map(([y, { veri }]) => ({ id: y, veri: Object.fromEntries(alanlar.filter(a => a in veri).map(a => [a, veri[a]])) }));
    }
  };
  return kasa;
}

type Cevap = () => Response;
const js = (v: unknown, status = 200, headers: Record<string, string> = {}): Cevap => () => new Response(status === 204 ? null : JSON.stringify(v), { status, headers });

async function kur(t: TestContext, ek: { oauthYok?: boolean } = {}) {
  const kasa = bellekKasasi();
  const istekler: Array<{ adres: string; secenek: RequestInit }> = [];
  const google: Record<string, Cevap> = {
    'oauth2.googleapis.com/token': js({ access_token: 'ORNEK-ERISIM', refresh_token: 'ORNEK-YENILEME', scope: IZINLER, expires_in: 3600 }),
    'oauth2.googleapis.com/revoke': js({}),
    '/youtube/v3/channels': js({ items: [{ id: 'UCornek', snippet: { title: 'Örnek <Kanal>' } }] }),
    'uploadType=resumable': js({}, 200, { location: YUKLEME }),
    'ornek-oturum': js({ id: 'video1', status: { privacyStatus: 'private', publishAt: '2026-12-26T16:00:00Z' } })
  };
  const saat = { simdi: SIMDI };
  const app = express();
  app.use('/api/yayin', yayinYollari({
    kapi: (q, r, s) => { if (q.headers.authorization !== 'Bearer sahip') return void r.status(401).json({ kod: 'giris-yok', hata: 'x' }); r.locals.uid = 'sahip'; s(); },
    kasa, adres: KKM, simdi: () => saat.simdi,
    oauth: () => (ek.oauthYok ? {} : { istemci: 'ornek-istemci', gizli: 'ORNEK-GIZLI' }),
    getir: (async (adres: string, secenek: RequestInit = {}) => {
      istekler.push({ adres, secenek });
      return Object.entries(google).find(([k]) => adres.includes(k))![1]();
    }) as unknown as typeof fetch
  }));
  const s = app.listen(0); t.after(() => s.close());
  const kok = `http://127.0.0.1:${(s.address() as AddressInfo).port}/api/yayin`;
  const cevaplar: string[] = [];
  const git = async (yol: string, govde?: unknown, basliklar: Record<string, string> = { authorization: 'Bearer sahip' }) => {
    const y = await fetch(kok + yol, { method: govde === undefined ? 'GET' : 'POST', headers: { ...basliklar, ...(govde === undefined ? {} : { 'content-type': 'application/json' }) }, ...(govde === undefined ? {} : { body: JSON.stringify(govde) }) });
    const metin = await y.text(); cevaplar.push(metin);
    let c: Record<string, any> = {}; try { c = JSON.parse(metin); } catch { /* sayfa */ }
    return { kod: y.status, c, metin, cerez: (y.headers.get('set-cookie') || '') };
  };
  const bagla = async () => {
    const b = await git('/youtube/baglan', {}, { authorization: 'Bearer sahip', origin: KKM });
    const u = new URL(b.c.adres);
    return { u, durum: u.searchParams.get('state')!, cerez: b.cerez.split(';')[0], hamCerez: b.cerez };
  };
  const kanalKoy = () => kasa.yaz('yayin_kasasi/youtube-UCornek', { kanalId: 'UCornek', ad: 'Örnek Kanal', yenileme: 'ORNEK-YENILEME', baglandi: '2026-12-25' });
  const kartKoy = (d: Belge = {}, g: Belge = {}) => kasa.yaz('users/sahip/items/g1', { type: 'sosyal_gonderi', status: 'Onaylandı', archived: false, metadata: { gonderi: { tarih: '2026-12-26', saat: '19:00', kanallar: ['youtube'], kanalAyri: true, ...g } }, ...d });
  const istek = { onay: true, gonderiId: 'g1', kanalId: 'UCornek', baslik: 'Örnek başlık', aciklama: 'Örnek metin', yayinZamani: ZAMAN, cocuklarIcin: false, yapayIcerik: true, dosya: { ad: 'v.mp4', boyut: 1000, degisim: 5, tur: 'video/mp4' } };
  const acilan = () => istekler.filter(i => i.adres.includes('uploadType=resumable'));
  return { kasa, google, istekler, saat, git, bagla, kanalKoy, kartKoy, istek, acilan, cevaplar };
}

test('kimliksiz istek hiçbir uçtan geçmez; tek istisna korumalı geri dönüş', async t => {
  const o = await kur(t);
  assert.equal((await o.git('/durum', undefined, {})).kod, 401);
  for (const y of ['baglan', 'kes', 'yukle', 'kontrol', 'sifirla']) assert.equal((await o.git(`/youtube/${y}`, {}, {})).kod, 401, y);
  assert.equal((await o.git('/youtube/donus', undefined, {})).kod, 400);
  assert.equal(o.istekler.length, 0);
});

test('bağlama: izin adresi, state ve çerez; anahtar yalnız kasada', async t => {
  const o = await kur(t);
  const { u, durum, cerez, hamCerez } = await o.bagla();
  const q = u.searchParams;
  assert.equal(u.origin + u.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(q.get('redirect_uri'), `${KKM}/api/yayin/youtube/donus`);
  assert.equal(q.get('scope'), IZINLER);
  assert.deepEqual([q.get('access_type'), q.get('code_challenge_method'), q.get('response_type')], ['offline', 'S256', 'code']);
  assert.match(hamCerez, /HttpOnly/); assert.match(hamCerez, /Secure/); assert.match(hamCerez, /SameSite=Lax/);
  assert.ok(!JSON.stringify([...o.kasa.m]).includes(durum), 'state düz yazılmaz');

  const d = await o.git(`/youtube/donus?state=${durum}&code=kod`, undefined, { cookie: cerez });
  assert.equal(d.kod, 200); assert.ok(d.metin.includes('Örnek &#60;Kanal&#62;'), 'kanal adı kaçırılır');
  assert.equal(o.kasa.m.get('yayin_kasasi/youtube-UCornek')?.veri.yenileme, 'ORNEK-YENILEME');
  const bel = new URLSearchParams(String(o.istekler[0].secenek.body));
  assert.ok(bel.get('code_verifier')); assert.notEqual(bel.get('code_verifier'), q.get('code_challenge'));

  // Aynı state ikinci kez geçmez
  assert.equal((await o.git(`/youtube/donus?state=${durum}&code=kod`, undefined, { cookie: cerez })).kod, 400);
  assert.deepEqual((await o.git('/durum')).c.youtube, { ayarVar: true, kanallar: [{ id: 'UCornek', ad: 'Örnek <Kanal>', baglandi: '2026-12-25' }] });
});

test('state: başka tarayıcı, yanlış state, süre dolması, yarış, izin verilmemesi', async t => {
  const o = await kur(t);
  let b = await o.bagla();
  const baska = `${b.cerez.split('=')[0]}=${'a'.repeat(43)}`;
  for (const [s, c] of [[b.durum, baska], [b.durum, ''], ['b'.repeat(43), b.cerez], ['x', b.cerez]])
    assert.equal((await o.git(`/youtube/donus?state=${s}&code=kod`, undefined, c ? { cookie: c } : {})).kod, 400);
  assert.equal(o.istekler.length, 0, 'Google\'a gidilmedi');
  // Yanlış denemeler doğru isteği bozmaz; aynı anda iki dönüşten yalnız biri geçer
  const iki = await Promise.all([1, 2].map(() => o.git(`/youtube/donus?state=${b.durum}&code=kod`, undefined, { cookie: b.cerez })));
  assert.deepEqual(iki.map(x => x.kod).sort(), [200, 400]);

  b = await o.bagla(); o.saat.simdi += 11 * 60_000;
  assert.equal((await o.git(`/youtube/donus?state=${b.durum}&code=kod`, undefined, { cookie: b.cerez })).kod, 400);
  b = await o.bagla();
  assert.match((await o.git(`/youtube/donus?state=${b.durum}&error=access_denied`, undefined, { cookie: b.cerez })).metin, /izin verilmedi/);
  assert.equal((await o.git('/youtube/baglan', {}, { authorization: 'Bearer sahip', origin: 'https://baska.ornek' })).kod, 409);
});

test('eksik izin ve kanalsız hesap saklanmaz, izin geri verilir', async t => {
  for (const [yol, cevap] of [['oauth2.googleapis.com/token', js({ access_token: 'ORNEK-ERISIM', refresh_token: 'ORNEK-YENILEME', scope: IZINLER.split(' ')[0] })], ['/youtube/v3/channels', js({})]] as Array<[string, Cevap]>) {
    const o = await kur(t); o.google[yol] = cevap;
    const b = await o.bagla();
    assert.equal((await o.git(`/youtube/donus?state=${b.durum}&code=kod`, undefined, { cookie: b.cerez })).kod, 502);
    assert.equal(o.kasa.m.size, 0); assert.ok(o.istekler.some(i => i.adres.includes('/revoke')));
  }
});

test('zamanlama: gizli + kartın saati + Kemal\'in iki cevabı gider; sonuç YouTube\'dan öğrenilir', async t => {
  const o = await kur(t); await o.kanalKoy(); await o.kartKoy();
  const y = await o.git('/youtube/yukle', o.istek);
  assert.equal(y.kod, 200); assert.equal(y.c.adres, YUKLEME); assert.equal(y.c.is.durum, 'yukleniyor');
  const a = o.acilan()[0];
  assert.deepEqual(JSON.parse(String(a.secenek.body)), { snippet: { title: 'Örnek başlık', description: 'Örnek metin' }, status: { privacyStatus: 'private', publishAt: ZAMAN, selfDeclaredMadeForKids: false, containsSyntheticMedia: true } });
  assert.equal((a.secenek.headers as Record<string, string>).origin, KKM);
  assert.ok(!JSON.stringify((await o.git('/durum')).c).includes('ornek-oturum'), 'yükleme adresi listede yok');

  o.google['ornek-oturum'] = js(null, 308 as number, { range: 'bytes=0-399' });
  // Response 308'i gövdeyle kurar; okunan yalnız başlık
  assert.equal((await o.git('/youtube/kontrol', { gonderiId: 'g1' })).c.alinan, 400);
  o.google['ornek-oturum'] = js({ id: 'video1', status: { privacyStatus: 'private', publishAt: '2026-12-26T16:00:00Z' } });
  const k = await o.git('/youtube/kontrol', { gonderiId: 'g1' });
  assert.equal(k.c.is.durum, 'zamanlandi'); assert.equal(k.c.is.videoId, 'video1'); assert.equal(k.c.is.saatTutmadi, undefined); assert.equal(k.c.adres, undefined);
  assert.equal(o.kasa.m.get('users/sahip/items/g1')?.veri.status, 'Onaylandı', 'gönderi kaydına yazılmaz');
});

test('aynı gönderi iki kez yüklenmez', async t => {
  const o = await kur(t); await o.kanalKoy(); await o.kartKoy();
  const iki = await Promise.all([1, 2].map(() => o.git('/youtube/yukle', o.istek)));
  assert.deepEqual(iki.map(x => x.kod).sort(), [200, 409]);
  await o.git('/youtube/kontrol', { gonderiId: 'g1' });
  const s = await o.git('/youtube/yukle', o.istek);
  assert.equal(s.kod, 409); assert.equal(s.c.is.durum, 'zamanlandi'); assert.equal(o.acilan().length, 1);
});

test('onaysız, eksik ya da kartla tutmayan istek YouTube\'a gitmez', async t => {
  const o = await kur(t); await o.kanalKoy();
  const { cocuklarIcin: _c, ...cocuksuz } = o.istek; const { yapayIcerik: _y, ...yapaysiz } = o.istek;
  await o.kartKoy();
  for (const i of [{ ...o.istek, onay: false }, cocuksuz, yapaysiz, { ...o.istek, baslik: 'a<b' }, { ...o.istek, baslik: 'a'.repeat(101) }, { ...o.istek, aciklama: 'ş'.repeat(2501) },
    { ...o.istek, yayinZamani: '2026-12-25T09:05:00Z' }, { ...o.istek, dosya: { ...o.istek.dosya, tur: 'image/png' } }, { ...o.istek, gonderiId: '../x' }])
    assert.equal((await o.git('/youtube/yukle', i)).kod, 400);
  assert.equal((await o.git('/youtube/yukle', { ...o.istek, kanalId: 'UCbaska' })).c.kod, 'kanal-bagli-degil');
  const kartlar: Array<[Belge, Belge, string]> = [[{ status: 'Onayda' }, {}, 'onayli-degil'], [{ status: 'Paylaşıldı' }, {}, 'onayli-degil'], [{ archived: true }, {}, 'gonderi-yok'], [{}, { saat: '20:00' }, 'kart-degisti'], [{}, { kanallar: ['tiktok'] }, 'kanal-secili-degil']];
  for (const [d, g, kod] of kartlar) { await o.kartKoy(d, g); assert.equal((await o.git('/youtube/yukle', o.istek)).c.kod, kod); }
  assert.equal(o.acilan().length, 0); assert.ok(!o.kasa.m.has('yayin_isleri/youtube-g1'));
});

test('YouTube reddederse kilit kalkar, yazı sade ve anahtarsız', async t => {
  const o = await kur(t); await o.kanalKoy(); await o.kartKoy();
  const red = (reason: string, kod: number) => js({ error: { message: 'ORNEK-ERISIM', errors: [{ reason }] } }, kod);
  for (const [c, kod] of [[red('uploadLimitExceeded', 400), 'youtube-hak'], [red('quotaExceeded', 403), 'youtube-hak'], [red('x', 503), 'youtube-ulasilamadi'], [js({}), 'youtube-ulasilamadi'], [js({}, 200, { location: 'https://kotu.ornek/x' }), 'youtube-ulasilamadi'], [red('authError', 401), 'youtube-yeniden-bagla']] as Array<[Cevap, string]>) {
    o.google['uploadType=resumable'] = c;
    const y = await o.git('/youtube/yukle', o.istek);
    assert.equal(y.c.kod, kod); assert.ok(!o.kasa.m.has('yayin_isleri/youtube-g1'));
  }
  o.google['oauth2.googleapis.com/token'] = js({ error: 'invalid_grant' }, 400);
  assert.equal((await o.git('/youtube/yukle', o.istek)).c.kod, 'youtube-yeniden-bagla');
});

test('yarım, eskimiş ve reddedilmiş yükleme; baştan yükleme yalnız onayla ve görülen durumla', async t => {
  const o = await kur(t); await o.kanalKoy(); await o.kartKoy();
  const sor = () => o.git('/youtube/kontrol', { gonderiId: 'g1' });
  await o.git('/youtube/yukle', o.istek);
  o.google['ornek-oturum'] = js({}, 500);
  assert.equal((await sor()).kod, 502); assert.equal(o.kasa.m.get('yayin_isleri/youtube-g1')?.veri.durum, 'yukleniyor');
  o.google['ornek-oturum'] = js({}, 401);
  assert.equal((await sor()).kod, 502, 'izin sorunu "olmadı" sayılmaz');
  // Saat geçince adres verilmez
  o.google['ornek-oturum'] = js(null, 308);
  const eski = o.saat.simdi; o.saat.simdi = Date.parse(ZAMAN) + 1;
  const g = await sor(); assert.equal(g.c.saatGecti, true); assert.equal(g.c.adres, undefined);
  o.saat.simdi = eski;
  // Ekranda "yarım" görünürken video bitmişse baştan yükleme reddedilir
  o.google['ornek-oturum'] = js({ id: 'video1', status: { privacyStatus: 'private', publishAt: '2026-12-27T16:00:00Z' } });
  assert.equal((await o.git('/youtube/sifirla', { gonderiId: 'g1', durum: 'yukleniyor' })).kod, 400);
  const s = await o.git('/youtube/sifirla', { gonderiId: 'g1', durum: 'yukleniyor', onay: true });
  assert.equal(s.kod, 409); assert.equal(s.c.is.durum, 'zamanlandi'); assert.equal(s.c.is.saatTutmadi, true);
  assert.equal((await o.git('/youtube/sifirla', { gonderiId: 'g1', durum: 'zamanlandi', onay: true })).kod, 200);

  await o.git('/youtube/yukle', o.istek);
  o.google['ornek-oturum'] = js({}, 404);
  assert.equal((await sor()).c.is.durum, 'belirsiz');
  await o.git('/youtube/sifirla', { gonderiId: 'g1', durum: 'belirsiz', onay: true });
  await o.git('/youtube/yukle', o.istek);
  o.google['ornek-oturum'] = js({ error: { errors: [{ reason: 'uploadLimitExceeded' }] } }, 400);
  assert.equal((await sor()).c.is.durum, 'olmadi');
});

test('ayar ve kasa yokken çökmez; bağlantı kesilince anahtar silinir; hiçbir cevapta anahtar yok', async t => {
  const o = await kur(t, { oauthYok: true });
  assert.equal((await o.git('/durum')).c.youtube.ayarVar, false);
  assert.equal((await o.git('/youtube/baglan', {})).c.kod, 'youtube-ayari-yok');
  const p = await kur(t);
  p.kasa.bozuk = true;
  assert.equal((await p.git('/durum')).c.kasaSorunu, 'Sunucunun veritabanı izni yok');
  p.kasa.bozuk = false; await p.kanalKoy(); await p.kartKoy();
  await p.git('/durum'); await p.git('/youtube/yukle', p.istek); await p.git('/youtube/kontrol', { gonderiId: 'g1' });
  assert.equal((await p.git('/youtube/kes', { kanalId: 'UCornek', onay: true, kayitlar: ['g1:zamanlandi'] })).c.googledaKalkti, true);
  assert.ok(!p.kasa.m.has('yayin_kasasi/youtube-UCornek'));
  for (const c of [...o.cevaplar, ...p.cevaplar]) for (const g of GIZLILER) assert.ok(!c.includes(g));
});

test('kesince yalnız o kanalın kayıtları silinir; onaysız ya da görülenden farklıysa hiçbir şey olmaz', async t => {
  const o = await kur(t); await o.kanalKoy(); await o.kartKoy();
  await o.git('/youtube/yukle', o.istek); // yarım kalan, yükleme adresi olan
  const satir = (id: string, kanalId: string, durum = 'zamanlandi') => o.kasa.yaz(`yayin_isleri/youtube-${id}`, { gonderiId: id, kanalId, kanalAdi: 'Örnek', durum, baslik: 'Örnek', yayinZamani: ZAMAN, dosya: { ad: 'v.mp4', boyut: 1, degisim: 1 }, videoId: 'v' });
  await satir('g2', 'UCornek'); await satir('g3', 'UCbaska');
  await o.kasa.yaz('yayin_kasasi/youtube-UCbaska', { kanalId: 'UCbaska', ad: 'Başka', yenileme: 'ORNEK-YENILEME', baglandi: '2026-12-25' });
  const once = o.kasa.m.size, dogru = { kanalId: 'UCornek', onay: true, kayitlar: ['g1:yukleniyor', 'g2:zamanlandi'] };
  assert.equal((await o.git('/youtube/kes', { ...dogru, onay: undefined })).kod, 400);
  for (const kayitlar of [undefined, [], ['g1:yukleniyor'], ['g1:zamanlandi', 'g2:zamanlandi']]) assert.equal((await o.git('/youtube/kes', { ...dogru, kayitlar })).c.kod, 'kayit-degisti');
  assert.equal(o.kasa.m.size, once); assert.ok(!o.istekler.some(i => i.adres.includes('/revoke')));

  assert.deepEqual((await o.git('/youtube/kes', dogru)).c, { tamam: true, googledaKalkti: true, silinen: 2 });
  assert.deepEqual([...o.kasa.m.keys()].sort(), ['users/sahip/items/g1', 'yayin_isleri/youtube-g3', 'yayin_kasasi/youtube-UCbaska']);
  assert.ok(o.istekler.some(i => i.adres === YUKLEME && i.secenek.method === 'DELETE'), 'yarım yükleme kapatılır');
  assert.equal(o.kasa.m.get('users/sahip/items/g1')?.veri.status, 'Onaylandı', 'gönderi kaydına dokunulmaz');
});

test('kesme: izin Google\'da zaten kalkmışsa da kayıtlar silinir; Google\'a ulaşılamazsa siler ve söyler', async t => {
  for (const [cevap, kalkti] of [[js({ error: 'invalid_token' }, 400), true], [js({}, 503), false]] as Array<[Cevap, boolean]>) {
    const o = await kur(t); await o.kanalKoy(); o.google['oauth2.googleapis.com/revoke'] = cevap;
    assert.deepEqual((await o.git('/youtube/kes', { kanalId: 'UCornek', onay: true, kayitlar: [] })).c, { tamam: true, googledaKalkti: kalkti, silinen: 0 });
    assert.equal(o.kasa.m.size, 0);
  }
});

test('kesme yarıda kalırsa kanal durur, yeniden basınca tamamlanır; bağlantısı kesilmiş kanalın kalan kaydı da silinir', async t => {
  const o = await kur(t); await o.kanalKoy(); await o.kartKoy();
  await o.git('/youtube/yukle', o.istek); await o.git('/youtube/kontrol', { gonderiId: 'g1' });
  const istek = { kanalId: 'UCornek', onay: true, kayitlar: ['g1:zamanlandi'] };
  const sil = o.kasa.sil; o.kasa.sil = async () => { throw new KasaHatasi('erisim'); };
  assert.equal((await o.git('/youtube/kes', istek)).kod, 503);
  assert.ok(o.kasa.m.has('yayin_kasasi/youtube-UCornek'));
  o.kasa.sil = sil;
  assert.equal((await o.git('/youtube/kes', istek)).c.silinen, 1);

  await o.git('/durum'); await o.kanalKoy(); await o.git('/youtube/yukle', o.istek); await o.kasa.sil('yayin_kasasi/youtube-UCornek');
  const d = (await o.git('/durum')).c as unknown as Parameters<typeof sahipsizKanallar>[0];
  assert.deepEqual(sahipsizKanallar(d), [{ id: 'UCornek', ad: 'Örnek Kanal' }]);
  assert.equal((await o.git('/youtube/kes', { ...istek, kayitlar: kayitIzleri(d.isler) })).c.silinen, 1);
  assert.deepEqual([...o.kasa.m.keys()], ['users/sahip/items/g1']);
});

test('kesmeOzeti: saati gelmemiş, yarım ve belirsiz olan ayrılır; başka kanal girmez', () => {
  const is = (gonderiId: string, durum: string, yayinZamani = ZAMAN, kanalId = 'A') => ({ gonderiId, durum, yayinZamani, kanalId }) as unknown as YayinIsi;
  const s = kesmeOzeti([is('1', 'zamanlandi'), is('2', 'zamanlandi', '2026-12-01T00:00:00Z'), is('3', 'yukleniyor'), is('4', 'aciliyor'), is('5', 'belirsiz'), is('6', 'olmadi'), is('7', 'zamanlandi', ZAMAN, 'B')], 'A', SIMDI);
  const id = (l: YayinIsi[]) => l.map(i => i.gonderiId).join('');
  assert.deepEqual([id(s.kayitlar), id(s.bekleyen), id(s.yarim), id(s.belirsiz)], ['123456', '1', '34', '5']);
});

test('izin: yalnız Google\'ın açık reddi "kalkmış"; ağ, sunucu ve ayar hatası "bakılamadı"; hiçbir şey yazılmaz', async t => {
  const o = await kur(t); await o.kanalKoy(); const once = JSON.stringify([...o.kasa.m]);
  const bak = async (c: Cevap) => { o.google['oauth2.googleapis.com/token'] = c; return (await o.git('/youtube/izin')).c.izinler?.UCornek; };
  assert.equal((await o.git('/youtube/izin', undefined, {})).kod, 401);
  // Google yeni yenileme anahtarı dönse de saklanan değişmez
  assert.equal(await bak(js({ access_token: 'ORNEK-ERISIM', refresh_token: 'ORNEK-YENI', expires_in: 3600 })), 'geciyor');
  assert.equal(await bak(js({ error: 'invalid_grant' }, 400)), 'kalkmis');
  for (const c of [js({}, 503), js({}, 429), js({ error: 'invalid_client' }, 401), js({ error: 'invalid_request' }, 400), js({}, 403), js({}), (() => { throw new Error('ağ'); }) as Cevap]) assert.equal(await bak(c), 'bakilamadi');
  assert.equal(JSON.stringify([...o.kasa.m]), once);
  assert.ok(o.cevaplar.every(c => !c.includes('ORNEK-')));
  assert.equal((await (await kur(t, { oauthYok: true })).git('/youtube/izin')).kod, 503);
});

test('30 günü geçen kayıt: saati gelmemiş, bitmemiş, belirsiz ve yeni olan kalır; liste tutmazsa hiçbir şey silinmez', async t => {
  const o = await kur(t); const gun = 86_400_000, eski = SIMDI - 31 * gun, gecmis = '2026-12-01T00:00:00Z';
  const koy = (id: string, durum: string, basladi: number, yayinZamani = gecmis) => o.kasa.yaz(`yayin_isleri/youtube-${id}`, { gonderiId: id, kanalId: 'UCornek', kanalAdi: 'Örnek', durum, baslik: 'Örnek', yayinZamani, dosya: { ad: 'v.mp4', boyut: 1, degisim: 1 }, basladi });
  await koy('eski', 'zamanlandi', eski); await koy('ret', 'olmadi', eski);
  await koy('gelecek', 'zamanlandi', eski, ZAMAN); await koy('yarim', 'yukleniyor', eski); await koy('belirsiz', 'belirsiz', eski); await koy('yeni', 'zamanlandi', SIMDI - 29 * gun);
  const isler = (await o.git('/durum')).c.isler as YayinIsi[];
  const kayitlar = kayitIzleri(eskiKayitlar(isler, SIMDI));
  assert.deepEqual(kayitlar, ['eski:zamanlandi', 'ret:olmadi']);
  assert.equal((await o.git('/youtube/eskileri-sil', { kayitlar })).kod, 400);
  for (const k of [[], ['eski:zamanlandi'], [...kayitlar, 'gelecek:zamanlandi']]) assert.equal((await o.git('/youtube/eskileri-sil', { onay: true, kayitlar: k })).c.kod, 'kayit-degisti');
  assert.equal(o.kasa.m.size, 6);
  assert.deepEqual((await o.git('/youtube/eskileri-sil', { onay: true, kayitlar })).c, { tamam: true, silinen: 2 });
  assert.deepEqual([...o.kasa.m.keys()].map(k => k.split('-')[1]).sort(), ['belirsiz', 'gelecek', 'yarim', 'yeni']);
  assert.equal(o.istekler.length, 0, 'YouTube\'a gidilmez');
});
