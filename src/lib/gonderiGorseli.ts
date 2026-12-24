import { AJANS_DEPOSU } from './ajansDeposu';
import { onizlemeYollari } from './icerikTakvimi';

/**
 * Gönderi görsellerinin yerleri (24 Aralık). Küçük önizleme `onizleme` / `onizlemeler`de; asıl (tam boy) dosya
 * satırın `baglanti`sındaki GitHub adresinden bulunur. Yalnız ajansın deposu okunur; adres başka yerdeyse
 * ya da görsel değilse asıl dosya yoktur, önizleme kalır. Saf; test: `gonderiGorseli.test.ts`.
 */
export interface GorselKaynagi { dal: string; yol: string }
interface Satir { onizleme?: unknown; onizlemeler?: unknown; baglanti?: string }

const GORSEL = /\.(jpe?g|png|webp|gif|avif)$/i;
/** Önizlemenin arandığı dallar, sırayla */
const ONIZLEME_DALLARI = ['gece-turu-gorseller', 'main'];

export const onizlemeKaynaklari = (yol: string): GorselKaynagi[] => ONIZLEME_DALLARI.map(dal => ({ dal, yol }));

/** "https://github.com/<ajans deposu>/blob/<dal>/<yol>" → dal ve yol; başka adres null */
export function blobCoz(adres: string | undefined): GorselKaynagi | null {
  const bas = `https://github.com/${AJANS_DEPOSU}/blob/`;
  const a = (adres || '').trim();
  if (!a.toLowerCase().startsWith(bas.toLowerCase())) return null;
  try {
    const [dal, ...yol] = a.slice(bas.length).split(/[?#]/)[0].split('/').map(decodeURIComponent);
    if (!dal || !yol.length || yol.some(p => !p || p === '.' || p === '..')) return null;
    return { dal, yol: yol.join('/') };
  } catch { return null; }
}

/** Sayfaların asıl dosyaları, önizlemelerle aynı sırada; bilinmeyen sayfa null. Çok sayfalıda bağlantı "…-1.jpg"dir */
export function asilKaynaklar(s: Satir): Array<GorselKaynagi | null> {
  const n = onizlemeYollari(s).length;
  const k = blobCoz(s.baglanti);
  if (!k || !GORSEL.test(k.yol)) return Array(n).fill(null);
  if (n <= 1) return Array(n).fill(k);
  const m = /-1(\.\w+)$/.exec(k.yol);
  if (!m) return Array(n).fill(null);
  return Array.from({ length: n }, (_, i) => ({ dal: k.dal, yol: `${k.yol.slice(0, m.index)}-${i + 1}${m[1]}` }));
}

/** Ekranda gösterilecek bağlantı: resmi KKM'de duran gönderide GitHub adresi gösterilmez, Canva ve Drive kalır */
export function gosterilecekBaglanti(s: Satir): string | null {
  const b = (s.baglanti || '').trim();
  if (!/^https?:\/\/\S+$/i.test(b)) return null;
  return onizlemeYollari(s).length > 0 && /^https?:\/\/([\w-]+\.)*(github\.com|githubusercontent\.com)(\/|$)/i.test(b) ? null : b;
}

/** Resim inmeyince ekranda yazan sebep (`gorselAdresi` hatasından) */
export function resimHatasi(e: unknown): string {
  const y = e instanceof Error ? e.message : String(e);
  const kod = Number(/\((\d{3})\)/.exec(y)?.[1]);
  if (kod === 404) return 'Resim ajansın deposunda bulunamadı.';
  if (kod === 401) return 'Ajans anahtarı geçersiz ya da süresi dolmuş.';
  if (kod === 403 || kod === 429) return 'GitHub izin vermedi ya da okuma sınırı doldu.';
  if (kod) return `GitHub resmi vermedi (${kod}).`;
  return 'Resim indirilemedi; internet bağlantısını kontrol et.';
}
