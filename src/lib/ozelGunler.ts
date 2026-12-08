/**
 * Ortak özel günler listesi (8 Aralık 2026, Kemal; Ajan Kolu iletti).
 * Veri `public/ozel-gunler.json`'da; `gen/ozel_gunler.py` DK Lite'ın etkinlik
 * takviminden üretir, elle düzenlenmez. Oyunlara bağlı değildir; oyunlar
 * ileride aynı dosyayı okuyabilir. Bu dosya yalnız okur ve gruplar; kayda
 * hiçbir şey yazılmaz. Ekranı: İşler ve takvim → Özel günler.
 */

export type OzelGunTuru = 'resmi' | 'dini' | 'ozel' | 'ada';

export interface OzelGun {
  id: string;
  ad: string;
  tur: OzelGunTuru;
  /** "YYYY-AA-GG" */
  baslangic: string;
  /** "YYYY-AA-GG"; tek günse baslangic ile aynı */
  bitis: string;
  arife?: string;
  not?: string;
  kaynak?: string;
}

export const TUR_ADLARI: Record<OzelGunTuru, string> = {
  resmi: 'Resmi',
  dini: 'Dini',
  ozel: 'Özel gün',
  ada: 'Düzada',
};

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const TARIH = /^\d{4}-\d{2}-\d{2}$/;
const TURLER = new Set<string>(Object.keys(TUR_ADLARI));

/** Dosyadan gelen veriyi süzer: biçimi bozuk satır atlanır, liste başlangıca göre dizilir */
export function ozelGunleriAyikla(veri: unknown): OzelGun[] {
  const gunler = (veri as { gunler?: unknown })?.gunler;
  if (!Array.isArray(gunler)) return [];
  const sonuc: OzelGun[] = [];
  for (const g of gunler) {
    if (!g || typeof g !== 'object') continue;
    const s = g as Record<string, unknown>;
    if (typeof s.id !== 'string' || typeof s.ad !== 'string' || typeof s.tur !== 'string' || !TURLER.has(s.tur)) continue;
    if (typeof s.baslangic !== 'string' || !TARIH.test(s.baslangic)) continue;
    const bitis = typeof s.bitis === 'string' && TARIH.test(s.bitis) && s.bitis >= s.baslangic ? s.bitis : s.baslangic;
    const gun: OzelGun = { id: s.id, ad: s.ad, tur: s.tur as OzelGunTuru, baslangic: s.baslangic, bitis };
    if (typeof s.arife === 'string' && TARIH.test(s.arife)) gun.arife = s.arife;
    if (typeof s.not === 'string' && s.not.trim()) gun.not = s.not.trim();
    if (typeof s.kaynak === 'string' && s.kaynak.trim()) gun.kaynak = s.kaynak.trim();
    sonuc.push(gun);
  }
  return sonuc.sort((a, b) => a.baslangic.localeCompare(b.baslangic) || a.bitis.localeCompare(b.bitis) || a.id.localeCompare(b.id));
}

/** Yerel tarih "YYYY-AA-GG" */
export const yerelGun = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const parca = (t: string) => ({ yil: Number(t.slice(0, 4)), ay: Number(t.slice(5, 7)), gun: Number(t.slice(8, 10)) });

/** "9 Mart", "9–11 Mart", "28 Şubat – 2 Mart", "31 Aralık 2027 – 1 Ocak 2028" */
export function tarihAraligi(baslangic: string, bitis: string): string {
  const a = parca(baslangic);
  const b = parca(bitis);
  if (baslangic === bitis) return `${a.gun} ${AYLAR[a.ay - 1]}`;
  if (a.yil !== b.yil) return `${a.gun} ${AYLAR[a.ay - 1]} ${a.yil} – ${b.gun} ${AYLAR[b.ay - 1]} ${b.yil}`;
  if (a.ay === b.ay) return `${a.gun}–${b.gun} ${AYLAR[a.ay - 1]}`;
  return `${a.gun} ${AYLAR[a.ay - 1]} – ${b.gun} ${AYLAR[b.ay - 1]}`;
}

/** "8 Mart" (arife satırı için) */
export const kisaTarih = (t: string) => { const p = parca(t); return `${p.gun} ${AYLAR[p.ay - 1]}`; };

export interface AyGrubu {
  /** "2027-03" */
  anahtar: string;
  /** "Mart 2027" */
  baslik: string;
  gunler: (OzelGun & { suruyor: boolean; gecmis: boolean })[];
}

/**
 * Bugünden ileriye ay ay gruplar. Bitmiş gün listeye girmez; süren gün
 * (başlangıcı geçmiş, bitişi gelmemiş) bugünün ayında "sürüyor" diye durur.
 * Bir gün başladığı ayın grubundadır. `gecmisDahil` ile bitmiş günler de
 * kendi aylarında, "gecmis" işaretiyle gelir (ekranda soluk).
 */
export function ayAyGrupla(gunler: OzelGun[], bugun: string, gecmisDahil = false): AyGrubu[] {
  const gruplar = new Map<string, AyGrubu>();
  for (const g of gunler) {
    const gecmis = g.bitis < bugun;
    if (gecmis && !gecmisDahil) continue;
    const suruyor = !gecmis && g.baslangic <= bugun;
    const anahtar = (suruyor && !gecmisDahil ? bugun : g.baslangic).slice(0, 7);
    let grup = gruplar.get(anahtar);
    if (!grup) {
      const p = parca(`${anahtar}-01`);
      grup = { anahtar, baslik: `${AYLAR[p.ay - 1]} ${p.yil}`, gunler: [] };
      gruplar.set(anahtar, grup);
    }
    grup.gunler.push({ ...g, suruyor, gecmis });
  }
  return [...gruplar.values()].sort((a, b) => a.anahtar.localeCompare(b.anahtar));
}

/** Bitmiş günlerin sayısı (ekranda "geçmiş N gün gizli" için) */
export const gecmisSayisi = (gunler: OzelGun[], bugun: string) => gunler.filter(g => g.bitis < bugun).length;
