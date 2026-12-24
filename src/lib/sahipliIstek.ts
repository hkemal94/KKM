import { auth } from './firebase';

/**
 * KKM'nin kendi sunucusuna, sahibin kimlik belgesiyle istek (24 Aralık). Belge yalnız aynı adresteki `/api/…`ye gider;
 * sunucu `src/sunucu/kimlik.ts`te doğrular. Hata sade yazısı ve koduyla atılır.
 */
export class SunucuHatasi extends Error {
  constructor(readonly kod: string, yazi: string, readonly govde: Record<string, unknown> = {}) { super(yazi); }
}
/** Bağlı değilken ve kurulum bitmeden ekranda yazan */
export const SAHIP_AYARI_YOK = 'sahip-ayari-yok';
export const SAHIP_AYARI_YAZISI = 'Sahip ayarı girilmedi';

export async function sahipliIstek<T>(yol: `/api/${string}`, govde?: unknown): Promise<T> {
  await auth.authStateReady();
  const belge = await auth.currentUser?.getIdToken();
  let y: Response;
  try {
    y = await fetch(yol, {
      method: govde === undefined ? 'GET' : 'POST',
      headers: { ...(belge ? { authorization: `Bearer ${belge}` } : {}), ...(govde === undefined ? {} : { 'content-type': 'application/json' }) },
      ...(govde === undefined ? {} : { body: JSON.stringify(govde) })
    });
  } catch { throw new SunucuHatasi('ag', 'Sunucuya ulaşılamadı'); }
  const v = await y.json().catch(() => null) as Record<string, unknown> | null;
  if (y.ok && v) return v as T;
  throw new SunucuHatasi(String(v?.kod || y.status), typeof v?.hata === 'string' ? v.hata : 'Sunucu cevap vermedi', v || {});
}
