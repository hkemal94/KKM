import type { Item } from '../types';
import { depoAdi } from './depoBelgesi';

/**
 * Ana sayfa → Projeler'deki oyunlar (8 Aralık, Kemal: "Cards Club ve DK Lite yok;
 * odak bu ikisi, en üstte"). Saf iş; kayda ve depoya hiçbir şey yazılmaz.
 *
 * - Önce odaktaki oyunlar (`ODAK`): kaydı ve deposu varsa kayıttaki depo, yoksa
 *   bilinen deposu (açık depo; durum özeti oradan okunur). Kartında deposu henüz
 *   yazılmamış oyun da böylece görünür.
 * - Sonra künyesinde deposu yazılı öbür oyunlar, listedeki sırayla.
 * - Aynı depo iki kez görünmez. Eskiden yalnız ilk üç oyun görünüyordu; sınır kalktı.
 */
export interface ProjeOyunu { ad: string; depo: string }

export const ODAK: ProjeOyunu[] = [
  { ad: 'Düzada Cards Club', depo: 'hkemal94/kart-oyunu' },
  { ad: 'DK Lite', depo: 'hkemal94/DK-Lite' },
];

const kisa = (depo: string) => (depoAdi(depo) || depo).toLowerCase();

export function projeOyunlari(items: Item[]): ProjeOyunu[] {
  const kayitli = items
    .filter(i => i.type === 'oyun_tanitim' && !i.archived)
    .map(i => {
      const m = (i.metadata || {}) as { depo?: string; ad?: string };
      return { ad: String(m.ad || '').trim() || i.title, depo: String(m.depo || '').trim() };
    })
    .filter(o => o.depo);
  const sonuc: ProjeOyunu[] = [];
  const gorulen = new Set<string>();
  const ekle = (o: ProjeOyunu) => { const k = kisa(o.depo); if (!gorulen.has(k)) { gorulen.add(k); sonuc.push(o); } };
  for (const o of ODAK) ekle(kayitli.find(k => kisa(k.depo) === kisa(o.depo)) || o);
  kayitli.forEach(ekle);
  return sonuc;
}
