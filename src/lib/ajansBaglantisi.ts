import type { AjansIsi } from './isler';

/**
 * Ajans bağlantısı sayfasının "Senden beklenen" bloğu (2 Aralık, Kemal; KKM
 * gezisi 8. not: "senden beklenen en üstte", boş künye soruları maddeye göre
 * gruplu). Saf işler; ağ yok, kayda hiçbir şey yazılmaz.
 */

/** Boş künye alanının sorusu (öneri tepsisindeki "günün soruları" ile aynı liste) */
export interface KunyeSatiri { maddeId: string; baslik: string; tur: string; etiket: string; soru: string }

export interface KunyeGrubu { maddeId: string; baslik: string; tur: string; alanlar: Array<{ etiket: string; soru: string }> }

/**
 * Soruları maddeye göre toplar: en çok boş alanı olan madde üstte, eşitse
 * başlık sırası. Aynı maddede aynı alan iki kez gelmez.
 */
export function kunyeGruplari(satirlar: KunyeSatiri[]): KunyeGrubu[] {
  const gruplar = new Map<string, KunyeGrubu>();
  for (const s of satirlar) {
    let g = gruplar.get(s.maddeId);
    if (!g) { g = { maddeId: s.maddeId, baslik: s.baslik, tur: s.tur, alanlar: [] }; gruplar.set(s.maddeId, g); }
    if (!g.alanlar.some(a => a.etiket === s.etiket)) g.alanlar.push({ etiket: s.etiket, soru: s.soru });
  }
  return [...gruplar.values()].sort((a, b) => b.alanlar.length - a.alanlar.length || a.baslik.localeCompare(b.baslik, 'tr'));
}

/** Kemal'in "sonra / beklesin" dediği iş (7 Aralık, Kemal: Senden beklenenler şişmesin): konusu `bekletilen` */
export const bekletilenMi = (i: Pick<AjansIsi, 'konu'>) => (i.konu || '').trim().toLocaleLowerCase('tr') === 'bekletilen';

/** Ajansın iş dosyasında Kemal'de duran açık işler; en yeni üstte. Bekletilenler sayılmaz. */
export function kemaldekiIsler(isler: AjansIsi[]): AjansIsi[] {
  const zaman = (i: AjansIsi) => Date.parse(i.guncellendi || i.tarih || '') || 0;
  return isler.filter(i => i.kimde === 'Kemal' && i.durum !== 'bitti' && !bekletilenMi(i)).sort((a, b) => zaman(b) - zaman(a));
}

/** Kemal'de duran ama bekletilen açık işler; en yeni üstte */
export function kemaldeBekletilenler(isler: AjansIsi[]): AjansIsi[] {
  const zaman = (i: AjansIsi) => Date.parse(i.guncellendi || i.tarih || '') || 0;
  return isler.filter(i => i.kimde === 'Kemal' && i.durum !== 'bitti' && bekletilenMi(i)).sort((a, b) => zaman(b) - zaman(a));
}
