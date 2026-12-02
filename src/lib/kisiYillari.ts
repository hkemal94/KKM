/**
 * Kişinin doğum ve ölüm yılı (2 Aralık, Kemal: "Yaşam" alanı kalktı; künyede ayrı "Doğum"
 * ve "Ölüm" alanı, yalnız yıl: "1940", tire yok; Ölüm boşsa görünmez).
 *
 * Eski kayıtlarda yıllar "Yaşam" alanında ("1920–1987", "1940–") durur. Göç ajansın
 * kararlarıyla yapılır (`alaniDegistir` → Doğum / Ölüm, `alaniBosalt` → Yaşam); o güne kadar
 * künye boş Doğum ve Ölüm'ü Yaşam'dan okur. Saf iş, kayda bir şey yazmaz.
 */

const bilinmiyor = (s: string) => /^\s*bilinmiyor\W*$/i.test(s);

/** Süren yıldaki tire düşer: "1940–" → "1940" */
export const yalnizYil = (s: string): string => s.trim().replace(/\s*[–—-]\s*$/, '').trim();

/** Eski "Yaşam" değerini ayırır: "1920–1987" → 1920 / 1987; "1940–" → 1940 / boş; "Bilinmiyor" → boş */
export function yasamAyir(yasam: string): { dogum: string; olum: string } {
  const y = (yasam || '').trim();
  if (!y || bilinmiyor(y)) return { dogum: '', olum: '' };
  const m = y.match(/^(.*?)\s*[–—-]\s*(.*)$/);
  const dogum = yalnizYil(m ? m[1] : y);
  const olum = m ? m[2].trim() : '';
  return { dogum: bilinmiyor(dogum) ? '' : dogum, olum: bilinmiyor(olum) ? '' : olum };
}
