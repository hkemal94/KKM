import { base64Coz, dosyaYoksa, github } from './oyunAyarlari';
import { AJANS_DEPOSU } from './ajansDeposu';
import { ajansDosyasiOku, type OkumaSecenegi } from './ajansOkuma';
import { otomatikHaklariCoz, type AracHakki } from './aracHaklari';

/**
 * Kimde ne var (2 Kasım, yol haritası 3. adım; 9. adımdan beri işlerin tek
 * kaynağı, Ajans Panosu kapandı; Kemal'in yerleşimi, Tur 8:
 * "kimde ne var listesi: ne, kimde, durum, kanıt").
 *
 * İşleri Kems (ajansın ana oturumu) ajansın gizli deposuna `kkm/isler.json`
 * olarak yazar (`araclar/isler.py`); KKM yalnız okur, kayda hiçbir şey
 * yazmaz. Biten iş kanıtla kapanır: kanıtı bir GitHub PR'ıysa ve PR
 * birleştiyse iş ekranda "bitti" görünür (dosya sonra güncellenir).
 */

export const ISLER_YOLU = 'kkm/isler.json';

export type IsDurumu = 'yeni' | 'goruldu' | 'calisiyor' | 'bitti';

export interface AjansIsi {
  id: string;
  metin: string;
  konu?: string;
  durum: IsDurumu;
  /** "Kemal", "Kems" ya da ajan dosyasının adı (ör. kod-gelistiricisi) */
  kimde: string;
  not?: string;
  /** PR, makbuz ya da dosya bağlantısı */
  kanit?: string;
  /**
   * İsteğe bağlı (3 Kasım): işin doğduğu istek ya da Düzenle notu. Değer
   * isteğin kimliği ya da Onay bekleyenler satırının anahtarı
   * (`oneri:…`, `ajan:…`, `is:…`, `karar:…`); aşamalar bununla okunur (`lib/ajansta.ts`).
   */
  kaynak?: string;
  /** 1 acil, 2 sırada, 3 sonra (22 Aralık; isteğe bağlı, yalnız ajans yazar) */
  oncelik?: number;
  tarih?: string;
  guncellendi?: string;
  /** Şu an çalışılıyorsa başlama anı (UTC ISO); yoksa iş "şu an" sayılmaz (`suAnMi`) */
  basladi?: string;
  /** Şu an ne yapıldığı, ekranda gösterilecek kısa cümle (isteğe bağlı) */
  suan?: string;
  bitti?: string;
}

/** Limit uyarısı (2 Kasım, Kemal: "Kems bildirsin"); KKM sınırı okuyamaz, Kems yazar */
export interface LimitUyarisi { uyari: string; tarih: string }

/** Çalışma düzeni (22 Aralık, Kemal: "mesai modu"): mesaide ajanlar iş gelince, gecede zamanlayıcıyla çalışır. Kems yazar. */
export type CalismaModu = 'mesai' | 'gece';

export interface IsDosyasi { guncellendi: string; isler: AjansIsi[]; limit?: LimitUyarisi; /** Kendiliğinden okunan haklar (`limit.haklar`, ör. Antigravity); eski dosyada boş */ haklar: AracHakki[]; /** Yazılmamışsa ya da tanınmıyorsa gece */ mod: CalismaModu }

const DURUMLAR = new Set<IsDurumu>(['yeni', 'goruldu', 'calisiyor', 'bitti']);

/** Ajansın iş dosyasını okur; dosya yoksa null. Anahtar depoyu göremiyorsa hata. */
export async function isleriOku(anahtar: string, secenek?: OkumaSecenegi): Promise<IsDosyasi | null> {
  try {
    const d = await ajansDosyasiOku(anahtar, ISLER_YOLU, secenek);
    const j = JSON.parse(base64Coz(d.content || '')) as Partial<IsDosyasi>;
    const isler = (Array.isArray(j.isler) ? j.isler : [])
      .filter((i): i is AjansIsi => !!i && typeof i.id === 'string' && typeof i.metin === 'string')
      .map(i => ({ ...i, durum: DURUMLAR.has(i.durum) ? i.durum : 'yeni', kimde: i.kimde || 'Kems' }));
    const limit = j.limit && typeof j.limit.uyari === 'string' && j.limit.uyari.trim() ? { uyari: j.limit.uyari, tarih: j.limit.tarih || '' } : undefined;
    const mod: CalismaModu = (j.mod as { ad?: unknown } | undefined)?.ad === 'mesai' ? 'mesai' : 'gece';
    return { guncellendi: j.guncellendi || '', isler, haklar: otomatikHaklariCoz((j.limit as { haklar?: unknown } | null | undefined)?.haklar), mod, ...(limit ? { limit } : {}) };
  } catch (e) {
    return dosyaYoksa(anahtar, AJANS_DEPOSU, e, null);
  }
}

/** "https://github.com/sahip/depo/pull/12" → { sahip, depo, no } */
export function prAdresi(kanit?: string): { sahip: string; depo: string; no: number } | null {
  const m = (kanit || '').match(/github\.com\/([^/\s]+)\/([^/\s]+)\/pull\/(\d+)/i);
  return m ? { sahip: m[1], depo: m[2], no: Number(m[3]) } : null;
}

/** Kanıt PR'ı birleşti mi; okunamazsa null (ekranda yalnız gösterilmez) */
export async function prBirlestiMi(anahtar: string, kanit: string): Promise<boolean | null> {
  const p = prAdresi(kanit);
  if (!p) return null;
  try {
    const d = await github<{ merged?: boolean }>(anahtar, `/repos/${p.sahip}/${p.depo}/pulls/${p.no}`);
    return !!d.merged;
  } catch { return null; }
}

/** Ajan dosyası adını okunur ada çevirir ("kod-gelistiricisi" → "Kod Geliştiricisi") */
const AJAN_ADLARI: Record<string, string> = {
  'video-yapimcisi': 'Video Yapımcısı', 'video-editoru': 'Video Editörü',
  'sosyal-medya-stratejisti': 'Sosyal Medya Stratejisti', 'sosyal-medya-yapimcisi': 'Sosyal Medya Yapımcısı',
  'sosyal-medya-dagitimcisi': 'Sosyal Medya Dağıtımcısı', 'merch-konseptcisi': 'Merch Konseptçisi',
  'merch-tasarimcisi': 'Merch Tasarımcısı', illustrator: 'İllüstratör', 'lore-arastirmacisi': 'Lore Araştırmacısı',
  'viki-editoru': 'Viki Editörü', 'kanon-denetcisi': 'Kanon Denetçisi', 'harita-ajani': 'Harita Ajanı',
  'bulten-ajani': 'Bülten Ajanı', 'oyun-tasarimcisi': 'Oyun Tasarımcısı', 'oyun-gelistiricisi': 'Oyun Geliştiricisi',
  'kod-bakimcisi': 'Kod Bakımcısı', 'kod-gelistiricisi': 'Kod Geliştiricisi',
  'magaza-hazirlikcisi': 'Mağaza Hazırlıkçısı', 'marka-tasarimcisi': 'Marka Tasarımcısı', 'karakter-sanatcisi': '3B Sanatçı',
  'ses-tasarimcisi': 'Ses Tasarımcısı'
};
/** Kadrodaki ajan dosyalarının adları (Yapılacak ekle'de isteğe bağlı seçim için) */
export const AJAN_DOSYALARI = Object.keys(AJAN_ADLARI);
/**
 * Ajans dışı araçlar (9 Aralık, entegrasyon): Onay bekleyenler'deki satırın `ajan` alanı bunlardan
 * biriyse kaynak rozeti görünür. Ajan kadrosuna girmez (Yapılacak ekle'de seçilmez).
 */
export const DIS_ARACLAR: Record<string, string> = { antigravity: 'Antigravity', gemini: 'Gemini', pomelli: 'Pomelli', flow: 'Flow' };
export const disAracAdi = (k?: string): string | null => (k ? DIS_ARACLAR[k.toLowerCase()] ?? null : null);
export const kimdeAdi = (k: string) => (k === 'Kemal' ? 'Sende' : AJAN_ADLARI[k] || disAracAdi(k) || k);

export const DURUM_ADI: Record<IsDurumu, string> = { yeni: 'Yeni', goruldu: 'Görüldü', calisiyor: 'Çalışıyor', bitti: 'Bitti' };

/**
 * Gerçekten şu an çalışılan iş: durumu çalışıyor ve başlama anı yazılı (22 Aralık, Kemal: ajanları tek tek izlemek).
 * Kemal yazan iş ajan işi değildir.
 */
export const suAnMi = (i: AjansIsi) => i.durum === 'calisiyor' && i.kimde !== 'Kemal' && !!Date.parse(String(i.basladi || ''));
/** Başlayalı bu kadar geçen iş güncel sayılmaz: ajan bitirdiğini yazmadan kapanmış olabilir (23 Aralık) */
export const YANIT_SINIRI_MS = 6 * 3_600_000;
export const yanitYokMu = (basladi: string, simdi = Date.now()) => simdi - Date.parse(basladi) > YANIT_SINIRI_MS;
/** Durumun ekrandaki adı; başlamamış "çalışıyor" sırada demektir */
export const durumAdi = (i: AjansIsi) => (i.durum === 'calisiyor' && !suAnMi(i) ? 'Sırada' : DURUM_ADI[i.durum]);

/**
 * Ekrandaki öbekler: ajansta olanlar ve bitenler. Kemal yazan açık iş buradan gösterilmez; Kemal'den
 * beklenenin tek yeri Yapılacaklar tablosu (22 Aralık).
 */
export function oebekle(isler: AjansIsi[], birlesen: Set<string>) {
  const bittiMi = (i: AjansIsi) => i.durum === 'bitti' || (birlesen.has(i.id) && !suAnMi(i));
  const acik = isler.filter(i => !bittiMi(i));
  return {
    ajansta: acik.filter(i => i.kimde !== 'Kemal'),
    // 3 Kasım (Kemal): biten işlerin hepsi, en yeni üstte (ekranda açılır-kapanır kutuda)
    biten: isler.filter(bittiMi).sort((a, b) => bitisZamani(b) - bitisZamani(a))
  };
}

/**
 * Kategoriye göre öbekler (3 Kasım, Kemal): işin `konu` alanı ("1 · KKM hataları"
 * … "7 · Ajans düzeni"). Başında numara olanlar numara sırasıyla, numarasız
 * konular ardından abece sırasıyla, konusuz işler en sonda "Diğer".
 */
export const DIGER_KONU = 'Diğer';
export function konulara(isler: AjansIsi[]): Array<{ konu: string; isler: AjansIsi[] }> {
  const m = new Map<string, AjansIsi[]>();
  for (const i of isler) {
    const k = i.konu?.trim() || DIGER_KONU;
    m.set(k, [...(m.get(k) || []), i]);
  }
  const no = (k: string) => { const r = k.match(/^\s*(\d+)/); return r ? Number(r[1]) : null; };
  const sira = (k: string) => (k === DIGER_KONU ? 2 : no(k) === null ? 1 : 0);
  return [...m.entries()]
    .sort(([a], [b]) => sira(a) - sira(b) || (no(a) ?? 0) - (no(b) ?? 0) || a.localeCompare(b, 'tr'))
    .map(([konu, l]) => ({ konu, isler: l }));
}

/** Biten işin kapanış zamanı (ms; bilinmiyorsa 0) */
export const bitisZamani = (i: AjansIsi) => Date.parse(i.bitti || i.guncellendi || i.tarih || '') || 0;
