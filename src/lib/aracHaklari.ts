/**
 * Araç hakları ve limit uyarısı satırları (2 Aralık, Kemal: araç hakları
 * bitince gece özetinde de yazılsın).
 *
 *   - Gece turunun özeti (`kkm/gece-turu.json`) her turda isteğe bağlı
 *     `aracHaklari` taşır: tek satır yazı, satırlar " · " ile birleşik.
 *   - İş dosyasındaki limit uyarısı (`kkm/isler.json` → `limit.uyari`)
 *     birden çok satır olabilir: satırlar "\n" ile ayrılır.
 *
 * İkisi de ekranda alt alta gösterilir. Saf işlevler; kayda bir şey yazılmaz.
 */

const temizle = (parcalar: string[]) => parcalar.map(s => s.trim()).filter(Boolean);

/** Gece özetindeki "Araç hakları" yazısını satırlara böler; alan yoksa boş liste */
export function aracHakkiSatirlari(yazi: unknown): string[] {
  return typeof yazi === 'string' ? temizle(yazi.split(' · ')) : [];
}

/** Limit uyarısını satırlara böler; boş satırlar atlanır */
export function uyariSatirlari(yazi: unknown): string[] {
  return typeof yazi === 'string' ? temizle(yazi.split(/\r?\n/)) : [];
}

/** Bir aracın kalan hakkı; ekrandaki satırları `haklar.ts` kurar */
export interface AracHakki {
  id: string; ad: string;
  kalan: string | null;
  /** YYYY-AA-GG, ISO an ya da kısa yazı ("beş saatte bir") */
  yenilenme: string | null;
  /** Hakka bakılan an, ISO */
  okundu: string | null;
  kaynak: string | null;
  bitti?: boolean;
}

export const yazi = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : null);
const TARIH = /^\d{4}-\d{2}-\d{2}(T.*)?$/;
export const tarihMi = (v: string | null): v is string => !!v && TARIH.test(v) && !Number.isNaN(Date.parse(v));
const an = (v: unknown) => { const y = yazi(v); return tarihMi(y) ? y : null; };

/** Kol'un formdan yazdığı dosya (`kkm/haklar.json`); bozuk satır atlanır, bozuk alan boş kalır */
export function haklariCoz(ham: unknown): AracHakki[] {
  const l = (ham as { araclar?: unknown } | null)?.araclar;
  return (Array.isArray(l) ? l : []).flatMap((a): AracHakki[] => {
    const id = yazi(a?.id);
    return id ? [{ id, ad: yazi(a.ad) || id, kalan: yazi(a.kalan), yenilenme: yazi(a.yenilenme), okundu: an(a.okundu), kaynak: yazi(a.kaynak), ...(a.bitti === true ? { bitti: true } : {}) }] : [];
  });
}

/** Ajansın kendiliğinden okuduğu haklar (`kkm/isler.json` → `limit.haklar`: `{ arac, kalan, yenilenme, guncellendi, kaynak }`); eski dosyada yok */
export function otomatikHaklariCoz(ham: unknown): AracHakki[] {
  return (Array.isArray(ham) ? ham : []).flatMap((a): AracHakki[] => {
    const ad = yazi(a?.arac);
    return ad ? [{ id: ad.toLowerCase(), ad, kalan: yazi(a.kalan), yenilenme: yazi(a.yenilenme), okundu: an(a.guncellendi), kaynak: yazi(a.kaynak) }] : [];
  });
}
