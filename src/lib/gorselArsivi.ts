import { github } from './oyunAyarlari';
import { AJANS_DEPOSU } from './ajansDeposu';
import { AJAN_ADLARI, type GeceTuruDosyasi } from './geceTuru';
import { disAracAdi } from './isler';

/**
 * Görsel arşivi (5 Aralık, Kemal): gece turunun ve Mesai Modu'nun görselleri
 * tarihe göre tek ekranda. Yalnız okuma: KKM kayıtlarına da ajansın deposuna da
 * hiçbir şey yazılmaz.
 *
 * İki kaynak, ikisi de ajansın gizli deposunda (bu tarayıcıdaki GitHub anahtarıyla):
 *   - Gece turu: `kkm/gece-turu.json` (`lib/geceTuru.ts`); görseller `gorselDali` dalında,
 *     küçük önizleme `onizleme` alanında (`araclar/onizleme.py`).
 *   - Mesai Modu: her mesai günü kendi dalında (`mesai-GG-AA-YYYY`); görseller
 *     `mesai/<ajan>/<dosya>` ya da `mesai/<GG-AA>/<dosya>` (dal günlerce sürerse; gün klasörden gelir, ajan
 *     bilinmez). Dizini yok: dalın dosya listesinden okunur. Aynı dalda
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
  /** Oyunun kendi görüntüsü; "Yapay zekâ taslağı" değildir (`ekranGoruntusuMu`) */
  ekran?: true;
}

const GORSEL_UZANTISI = /\.(png|jpe?g|webp|gif)$/i;

/**
 * Ekran görüntüsü ya da oyun kaydı karesi mi (24 Aralık). Çizim ile görüntüyü dosyanın kendisi ayırmaz; yalnız yolun ve
 * başlığın açıkça söylediği sayılır, emin olunmayan taslak kalır:
 *   - "ekran görüntüsü", "ekran kaydı", "oyun kaydı" ya da "screenshot" yazıyor,
 *   - telefon ekranının ölçüsü yazıyor ("390x844"),
 *   - paketin sürümü yazıyor ("1.0.3"),
 *   - Oyun Geliştiricisi'nin mesai klasöründe (yalnız oyunu çalıştırıp görüntü alır).
 * Adında taslak, çizim, konsept, logo, ikon, simge, kapak ya da afiş geçen hiçbir zaman sayılmaz.
 */
export function ekranGoruntusuMu(yol: string, baslik = '', ajan = ''): boolean {
  const ad = `${yol.split('/').pop() || ''} ${baslik}`.toLocaleLowerCase('tr').replace(/[-_\s]+/g, ' ');
  if (/taslak|taslağ|taslag|çizim|cizim|konsept|logo|ikon|simge|kapa[kğg]|afiş|afis/.test(ad)) return false;
  return /ekran (görüntü|goruntu|kayd|kayıt|kayit)|oyun (kayd|kayıt|kayit)|screenshot/.test(ad)
    || /(^|\D)[34]\d\dx\d{3}(\D|$)/.test(ad) || /(^|[^\d.])\d+\.\d+\.\d+(\D|$)/.test(ad) || ajan === 'oyun-gelistiricisi';
}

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
      ...(g.onizleme ? { onizleme: g.onizleme } : {}),
      ...(ekranGoruntusuMu(g.yol, g.baslik, g.ajan) ? { ekran: true as const } : {})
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

/** Mesai klasörü günse ("24-12") o gün, yoksa null. Yılı dalın gününe en yakın olan: yılbaşını aşan dalda da doğru */
export function klasorTarihi(klasor: string, dalTarihi: string): string | null {
  const m = /^(\d{2})-(\d{2})$/.exec(klasor);
  if (!m) return null;
  const [, g, a] = m, yil = Number(dalTarihi.slice(0, 4));
  const adaylar = [yil - 1, yil, yil + 1].map(y => `${y}-${a}-${g}`).filter(t => { const d = new Date(`${t}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(t); });
  const uzak = (t: string) => Math.abs(Date.parse(t) - Date.parse(dalTarihi));
  return adaylar.sort((x, y) => uzak(x) - uzak(y))[0] ?? null;
}

/** Dosya adından okunur kısa not: "gonderi-h49-1.png" → "gonderi h49 1" */
export const dosyaNotu = (yol: string) => (yol.split('/').pop() || '').replace(GORSEL_UZANTISI, '').replace(/[-_]+/g, ' ').trim();

/** onizleme.py'nin yol sözleşmesi: `onizleme/<yol, uzantı .jpg>` */
export const onizlemeYolu = (yol: string) => `onizleme/${yol.replace(GORSEL_UZANTISI, '.jpg')}`;

/** Bir mesai dalının dosya listesinden görseller (yalnız `mesai/<klasör>/<dosya>`); kadroda olmayan klasör adı ajan sayılmaz */
export function mesaiGorselleri(dal: string, dosyalar: string[]): ArsivGorseli[] {
  const tarih = mesaiDaliTarihi(dal);
  if (!tarih) return [];
  const kume = new Set(dosyalar);
  return dosyalar
    .filter(y => /^mesai\/[^/]+\/[^/]+$/.test(y) && GORSEL_UZANTISI.test(y))
    .sort((a, b) => a.localeCompare(b, 'tr'))
    .map(yol => {
      const oniz = onizlemeYolu(yol);
      const klasor = yol.split('/')[1];
      const ajan = AJAN_ADLARI[klasor] || disAracAdi(klasor) ? klasor : '';
      return {
        id: `${dal}:${yol}`, tarih: klasorTarihi(klasor, tarih) || tarih, kaynak: 'mesai' as const, ajan, not: dosyaNotu(yol), dal, yol,
        ...(kume.has(oniz) ? { onizleme: oniz } : {}),
        ...(ekranGoruntusuMu(yol, '', ajan) ? { ekran: true as const } : {})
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
