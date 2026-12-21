import type { Profil } from './icerikProfilleri';
import { adAnahtari } from './markaKiti';
import { ANA_MARKA_KIMLIKLERI } from './markaYapisi';

/**
 * Markalar → bir marka → Kanallar'da gösterilecek İçerik profili (21 Aralık, Kemal).
 * Önce kimlik: profilin `marka` alanı markanın kimliği; Kems Company'nin iki
 * kimliği (kems_company, marka_kems) birbirine sayılır. Kimlikle eşleşen yoksa
 * ad: markanın adı ile profilin adı, Türkçe harf, boşluk ve büyük-küçük farkı
 * yok sayılarak (ajans KKM'deki marka kimliğini bilmiyor; ör. "Düzada Games").
 * Saf iş; hiçbir şey yazmaz.
 */
export function markaninProfili(profiller: Profil[], markaId: string, markaAdi?: string): Profil | null {
  const ana = ANA_MARKA_KIMLIKLERI.includes(markaId);
  const kimlikle = profiller.find(p => p.marka && (p.marka === markaId || (ana && ANA_MARKA_KIMLIKLERI.includes(p.marka))));
  if (kimlikle) return kimlikle;
  const aranan = markaAdi ? adAnahtari(markaAdi) : '';
  if (!aranan) return null;
  return profiller.find(p => typeof p.ad === 'string' && adAnahtari(p.ad) === aranan) || null;
}
