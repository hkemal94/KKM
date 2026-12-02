import type { AjansIsi } from './isler';

/**
 * İş akışı sayfasının özeti (2 Aralık, Kemal; KKM gezisi not 6: "tek bakışta
 * kimde ne var, sırada ne var, benden ne bekleniyor"). Saf iş: ajansın iş
 * dosyasından (`kkm/isler.json`, `lib/isler.ts` okur) üç öbek çıkarır. KKM
 * hiçbir yere yazmaz.
 *
 *   - Kimde ne var: açık işi olan herkes (Kems, ajanlar, Kemal); çalışılan ve
 *     sırada bekleyen işler ayrı.
 *   - Sırada: önce öncelik satırları. Kems öncelik işini metninde ya da notunda
 *     büyük harfle "ÖNCELİK" diye yazar; satırda "not 1, not 22…" diye sayılan
 *     notlar o sırayla adım olur (her adım, metni "· not N:" olan işe bağlanır).
 *     Ardından ajansta bekleyen öbür işler, en eskisi önde.
 *   - Senden beklenen: `kimde: Kemal` açık işler, çalışılanlar önde.
 */

const acikMi = (i: AjansIsi) => i.durum !== 'bitti';
const zaman = (s?: string) => Date.parse(s || '') || 0;

/** Kems'in öncelik işareti (büyük harfle ÖNCELİK, ÖNCELİKLİ) */
export const oncelikliMi = (i: AjansIsi) => acikMi(i) && /ÖNCELİK/.test(`${i.metin} ${i.not || ''}`);

/** Öncelik satırında sayılan not numaraları, yazıldığı sırayla ("not 4/5" iki numara) */
export function oncelikNotlari(metin: string): number[] {
  const k = metin.indexOf('Sıra:');
  const parca = k >= 0 ? metin.slice(k) : metin;
  const sonuc: number[] = [];
  for (const m of parca.matchAll(/\bnot\s+(\d+)(?:\s*\/\s*(\d+))?/gi)) {
    for (const s of [m[1], m[2]]) {
      const n = Number(s);
      if (s && !sonuc.includes(n)) sonuc.push(n);
    }
  }
  return sonuc;
}

/** "KKM gezisi 2 Aralık · not 6: …" → 6 */
export function notNumarasi(i: AjansIsi): number | null {
  const m = i.metin.match(/·\s*not\s+(\d+)\s*:/i);
  return m ? Number(m[1]) : null;
}

/** "KKM gezisi 2 Aralık · not 6: İş akışı …" → "İş akışı …" (adımda kısa yazı) */
export const notMetni = (i: AjansIsi) => i.metin.replace(/^.*?·\s*not\s+\d+\s*:\s*/i, '');

export interface OncelikAdimi { no: number; is?: AjansIsi }
export interface Oncelik { is: AjansIsi; adimlar: OncelikAdimi[] }
export interface KimdeSatiri { kimde: string; calisiyor: AjansIsi[]; sirada: AjansIsi[] }

export interface IsAkisiOzeti {
  kimde: KimdeSatiri[];
  oncelikler: Oncelik[];
  /** Öncelik dışında ajansta bekleyen (yeni, görüldü) işler; en eskisi önde */
  sirada: AjansIsi[];
  /** Kemal'deki açık işler; çalışılanlar önde, sonra en yeni güncellenen */
  senden: AjansIsi[];
}

export function isAkisiOzeti(isler: AjansIsi[]): IsAkisiOzeti {
  const acik = isler.filter(acikMi);

  // Öncelikler: en yenisi üstte; her adım aynı konudaki "not N" işine bağlanır
  const oncelikler: Oncelik[] = acik.filter(oncelikliMi)
    .sort((a, b) => zaman(b.tarih || b.guncellendi) - zaman(a.tarih || a.guncellendi))
    .map(o => ({
      is: o,
      adimlar: oncelikNotlari(o.metin).map(no => {
        const adaylar = isler.filter(i => i.id !== o.id && notNumarasi(i) === no && (!o.konu || i.konu === o.konu));
        // Açık olan önde; birden çoksa en son güncellenen
        const is = [...adaylar].sort((a, b) => Number(acikMi(b)) - Number(acikMi(a)) || zaman(b.guncellendi) - zaman(a.guncellendi))[0];
        return is ? { no, is } : { no };
      })
    }));
  const adimda = new Set(oncelikler.flatMap(o => [o.is.id, ...o.adimlar.map(a => a.is?.id).filter(Boolean) as string[]]));

  const sirada = acik
    .filter(i => i.kimde !== 'Kemal' && i.durum !== 'calisiyor' && !adimda.has(i.id))
    .sort((a, b) => zaman(a.tarih || a.guncellendi) - zaman(b.tarih || b.guncellendi));

  const senden = acik
    .filter(i => i.kimde === 'Kemal')
    .sort((a, b) => Number(b.durum === 'calisiyor') - Number(a.durum === 'calisiyor') || zaman(b.guncellendi || b.tarih) - zaman(a.guncellendi || a.tarih));

  // Kimde ne var: Kems önde, sonra çalışanı çok olan ajan, Kemal en sonda
  const m = new Map<string, KimdeSatiri>();
  for (const i of acik) {
    const s = m.get(i.kimde) ?? { kimde: i.kimde, calisiyor: [], sirada: [] };
    (i.durum === 'calisiyor' ? s.calisiyor : s.sirada).push(i);
    m.set(i.kimde, s);
  }
  const yer = (k: string) => (k === 'Kems' ? 0 : k === 'Kemal' ? 2 : 1);
  const kimde = [...m.values()].sort((a, b) =>
    yer(a.kimde) - yer(b.kimde) || b.calisiyor.length - a.calisiyor.length
    || (b.calisiyor.length + b.sirada.length) - (a.calisiyor.length + a.sirada.length) || a.kimde.localeCompare(b.kimde, 'tr'));

  return { kimde, oncelikler, sirada, senden };
}
