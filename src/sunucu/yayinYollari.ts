import express, { type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import type { Item } from '../types';
import { asamasi, gonderiBilgisi } from '../lib/sosyal';
import {
  eskiKayitlar, istegiCoz, kayitIzleri, kimlikUygun, yayinZamaniYap, type BagliKanal, type IzinDurumu, type YayinDurumu, type YayinHatasi, type YayinIsi
} from '../lib/yayin';
import { KASA_YAZISI, KasaHatasi, type Belge, type Kasa, type Okunan } from './kasa';
import {
  DONUS_YOLU, YoutubeHatasi, erisimAl, izinAdresi, izneBak, izniKaldir, koduCevir, oturumAc, oturumaSor, oturumuKapat, ozet,
  ozetTutuyor, rastgele, type Getir, type OauthAyari
} from './youtubeYayin';

/**
 * Paylaşımın sunucu uçları (24 Aralık). Hepsi sahip kapısından geçer (`kimlik.ts`); tek istisna Google'ın geri dönüş
 * adresi: oraya tarayıcı Google'dan gelir, kimlik belgesi taşıyamaz. Onu tek kullanımlık `state` ve yalnız bağlamayı
 * başlatan tarayıcıdaki çerez korur.
 *
 *   GET  /api/yayin/durum               bağlı kanallar ve gönderim defteri (hiçbir şey yazmaz)
 *   GET  /api/yayin/youtube/izin        kanalların izni Google'da geçiyor mu (hiçbir şey yazmaz)
 *   POST /api/yayin/youtube/baglan      Google izin ekranının adresi
 *   GET  /api/yayin/youtube/donus       Google'ın geri dönüşü
 *   POST /api/yayin/youtube/kes         kanalın bağlantısını ve bu izinle saklanan kayıtlarını kaldırır (yalnız Kemal'in onayıyla)
 *   POST /api/yayin/youtube/yukle       onaylanan gönderi için kilit + yükleme adresi
 *   POST /api/yayin/youtube/kontrol     yüklemenin sonucunu YouTube'a sorar; yarımsa kaldığı yeri verir
 *   POST /api/yayin/youtube/sifirla     Kemal'in onayıyla yeniden yüklemeye izin
 *   POST /api/yayin/youtube/eskileri-sil  30 günü geçmiş gönderim kayıtlarını siler (yalnız Kemal'in onayıyla)
 *
 * Aynı gönderi iki kez gitmez: defter satırı "yalnız yoksa" oluşur, ikinci istek reddedilir.
 * Yeni platform kendi uçlarını buraya ekler, `lib/yayin.ts`te 'api' olur; kasa ve kapı ortaktır.
 */

const KASA = 'yayin_kasasi';
const DEFTER = 'yayin_isleri';
const ISTEK = `${KASA}/youtube-baglanma-istegi`;
const kanalYolu = (id: string) => `${KASA}/youtube-${id}`;
const isYolu = (gonderiId: string) => `${DEFTER}/youtube-${gonderiId}`;
/** `__Host-`: yalnız bu adres, yalnız https */
const CEREZ = '__Host-kkm-yayin';
const ISTEK_OMRU_MS = 10 * 60_000;

/** Kemal'e gösterilecek, beklenen ret */
class Ret extends Error {
  constructor(readonly durum: number, readonly kod: string, readonly yazi: string, readonly is?: YayinIsi) { super(kod); }
}

const isYap = (v: Belge): YayinIsi => ({
  gonderiId: String(v.gonderiId), platform: 'youtube', durum: v.durum as YayinIsi['durum'], kanalId: String(v.kanalId), kanalAdi: String(v.kanalAdi),
  baslik: String(v.baslik), yayinZamani: String(v.yayinZamani), dosya: v.dosya as unknown as YayinIsi['dosya'],
  ...(v.basladi ? { basladi: Number(v.basladi) } : {}), ...(v.videoId ? { videoId: String(v.videoId) } : {}), ...(v.saatTutmadi ? { saatTutmadi: true } : {}), ...(v.hata ? { hata: String(v.hata) } : {})
});
/** Defterden ekrana gidenler; yükleme adresi bunların arasında yok */
const IS_ALANLARI = ['gonderiId', 'durum', 'kanalId', 'kanalAdi', 'baslik', 'yayinZamani', 'dosya', 'basladi', 'videoId', 'saatTutmadi', 'hata'];

export interface YayinAyari {
  kapi: RequestHandler;
  kasa: Kasa;
  /** KKM'nin adresi, ör. https://kemskomutamerkezi.cloud.run */
  adres: string;
  oauth: () => { istemci?: string; gizli?: string };
  getir?: Getir;
  simdi?: () => number;
}

const kacis = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/** Google'dan dönünce görünen küçük sayfa */
const donusSayfasi = (baslik: string, yazi: string) => `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>KKM</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F3EFE8;color:#0E1C4F;font-family:Poppins,system-ui,sans-serif}main{max-width:22rem;padding:1.5rem;text-align:center}h1{font-size:1.15rem}p{font-size:.9rem;line-height:1.5}a{display:inline-block;margin-top:.5rem;padding:.8rem 1.2rem;border-radius:.6rem;background:#0E1C4F;color:#F3EFE8;font-size:.85rem;font-weight:600;text-decoration:none}@media(prefers-color-scheme:dark){body{background:#1C1C1C;color:#ECECEA}a{background:#525252}}</style>
<main><h1>${kacis(baslik)}</h1><p>${kacis(yazi)}</p><a href="/">KKM'ye dön</a></main></html>`;

export function yayinYollari(a: YayinAyari): express.Router {
  const r = express.Router();
  const getir: Getir = a.getir || fetch;
  const simdi = a.simdi || Date.now;
  const { kasa, kapi } = a;
  const oauth = (): OauthAyari | null => {
    const { istemci, gizli } = a.oauth();
    return istemci?.trim() && gizli?.trim() ? { istemci: istemci.trim(), gizli: gizli.trim(), donus: a.adres + DONUS_YOLU } : null;
  };
  const oauthSart = () => { const o = oauth(); if (!o) throw new Ret(503, 'youtube-ayari-yok', 'YouTube ayarı girilmedi'); return o; };

  const hataYaz = (h: unknown, res: Response) => {
    const yaz = (durum: number, c: YayinHatasi) => void res.status(durum).json(c);
    if (h instanceof Ret) return yaz(h.durum, { kod: h.kod, hata: h.yazi, ...(h.is ? { is: h.is } : {}) });
    if (h instanceof KasaHatasi) return yaz(h.kod === 'cakisma' ? 409 : 503, { kod: `kasa-${h.kod}`, hata: KASA_YAZISI[h.kod] });
    if (h instanceof YoutubeHatasi) return yaz(502, { kod: `youtube-${h.kod}`, hata: h.yazi });
    // Beklenmeyen hatanın yazısında adres ya da anahtar olabilir; yalnız olduğu yazılır
    console.error('Yayın ucunda beklenmeyen hata');
    yaz(500, { kod: 'beklenmeyen', hata: 'Sunucuda bir hata oldu' });
  };
  const uc = (is: (req: Request, res: Response) => Promise<unknown>): RequestHandler => async (req, res) => {
    try { const c = await is(req, res); if (!res.headersSent) res.json(c); } catch (h) { hataYaz(h, res); }
  };
  const govde = [kapi, express.json({ limit: '64kb' })];
  const kimlik = (v: unknown) => { if (!kimlikUygun(v)) throw new Ret(400, 'istek', 'Gönderi ya da kanal tanınmadı'); return v; };

  // Kanal başına kısa süreli erişim belirteci, yalnız bu sürecin belleğinde
  const erisimler = new Map<string, { deger: string; bitis: number }>();
  const erisim = async (kanalId: string): Promise<string> => {
    const son = erisimler.get(kanalId);
    if (son && son.bitis > Date.now()) return son.deger;
    const k = await kasa.oku(kanalYolu(kanalId));
    if (!k) throw new YoutubeHatasi('yeniden-bagla', 'Bu kanal bağlı değil');
    const yeni = await erisimAl(getir, oauthSart(), String(k.veri.yenileme));
    erisimler.set(kanalId, yeni);
    return yeni.deger;
  };

  // -------------------------------------------------------------- durum

  r.get('/durum', kapi, uc(async (): Promise<YayinDurumu> => {
    const c: YayinDurumu = { youtube: { ayarVar: !!oauth(), kanallar: [] }, isler: [] };
    try {
      const [kanallar, isler] = await Promise.all([kasa.listele(KASA, ['kanalId', 'ad', 'baglandi']), kasa.listele(DEFTER, IS_ALANLARI)]);
      c.youtube.kanallar = kanallar.filter(k => k.veri.kanalId).map((k): BagliKanal => ({ id: String(k.veri.kanalId), ad: String(k.veri.ad), baglandi: String(k.veri.baglandi) }));
      c.isler = isler.map(i => isYap(i.veri));
    } catch (h) {
      if (!(h instanceof KasaHatasi)) throw h;
      c.kasaSorunu = KASA_YAZISI[h.kod];
    }
    return c;
  }));

  r.get('/youtube/izin', kapi, uc(async (): Promise<{ izinler: Record<string, IzinDurumu> }> => {
    const o = oauthSart();
    const kanallar = (await kasa.listele(KASA, ['kanalId', 'yenileme'])).filter(k => k.veri.kanalId);
    return { izinler: Object.fromEntries(await Promise.all(kanallar.map(async k => [String(k.veri.kanalId), await izneBak(getir, o, String(k.veri.yenileme))]))) };
  }));

  // -------------------------------------------------------------- bağlama

  r.post('/youtube/baglan', kapi, uc(async (req, res) => {
    const o = oauthSart();
    // Çerez yalnız bu adreste durur; KKM başka adresten açıldıysa dönüş tutmaz
    if (req.headers.origin && req.headers.origin !== a.adres) throw new Ret(409, 'adres', `Bağlamak için KKM'yi ${a.adres} adresinden aç`);
    const [durum, pkce, oturum] = [rastgele(), rastgele(), rastgele()];
    // Tek belge: yeni istek eskisini geçersiz kılar, artık birikmez. Anahtarların özeti yazılır
    await kasa.yaz(ISTEK, { durum: ozet(durum), oturum: ozet(oturum), pkce, bitis: simdi() + ISTEK_OMRU_MS });
    res.cookie(CEREZ, oturum, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: ISTEK_OMRU_MS });
    return { adres: izinAdresi(o, durum, pkce) };
  }));

  r.get('/youtube/donus', async (req, res) => {
    const sayfa = (kod: number, baslik: string, yazi: string) =>
      void res.status(kod).set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'" }).type('html').send(donusSayfasi(baslik, yazi));
    const gecersiz = () => sayfa(400, 'Bağlanmadı', "Bağlanma isteği geçersiz ya da süresi doldu. KKM'den yeniden başlat.");
    const durum = req.query.state;
    const oturum = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(`${CEREZ}=`))?.slice(CEREZ.length + 1);
    if (typeof durum !== 'string' || !/^[\w-]{43}$/.test(durum) || !oturum || !/^[\w-]{43}$/.test(oturum)) return gecersiz();
    try {
      const o = oauthSart();
      const istek = await kasa.oku(ISTEK);
      if (!istek || !ozetTutuyor(durum, istek.veri.durum) || !ozetTutuyor(oturum, istek.veri.oturum)) return gecersiz();
      // Tek kullanımlık: önce silinir, silen tek istek devam eder
      await kasa.sil(ISTEK, istek.surum);
      res.clearCookie(CEREZ, { httpOnly: true, secure: true, sameSite: 'lax', path: '/' });
      if (Number(istek.veri.bitis) <= simdi()) return gecersiz();
      if (typeof req.query.code !== 'string' || req.query.code.length > 2048) return sayfa(400, 'Bağlanmadı', "Google'da izin verilmedi. Hiçbir şey değişmedi.");
      const k = await koduCevir(getir, o, req.query.code, String(istek.veri.pkce));
      try {
        await kasa.yaz(kanalYolu(k.kanalId), { kanalId: k.kanalId, ad: k.ad, yenileme: k.yenileme, baglandi: new Date(simdi()).toISOString().slice(0, 10) });
      } catch (h) { await izniKaldir(getir, k.yenileme); throw h; }
      erisimler.delete(k.kanalId);
      sayfa(200, 'YouTube bağlandı', `${k.ad} kanalı KKM'ye bağlandı. Sen bir gönderide onaylamadıkça hiçbir video gitmez.`);
    } catch (h) {
      if (h instanceof KasaHatasi && h.kod === 'cakisma') return gecersiz();
      const yazi = h instanceof Ret || h instanceof YoutubeHatasi ? h.yazi : h instanceof KasaHatasi ? KASA_YAZISI[h.kod] : 'Sunucuda bir hata oldu';
      sayfa(502, 'Bağlanmadı', `${yazi}.`);
    }
  });

  /** Ekranda gösterilmemiş bir kayıt silinmesin: liste tutmuyorsa hiçbir şey yapılmaz */
  const gorulenTutmali = (gelen: unknown, isler: YayinIsi[]) => {
    const gorulen = Array.isArray(gelen) ? gelen.map(String).sort() : [];
    if (gorulen.join() !== kayitIzleri(isler).join()) throw new Ret(409, 'kayit-degisti', 'Bu arada gönderimler değişti; listeye yeniden bak');
  };

  r.post('/youtube/eskileri-sil', govde, uc(async req => {
    if (req.body?.onay !== true) throw new Ret(400, 'istek', 'Onay gelmedi');
    const eskiler = eskiKayitlar((await kasa.listele(DEFTER, IS_ALANLARI)).map(i => isYap(i.veri)), simdi());
    gorulenTutmali(req.body?.kayitlar, eskiler);
    let silinen = 0;
    for (const e of eskiler) {
      const is = await kasa.oku(isYolu(e.gonderiId));
      // Arada baştan yüklendiyse artık eski değildir
      if (!is || !eskiKayitlar([isYap(is.veri)], simdi()).length) continue;
      await kasa.sil(isYolu(e.gonderiId), is.surum);
      silinen++;
    }
    return { tamam: true, silinen };
  }));

  r.post('/youtube/kes', govde, uc(async req => {
    if (req.body?.onay !== true) throw new Ret(400, 'istek', 'Onay gelmedi');
    const id = kimlik(req.body?.kanalId);
    const [k, defter] = await Promise.all([kasa.oku(kanalYolu(id)), kasa.listele(DEFTER, ['gonderiId', 'kanalId', 'durum'])]);
    const satirlar = defter.map(i => i.veri).filter(v => v.kanalId === id);
    gorulenTutmali(req.body?.kayitlar, satirlar.map(isYap));
    const googledaKalkti = k ? await izniKaldir(getir, String(k.veri.yenileme)) : true;
    erisimler.delete(id);
    for (const v of satirlar) {
      const yol = isYolu(String(v.gonderiId));
      const is = await kasa.oku(yol);
      if (!is || is.veri.kanalId !== id) continue;
      if (is.veri.oturum) await oturumuKapat(getir, String(is.veri.oturum));
      await kasa.sil(yol, is.surum);
    }
    // Kanal en son silinir: arada bir şey aksarsa ekranda durur, Kemal yeniden basar
    if (k) await kasa.sil(kanalYolu(id), k.surum);
    return { tamam: true, googledaKalkti, silinen: satirlar.length };
  }));

  // -------------------------------------------------------------- gönderme

  /** Onay kartın bugünkü hâline verilmiş olmalı: aşama, kanal ve saat Kemal'in kaydından denetlenir */
  const kartiDenetle = async (uid: string, gonderiId: string, yayinZamani: string) => {
    const k = await kasa.oku(`users/${uid}/items/${gonderiId}`);
    const g = k?.veri as unknown as Item | undefined;
    if (!g || g.type !== 'sosyal_gonderi' || g.archived) throw new Ret(404, 'gonderi-yok', 'Gönderi kaydı bulunamadı');
    const b = gonderiBilgisi(g);
    if (asamasi(g) !== 'Onaylandı') throw new Ret(409, 'onayli-degil', 'Yalnız aşaması "Onaylandı" olan gönderi zamanlanır');
    if (!b.kanallar.includes('youtube')) throw new Ret(409, 'kanal-secili-degil', 'Bu gönderide YouTube işaretli değil');
    if (yayinZamaniYap(b.tarih, b.saat) !== yayinZamani) throw new Ret(409, 'kart-degisti', 'Kartın saati değişmiş; özete yeniden bak');
  };

  r.post('/youtube/yukle', govde, uc(async (req, res) => {
    const i = istegiCoz(req.body, simdi());
    if (typeof i === 'string') throw new Ret(400, 'istek', i);
    oauthSart();
    await kartiDenetle(String(res.locals.uid), i.gonderiId, i.yayinZamani);
    const kanal = await kasa.oku(kanalYolu(i.kanalId));
    if (!kanal) throw new Ret(409, 'kanal-bagli-degil', 'Bu kanal bağlı değil');
    const belirtec = await erisim(i.kanalId);

    const { tur: _tur, ...dosya } = i.dosya;
    const satir: Belge = {
      gonderiId: i.gonderiId, durum: 'aciliyor', kanalId: i.kanalId, kanalAdi: kanal.veri.ad, baslik: i.baslik,
      yayinZamani: i.yayinZamani, dosya, basladi: simdi()
    };
    const yol = isYolu(i.gonderiId);
    let surum: string;
    try { surum = await kasa.yaz(yol, satir, 'yeni'); } catch (h) {
      if (!(h instanceof KasaHatasi) || h.kod !== 'cakisma') throw h;
      const eski = await kasa.oku(yol);
      throw new Ret(409, 'zaten-gonderildi', 'Bu gönderi için zaten bir yükleme var', eski ? isYap(eski.veri) : undefined);
    }
    let yukleme: string;
    try { yukleme = await oturumAc(getir, belirtec, i, a.adres); } catch (h) {
      // Adres alınamadı: video oluşmadı, kilit kalkar
      await kasa.sil(yol, surum).catch(() => undefined);
      if (h instanceof YoutubeHatasi && h.kod === 'yeniden-bagla') erisimler.delete(i.kanalId);
      throw h;
    }
    const acik: Belge = { ...satir, durum: 'yukleniyor', oturum: yukleme };
    // Adres deftere yazılmadan tarayıcıya verilmez: verilen her adresin kaydı vardır
    await kasa.yaz(yol, acik, surum);
    return { is: isYap(acik), adres: yukleme, alinan: 0 };
  }));

  /** Süren yüklemeyi YouTube'a sorar, defteri günceller */
  const sor = async (yol: string, k: Okunan): Promise<{ veri: Belge; surum: string; alinan?: number }> => {
    if (k.veri.durum !== 'yukleniyor') return k;
    const belirtec = await erisim(String(k.veri.kanalId)).catch(h => { if (h instanceof YoutubeHatasi && h.kod === 'yeniden-bagla') return null; throw h; });
    const s = await oturumaSor(getir, belirtec, String(k.veri.oturum), Number((k.veri.dosya as Belge).boyut), String(k.veri.yayinZamani));
    if (s.tur === 'yarim') return { ...k, alinan: s.alinan };
    const { oturum: _oturum, ...kalan } = k.veri;
    const veri: Belge = s.tur === 'bitti' ? { ...kalan, durum: 'zamanlandi', videoId: s.videoId, ...(s.saatTuttu ? {} : { saatTutmadi: true }) }
      : s.tur === 'bilinmiyor' ? { ...kalan, durum: 'belirsiz' }
        : { ...kalan, durum: 'olmadi', hata: s.yazi };
    return { veri, surum: await kasa.yaz(yol, veri, k.surum) };
  };

  r.post('/youtube/kontrol', govde, uc(async req => {
    const yol = isYolu(kimlik(req.body?.gonderiId));
    const k = await kasa.oku(yol);
    if (!k) throw new Ret(404, 'is-yok', 'Bu gönderinin yüklemesi yok');
    const s = await sor(yol, k);
    const is = isYap(s.veri);
    if (s.alinan === undefined) return { is };
    // Saat geçtiyse sürdürülmez: YouTube videoyu biter bitmez yayınlardı
    if (new Date(is.yayinZamani).getTime() <= simdi()) return { is, saatGecti: true };
    return { is, adres: String(s.veri.oturum), alinan: s.alinan };
  }));

  r.post('/youtube/sifirla', govde, uc(async req => {
    if (req.body?.onay !== true) throw new Ret(400, 'istek', 'Onay gelmedi');
    const yol = isYolu(kimlik(req.body?.gonderiId));
    const k = await kasa.oku(yol);
    if (!k) return { tamam: true };
    // Kemal'in ekranda gördüğü durum değişmişse silinmez (ör. bu arada yükleme bitmiş)
    const s = await sor(yol, k);
    if (s.veri.durum !== req.body?.durum) throw new Ret(409, 'durum-degisti', 'Yüklemenin durumu değişti; yeniden bak', isYap(s.veri));
    if (s.veri.durum === 'yukleniyor') await oturumuKapat(getir, String(s.veri.oturum));
    await kasa.sil(yol, s.surum);
    return { tamam: true };
  }));

  r.use((_req, res) => void res.status(404).json({ kod: 'yok', hata: 'Böyle bir uç yok' }));
  // Bozuk gövde (JSON): sunucunun hata yazısı dışarı çıkmaz
  r.use((_h: unknown, _req: Request, res: Response, _s: NextFunction) => void res.status(400).json({ kod: 'istek', hata: 'İstek okunamadı' }));
  return r;
}
