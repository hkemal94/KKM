import type { Asama } from './icerikAsamalari';

/**
 * Profil kartındaki "Son gönderi" (3 Aralık, KKM gezisi not 21, 3. adım). Saf;
 * dosyaya ve kayda yazmaz. Kaynak ajansın `kkm/icerik.json`'u.
 *
 * - Son gönderi: o profilin Paylaşıldı aşamasındaki en yeni satırı. Paylaşım
 *   günü ayrı tutulmuyor; aşama değişince yazılan `guncellendi` paylaşım günü
 *   sayılır, yoksa satırın `tarih`i.
 * - Paylaşılan yoksa sıradaki: yayına en yakın aşama (Hazır, sonra Taslak,
 *   sonra Fikir), aynı aşamada en eski. Beklemedeki sıraya girmez.
 */

interface ProfilSatiri { id: string; profil: string; asama: Asama; tarih: string; guncellendi?: string }

/** Sıradakini seçerken yayına yakınlık: büyük olan önce */
const YAKINLIK: Partial<Record<Asama, number>> = { hazir: 3, taslak: 2, fikir: 1 };

/** Paylaşıldı satırının günü */
export const paylasimGunu = (s: ProfilSatiri): string => (s.asama === 'paylasildi' && s.guncellendi) || s.tarih;

export function profilSonGonderi<T extends ProfilSatiri>(satirlar: T[], profilId: string): { son?: T; siradaki?: T } {
  const profilin = satirlar.filter(s => s.profil === profilId);
  const paylasilan = profilin.filter(s => s.asama === 'paylasildi')
    .sort((a, b) => paylasimGunu(b).localeCompare(paylasimGunu(a)));
  if (paylasilan.length) return { son: paylasilan[0] };
  const sirada = profilin.filter(s => YAKINLIK[s.asama])
    .sort((a, b) => (YAKINLIK[b.asama]! - YAKINLIK[a.asama]!) || a.tarih.localeCompare(b.tarih));
  return sirada.length ? { siradaki: sirada[0] } : {};
}

/** "3 Aralık 2026"; okunamayan tarih boş döner */
export function gunYazisi(iso: string): string {
  const t = new Date(iso);
  return Number.isNaN(t.getTime()) ? '' : t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' });
}
