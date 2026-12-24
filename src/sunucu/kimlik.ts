import { createPublicKey, verify, type JsonWebKey, type KeyObject } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

/**
 * Sahip kontrolü (24 Aralık). Tarayıcının gönderdiği Firebase kimlik belgesini (ID token) doğrular ve yalnız
 * `KKM_SAHIP_UID` ortam değişkenindeki kişiyi geçirir. Değişken yoksa kapı KAPALI kalır (503), kimse geçemez.
 * Kurallar: firebase.google.com/docs/auth/admin/verify-id-tokens (imza, aud, iss, exp, iat, auth_time, sub).
 * Yalnız sunucu; belge loga ve cevaba yazılmaz.
 */

export const GOOGLE_ANAHTARLARI = 'https://www.googleapis.com/robot/v1/metadata/jwk/securetoken@system.gserviceaccount.com';
/** Sunucu ile Google'ın saati arasındaki küçük fark */
const SAAT_PAYI_SN = 60;

export type AnahtarBulucu = (kid: string) => Promise<KeyObject | null>;

/** Google'ın açık anahtarları; Google'ın verdiği süre kadar bellekte durur, tanınmayan `kid` en çok dakikada bir yeniden okutur */
export function googleAnahtarlari(getir: typeof fetch = fetch, simdi: () => number = Date.now): AnahtarBulucu {
  let anahtarlar = new Map<string, KeyObject>();
  let bitis = 0, sonOkuma = -Infinity;
  let suren: Promise<void> | null = null;
  const oku = async () => {
    const y = await getir(GOOGLE_ANAHTARLARI, { signal: AbortSignal.timeout(10_000) });
    if (!y.ok) throw new Error('anahtar okunamadı');
    const { keys } = await y.json() as { keys: Array<JsonWebKey & { kid: string }> };
    anahtarlar = new Map(keys.map(k => [k.kid, createPublicKey({ key: k, format: 'jwk' })]));
    const omur = Number(/max-age=(\d+)/.exec(y.headers.get('cache-control') || '')?.[1] || 300);
    sonOkuma = simdi();
    bitis = sonOkuma + omur * 1000;
  };
  return async kid => {
    if (simdi() >= bitis || (!anahtarlar.has(kid) && simdi() - sonOkuma > 60_000)) {
      suren ??= oku().finally(() => { suren = null; });
      await suren;
    }
    return anahtarlar.get(kid) || null;
  };
}

const coz = (p: string) => JSON.parse(Buffer.from(p, 'base64url').toString('utf8')) as Record<string, unknown>;

/** Belge geçerliyse kişinin kimliği (uid), değilse null. Google'ın anahtarlarına ulaşılamazsa hata atar */
export async function belgeyiDogrula(belge: string, a: { proje: string; anahtar: AnahtarBulucu; simdi?: number }): Promise<string | null> {
  const p = belge.split('.');
  if (belge.length > 8192 || p.length !== 3 || p.some(x => !/^[\w-]+$/.test(x))) return null;
  let bas: Record<string, unknown>, govde: Record<string, unknown>;
  try { bas = coz(p[0]); govde = coz(p[1]); } catch { return null; }
  if (bas?.alg !== 'RS256' || typeof bas.kid !== 'string' || !govde || typeof govde !== 'object') return null;
  const anahtar = await a.anahtar(bas.kid);
  if (!anahtar || !verify('RSA-SHA256', Buffer.from(`${p[0]}.${p[1]}`), anahtar, Buffer.from(p[2], 'base64url'))) return null;
  const sn = (a.simdi ?? Date.now()) / 1000;
  const { aud, iss, exp, iat, auth_time, sub } = govde;
  if (aud !== a.proje || iss !== `https://securetoken.google.com/${a.proje}`) return null;
  if (typeof exp !== 'number' || exp <= sn) return null;
  if (typeof iat !== 'number' || iat > sn + SAAT_PAYI_SN) return null;
  if (typeof auth_time !== 'number' || auth_time > sn + SAAT_PAYI_SN) return null;
  return typeof sub === 'string' && sub && sub.length <= 128 ? sub : null;
}

/** Express kapısı. Geçen isteğin sahibi `res.locals.uid`de */
export function sahipKapisi(a: { proje: string; anahtar: AnahtarBulucu; sahip: () => string | undefined }) {
  return async (req: Request, res: Response, sonraki: NextFunction) => {
    res.set('Cache-Control', 'no-store');
    const sahip = a.sahip()?.trim();
    if (!sahip) return void res.status(503).json({ kod: 'sahip-ayari-yok', hata: 'Sahip ayarı girilmedi' });
    const belge = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
    if (!belge) return void res.status(401).json({ kod: 'giris-yok', hata: 'Google ile giriş gerekli' });
    let uid: string | null;
    try { uid = await belgeyiDogrula(belge, a); } catch {
      console.warn('Kimlik denetlenemedi: Google anahtarları okunamadı');
      return void res.status(503).json({ kod: 'kimlik-okunamadi', hata: 'Giriş şu an denetlenemiyor' });
    }
    if (!uid) return void res.status(401).json({ kod: 'giris-gecersiz', hata: 'Giriş geçersiz ya da süresi doldu' });
    if (uid !== sahip) return void res.status(403).json({ kod: 'sahip-degil', hata: 'Bu hesap KKM sahibi değil' });
    res.locals.uid = uid;
    sonraki();
  };
}
