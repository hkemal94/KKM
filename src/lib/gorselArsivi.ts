import { github } from './oyunAyarlari';
import { AJANS_DEPOSU } from './ajansDeposu';
import type { GeceTuruDosyasi } from './geceTuru';

/**
 * Görsel arşivi (5 Aralık, Kemal): gece turunun ve Mesai Modu'nun görselleri
 * tarihe göre tek ekranda. Yalnız okuma: KKM kayıtlarına da ajansın deposuna da
 * hiçbir şey yazılmaz.
 *
 * İki kaynak, ikisi de ajansın gizli deposunda (bu tarayıcıdaki GitHub anahtarıyla):
 *   - Gece turu: `kkm/gece-turu.json` (`lib/geceTuru.ts`); görseller `gorselDali` dalında,
 *     küçük önizleme `onizleme` alanında (`araclar/onizleme.py`).
 *   - Mesai Modu: her mesai günü kendi dalında (`mesai-GG-AA-YYYY`); görseller
 *     `mesai/<ajan>/<dosya>`. Dizini yok: dalın dosya listesinden okunur. Aynı dalda
 *     `onizleme/<yol, .jpg>` varsa (onizleme.py'nin sözleşmesi) küçük yerde o iner.
 */

export type ArsivKaynagi = 'gece' | 'mesai';

export interface ArsivGorseli {
  /** Listede tekil anahtar (dal + yol) */
  id: string;
  /** YYYY-AA-GG */
  tarih: string;
  kaynak: ArsivKaynagi;
  /** Ajan dosyasının adı (ör. `illustrator`); bilinmiyorsa boş */
  ajan: string;
  /** Kısa not: gece turunda başlık, mesaide dosya adından */
  not: string;
  dal: string;
  yol: string;
  onizleme?: string;
}

const GORSEL_UZANTISI = /\.(png|jpe?g|webp|gif)$/i;

/** Gece turunun görselleri, arşiv biçiminde */
export function geceGorselleri(veri: GeceTuruDosyasi | null): ArsivGorseli[] {
  if (!veri) return [];
  return veri.turlar.flatMap(t => t.gorseller
    .filter(g => g && typeof g.yol === 'string' && g.yol.trim())
    .map(g => ({
      id: `${veri.gorselDali}:${g.yol}`,
      tarih: t.tarih,
      kaynak: 'gece' as const,
      ajan: g.ajan || '',
      not: (g.baslik || '').trim(),
      dal: veri.gorselDali,
      yol: g.yol,
      ...(g.onizleme ? { onizleme: g.onizleme } : {})
    })));
}

/** "mesai-05-12-2026" → "2026-12-05"; mesai dalı değilse null */
export function mesaiDaliTarihi(dal: string): string | null {
  const m = /^mesai-(\d{2})-(\d{2})-(\d{4})$/.exec(dal);
  if (!m) return null;
  const [, g, a, y] = m;
  if (Number(a) < 1 || Number(a) > 12 || Number(g) < 1 || Number(g) > 31) return null;
  return `${y}-${a}-${g}`;
}

/** Dosya adından okunur kısa not: "gonderi-h49-1.png" → "gonderi h49 1" */
export const dosyaNotu = (yol: string) => (yol.split('/').pop() || '').replace(GORSEL_UZANTISI, '').replace(/[-_]+/g, ' ').trim();

/** onizleme.py'nin yol sözleşmesi: `onizleme/<yol, uzantı .jpg>` */
export const onizlemeYolu = (yol: string) => `onizleme/${yol.replace(GORSEL_UZANTISI, '.jpg')}`;

/** Bir mesai dalının dosya listesinden görseller (yalnız `mesai/<ajan>/<dosya>`) */
export function mesaiGorselleri(dal: string, dosyalar: string[]): ArsivGorseli[] {
  const tarih = mesaiDaliTarihi(dal);
  if (!tarih) return [];
  const kume = new Set(dosyalar);
  return dosyalar
    .filter(y => /^mesai\/[^/]+\/[^/]+$/.test(y) && GORSEL_UZANTISI.test(y))
    .sort((a, b) => a.localeCompare(b, 'tr'))
    .map(yol => {
      const oniz = onizlemeYolu(yol);
      return {
        id: `${dal}:${yol}`, tarih, kaynak: 'mesai' as const, ajan: yol.split('/')[1], not: dosyaNotu(yol), dal, yol,
        ...(kume.has(oniz) ? { onizleme: oniz } : {})
      };
    });
}

export interface ArsivGunu { tarih: string; gorseller: ArsivGorseli[] }

/** Günlere ayırır, en yeni gün üstte; gün içinde önce gece turu, sonra mesai */
export function gunlereAyir(liste: ArsivGorseli[]): ArsivGunu[] {
  const gunler = new Map<string, ArsivGorseli[]>();
  for (const g of liste) {
    const l = gunler.get(g.tarih);
    if (l) l.push(g); else gunler.set(g.tarih, [g]);
  }
  return [...gunler.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([tarih, gorseller]) => ({ tarih, gorseller: [...gorseller].sort((a, b) => (a.kaynak === b.kaynak ? 0 : a.kaynak === 'gece' ? -1 : 1)) }));
}

/** Mesai dallarındaki bütün görseller (dal başına bir dosya listesi isteği) */
export async function mesaiGorselleriniOku(anahtar: string): Promise<ArsivGorseli[]> {
  const dallar = await github<Array<{ ref: string }>>(anahtar, `/repos/${AJANS_DEPOSU}/git/matching-refs/heads/mesai-`);
  const adlar = dallar.map(d => d.ref.replace(/^refs\/heads\//, '')).filter(d => mesaiDaliTarihi(d));
  const sonuclar = await Promise.all(adlar.map(async dal => {
    try {
      const agac = await github<{ tree: Array<{ path: string; type: string }> }>(anahtar, `/repos/${AJANS_DEPOSU}/git/trees/${encodeURIComponent(dal)}?recursive=1`);
      return mesaiGorselleri(dal, agac.tree.filter(t => t.type === 'blob').map(t => t.path));
    } catch {
      return []; // bir dal okunamazsa öbürleri yine görünür
    }
  }));
  return sonuclar.flat();
}
