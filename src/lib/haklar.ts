import { tarihMi, uyariSatirlari, type AracHakki } from './aracHaklari';
import { saatYazisi } from './kimdeNeVar';

/**
 * Hak ve limit (22 Aralık, Kemal: bütün araçların hakkı tek yerde). Saf iş. İki kaynak, araç başına tek satır:
 *   - `kkm/haklar.json`: Kol'un haftada bir karttaki formdan yazdığı (`haklarDeposu.ts`; yalnız "Kaydet"e basınca)
 *       { guncellendi, araclar: [{ id, ad, kalan, yenilenme, okundu, kaynak, bitti? }] }
 *   - `kkm/isler.json` → `limit`: kendiliğinden okunanlar (`haklar`, ör. Antigravity) ve "hakkı doldu" satırları (`uyari`); yalnız okunur
 * Aynı araç ikisinde de varsa yeni olan görünür. Kalan hak düz yazıdır (araçlar farklı birim verir); bilinmeyen `null`,
 * ekranda "veri yok". Tahmin yazılmaz. Dosyaların okunması `aracHaklari.ts`'te.
 */
export type HakKaynagi = 'Kol' | 'Kemal';
export interface HakSatiri extends AracHakki {
  /** 7 günden eski, tarihi bilinmiyor ya da yenilenme zamanı geçti: "eski, güncellenmeli" */
  eski: boolean;
  /** Kayıttan yeni "hakkı doldu" satırları; varsa araç bitmiş sayılır */
  uyarilar: string[];
}

export const ARACLAR: Array<{ id: string; ad: string }> = [
  { id: 'claude', ad: 'Claude' }, { id: 'gemini', ad: 'Gemini' }, { id: 'canva', ad: 'Canva' },
  { id: 'antigravity', ad: 'Antigravity' }, { id: 'flow', ad: 'Flow' }, { id: 'cloudflare', ad: 'Cloudflare' }
];
export const ESKIME_GUN = 7;
export const YAZI_SINIRI = 60;

/** Bu aracın "hakkı doldu" satırı mı ("Gemini … hakkı doldu (22.12 10:00); yarın yenilenir.") */
const aracinUyarisi = (ad: string, satir: string) => {
  const bas = ad.toLocaleLowerCase('tr'), k = satir.toLocaleLowerCase('tr');
  return k.startsWith(bas) && !/[\p{L}\p{N}]/u.test(k.charAt(bas.length)) && /(hakkı|kotası) (doldu|bitti)/.test(k);
};

/** Satırdaki "(22.12 10:00)" anı (İstanbul; yıl yazmaz, en yakın geçmiş yıl alınır); okunamazsa her kayıttan yeni sayılır */
function uyariAni(satir: string, simdi: number): number {
  const m = /\((\d\d)\.(\d\d) (\d\d:\d\d)\)/.exec(satir);
  if (!m) return Infinity;
  const yil = new Date(simdi).getUTCFullYear();
  const t = (y: number) => Date.parse(`${y}-${m[2]}-${m[1]}T${m[3]}:00+03:00`);
  const bu = t(yil) > simdi + 86_400_000 ? t(yil - 1) : t(yil);
  return Number.isNaN(bu) ? Infinity : bu;
}

const okunduAni = (a: AracHakki) => Date.parse(a.okundu || '') || 0;

/** Ekrandaki satırlar: bilinen altı araç her zaman, başka araç varsa sonda; hakkı bitenler en üstte */
export function hakSatirlari(form: AracHakki[], otomatik: AracHakki[] = [], limitUyarisi?: string, simdi = Date.now()): HakSatiri[] {
  const satirlar = uyariSatirlari(limitUyarisi), kayitlar = [...form, ...otomatik];
  const adlar = new Map([...kayitlar.map(a => [a.id, a.ad] as const), ...ARACLAR.map(a => [a.id, a.ad] as const)]);
  const sira = [...new Set([...ARACLAR, ...kayitlar].map(a => a.id))];
  const bugun = new Date(simdi).toLocaleDateString('sv-SE');
  return sira.map((id): HakSatiri => {
    const ad = adlar.get(id)!;
    const a = kayitlar.filter(x => x.id === id).reduce<AracHakki | null>((e, x) => (e && okunduAni(e) >= okunduAni(x) ? e : x), null)
      || { id, ad, kalan: null, yenilenme: null, okundu: null, kaynak: null };
    const t = okunduAni(a), y = a.yenilenme;
    const yenilendi = !!t && tarihMi(y) && (y.includes('T') ? Date.parse(y) <= simdi && t < Date.parse(y) : y <= bugun && new Date(t).toLocaleDateString('sv-SE') < y);
    const eski = !!(a.kalan || y || a.bitti) && (!t || simdi - t > ESKIME_GUN * 86_400_000 || yenilendi);
    return { ...a, ad, eski, uyarilar: satirlar.filter(s => aracinUyarisi(ad, s) && uyariAni(s, simdi) + 60_000 > t) };
  }).sort((a, b) => Number(bittiMi(b)) - Number(bittiMi(a)));
}
export const bittiMi = (a: HakSatiri): boolean => !!a.bitti || a.uyarilar.length > 0;

/** Bir aracın satırına ait olmayan uyarılar; "hakkı doldu" hem kutuda hem listede durmasın diye */
export const genelUyarilar = (limitUyarisi?: string): string =>
  uyariSatirlari(limitUyarisi).filter(s => !ARACLAR.some(a => aracinUyarisi(a.ad, s))).join('\n');

/** "Yenilenme: 1 Ocak · Güncelleme: 22 Aralık 22:08 (Kol)"; kayıt hiç yoksa boş (yanında "veri yok" yazar) */
export function hakAltYazisi(a: AracHakki, simdi = Date.now()): string {
  if (!a.kalan && !a.yenilenme && !a.okundu) return '';
  const yenilenme = tarihMi(a.yenilenme) ? saatYazisi(a.yenilenme, simdi) : a.yenilenme;
  return `Yenilenme: ${yenilenme ?? 'veri yok'} · Güncelleme: ${a.okundu ? saatYazisi(a.okundu, simdi) : 'veri yok'}${a.kaynak ? ` (${a.kaynak})` : ''}`;
}

export interface HakGirdisi { kalan: string; yenilenme: string; bitti: boolean; kaynak: HakKaynagi }

/**
 * Dosyanın o anki hâline tek aracın satırını yazar; öbür araçlara ve tanımadığı alanlara dokunmaz. Dosya yoksa altı
 * araçla açılır. Dosya tanınmıyorsa hata verir, üstüne yazılmaz. Her şey boş bırakılırsa araç "veri yok"a döner.
 */
export function hakkiYaz(ham: string | null, id: string, g: HakGirdisi, simdi = new Date()): string {
  let d: Record<string, unknown> = {};
  if (ham !== null) {
    try { d = JSON.parse(ham); } catch { d = {}; }
    if (!d || typeof d !== 'object' || !Array.isArray(d.araclar)) throw new Error('haklar dosyası tanınmadı, yazılmadı');
  }
  const bos = (a: { id: string; ad: string }) => ({ ...a, kalan: null, yenilenme: null, okundu: null, kaynak: null });
  const araclar = (ham === null ? ARACLAR.map(bos) : [...d.araclar as Array<Record<string, unknown>>]) as Array<Record<string, unknown>>;
  if (!araclar.some(a => a?.id === id)) araclar.push(bos({ id, ad: ARACLAR.find(a => a.id === id)?.ad || id }));
  const kalan = g.kalan.trim().slice(0, YAZI_SINIRI) || null, yenilenme = g.yenilenme.trim().slice(0, YAZI_SINIRI) || null;
  const dolu = !!kalan || !!yenilenme || g.bitti;
  const yeni = araclar.map(a => {
    if (a?.id !== id) return a;
    const { bitti: _eski, ...kalanAlanlar } = a;
    return { ...kalanAlanlar, kalan, yenilenme, okundu: dolu ? simdi.toISOString() : null, kaynak: dolu ? g.kaynak : null, ...(g.bitti ? { bitti: true } : {}) };
  });
  return `${JSON.stringify({
    ...d,
    _aciklama: "Araçların kalan hakkı (KKM → Ajanlar ve otomasyonlar → Hak ve limit). Kol ya da Kemal KKM'den elle girer; ajans uydurma sayı yazmaz. kalan düz yazı ya da null (veri yok); yenilenme YYYY-AA-GG ya da kısa yazı.",
    guncellendi: simdi.toISOString(), araclar: yeni
  }, null, 2)}\n`;
}
