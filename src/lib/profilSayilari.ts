/**
 * Profil kartında kanal başına takipçi ve erişim (2 Aralık, Kemal; KKM gezisi
 * not 21, 4. adım). Saf; dosyaya ve kayda yazmaz. Okuma ve yazma
 * `lib/profilSayilariDeposu.ts`'te, yalnız Kemal "Kaydet"e basınca.
 *
 * Sayıları Kemal elle girer; girilmemişse ekranda "veri yok" yazar (uydurma
 * sayı yok). Dosya ajansın deposunda `kkm/profil-sayilari.json`:
 *   { guncellendi, profiller: { <profilId>: { <kanal>: [{ tarih: 'YYYY-AA-GG', takipci?, erisim? }] } } }
 * Geçmiş tutulur; fark, aynı sayının son iki ölçümü arasındadır.
 */

export interface Olcum { tarih: string; takipci?: number; erisim?: number }
export type ProfilSayilari = Record<string, Record<string, Olcum[]>>;
export interface SayiDosyasi { guncellendi?: string; profiller: ProfilSayilari }

export type SayiAdi = 'takipci' | 'erisim';
/** Bir sayının son değeri; önceki ölçüm varsa farkı */
export interface SayiOzeti { deger: number; tarih: string; fark?: number }
export interface KanalOzeti { sonTarih: string; takipci?: SayiOzeti; erisim?: SayiOzeti }

const GUN = /^\d{4}-\d{2}-\d{2}$/;
const gecerliSayi = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;

/** Okunan JSON'dan yalnız düzgün ölçümler; bozuk satır atlanır */
export function dosyaCoz(ham: unknown): SayiDosyasi {
  const j = (ham && typeof ham === 'object' ? ham : {}) as { guncellendi?: unknown; profiller?: unknown };
  const profiller: ProfilSayilari = {};
  if (j.profiller && typeof j.profiller === 'object') {
    for (const [p, kanallar] of Object.entries(j.profiller as Record<string, unknown>)) {
      if (!kanallar || typeof kanallar !== 'object') continue;
      for (const [k, liste] of Object.entries(kanallar as Record<string, unknown>)) {
        if (!Array.isArray(liste)) continue;
        const temiz = liste.flatMap((o): Olcum[] => {
          if (!o || typeof o !== 'object' || typeof o.tarih !== 'string' || !GUN.test(o.tarih)) return [];
          const t = gecerliSayi(o.takipci) ? o.takipci : undefined;
          const e = gecerliSayi(o.erisim) ? o.erisim : undefined;
          if (t === undefined && e === undefined) return [];
          return [{ tarih: o.tarih, ...(t !== undefined ? { takipci: t } : {}), ...(e !== undefined ? { erisim: e } : {}) }];
        }).sort((a, b) => a.tarih.localeCompare(b.tarih));
        if (temiz.length) (profiller[p] ||= {})[k] = temiz;
      }
    }
  }
  return { ...(typeof j.guncellendi === 'string' ? { guncellendi: j.guncellendi } : {}), profiller };
}

function sayiOzeti(olcumler: Olcum[], ad: SayiAdi): SayiOzeti | undefined {
  const olan = olcumler.filter(o => o[ad] !== undefined);
  const son = olan[olan.length - 1];
  if (!son) return undefined;
  const onceki = olan[olan.length - 2];
  return { deger: son[ad]!, tarih: son.tarih, ...(onceki ? { fark: son[ad]! - onceki[ad]! } : {}) };
}

/** Kanalın son ölçümü; ölçüm yoksa undefined ("veri yok") */
export function kanalOzeti(olcumler: Olcum[] | undefined): KanalOzeti | undefined {
  const l = [...(olcumler || [])].sort((a, b) => a.tarih.localeCompare(b.tarih));
  if (!l.length) return undefined;
  const takipci = sayiOzeti(l, 'takipci');
  const erisim = sayiOzeti(l, 'erisim');
  return { sonTarih: l[l.length - 1].tarih, ...(takipci ? { takipci } : {}), ...(erisim ? { erisim } : {}) };
}

/**
 * Ölçüm ekler; aynı gün aynı kanalda ölçüm varsa girilen sayılar onun üstüne
 * yazılır (boş bırakılan sayı eskisi gibi kalır). Hiç sayı yoksa dosya aynen döner.
 */
export function olcumEkle(d: SayiDosyasi, profilId: string, kanal: string, o: Olcum): SayiDosyasi {
  if (!GUN.test(o.tarih)) return d;
  const takipci = gecerliSayi(o.takipci) ? o.takipci : undefined;
  const erisim = gecerliSayi(o.erisim) ? o.erisim : undefined;
  if (takipci === undefined && erisim === undefined) return d;
  const eski = d.profiller[profilId]?.[kanal] || [];
  const ayniGun = eski.find(x => x.tarih === o.tarih);
  const yeni: Olcum = { ...(ayniGun || { tarih: o.tarih }), ...(takipci !== undefined ? { takipci } : {}), ...(erisim !== undefined ? { erisim } : {}) };
  const liste = [...eski.filter(x => x.tarih !== o.tarih), yeni].sort((a, b) => a.tarih.localeCompare(b.tarih));
  return { ...d, profiller: { ...d.profiller, [profilId]: { ...(d.profiller[profilId] || {}), [kanal]: liste } } };
}

/** Kutudaki yazı → tam sayı (1.234 ya da 1 234 de olur); boşsa undefined, geçersizse null */
export function sayiOku(yazi: string): number | undefined | null {
  const s = yazi.trim().replace(/[.\s]/g, '');
  if (!s) return undefined;
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isSafeInteger(n) ? n : null;
}

/** İstanbul'a göre bugünün günü, 'YYYY-AA-GG' */
export const bugunGunu = (simdi = new Date()): string => simdi.toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });

/** "1.234" */
export const sayiYazisi = (n: number): string => n.toLocaleString('tr-TR');
/** "+12", "−5", "0" */
export const farkYazisi = (n: number): string => (n > 0 ? `+${sayiYazisi(n)}` : n < 0 ? `−${sayiYazisi(-n)}` : '0');
/** '2026-12-03' → "3 Aralık 2026" */
export function olcumGunuYazisi(gun: string): string {
  const [y, a, g] = gun.split('-').map(Number);
  const t = new Date(Date.UTC(y, a - 1, g));
  return Number.isNaN(t.getTime()) ? gun : t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
