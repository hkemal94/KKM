import type { Item } from '../types';
import { bekleyenAdaylar } from './adaylar';
import { onayKaydinaCevir, type AjanOnerisi, type OneriKarari } from './ajanOnerileri';
import { onaydakiIsler } from './bekleyenIsler';
import type { Bildirim, BildirimTuru } from './bildirimler';
import { bugun, gorunum, onayKayitlari, oneriAnahtari } from './onaylar';

/**
 * Onay sayısı (23 Aralık): tek kaynak. Ana sayfa, zildeki satır, Ajans bağlantısı ve Onay bekleyenler'in "Hepsi" sekmesi yalnız bunu okur. Menüdeki rozet ve Ana sayfadaki
 * büyük sayı buna Yapılacaklar'da cevabı beklenenleri ekler (1 Ocak 2027).
 *
 * Sayılan: Onay bekleyenler listesinde düğmesi çalışan satırlar; tek seferlik işler, öneriler, ajanların işleri ve
 * ajansın kararları (uygulanabilir kararı varsa bir satır). Bekletilen, arşivdeki, ajanstaki, silinen ve ajansın çözeceği
 * çakışma sayılmaz. Kanon uyarısı, aylık yedek ve Eksikler'in kendi düğmeleri onay değildir; "Başka bildirimler"dedir.
 *
 * Saf iş; hiçbir yere yazılmaz.
 */
export interface OnayGirdisi {
  items: Item[];
  oneriler: AjanOnerisi[];
  kararlar: Record<string, OneriKarari>;
  /** Ajansın karar dosyası; bugün uygulanabilir kararı yoksa null */
  kararDosyasi: { olusturuldu?: string } | null;
}
export interface OnaySayimi { is: string[]; oneri: string[]; ajan: string[]; karar: string[]; toplam: number }

export const isAnahtari = (is: { id: string; ad: string }) => `is:${is.id}:${is.ad}`;
export const kararAnahtari = (d: { olusturuldu?: string }) => `karar:${d.olusturuldu || 'dosya'}`;

/** Listede sayılan satırların anahtarları, kaynağına göre */
export function onaySayimi(g: OnayGirdisi, gun = bugun()): OnaySayimi {
  const kayitlar = onayKayitlari(g.items);
  const listede = (k: string) => gorunum(kayitlar[k], gun) === 'liste';
  const is = onaydakiIsler(g.items).map(isAnahtari).filter(listede);
  const oneri = bekleyenAdaylar(g.items).map(a => oneriAnahtari(a.id)).filter(listede);
  const ajan = g.oneriler.filter(o => { const k = g.kararlar[o.id]; return !k || gorunum(onayKaydinaCevir(k), gun) === 'liste'; }).map(o => `ajan:${o.id}`);
  const karar = g.kararDosyasi ? [kararAnahtari(g.kararDosyasi)].filter(listede) : [];
  return { is, oneri, ajan, karar, toplam: is.length + oneri.length + ajan.length + karar.length };
}

/** Onay bekleyenler'i anlatan bildirim türleri; öbürleri başka ekranların işi */
const ONAY_TURLERI: readonly BildirimTuru[] = ['is', 'aday', 'ajan'];
export const onayBildirimleri = (l: Bildirim[]) => l.filter(b => ONAY_TURLERI.includes(b.tur));
export const baskaBildirimler = (l: Bildirim[]) => l.filter(b => !ONAY_TURLERI.includes(b.tur));
/** Başlıktaki sayı: altındaki satırların toplamı */
export const bildirimToplami = (l: Bildirim[]) => l.reduce((t, b) => t + b.sayi, 0);

/** Zilin satırları: onayların hepsi tek satırda (sayısı öbür ekranlardakiyle aynı), sonra öbürleri */
export function zilSatirlari(l: Bildirim[]): Bildirim[] {
  const onay = onayBildirimleri(l);
  if (!onay.length) return l;
  return [{ tur: 'onay', sayi: bildirimToplami(onay), baslik: 'Onay bekleyenler', ayrinti: onay.map(b => (b.tur === 'aday' ? `${b.sayi} öneri` : b.tur === 'is' ? `${b.sayi} tek seferlik iş` : b.ayrinti)).join(' · ') }, ...baskaBildirimler(l)];
}
