/**
 * Onay bekleyenler'in okuma uyarısı (3 Aralık, Kemal: liste "Onayını bekleyen bir şey yok" diyordu,
 * oysa ajansın dosyalarında iş vardı). Ajanların işleri ve ajansın kararları ayrı okunur; ikisi de
 * aynı nedenle (ör. GitHub okuma sınırı) düşerse ileti bir kez yazılır. Saf iş.
 */
export function okumaHatasiYazisi(ajanHata?: string, kararHata?: string): string | null {
  if (!ajanHata && !kararHata) return null;
  if (!ajanHata || !kararHata || ajanHata === kararHata) return (ajanHata || kararHata)!;
  return `ajanların işleri: ${ajanHata}; ajansın kararları: ${kararHata}`;
}
