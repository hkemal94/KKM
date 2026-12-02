/**
 * Aile sayfasının üstündeki şerit (2 Aralık, Kemal, KKM gezisi 12. not): ailenin üyeleri
 * aynı ölçekte, tam boy, ayakları aynı çizgide yan yana. Ölçek künyedeki "Boy (cm)"dan
 * (`metadata.profile.boyCm`); boşsa varsayılan boy. Çizimi olan kişide tam boy çizimi
 * (`/viki/tamboy-…`), olmayanda ölçekli silüet.
 *
 * Saf iş, yalnız ekranda; kayda bir şey yazılmaz. Boy değerlerini ajans önerir, kayda
 * Kemal "Uygula"ya basınca girer.
 */

/** DENEME (Kemal onaylamadı): boyu yazılmamış yetişkinin ekrandaki boyu, cm */
export const VARSAYILAN_YETISKIN_BOYU = 170;
/** DENEME (Kemal onaylamadı): boyu yazılmamış çocuğun ekrandaki boyu, cm */
export const VARSAYILAN_COCUK_BOYU = 120;
/** DENEME (Kemal onaylamadı): bu yaşın altındaki kişi çocuk sayılır */
export const COCUK_YASI_SINIRI = 14;

/** Kabul edilen boy aralığı (cm); dışındaki yazı boy sayılmaz */
const EN_KISA = 40;
const EN_UZUN = 230;

/** Künyedeki "Boy (cm)" yazısı: "172", "172 cm", "1,72 m" değil — yalnız cm sayısı; okunamazsa boş */
export function boyOku(ham: string): number | undefined {
  const m = (ham || '').trim().match(/^(\d{2,3})(?:[.,]\d+)?\s*(?:cm)?$/i);
  if (!m) return undefined;
  const n = Number(m[1]);
  return n >= EN_KISA && n <= EN_UZUN ? n : undefined;
}

/** Görsel tam boy çizim mi (`/viki/tamboy-…`, 10 Kasım) */
export const tamBoyMu = (g: unknown): g is string => typeof g === 'string' && g.startsWith('/viki/tamboy-');

/** Kişinin tam boy çizimi: görsel listesindeki ilk `/viki/tamboy-…`; yoksa boş */
export const tamBoyGorseli = (images: unknown[] | undefined): string | undefined => (images || []).find(tamBoyMu);

export interface SeritBoyu {
  cm: number;
  /** 'kunye': künyedeki Boy (cm); 'varsayilan': yetişkin ya da çocuk varsayılanı */
  kaynak: 'kunye' | 'varsayilan';
}

/**
 * Şeritteki boy: künyede yazılıysa o; yoksa doğum yılına göre varsayılan (yaşı
 * `COCUK_YASI_SINIRI`'nın altındaysa çocuk). Hayatta olmayan ya da doğum yılı bilinmeyen
 * yetişkin sayılır. `yil`: yaşın hesaplandığı yıl (takvim yılı).
 */
export function seritBoyu(boyHam: string, dogumYili: number | undefined, olmus: boolean, yil: number): SeritBoyu {
  const yazili = boyOku(boyHam);
  if (yazili) return { cm: yazili, kaynak: 'kunye' };
  const cocuk = !olmus && dogumYili !== undefined && yil - dogumYili < COCUK_YASI_SINIRI;
  return { cm: cocuk ? VARSAYILAN_COCUK_BOYU : VARSAYILAN_YETISKIN_BOYU, kaynak: 'varsayilan' };
}

/** Çizimin içindeki figürün sınırları (görselin boyuna / enine oranla, 0–1) */
export interface FigurSiniri { ust: number; alt: number; sol: number; sag: number }

/** Ölçülemeyen çizim için (tam boy çizimlerin ortalama çerçevesi; 600×1200, ayaklar altta) */
export const VARSAYILAN_FIGUR: FigurSiniri = { ust: 0.15, alt: 0.955, sol: 0.2, sag: 0.8 };

/**
 * Figürün sınırları: zemin rengi (sol üst köşe) dışındaki piksellerin kapladığı alan.
 * `veri` RGBA dizisi (canvas `getImageData`). Satırda ya da sütunda `esik`ten az farklı
 * piksel varsa boş sayılır (kâğıt dokusu, gölge izi). Bir şey bulunamazsa boş döner.
 */
export function figurSiniriBul(veri: ArrayLike<number>, en: number, boy: number, esik = 3): FigurSiniri | undefined {
  if (en < 2 || boy < 2) return undefined;
  const r0 = veri[0], g0 = veri[1], b0 = veri[2];
  const satir = new Array<number>(boy).fill(0);
  const sutun = new Array<number>(en).fill(0);
  for (let y = 0; y < boy; y++) {
    for (let x = 0; x < en; x++) {
      const p = (y * en + x) * 4;
      if (Math.abs(veri[p] - r0) + Math.abs(veri[p + 1] - g0) + Math.abs(veri[p + 2] - b0) > 60) { satir[y]++; sutun[x]++; }
    }
  }
  const ilk = (d: number[]) => d.findIndex(n => n > esik);
  const son = (d: number[]) => d.length - 1 - [...d].reverse().findIndex(n => n > esik);
  const u = ilk(satir), s = ilk(sutun);
  if (u < 0 || s < 0) return undefined;
  const a = son(satir), g = son(sutun);
  if (a - u < boy * 0.2) return undefined;
  return { ust: u / boy, alt: (a + 1) / boy, sol: s / en, sag: (g + 1) / en };
}

/** Silüetin eni / boyu (figür 60×150 çizilir) */
export const SILUET_ORANI = 60 / 150;

/**
 * Geniş ekranda ölçek (piksel / cm): şerit sığsın diye en çok `enCok`; figürler ve
 * aralıklar `kullanilabilir` genişliğe sığacak kadar küçülür. `enler`: her figürün
 * cm başına eni (ör. boy × en/boy oranı), `sutunEnAz`: adın sığdığı en dar sütun (px).
 */
export function seritOlcegi(boylar: number[], oranlar: number[], kullanilabilir: number, aralik: number, sutunEnAz: number, enCok: number): number {
  const n = boylar.length;
  if (!n || kullanilabilir <= 0) return enCok;
  const yer = kullanilabilir - aralik * (n - 1);
  const toplamCm = boylar.reduce((t, b, i) => t + b * (oranlar[i] || SILUET_ORANI), 0);
  // Önce figürler sığsın; dar sütunlar en az `sutunEnAz` yer kaplar
  let s = Math.min(enCok, yer / toplamCm);
  for (let tur = 0; tur < 4; tur++) {
    const sabit = boylar.filter((b, i) => b * (oranlar[i] || SILUET_ORANI) * s < sutunEnAz);
    const kalanYer = yer - sabit.length * sutunEnAz;
    const kalanCm = boylar.reduce((t, b, i) => (b * (oranlar[i] || SILUET_ORANI) * s < sutunEnAz ? t : t + b * (oranlar[i] || SILUET_ORANI)), 0);
    if (!kalanCm || kalanYer <= 0) break;
    s = Math.min(enCok, kalanYer / kalanCm);
  }
  return Math.max(0.3, s);
}
