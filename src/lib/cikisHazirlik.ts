import { belgeyiOku } from './depoBelgesi';

/**
 * Çıkışa hazırlık (8 Aralık, Kemal; Ajan Kolu iletti): oyunun mağazaya çıkmadan
 * önce tamamlanacak maddeleri (menüler, sesler, titreşim, erişilebilirlik,
 * kayıt, dil, hukuki sayfalar, mağaza). Oyun ajanı her oyunun deposunda
 * `docs/cikis-hazirlik.json`'u yazar; KKM yalnız okur, hiçbir yere yazmaz.
 *
 * Biçim: { oyun, denetim, gruplar: [{ id, ad, maddeler: [{ id, ad, durum: var|yarim|yok, not }] }], veriler: [yazı] }
 */

export const CIKIS_YOLU = 'docs/cikis-hazirlik.json';

export type CikisDurumu = 'var' | 'yarim' | 'yok';
export interface CikisMaddesi { id: string; ad: string; durum: CikisDurumu; not: string }
export interface CikisGrubu { id: string; ad: string; maddeler: CikisMaddesi[] }
export interface CikisDenetimi { oyun: string; denetim: string; gruplar: CikisGrubu[]; veriler: string[] }
export interface CikisSayimi { var: number; yarim: number; yok: number; toplam: number }

const yazi = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const durumu = (v: unknown): CikisDurumu => (v === 'var' || v === 'yarim' ? v : 'yok');

/** Ham JSON'u denetime çevirir; tanınmazsa null. Bilinmeyen durum "yok" sayılır. */
export function cikisiCoz(ham: unknown): CikisDenetimi | null {
  if (!ham || typeof ham !== 'object') return null;
  const h = ham as Record<string, unknown>;
  if (!Array.isArray(h.gruplar)) return null;
  const gruplar: CikisGrubu[] = [];
  h.gruplar.forEach((g, i) => {
    if (!g || typeof g !== 'object') return;
    const gg = g as Record<string, unknown>;
    const maddeler: CikisMaddesi[] = [];
    (Array.isArray(gg.maddeler) ? gg.maddeler : []).forEach((m, j) => {
      if (!m || typeof m !== 'object') return;
      const mm = m as Record<string, unknown>;
      const ad = yazi(mm.ad);
      if (!ad) return;
      maddeler.push({ id: yazi(mm.id) || `m${j}`, ad, durum: durumu(mm.durum), not: yazi(mm.not) });
    });
    if (!maddeler.length) return;
    gruplar.push({ id: yazi(gg.id) || `g${i}`, ad: yazi(gg.ad) || 'Adsız grup', maddeler });
  });
  const veriler = (Array.isArray(h.veriler) ? h.veriler : []).map(yazi).filter(Boolean);
  return { oyun: yazi(h.oyun), denetim: yazi(h.denetim), gruplar, veriler };
}

/** Var / yarım / yok sayıları (bir grup ya da bütün denetim) */
export function cikisSayimi(gruplar: CikisGrubu[]): CikisSayimi {
  const s: CikisSayimi = { var: 0, yarim: 0, yok: 0, toplam: 0 };
  for (const g of gruplar) for (const m of g.maddeler) { s[m.durum]++; s.toplam++; }
  return s;
}

/** Depodan okur; dosya yoksa ya da tanınmazsa null (ekran çökmez) */
export async function cikisiOku(depo: string): Promise<CikisDenetimi | null> {
  try {
    const { metin } = await belgeyiOku(depo, [CIKIS_YOLU]);
    return cikisiCoz(JSON.parse(metin));
  } catch {
    return null;
  }
}

/** Aynı oturumda oyunlar listesi ve oyun sayfası aynı dosyayı bir kez okur */
const onbellek = new Map<string, Promise<CikisDenetimi | null>>();
export function cikisiOkuOnbellekli(depo: string, yenile = false): Promise<CikisDenetimi | null> {
  if (yenile || !onbellek.has(depo)) onbellek.set(depo, cikisiOku(depo));
  return onbellek.get(depo)!;
}
