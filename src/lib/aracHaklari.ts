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
