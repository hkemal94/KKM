import type { Item } from '../types';

/**
 * Drop kartının aşama çubuğu (2 Aralık, Kemal; KKM gezisi 22. not).
 *
 * Kartta dört adım görünür: Fikir → Teknik çizim → Fotoğraf → Numune.
 * Kayıtta ayrı bir alan yok; aşama kayıttaki hayat çizgisinden okunur
 * (Konsept → Tasarım → Üretim → Satışta), sırayla birebir:
 *
 *   Konsept  → Fikir
 *   Tasarım  → Teknik çizim
 *   Üretim   → Fotoğraf
 *   Satışta  → Numune
 *
 * Eski kayıtlarda kalan 'Fikir' → Fikir, 'Örnek/numune' → Numune.
 * Tanınmayan ya da boş durum Fikir sayılır. Bu dosya kayda hiçbir şey yazmaz.
 */

export const DROP_ADIMLARI = ['Fikir', 'Teknik çizim', 'Fotoğraf', 'Numune'] as const;
export type DropAdimi = typeof DROP_ADIMLARI[number];

const DURUMDAN_ADIM: Record<string, number> = {
  Konsept: 0, Fikir: 0,
  Tasarım: 1,
  Üretim: 2,
  Satışta: 3, 'Örnek/numune': 3
};

/** Kayıttaki durumdan adımın sırası (0–3) */
export function adimSirasi(durum: string | undefined): number {
  return DURUMDAN_ADIM[(durum || '').trim()] ?? 0;
}

export function adimAdi(durum: string | undefined): DropAdimi {
  return DROP_ADIMLARI[adimSirasi(durum)];
}

export interface DropOzeti {
  /** Drop'un kendi durumundan adım (0–3) */
  adim: number;
  urunSayisi: number;
  /** Her adımda kaç ürün var (sıra DROP_ADIMLARI ile aynı) */
  adimdakiUrun: number[];
  /** Canva tahtası / dosya bağlantısı; kayıtta yoksa boş */
  canva: string;
}

/** Kayıttaki Canva bağlantısı (ürünlerdeki alanla aynı: metadata.canvaTasarim) */
export const CANVA_ALANI = 'canvaTasarim';

export function canvaBaglantisi(i: Item): string {
  const v = (i.metadata as Record<string, unknown> | undefined)?.[CANVA_ALANI];
  return typeof v === 'string' ? v.trim() : '';
}

/** Drop kartının özeti; `urunler` o drop'a bağlı, arşivde olmayan ürünler */
export function dropOzeti(drop: Item, urunler: Item[]): DropOzeti {
  const adimdakiUrun = DROP_ADIMLARI.map(() => 0);
  for (const u of urunler) adimdakiUrun[adimSirasi(u.status)]++;
  return { adim: adimSirasi(drop.status), urunSayisi: urunler.length, adimdakiUrun, canva: canvaBaglantisi(drop) };
}
