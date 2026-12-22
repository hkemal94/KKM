import { uyariSatirlari } from './aracHaklari';
import { saatYazisi } from './kimdeNeVar';

/**
 * Hak ve limit (22 Aralık, Kemal: bütün araçların hakkı tek yerde). Saf iş; okuma ve yazma `haklarDeposu.ts`'te, yalnız
 * "Kaydet"e basınca. Dosya ajansın deposunda `kkm/haklar.json`:
 *   { guncellendi, araclar: [{ id, ad, kalan, yenilenme, okundu, kaynak, bitti? }] }
 * Kalan hak düz yazıdır (araçlar farklı birim verir); bilinmeyen `null`, ekranda "veri yok". Tahmin yazılmaz.
 */
export type HakKaynagi = 'Kol' | 'Kemal';
export interface AracHakki {
  id: string; ad: string;
  kalan: string | null;
  /** YYYY-AA-GG ya da kısa yazı ("beş saatte bir") */
  yenilenme: string | null;
  /** ISO */
  okundu: string | null;
  kaynak: string | null;
  bitti?: boolean;
}
export interface HakSatiri extends AracHakki {
  /** Sayı eskidi (8 günden eski ya da yenilenme günü geçti): soluk görünür */
  eski: boolean;
  /** Ajansın limit uyarısındaki "hakkı doldu" satırı; varsa araç bitmiş sayılır */
  uyari?: string;
}

export const ARACLAR: Array<{ id: string; ad: string }> = [
  { id: 'claude', ad: 'Claude' }, { id: 'gemini', ad: 'Gemini' }, { id: 'canva', ad: 'Canva' },
  { id: 'antigravity', ad: 'Antigravity' }, { id: 'flow', ad: 'Flow' }, { id: 'cloudflare', ad: 'Cloudflare' }
];
export const ESKIME_GUN = 8;
export const YAZI_SINIRI = 60;

const yazi = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : null);
const GUN = /^\d{4}-\d{2}-\d{2}$/;

/** Dosyadaki araçlar; bozuk satır atlanır, bozuk alan boş kalır */
export function haklariCoz(ham: unknown): AracHakki[] {
  const l = (ham as { araclar?: unknown } | null)?.araclar;
  return (Array.isArray(l) ? l : []).flatMap((a): AracHakki[] => {
    if (!a || typeof a !== 'object' || !yazi(a.id)) return [];
    const okundu = yazi(a.okundu);
    return [{ id: yazi(a.id)!, ad: yazi(a.ad) || yazi(a.id)!, kalan: yazi(a.kalan), yenilenme: yazi(a.yenilenme), okundu: okundu && Date.parse(okundu) ? okundu : null, kaynak: yazi(a.kaynak), ...(a.bitti === true ? { bitti: true } : {}) }];
  });
}

/** Limit uyarısında bu aracın "hakkı doldu" satırı ("Gemini … hakkı doldu (22.12 10:00); yarın yenilenir.") */
const uyarisi = (ad: string, satirlar: string[]) => {
  const bas = ad.toLocaleLowerCase('tr');
  return satirlar.find(s => { const k = s.toLocaleLowerCase('tr'); return k.startsWith(bas) && !/[\p{L}\p{N}]/u.test(k.charAt(bas.length)) && /(hakkı|kotası) (doldu|bitti)/.test(k); });
};

/** Ekrandaki satırlar: bilinen altı araç her zaman, dosyada başka araç varsa sonda; hakkı bitenler en üstte */
export function hakSatirlari(dosya: AracHakki[], limitUyarisi?: string, simdi = Date.now()): HakSatiri[] {
  const uyarilar = uyariSatirlari(limitUyarisi);
  const kayit = new Map(dosya.map(a => [a.id, a]));
  const hepsi = [...ARACLAR, ...dosya.filter(a => !ARACLAR.some(b => b.id === a.id))];
  const bugun = new Date(simdi).toLocaleDateString('sv-SE');
  return hepsi.map(({ id, ad }): HakSatiri => {
    const a = kayit.get(id) || { id, ad, kalan: null, yenilenme: null, okundu: null, kaynak: null };
    const uyari = uyarisi(ad, uyarilar);
    const t = Date.parse(a.okundu || '');
    const eski = !!t && (simdi - t > ESKIME_GUN * 86_400_000 || (!!a.yenilenme && GUN.test(a.yenilenme) && a.yenilenme <= bugun && new Date(t).toLocaleDateString('sv-SE') < a.yenilenme));
    return { ...a, ad, eski, ...(uyari ? { uyari } : {}), ...(uyari || a.bitti ? { bitti: true } : {}) };
  }).sort((a, b) => Number(!!b.bitti) - Number(!!a.bitti));
}

/** "Yenilenme: 1 Ocak · Kol, 22 Aralık 22:08"; hiçbiri yoksa boş */
export function hakAltYazisi(a: AracHakki, simdi = Date.now()): string {
  return [a.yenilenme ? `Yenilenme: ${GUN.test(a.yenilenme) ? saatYazisi(a.yenilenme, simdi) : a.yenilenme}` : '',
    a.okundu ? `${a.kaynak ? `${a.kaynak}, ` : ''}${saatYazisi(a.okundu, simdi)}` : ''].filter(Boolean).join(' · ');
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
