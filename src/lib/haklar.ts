import { tarihMi, uyariSatirlari, type AracHakki } from './aracHaklari';
import { saatYazisi } from './kimdeNeVar';

/**
 * Hak ve limit (22 Aralık, Kemal: bütün araçların hakkı tek yerde). Saf iş, yalnız okur. Kaynak ajansın iş dosyası
 * (`kkm/isler.json` → `limit`): uyarı satırları `uyari`, kalan haklar `haklar`:
 *   [{ arac, kalan, yenilenme, guncellendi, kaynak }]
 * Ajans yazar (`araclar/isler.py limit --hak-yaz`). Kalan hak düz yazıdır (araçlar farklı birim verir); bilinmeyen
 * `null`, ekranda "veri yok". Eski dosyada `haklar` yoktur. Tahmin yazılmaz. Dosyanın okunması `aracHaklari.ts`'te.
 */
export interface HakSatiri extends AracHakki {
  /** 7 günden eski, tarihi bilinmiyor ya da yenilenme zamanı geçti: "eski, güncellenmeli" */
  eski: boolean;
  /** Limit uyarısındaki "hakkı doldu" satırları; varsa araç bitmiş sayılır */
  uyarilar: string[];
}

export const ARACLAR = ['Claude', 'Gemini', 'Canva', 'Antigravity', 'Flow', 'Cloudflare'];
export const ESKIME_GUN = 7;

/** Bu aracın "hakkı doldu" satırı mı ("Gemini … hakkı doldu (22.12 10:00); yarın yenilenir.") */
const aracinUyarisi = (arac: string, satir: string) => {
  const bas = arac.toLocaleLowerCase('tr'), k = satir.toLocaleLowerCase('tr');
  return k.startsWith(bas) && !/[\p{L}\p{N}]/u.test(k.charAt(bas.length)) && /(hakkı|kotası) (doldu|bitti)/.test(k);
};

/** Ekrandaki satırlar: bilinen altı araç her zaman, başka araç varsa sonda; hakkı bitenler en üstte */
export function hakSatirlari(haklar: AracHakki[], limitUyarisi?: string, simdi = Date.now()): HakSatiri[] {
  const satirlar = uyariSatirlari(limitUyarisi);
  const adlar = [...new Set([...ARACLAR, ...haklar.map(h => h.arac)])];
  const bugun = new Date(simdi).toLocaleDateString('sv-SE');
  return adlar.map((arac): HakSatiri => {
    const h = haklar.find(x => x.arac === arac) || { arac, kalan: null, yenilenme: null, guncellendi: null, kaynak: null };
    const t = Date.parse(h.guncellendi || ''), y = h.yenilenme;
    const yenilendi = !!t && tarihMi(y) && (y.includes('T') ? Date.parse(y) <= simdi && t < Date.parse(y) : y <= bugun && new Date(t).toLocaleDateString('sv-SE') < y);
    const eski = !!(h.kalan || y) && (!t || simdi - t > ESKIME_GUN * 86_400_000 || yenilendi);
    return { ...h, eski, uyarilar: satirlar.filter(s => aracinUyarisi(arac, s)) };
  }).sort((a, b) => Number(!!b.uyarilar.length) - Number(!!a.uyarilar.length));
}

/** Araç satırında görünmeyen uyarılar; aynı satır hem kutuda hem listede durmasın diye */
export const genelUyarilar = (limitUyarisi?: string): string =>
  uyariSatirlari(limitUyarisi).filter(s => !ARACLAR.some(a => aracinUyarisi(a, s))).join('\n');

/** "Yenilenme: 1 Ocak · Güncelleme: 22 Aralık 22:08 (Kol)"; kayıt hiç yoksa boş (yanında "veri yok" yazar) */
export function hakAltYazisi(a: AracHakki, simdi = Date.now()): string {
  if (!a.kalan && !a.yenilenme && !a.guncellendi) return '';
  const yenilenme = tarihMi(a.yenilenme) ? saatYazisi(a.yenilenme, simdi) : a.yenilenme;
  return `Yenilenme: ${yenilenme ?? 'veri yok'} · Güncelleme: ${a.guncellendi ? saatYazisi(a.guncellendi, simdi) : 'veri yok'}${a.kaynak ? ` (${a.kaynak})` : ''}`;
}
