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

/** İş dosyasındaki kalan hak (`limit.haklar`); ekrandaki satırları `haklar.ts` kurar */
export interface AracHakki {
  arac: string;
  kalan: string | null;
  /** YYYY-AA-GG, ISO an ya da kısa yazı ("her ay") */
  yenilenme: string | null;
  /** Hakka bakılan an, ISO */
  guncellendi: string | null;
  kaynak: string | null;
}

const yazi = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : null);
const TARIH = /^\d{4}-\d{2}-\d{2}(T.*)?$/;
export const tarihMi = (v: string | null): v is string => !!v && TARIH.test(v) && !Number.isNaN(Date.parse(v));

/** `limit.haklar`; bozuk satır atlanır, bozuk alan boş kalır */
export function haklariCoz(ham: unknown): AracHakki[] {
  return (Array.isArray(ham) ? ham : []).flatMap((a): AracHakki[] => {
    const arac = yazi(a?.arac), an = yazi(a?.guncellendi);
    return arac ? [{ arac, kalan: yazi(a.kalan), yenilenme: yazi(a.yenilenme), guncellendi: tarihMi(an) ? an : null, kaynak: yazi(a.kaynak) }] : [];
  });
}
