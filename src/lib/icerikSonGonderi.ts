import type { Asama } from './icerikAsamalari';
import { haftaKoduCoz, isoHaftaKodu } from './icerikHaftalik';
import { bugunGunu } from './profilSayilari';

/**
 * Profil kartındaki "Son gönderi" (3 Aralık, KKM gezisi not 21, 3. adım). Saf;
 * dosyaya ve kayda yazmaz. Kaynak ajansın `kkm/icerik.json`'u.
 *
 * - Son gönderi: o profilin Paylaşıldı aşamasındaki en yeni satırı. Paylaşım
 *   günü ayrı tutulmuyor; aşama değişince yazılan `guncellendi` paylaşım günü
 *   sayılır, yoksa satırın `tarih`i.
 * - Paylaşılan yoksa sıradaki: yayına en yakın aşama (Hazır, sonra Taslak,
 *   sonra Fikir); aynı aşamada önce planlanan günü en yakın olan, sonra planı olmayanların en eskisi.
 *   Beklemedeki sıraya girmez.
 * - Planlanan günü (`gun`) ya da haftası (`hafta`) geçmiş satır sıradaki değildir (24 Aralık). `tarih` satırın
 *   açıldığı gündür, plan değildir: sıradakinin yanında yalnız planlanan gün yazar.
 */

interface ProfilSatiri { id: string; profil: string; asama: Asama; tarih: string; guncellendi?: string; gun?: string; hafta?: string }

/** Sıradakini seçerken yayına yakınlık: büyük olan önce */
const YAKINLIK: Partial<Record<Asama, number>> = { hazir: 3, taslak: 2, fikir: 1 };

/** Paylaşıldı satırının günü */
export const paylasimGunu = (s: ProfilSatiri): string => (s.asama === 'paylasildi' && s.guncellendi) || s.tarih;

/** Satırın planlanan günü (YYYY-AA-GG); yazılmamış ya da bozuksa boş */
export const planGunu = (s: Pick<ProfilSatiri, 'gun'>): string => (/^\d{4}-\d{2}-\d{2}$/.test(s.gun || '') ? s.gun! : '');
const planiGecmis = (s: ProfilSatiri, simdi: Date) => {
  if (planGunu(s)) return planGunu(s) < bugunGunu(simdi);
  const h = haftaKoduCoz(s.hafta);
  return !!h && h < isoHaftaKodu(simdi);
};

export function profilSonGonderi<T extends ProfilSatiri>(satirlar: T[], profilId: string, simdi = new Date()): { son?: T; siradaki?: T } {
  const profilin = satirlar.filter(s => s.profil === profilId);
  const paylasilan = profilin.filter(s => s.asama === 'paylasildi')
    .sort((a, b) => paylasimGunu(b).localeCompare(paylasimGunu(a)));
  if (paylasilan.length) return { son: paylasilan[0] };
  const sirada = profilin.filter(s => YAKINLIK[s.asama] && !planiGecmis(s, simdi))
    .sort((a, b) => (YAKINLIK[b.asama]! - YAKINLIK[a.asama]!) || (planGunu(a) || '9').localeCompare(planGunu(b) || '9') || a.tarih.localeCompare(b.tarih));
  return sirada.length ? { siradaki: sirada[0] } : {};
}

/** "3 Aralık 2026"; okunamayan tarih boş döner */
export function gunYazisi(iso: string): string {
  const t = new Date(iso);
  return Number.isNaN(t.getTime()) ? '' : t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' });
}
