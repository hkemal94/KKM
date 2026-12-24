import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { IzinDurumu, YoutubeIstegi } from '../lib/yayin';

/**
 * YouTube'un üç işi (24 Aralık), yalnız sunucuda: hesabı bağlama (OAuth web akışı + PKCE), kısa süreli erişim
 * belirteci, yarım kalınca sürebilen yükleme oturumu. Depoya ve ekrana dokunmaz; Google'ın cevabından yalnız gerekeni verir.
 *
 * Resmî belge (24 Aralık'ta okundu): videos.insert günde 100 yükleme (kendi kotası); 2 Kasım 2026'dan beri denetimsiz
 * projenin videosu gizliye kilitlenmiyor; `privacyStatus` yazılmazsa HERKESE AÇIK olur, bu yüzden hep açıkça 'private'
 * gider; `publishAt` geçmişteyse video hemen yayınlanır, bu yüzden saat gönderimden önce denetlenir.
 */

export const YUKLEME_IZNI = 'https://www.googleapis.com/auth/youtube.upload';
/** Kanalın adını okumaya yeten en dar izin (channels.list) */
export const OKUMA_IZNI = 'https://www.googleapis.com/auth/youtube.readonly';
export const DONUS_YOLU = '/api/yayin/youtube/donus';

export interface OauthAyari { istemci: string; gizli: string; donus: string }
export type Getir = typeof fetch;

/** `kod` ekrandaki yazıyı seçer; Google'ın yazısı hiç aktarılmaz */
export class YoutubeHatasi extends Error {
  constructor(readonly kod: 'yeniden-bagla' | 'izin-eksik' | 'kanal-yok' | 'ayar' | 'hak' | 'red' | 'ulasilamadi', readonly yazi: string,
    /** Google anahtarı açıkça reddetti (invalid_grant); başka hiçbir hata izin kalktı demek değildir */
    readonly izinKalkti = false) { super(kod); }
}
const ulasilamadi = () => new YoutubeHatasi('ulasilamadi', "YouTube'a ulaşılamadı, biraz sonra yeniden dene");

export const ozet = (s: string) => createHash('sha256').update(s).digest('base64url');
export const rastgele = () => randomBytes(32).toString('base64url');
export const ozetTutuyor = (deger: string, beklenen: unknown) => {
  const a = Buffer.from(ozet(deger)), b = Buffer.from(typeof beklenen === 'string' ? beklenen : '');
  return a.length === b.length && timingSafeEqual(a, b);
};

const iste = async (getir: Getir, adres: string, secenek: RequestInit): Promise<Response> => {
  try { return await getir(adres, { ...secenek, signal: AbortSignal.timeout(20_000) }); } catch { throw ulasilamadi(); }
};
const json = async (y: Response) => await y.json().catch(() => null) as Record<string, unknown> | null;

// ---------------------------------------------------------------- bağlama

export function izinAdresi(a: OauthAyari, durum: string, pkce: string): string {
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: a.istemci, redirect_uri: a.donus, response_type: 'code', scope: `${YUKLEME_IZNI} ${OKUMA_IZNI}`,
    access_type: 'offline', prompt: 'consent select_account', state: durum,
    code_challenge: ozet(pkce), code_challenge_method: 'S256'
  })}`;
}

const belirtecIste = async (getir: Getir, a: OauthAyari, alanlar: Record<string, string>) => {
  const y = await iste(getir, 'https://oauth2.googleapis.com/token', {
    method: 'POST', body: new URLSearchParams({ client_id: a.istemci, client_secret: a.gizli, ...alanlar })
  });
  const v = await json(y);
  if (y.ok && typeof v?.access_token === 'string') return v;
  if (y.status >= 500 || y.status === 429) throw ulasilamadi();
  if (v?.error === 'invalid_client' || v?.error === 'unauthorized_client' || v?.error === 'redirect_uri_mismatch') throw new YoutubeHatasi('ayar', "Google'daki uygulama ayarı ile sunucudaki tutmuyor");
  throw new YoutubeHatasi('yeniden-bagla', 'YouTube bağlantısı düştü, kanalı yeniden bağla', v?.error === 'invalid_grant');
};

/** Google'dan dönen kod → kanal ve yenileme anahtarı */
export async function koduCevir(getir: Getir, a: OauthAyari, kod: string, pkce: string): Promise<{ kanalId: string; ad: string; yenileme: string }> {
  const v = await belirtecIste(getir, a, { grant_type: 'authorization_code', code: kod, code_verifier: pkce, redirect_uri: a.donus });
  const erisim = String(v.access_token);
  try {
    const izinler = String(v.scope || '').split(' ');
    if (typeof v.refresh_token !== 'string' || !izinler.includes(YUKLEME_IZNI) || !izinler.includes(OKUMA_IZNI))
      throw new YoutubeHatasi('izin-eksik', 'İzinlerin ikisi de işaretlenmedi; yeniden bağla ve iki kutuyu da işaretle');
    const y = await iste(getir, 'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true&fields=items(id,snippet(title))', { headers: { authorization: `Bearer ${erisim}` } });
    const c = await json(y);
    if (!y.ok) throw youtubeReddi(y.status, c);
    const k = (c?.items as Array<{ id?: string; snippet?: { title?: string } }> | undefined)?.[0];
    if (!k?.id || !/^[\w-]{1,64}$/.test(k.id)) throw new YoutubeHatasi('kanal-yok', 'Bu Google hesabında YouTube kanalı yok');
    return { kanalId: k.id, ad: k.snippet?.title || k.id, yenileme: v.refresh_token };
  } catch (h) {
    // Saklanmayacak izin Google'da da açık kalmasın
    await izniKaldir(getir, erisim);
    throw h;
  }
}

export async function erisimAl(getir: Getir, a: OauthAyari, yenileme: string): Promise<{ deger: string; bitis: number }> {
  const v = await belirtecIste(getir, a, { grant_type: 'refresh_token', refresh_token: yenileme });
  return { deger: String(v.access_token), bitis: Date.now() + (Number(v.expires_in || 3600) - 120) * 1000 };
}

/** İzin hâlâ geçiyor mu; yalnız sorar, hiçbir şey saklamaz */
export async function izneBak(getir: Getir, a: OauthAyari, yenileme: string): Promise<IzinDurumu> {
  try { await erisimAl(getir, a, yenileme); return 'geciyor'; } catch (h) { return h instanceof YoutubeHatasi && h.izinKalkti ? 'kalkmis' : 'bakilamadi'; }
}

/** Google'daki izni kaldırır; anahtar zaten geçmiyorsa da true. Olmazsa false (izin Google hesabından elle kaldırılır) */
export async function izniKaldir(getir: Getir, belirtec: string): Promise<boolean> {
  try {
    const y = await iste(getir, 'https://oauth2.googleapis.com/revoke', { method: 'POST', body: new URLSearchParams({ token: belirtec }) });
    return y.ok || (y.status === 400 && (await json(y))?.error === 'invalid_token');
  } catch { return false; }
}

// ---------------------------------------------------------------- yükleme

/** YouTube'un ret nedeni → sade yazı */
export function youtubeReddi(durum: number, v: Record<string, unknown> | null): YoutubeHatasi {
  const h = v?.error as { errors?: Array<{ reason?: string }>; details?: Array<{ reason?: string }> } | undefined;
  const neden = [...(Array.isArray(h?.errors) ? h.errors : []), ...(Array.isArray(h?.details) ? h.details : [])].map(x => x?.reason || '').join(' ');
  if (durum >= 500 || durum === 429) return ulasilamadi();
  if (/uploadLimitExceeded/i.test(neden)) return new YoutubeHatasi('hak', 'Bu kanalın günlük yükleme sınırı doldu');
  if (/quota|rateLimit/i.test(neden)) return new YoutubeHatasi('hak', 'Bugünkü YouTube hakkı doldu, yarın yeniden dene');
  if (/accessNotConfigured|SERVICE_DISABLED/i.test(neden)) return new YoutubeHatasi('ayar', "Google Cloud'da YouTube Data API v3 açık değil");
  if (/youtubeSignupRequired/i.test(neden)) return new YoutubeHatasi('kanal-yok', 'Bu Google hesabında YouTube kanalı yok');
  if (/invalidPublishAt/i.test(neden)) return new YoutubeHatasi('red', 'YouTube yayın saatini kabul etmedi');
  if (/invalidTitle|invalidDescription/i.test(neden)) return new YoutubeHatasi('red', 'YouTube başlığı ya da açıklamayı kabul etmedi');
  if (durum === 401 || /insufficient/i.test(neden)) return new YoutubeHatasi('yeniden-bagla', 'YouTube bağlantısı düştü, kanalı yeniden bağla');
  return new YoutubeHatasi('red', 'YouTube gönderiyi kabul etmedi');
}

/** Yükleme adresi yalnız Google'ınsa kullanılır */
const googleAdresi = (s: string | null): string | null => {
  try { const u = new URL(s || ''); return u.protocol === 'https:' && u.hostname.endsWith('.googleapis.com') ? u.href : null; } catch { return null; }
};

/** Videonun bilgisini gönderir, dosyanın gideceği adresi alır. Bu adımda YouTube'da video oluşmaz */
export async function oturumAc(getir: Getir, erisim: string, i: YoutubeIstegi, kaynak: string): Promise<string> {
  const y = await iste(getir, 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${erisim}`, 'content-type': 'application/json; charset=UTF-8',
      'x-upload-content-length': String(i.dosya.boyut), 'x-upload-content-type': i.dosya.tur,
      // Dosyayı tarayıcı göndereceği için YouTube adresi bu kaynağa açar
      origin: kaynak
    },
    body: JSON.stringify({
      snippet: { title: i.baslik, description: i.aciklama },
      status: { privacyStatus: 'private', publishAt: i.yayinZamani, selfDeclaredMadeForKids: i.cocuklarIcin, containsSyntheticMedia: i.yapayIcerik }
    })
  });
  if (!y.ok) throw youtubeReddi(y.status, await json(y));
  const adres = googleAdresi(y.headers.get('location'));
  if (!adres) throw ulasilamadi();
  return adres;
}

export type OturumSonucu =
  | { tur: 'bitti'; videoId: string; saatTuttu: boolean }
  | { tur: 'yarim'; alinan: number }
  /** Adres eskimiş; video oluşmuş da olabilir */
  | { tur: 'bilinmiyor' }
  | { tur: 'red'; yazi: string };

/** Yüklemenin sonucunu tarayıcıya değil YouTube'a sorar. YouTube'a ulaşılamazsa hata atar */
export async function oturumaSor(getir: Getir, erisim: string | null, adres: string, boyut: number, yayinZamani: string): Promise<OturumSonucu> {
  if (!googleAdresi(adres)) return { tur: 'bilinmiyor' };
  const y = await iste(getir, adres, { method: 'PUT', redirect: 'manual', headers: { 'content-range': `bytes */${boyut}`, ...(erisim ? { authorization: `Bearer ${erisim}` } : {}) } });
  if (y.status === 308) return { tur: 'yarim', alinan: Number(/-(\d+)$/.exec(y.headers.get('range') || '')?.[1] ?? -1) + 1 };
  const v = await json(y);
  if (y.ok) {
    if (typeof v?.id !== 'string' || !/^[\w-]{1,32}$/.test(v.id)) throw ulasilamadi();
    const s = v.status as { privacyStatus?: string; publishAt?: string } | undefined;
    return { tur: 'bitti', videoId: v.id, saatTuttu: s?.privacyStatus === 'private' && new Date(s.publishAt || '').getTime() === new Date(yayinZamani).getTime() };
  }
  if (y.status === 404 || y.status === 410) return { tur: 'bilinmiyor' };
  const h = youtubeReddi(y.status, v);
  // 401 izin sorunudur; videonun akıbetini söylemez
  if (h.kod === 'ulasilamadi' || y.status === 401) throw h;
  return { tur: 'red', yazi: h.yazi };
}

/** Yarım yüklemeyi YouTube'da da kapatır; olmazsa adres kendi süresinde ölür */
export async function oturumuKapat(getir: Getir, adres: string): Promise<void> {
  if (googleAdresi(adres)) await iste(getir, adres, { method: 'DELETE' }).catch(() => undefined);
}
