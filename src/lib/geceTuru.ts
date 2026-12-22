import { base64Coz } from './oyunAyarlari';
import { AJANS_DEPOSU } from './ajansDeposu';
import { ajansDosyasiOku } from './ajansOkuma';

/**
 * Gece turunun özeti (12 Kasım, Kemal: "sabahları bana bir tepside sunsun").
 *
 * Her gece tek tur çalışır; ajansın `araclar/gece_turu.py` aracı turun
 * sonucunu `kkm/gece-turu.json`'a yazar: hangi ajan ne getirdi, kim iş
 * bulamadı, günün görselleri. Görseller ana dalda değil, `gorselDali`
 * dalında durur. KKM yalnız okur; kayda hiçbir şey yazılmaz.
 */

export const GECE_TURU_YOLU = 'kkm/gece-turu.json';

export interface TurAjani { ajan: string; durum: 'uretti' | 'is-yok' | 'atlandi'; ozet?: string; oneri?: string }
/**
 * `onizleme` (3 Aralık, Kemal: "KKM yavaşladı"): aynı daldaki küçük kopya (≤200 KB JPEG).
 * Küçük resimler onu indirir; büyük hâl (`yol`) yalnız görsele basınca iner. Eski turlarda yok.
 */
export interface TurGorseli { yol: string; onizleme?: string; baslik?: string; ajan?: string; oneri?: string }
/** `aracHaklari` (2 Aralık): limit uyarısı varsa turun özetine düşen tek satır, satırlar " · " ile birleşik; eski turlarda yok */
export interface GeceTuru { tarih: string; ajanlar: TurAjani[]; gorseller: TurGorseli[]; aracHaklari?: string }
export interface GeceTuruDosyasi { turlar: GeceTuru[]; gorselDali: string; guncellendi?: string }

/** Ajan dosyasının adından okunur ad (kadro, 2 Kasım) */
export const AJAN_ADLARI: Record<string, string> = {
  kems: 'Kems',
  'lore-arastirmacisi': 'Lore Araştırmacısı',
  'viki-editoru': 'Viki Editörü',
  'kanon-denetcisi': 'Kanon Denetçisi',
  'harita-ajani': 'Harita Ajanı',
  'video-yapimcisi': 'Video Yapımcısı',
  'video-editoru': 'Video Editörü',
  'sosyal-medya-stratejisti': 'Sosyal Medya Stratejisti',
  'sosyal-medya-yapimcisi': 'Sosyal Medya Yapımcısı',
  'sosyal-medya-dagitimcisi': 'Sosyal Medya Dağıtımcısı',
  'merch-konseptcisi': 'Merch Konseptçisi',
  'merch-tasarimcisi': 'Merch Tasarımcısı',
  illustrator: 'İllüstratör',
  'bulten-ajani': 'Bülten Ajanı',
  'oyun-tasarimcisi': 'Oyun Tasarımcısı',
  'oyun-gelistiricisi': 'Oyun Geliştiricisi',
  'kod-bakimcisi': 'Kod Bakımcısı',
  'kod-gelistiricisi': 'Kod Geliştiricisi',
  'magaza-hazirlikcisi': 'Mağaza Hazırlıkçısı',
  'marka-tasarimcisi': 'Marka Tasarımcısı',
  'karakter-sanatcisi': '3B Sanatçı',
  'ses-tasarimcisi': 'Ses Tasarımcısı',
};
export const ajanAdi = (ad: string) => AJAN_ADLARI[ad] || ad;

export async function geceTurunuOku(anahtar: string): Promise<GeceTuruDosyasi | null> {
  try {
    const d = await ajansDosyasiOku(anahtar, GECE_TURU_YOLU);
    const j = JSON.parse(base64Coz(d.content || '')) as Partial<GeceTuruDosyasi>;
    const turlar = Array.isArray(j.turlar) ? j.turlar.filter(t => t && typeof t.tarih === 'string') : [];
    return {
      turlar: turlar.map(t => ({ tarih: t.tarih, ajanlar: Array.isArray(t.ajanlar) ? t.ajanlar : [], gorseller: Array.isArray(t.gorseller) ? t.gorseller : [], ...(typeof t.aracHaklari === 'string' && t.aracHaklari.trim() ? { aracHaklari: t.aracHaklari } : {}) }))
        .sort((a, b) => b.tarih.localeCompare(a.tarih)),
      gorselDali: typeof j.gorselDali === 'string' ? j.gorselDali : 'gece-turu-gorseller',
      guncellendi: j.guncellendi,
    };
  } catch {
    return null; // ilk tur henüz çalışmadı
  }
}

/**
 * Hangi dosya indirilecek: küçük yerde (tepsi, galeri ızgarası) önizleme varsa o,
 * yoksa asıl görsel; büyük hâlde her zaman asıl görsel.
 */
export function gorselYolu(g: Pick<TurGorseli, 'yol' | 'onizleme'>, boy: 'kucuk' | 'buyuk'): string {
  if (boy === 'kucuk' && typeof g.onizleme === 'string' && g.onizleme.trim()) return g.onizleme.trim().replace(/^\/+/, '');
  return g.yol;
}

/**
 * Görsel kuyruğu (3 Aralık, Kemal: "KKM yavaşladı"; önce yazılar, sonra resimler).
 * Kapı kapalıyken hiçbir iş başlamaz; açılınca aynı anda en çok `enCok` iş yürür,
 * biten işin yerine sıradaki girer. Saf: saat ve ağ bilmez (test `geceTuru.test.ts`).
 */
export function kuyrukKur(enCok: number) {
  let acik = false;
  let calisan = 0;
  const bekleyen: Array<() => void> = [];
  const yurut = () => {
    while (acik && calisan < enCok && bekleyen.length) {
      calisan++;
      bekleyen.shift()!();
    }
  };
  return {
    ekle<T>(is: () => Promise<T>): Promise<T> {
      return new Promise<T>((coz, red) => {
        bekleyen.push(() => {
          Promise.resolve().then(is).then(coz, red).finally(() => { calisan--; yurut(); });
        });
        yurut();
      });
    },
    /** Kapıyı açar; ikinci kez açmak bir şey değiştirmez */
    ac() { acik = true; yurut(); },
    durum: () => ({ acik, calisan, bekleyen: bekleyen.length }),
  };
}

/** Aynı anda en çok 2 görsel iner */
const GORSEL_KUYRUGU = kuyrukKur(2);
/** Yazılar okunmasa da ilk görsel en geç sayfa açıldıktan bu kadar sonra iner */
const EN_GEC_BEKLEME_MS = 3000;
let beklemeKuruldu = false;
function beklemeyiKur() {
  if (beklemeKuruldu) return;
  beklemeKuruldu = true;
  const gecen = typeof performance !== 'undefined' ? performance.now() : EN_GEC_BEKLEME_MS;
  setTimeout(() => GORSEL_KUYRUGU.ac(), Math.max(0, EN_GEC_BEKLEME_MS - gecen));
}
/** Ajansın yazıları okundu (ya da okunamadı): görseller inmeye başlayabilir */
export function yazilarHazir() { GORSEL_KUYRUGU.ac(); }

/** Gizli depodaki görsel: anahtarla indirilir, tarayıcıda geçici adres olur (bellekte tutulur) */
const gorselOnbellek = new Map<string, Promise<string>>();
export function gorselAdresi(anahtar: string, dal: string, yol: string): Promise<string> {
  const k = `${dal}:${yol}`;
  let p = gorselOnbellek.get(k);
  if (!p) {
    beklemeyiKur();
    p = GORSEL_KUYRUGU.ekle(() => fetch(`https://api.github.com/repos/${AJANS_DEPOSU}/contents/${yol.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(dal)}`, {
      headers: { Accept: 'application/vnd.github.raw', Authorization: `Bearer ${anahtar}`, 'X-GitHub-Api-Version': '2022-11-28' },
    }).then(async r => {
      if (!r.ok) throw new Error(`görsel okunamadı (${r.status})`);
      return URL.createObjectURL(await r.blob());
    }));
    p.catch(() => gorselOnbellek.delete(k));
    gorselOnbellek.set(k, p);
  }
  return p;
}

/** "13 Kasım Cuma" */
export const turGunuYazi = (tarih: string) => {
  const [y, a, g] = tarih.split('-').map(Number);
  return new Date(y, a - 1, g).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
};
