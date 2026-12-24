import type { Item } from '../types';
import { depoAdi } from './depoBelgesi';

/**
 * Ana sayfa → Projeler'deki oyunlar (8 Aralık, Kemal: "Cards Club ve DK Lite yok;
 * odak bu ikisi, en üstte"). Saf iş; kayda ve depoya hiçbir şey yazılmaz.
 *
 * - Sıra yayına yakınlığa göre (24 Aralık, Kemal): `YAYIN_SIRASI`, tek yer burası. Yayın listelerinden hesaplanmaz:
 *   beş depodan ayrı ayrı okunurdu, satırlar geç gelir ve yer değiştirirdi. Listede olmayan oyun en sona girer.
 * - `ODAK`taki oyun kartında deposu yazılmamış olsa da görünür (bilinen deposuyla).
 * - Aynı depo iki kez görünmez. Eskiden yalnız ilk üç oyun görünüyordu; sınır kalktı.
 */
export interface ProjeOyunu { ad: string; depo: string }

export const ODAK: ProjeOyunu[] = [
  { ad: 'DK Lite', depo: 'hkemal94/DK-Lite' },
  { ad: 'Düzada Cards Club', depo: 'hkemal94/kart-oyunu' },
];
/** Yayına en yakın olan önce; depoların kısa adı, küçük harf */
export const YAYIN_SIRASI = ['dk-lite', 'kart-oyunu', 'minigolf', 'dondurmacikizlar', 'theimperialkemskoy'];

const kisa = (depo: string) => (depoAdi(depo) || depo).toLowerCase();
const sirasi = (depo: string) => {
  // Dondurmacı Kızlar deposunun eski yazımı da tutar (`depoBelgesi`)
  const i = YAYIN_SIRASI.indexOf((kisa(depo).split('/')[1] || '').replace('dondumacikizlar', 'dondurmacikizlar'));
  return i < 0 ? YAYIN_SIRASI.length : i;
};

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
  return sonuc.map((o, i) => ({ o, i, s: sirasi(o.depo) })).sort((a, b) => a.s - b.s || a.i - b.i).map(x => x.o);
}
