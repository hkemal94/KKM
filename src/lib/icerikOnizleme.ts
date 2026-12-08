import type { Asama } from './icerikAsamalari';

/**
 * İçerik kartlarındaki taslak önizlemesinin saf işleri (8 Aralık, Kemal:
 * İçerik kartlarında taslağı Canva'ya gitmeden görmek). Yalnız okuma;
 * kayda ve dosyaya bir şey yazılmaz. Resim yolları `icerikTakvimi.ts` →
 * `onizlemeYollari`.
 */

/** Taslağı beklenen aşamalar: resmi yoksa kartta küçük "Önizleme yok" yazısı çıkar */
const TASLAKLI: ReadonlySet<Asama> = new Set<Asama>(['taslak', 'hazir', 'paylasildi']);

/** Fikir ve beklemede kartlarında resim beklenmez; orada yazı da çıkmaz */
export function onizlemeYokGoster(asama: Asama, yolSayisi: number): boolean {
  return yolSayisi === 0 && TASLAKLI.has(asama);
}

/** Büyük görünümün açılacağı sayfa: 0 ile son sayfa arasına sıkıştırılır */
export function sayfaSirasi(ilk: number, sayfaSayisi: number): number {
  if (sayfaSayisi <= 0 || !Number.isFinite(ilk)) return 0;
  return Math.min(Math.max(0, Math.trunc(ilk)), sayfaSayisi - 1);
}

/** Önceki / sonraki sayfa: uçlarda başa ya da sona döner */
export function sayfaGec(sira: number, yon: 1 | -1, sayfaSayisi: number): number {
  if (sayfaSayisi <= 1) return 0;
  return (sira + yon + sayfaSayisi) % sayfaSayisi;
}

/** "Taslağı aç" yalnız web adresine gider (Canva ya da Drive); başka yazı bağlantı sayılmaz */
export function taslakBaglantisi(baglanti: string | undefined): string | null {
  const b = (baglanti || '').trim();
  return /^https?:\/\/\S+$/i.test(b) ? b : null;
}

/**
 * Telefonun geri hareketi büyük görünümü kapatsın: pencere açılınca geçmişe
 * bu işaretli bir adım eklenir, geri gelince pencere kapanır.
 */
export const ONIZLEME_ISARETI = 'icerikOnizleme';

export function onizlemeAdimiMi(durum: unknown): boolean {
  return !!durum && typeof durum === 'object' && (durum as Record<string, unknown>)[ONIZLEME_ISARETI] === true;
}

/** Var olan geçmiş adımının kopyası, işaretiyle (KKM'nin ekran adımı bozulmasın diye) */
export function onizlemeAdimi(durum: unknown): Record<string, unknown> {
  const eski = durum && typeof durum === 'object' ? (durum as Record<string, unknown>) : {};
  return { ...eski, [ONIZLEME_ISARETI]: true };
}
