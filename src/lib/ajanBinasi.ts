import { buGece, DIS_KADRO, HATLAR, KEMS, VARSAYILAN_TUR_SAATI, type AjanBilgisi, type Zamanlayici } from './ajanlar';
import { bitisZamani, yanitYokMu, type AjansIsi } from './isler';
import { calisiyorMu, kisaMetin, kisiyeCevir, saatYazisi, type AjanKarti, type Izleme, type KisiIsi } from './kimdeNeVar';

/**
 * Ajanların binası (23 Aralık, Kemal: "ajanların ne yaptığını göremiyorum"): kat kat ajanlar, her odada ajanın o anki
 * hâli. Kural burada yok: işler ve sıra `kimdeNeVar.ts`'ten, bu gece çalışacaklar `ajanlar.ts` → `buGece`'den gelir.
 * Kadro sabit değildir; ajansın dosyalarındaki ajanlar, Kems ve dış kadro. Saf iş, hiçbir yere yazılmaz.
 */
export type OdaDurumu = 'calisiyor' | 'yanitsiz' | 'gece' | 'kosul' | 'ustlendi' | 'bosta' | 'okunamadi';
export interface Oda {
  kod: string;
  ad: string;
  durum: OdaDurumu;
  /** Şu an yaptığı (çalışıyor ya da yanıtsız) */
  is?: string;
  basladi?: string;
  /** Aynı anda süren öbür işleri */
  baskaIs: number;
  /** Üstlendiği, şu an çalışmadığı işlerin sayısı ve ilki */
  ustlendi: number;
  ilkIs?: string;
  oncelik: number;
}
export interface Kat { kod: string; ad: string; odalar: Oda[] }

const KATLAR: Array<[string, string]> = [['kod', 'Kod'], ['oyun', 'Oyun'], ['medya', 'Medya'], ['marka', 'Marka ve merch'], ['evren', 'Evren'], ['diger', 'Diğer']];
const HAT_KATI: Record<string, string> = {
  Yönetim: 'kod', Kod: 'kod', 'Tarayıcı işleri': 'kod', Oyun: 'oyun', Video: 'medya', 'Sosyal medya': 'medya',
  Merch: 'marka', Görsel: 'marka', 'Görsel ve ses': 'marka', Evren: 'evren', Harita: 'evren', Bülten: 'evren'
};
/** Hattı yazılmamış yeni ajan: dosya adındaki kelimeden */
const AD_KATI: Array<[RegExp, string]> = [
  [/oyun|ses-|karakter|magaza/, 'oyun'], [/video|sosyal|medya|icerik/, 'medya'], [/merch|marka|logo|illust|gorsel/, 'marka'],
  [/lore|viki|kanon|harita|bulten|kitap|evren/, 'evren'], [/kod|site|test/, 'kod']
];
export function ajaninKati(ad: string, hat?: string): string {
  return HAT_KATI[hat || ''] || HAT_KATI[HATLAR[ad]?.hat || ''] || AD_KATI.find(([r]) => r.test(ad))?.[1] || 'diger';
}

/** Odada bundan uzun üstlenilen iş yazılmaz (yarıda kesilmesin); sayısı yazar, tamamı kartta */
const ODA_SINIRI = 90;
/** İşin ilk parçası, "…" olmadan: ilk cümle; uzunsa son doğal yerinde (virgül, tire, parantez) biter */
export function odaMetni(metin: string): string {
  const ilk = kisaMetin(metin, 100_000);
  if (ilk.length <= 70) return ilk;
  const kes = [...ilk.matchAll(/,\s|\s[–—-]\s|\s\(/g)].map(m => m.index).filter(n => n >= 14 && n <= 70).pop();
  return kes ? ilk.slice(0, kes) : ilk;
}
const isYazisi = (i: KisiIsi) => (i.basladi && typeof i.is?.suan === 'string' && i.is.suan.trim()) || odaMetni(i.satir ? i.satir.title : i.metin);

function oda(kod: string, ad: string, k: AjanKarti | undefined, izleme: Izleme | null, zaman: Zamanlayici | null, simdi: number): Oda {
  const temel = { kod, ad, baskaIs: 0, ustlendi: k?.ustlendi.length ?? 0, oncelik: k?.ustlendi[0]?.oncelik ?? 9 };
  if (!izleme) return { ...temel, durum: 'okunamadi' };
  const ilkIs = k?.ustlendi[0] && isYazisi(k.ustlendi[0]);
  const ilk = ilkIs ? { ilkIs } : {};
  if (k?.suan.length) {
    const taze = k.suan.filter(i => !yanitYokMu(i.basladi!, simdi));
    // En son başlanan; hepsi eskiyse yanıtsız
    const i = (taze.length ? taze : k.suan)[(taze.length || k.suan.length) - 1];
    return { ...temel, ...ilk, durum: calisiyorMu(k, simdi) ? 'calisiyor' : 'yanitsiz', is: isYazisi(i), basladi: i.basladi, baskaIs: Math.max(0, taze.length - 1) };
  }
  return { ...temel, ...ilk, durum: (zaman && buGece(zaman, kod, new Date(simdi))) || (temel.ustlendi ? 'ustlendi' : 'bosta') };
}

/**
 * Dolu katlar, yukarıdan aşağı. `ajanlar` okunamadıysa null: izlemenin kendi kadrosu kullanılır. İş listesinde adı geçip
 * ajan dosyası olmayan da işi varsa kendi katında görünür ki sayılar tutsun.
 */
export function binaKur(ajanlar: AjanBilgisi[] | null, izleme: Izleme | null, zaman: Zamanlayici | null, simdi = Date.now()): Kat[] {
  const kart = new Map((izleme?.ajanlar || []).map(k => [k.kim, k]));
  const kadro = new Map<string, { ad: string; hat?: string }>();
  const ekle = (a: AjanBilgisi) => kadro.set(a.ad, { ad: kart.get(a.ad)?.ad ?? (a.ad === 'Kems' ? 'Kems' : a.baslik), hat: a.hat });
  ekle(KEMS);
  (ajanlar || []).forEach(ekle);
  DIS_KADRO.forEach(ekle);
  for (const k of izleme?.ajanlar || []) if (!kadro.has(k.kim) && (!ajanlar || k.suan.length || k.ustlendi.length)) kadro.set(k.kim, { ad: k.ad });
  const odalar = [...kadro].map(([kod, a]) => ({ kat: ajaninKati(kod, a.hat), oda: oda(kod, a.ad, kart.get(kod), izleme, zaman, simdi) }));
  return KATLAR.map(([kod, ad]) => ({ kod, ad, odalar: odalar.filter(o => o.kat === kod).map(o => o.oda) })).filter(k => k.odalar.length);
}

export interface BitenSatiri { id: string; metin: string; kim: string; saat: string }
/** Bugün (yerel gün) biten ajan işleri, en yeni üstte */
export function bugunBiten(biten: AjansIsi[], izleme: Izleme, simdi = Date.now()): BitenSatiri[] {
  const gun = new Date(simdi).toDateString();
  return biten.filter(i => i.kimde !== 'Kemal' && new Date(bitisZamani(i)).toDateString() === gun).map(i => {
    const kim = kisiyeCevir(i.kimde);
    const zaman = [i.bitti, i.guncellendi].find(z => !!Date.parse(z || ''));
    return { id: i.id, metin: odaMetni(i.metin), kim: izleme.ajanlar.find(k => k.kim === kim)?.ad ?? kim, saat: zaman?.includes('T') ? saatYazisi(zaman, simdi) : '' };
  });
}

/** "Bu gece 03:00, 2 iş üstlendi"; işi olan ajan boşta değildir */
export function odaYazisi(o: Oda, turSaati = VARSAYILAN_TUR_SAATI): string {
  if (o.durum === 'okunamadi') return 'İşleri okunamadı';
  const hal = o.durum === 'gece' ? `Bu gece ${turSaati}` : o.durum === 'kosul' ? 'Bu gece, iş varsa' : o.durum === 'bosta' ? 'Boşta' : '';
  return [hal, o.ustlendi ? `${o.ustlendi} iş üstlendi` : ''].filter(Boolean).join(', ');
}
export const odadakiIlkIs = (o: Oda) => (o.ilkIs && o.ilkIs.length <= ODA_SINIRI ? o.ilkIs : undefined);

/** Satır başına en çok `enCok`, dengeli bölünmüş: 5 oda, en çok 3 → [3, 2]; 4 → [2, 2] */
export function satirlaraBol<T>(l: T[], enCok: number): T[][] {
  const n = Math.ceil(l.length / enCok);
  const s: T[][] = [];
  for (let i = 0, bas = 0; i < n; i++) { const boy = Math.ceil((l.length - bas) / (n - i)); s.push(l.slice(bas, bas + boy)); bas += boy; }
  return s;
}
