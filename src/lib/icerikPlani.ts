import { bulunamadiMi, BULUNAMADI_ILETISI, GithubHatasi } from './oyunAyarlari';
import { asamaAdi, type Asama } from './icerikAsamalari';
import { PLATFORM_ADI, type Icerik, type IcerikDosyasi, type Platform } from './icerikProfilleri';
import { planGunu } from './icerikSonGonderi';
import { gorunenKanallar } from './nereyeGidecek';
import { kanalEsi } from './ajansGonderileri';
import type { IcsEtkinlik } from './takvimIcs';

/**
 * Takvim'de ajansın içerik planı (30 Aralık, Kemal: önümüzdeki 30 gün boş görünüyordu).
 * `kkm/icerik.json`'da planlanan günü (`gun`) yazılı satırlar, `icerikOku` ile okunan dosyadan.
 *
 * - Hazır ve Paylaşıldı planlı gönderi gibi; Fikir ve Taslak da görünür ama plan sayılmaz (`planli: false`).
 *   Beklemede görünmez.
 * - Dosyada saat alanı yok; özetten çıkarılmaz, yazılmaz.
 * - KKM'nin kendi gönderi kaydında içerik satırına bağ alanı yok; başlık ya da güne bakıp eşleştirilmez.
 *
 * Saf; dosyaya da kayda da yazmaz. Test: `icerikPlani.test.ts`.
 */
export interface PlanSatiri {
  id: string;
  gun: string;
  baslik: string;
  asama: Asama;
  asamaAdi: string;
  /** Hazır ya da Paylaşıldı */
  planli: boolean;
  profil: string;
  platformlar: Platform[];
}

const GORUNEN: Asama[] = ['hazir', 'paylasildi', 'taslak', 'fikir'];

/** Günü olan satırlar; güne göre, aynı günde planlılar önce */
export function icerikPlani(d: IcerikDosyasi): PlanSatiri[] {
  return d.icerikler
    .filter((i: Icerik) => planGunu(i) && GORUNEN.includes(i.asama))
    .map(i => ({
      id: i.id, gun: planGunu(i), baslik: i.baslik, asama: i.asama, asamaAdi: asamaAdi(i.asama),
      planli: i.asama === 'hazir' || i.asama === 'paylasildi',
      profil: d.profiller.find(p => p.id === i.profil)?.ad || '',
      platformlar: gorunenKanallar(i, d.profiller),
    }))
    .sort((a, b) => a.gun.localeCompare(b.gun) || Number(b.planli) - Number(a.planli));
}

/** Takvimin kanal ve seri süzgeci. Seri KKM'nin kendi kaydıdır, içerik satırı hiçbirine bağlı değil: seri seçiliyken görünmez */
export const planSuz = (l: PlanSatiri[], kanal: string, seri: string): PlanSatiri[] =>
  seri ? [] : l.filter(s => !kanal || s.platformlar.some(p => kanalEsi(p) === kanal));

/** "Düzada Games · Instagram, TikTok" */
export const planYeri = (s: PlanSatiri): string =>
  [s.profil, s.platformlar.map(p => PLATFORM_ADI[p] ?? p).join(', ')].filter(Boolean).join(' · ');

/** .ics'e yalnız Hazır olanlar, bütün gün olarak girer */
export const planIcs = (l: PlanSatiri[]): IcsEtkinlik[] => l.filter(s => s.asama === 'hazir')
  .map(s => ({ uid: `kkm-icerik-${s.id}@kkm.kems`, baslik: s.baslik, aciklama: planYeri(s) || undefined, tarih: s.gun }));

export const PLAN_ANAHTARSIZ = 'Ajansın içerik planı okunamadı: bu tarayıcıda Ajans bağlantısı yok.';

/** Dosya okunamayınca ekranda yazan tek satır */
export function planHatasi(e: unknown): string {
  const neden = bulunamadiMi(e) ? BULUNAMADI_ILETISI
    : e instanceof GithubHatasi ? e.message
    : e instanceof SyntaxError ? 'dosya bozuk'
    : 'GitHub\'a ulaşılamadı; internet bağlantısını kontrol et';
  return `Ajansın içerik planı okunamadı: ${neden}.`;
}
