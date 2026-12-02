import type { Item } from '../types';

/**
 * İlham ansiklopedisi (2 Aralık, Kemal; KKM gezisi 23. not): İlham ve
 * kaynaklar altı bölüme ayrılır. Ajanlar işe başlamadan burayı okur.
 *
 * Bölüm iki yoldan gelir:
 * 1. Kemal kartta "Bölüme taşı"ya basınca kayda yazılan tek alan
 *    (`metadata.ilhamBolumu`). Varsa her zaman o geçer.
 * 2. Yoksa etiketlerden (ve varsa `metadata.kategori`dan) kelime eşlemesi.
 *    Etiketler yazıldığı sırayla okunur; ilk eşleşen etiket bölümü belirler.
 * Eşleşmeyen kayıt "Bölümsüz"de durur. Bu dosya saf fonksiyonlardır; kayda
 * yalnız ekrandaki "Taşı" düğmesi yazar (`bolumeTasi`).
 */

export type IlhamBolumu = 'moda' | 'oyun' | 'gorsel' | 'mimari' | 'ege' | 'tipografi';
export const BOLUMSUZ = 'bolumsuz' as const;
export type BolumAnahtari = IlhamBolumu | typeof BOLUMSUZ;

interface BolumTanimi {
  anahtar: IlhamBolumu;
  ad: string;
  /** Etiket içinde bütün kelime (ya da kelime öbeği) olarak aranır */
  kelimeler: string[];
}

export const BOLUMLER: BolumTanimi[] = [
  { anahtar: 'moda', ad: 'Moda ve merch', kelimeler: [
    'moda', 'merch', 'giyim', 'basics', 'varsity', 'preppy', 'streetwear', 'tişört', 't shirt', 'tshirt',
    'sweatshirt', 'hoodie', 'şapka', 'çanta', 'kumaş', 'forma', 'aksesuar', 'apparel', 'fashion', 'drop', 'koleksiyon'] },
  { anahtar: 'oyun', ad: 'Oyun arayüzü', kelimeler: [
    'oyun', 'oyun arayüzü', 'game', 'game ui', 'arayüz', 'ui', 'hud', 'menü', 'ikon', 'simge'] },
  { anahtar: 'gorsel', ad: 'Görsel dil', kelimeler: [
    'görsel dil', 'görsel', 'renk', 'palet', 'illüstrasyon', 'illustration', 'poster', 'grafik', 'desen',
    'doku', 'kolaj', 'fotoğraf', 'low poly', 'lowpoly', 'logo', 'branding'] },
  { anahtar: 'mimari', ad: 'Mimari ve mekân', kelimeler: [
    'mimari', 'mekân', 'mekan', 'iç mekân', 'interior', 'architecture', 'bina', 'yapı', 'cephe', 'otel', 'dükkân', 'dükkan'] },
  { anahtar: 'ege', ad: 'Ege ve ada hayatı', kelimeler: [
    'ege', 'ada', 'ada hayatı', 'deniz', 'liman', 'iskele', 'kıyı', 'sahil', 'zeytin', 'balık', 'köy', 'akdeniz', 'bozcaada', 'ayvacık'] },
  { anahtar: 'tipografi', ad: 'Tipografi', kelimeler: [
    'tipografi', 'typography', 'yazı tipi', 'font', 'harf', 'lettering', 'yazı'] }
];

export const BOLUM_ADI: Record<BolumAnahtari, string> = {
  ...(Object.fromEntries(BOLUMLER.map(b => [b.anahtar, b.ad])) as Record<IlhamBolumu, string>),
  bolumsuz: 'Bölümsüz'
};

export const bolumMu = (x: unknown): x is IlhamBolumu => typeof x === 'string' && BOLUMLER.some(b => b.anahtar === x);

/**
 * "Varsity & Preppy" → " varsity preppy " (küçük harf, harf dışı boşluk).
 * ı ile i bir sayılır: İngilizce etiket ("UI") Türkçe küçültmede "uı" olur.
 */
function sadelestir(s: string): string {
  return ` ${s.toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
}

/** Tek etiketin bölümü; eşleşmezse null */
export function etiketBolumu(etiket: string): IlhamBolumu | null {
  const e = sadelestir(etiket);
  if (e === '  ') return null;
  for (const b of BOLUMLER) {
    if (b.kelimeler.some(k => e.includes(sadelestir(k)))) return b.anahtar;
  }
  return null;
}

/** Kaydın bölümü: önce Kemal'in seçtiği, sonra etiket / kategori; yoksa "bolumsuz" */
export function ilhamBolumu(i: Pick<Item, 'tags' | 'metadata'>): BolumAnahtari {
  const m = (i.metadata || {}) as Record<string, unknown>;
  if (bolumMu(m.ilhamBolumu)) return m.ilhamBolumu;
  const adaylar = [...(i.tags || []), ...(typeof m.kategori === 'string' ? [m.kategori] : [])];
  for (const t of adaylar) {
    const b = typeof t === 'string' ? etiketBolumu(t) : null;
    if (b) return b;
  }
  return BOLUMSUZ;
}

/** Kayıtlar bölüm bölüm (sıra korunur); bütün bölümler ve "bolumsuz" anahtarı her zaman var */
export function bolumlereAyir<T extends Pick<Item, 'tags' | 'metadata'>>(liste: T[]): Record<BolumAnahtari, T[]> {
  const sonuc = Object.fromEntries([...BOLUMLER.map(b => b.anahtar), BOLUMSUZ].map(k => [k, [] as T[]])) as Record<BolumAnahtari, T[]>;
  for (const i of liste) sonuc[ilhamBolumu(i)].push(i);
  return sonuc;
}

/**
 * "Bölüme taşı" (Kemal basınca): kayda yazılacak yeni hâl. Yalnız
 * `metadata.ilhamBolumu` değişir; bölüm zaten kayıtta yazılıysa null döner
 * (ikinci basış bir şey yazmaz). undefined alan üretmez.
 */
export function bolumeTasi(i: Item, bolum: IlhamBolumu, zaman = Date.now()): Item | null {
  if (!bolumMu(bolum)) return null;
  const m = (i.metadata || {}) as Record<string, unknown>;
  if (m.ilhamBolumu === bolum) return null;
  return { ...i, metadata: { ...m, ilhamBolumu: bolum }, updatedAt: zaman };
}
