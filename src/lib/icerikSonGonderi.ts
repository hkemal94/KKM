import type { Asama } from './icerikAsamalari';

/**
 * İçeriğin planlanan ve paylaşıldığı gün. Saf; dosyaya yazmaz. Paylaşım günü ayrı tutulmuyor: aşama değişince yazılan
 * `guncellendi` paylaşım günü sayılır, yoksa satırın `tarih`i. `tarih` satırın açıldığı gündür, plan değildir.
 */
interface ProfilSatiri { asama: Asama; tarih: string; guncellendi?: string; gun?: string }

/** Paylaşıldı satırının günü */
export const paylasimGunu = (s: ProfilSatiri): string => (s.asama === 'paylasildi' && s.guncellendi) || s.tarih;

/** Satırın planlanan günü (YYYY-AA-GG); yazılmamış ya da bozuksa boş */
export const planGunu = (s: Pick<ProfilSatiri, 'gun'>): string => (/^\d{4}-\d{2}-\d{2}$/.test(s.gun || '') ? s.gun! : '');
