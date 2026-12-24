import { auth } from './firebase';

/**
 * KKM'nin kendi sunucusuna, sahibin kimlik belgesiyle istek (24 Aralık). Belge yalnız aynı adresteki `/api/…`ye gider;
 * sunucu `src/sunucu/kimlik.ts`te doğrular. Hata sade yazısı ve koduyla atılır.
 */
export class SunucuHatasi extends Error {
  constructor(readonly kod: string, yazi: string, readonly govde: Record<string, unknown> = {}) { super(yazi); }
}
/** Kurulum bitmeden sunucunun verdiği kod */
export const SAHIP_AYARI_YOK = 'sahip-ayari-yok';
/** Sahip kapısının kodları (`src/sunucu/kimlik.ts`); yazıları ekrana olduğu gibi çıkar */
const KAPI_KODLARI = [SAHIP_AYARI_YOK, 'giris-yok', 'giris-gecersiz', 'sahip-degil', 'kimlik-okunamadi'];
/** İstek kapıda kaldıysa sebebin sade yazısı; başka hatada undefined */
export const kapiYazisi = (h: unknown): string | undefined =>
  h instanceof SunucuHatasi && KAPI_KODLARI.includes(h.kod) ? h.message : undefined;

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
