import type { TakipSatiri } from './ajansta';
import { AJAN_DOSYALARI, kimdeAdi, type AjansIsi } from './isler';
import { kemaldeMi } from './oyundaBekleyenler';
import { fazAdi, gonderiKovasi, type YapilacakSatiri } from './yapilacaklar';

/**
 * Kimde ne var (22 Aralık, Kemal: "ajansta olanları ajan ajan listelenecek ve önceliklerine göre listelenecek bir
 * hale getirir misin"). Yapılacaklar tablosunda ajansta duran satırlar ile ajansın iş listesindeki
 * (`kkm/isler.json`) açık işler tek listede, kişi kişi. Saf iş; hiçbir yere yazılmaz.
 *
 * - Öncelik: işte `oncelik` (1 acil, 2 sırada, 3 sonra), tabloda satırın fazı (1–3). Kişinin işleri: önce çalışılan,
 *   sonra 1, 2, 3, önceliksiz; eşitse eskisi önde.
 * - Aynı iş iki yerdeyse bir kez görünür. Yalnız kesin bağ sayılır (`isinSatiri`); emin olunamayan ayrı kalır.
 * - Park'taki satırlar ve bekletilen işler girmez.
 */
export type Oncelik = 1 | 2 | 3;
/** Kişi: `Kemal`, `Kems`, `Kol`, ajan dosyasının adı ya da `sahipsiz` (tabloda henüz üstlenilmemiş) */
export const SAHIPSIZ = 'sahipsiz';

export interface KisiIsi {
  anahtar: string;
  kisa: string;
  /** Tamamı: basınca okunur */
  metin: string;
  calisiyor: boolean;
  oncelik?: Oncelik;
  /** Önceliğin nereden geldiği, okunur yazı ("Faz 1 · Şimdi") */
  oncelikKaynagi?: string;
  zaman: number;
  is?: AjansIsi;
  satir?: YapilacakSatiri;
  takip?: TakipSatiri;
}
export interface Kisi { kim: string; ad: string; isler: KisiIsi[]; calisan: number }
export interface KimdeNeVarListesi { ajanlar: Kisi[]; kol?: Kisi; sende?: Kisi; sahipsiz?: Kisi; toplam: number }

const oncelikOku = (v: unknown): Oncelik | undefined => { const n = Number(v); return n === 1 || n === 2 || n === 3 ? n : undefined; };

/** Tablodaki "kim" yazısı → kişi: ajanın okunur adı da dosya adı da tutar */
export function kisiyeCevir(kim: string): string {
  const k = kim.trim();
  const sade = k.toLocaleLowerCase('tr');
  if (sade === 'kol' || sade === 'ajan kolu') return 'Kol';
  if (sade === 'kems' || sade === 'ceo') return 'Kems';
  if (sade === 'kemal') return 'Kemal';
  return AJAN_DOSYALARI.find(a => a === k.toLowerCase() || kimdeAdi(a).toLocaleLowerCase('tr') === sade) || k;
}
export const kisiAdi = (k: string) => (k === 'Kol' ? 'Ajan Kolu' : k === 'Kemal' ? 'Senden beklenen' : k === SAHIPSIZ ? 'Henüz üstlenilmedi' : kimdeAdi(k));

const KOD = /\b[A-Z]\d{2,3}\b/g;
/** Karşılaştırma için kelimeler: en az dört harfli, ekler sayılmasın diye ilk dört harfi */
const kelimeler = (m: string) => new Set((m.toLocaleLowerCase('tr').match(/\p{L}{4,}/gu) || []).map(k => k.slice(0, 4)));
/** İki kısa yazı aynı işi mi anlatıyor: kısasının kelimelerinin en az yarısı ötekinde */
function ayniIsMi(a: string, b: string): boolean {
  const [x, y] = [kelimeler(a), kelimeler(b)].sort((p, q) => p.size - q.size);
  const ortak = [...x].filter(k => y.has(k)).length;
  return ortak > 0 && ortak * 2 >= x.size;
}
/**
 * İşin tablodaki satırı; emin olunamazsa null (iki yerde ayrı görünür). Kesin olan: işin kaynağı satırın kodu ya da
 * metni kodla başlıyor ("W05: …"). Metin kodu yalnız kaynak gösteriyorsa ("tablo W05", "(Kemal 1 Ocak, W05)") iş o
 * satırdan doğmuş başka bir iş olabilir: başlıklar da benzemeli. Metinde birden çok kod varsa bakılmaz.
 */
export function isinSatiri(is: Pick<AjansIsi, 'metin' | 'kaynak'>, kodla: Map<string, YapilacakSatiri>): YapilacakSatiri | null {
  const kaynak = kodla.get((is.kaynak || '').trim().replace(/^tablo[: ]\s*/i, ''));
  if (kaynak) return kaynak;
  const kodlar = new Set(is.metin.match(KOD) || []);
  if (kodlar.size !== 1) return null;
  const [kod] = kodlar;
  const s = kodla.get(kod);
  if (!s) return null;
  if (new RegExp(`^${kod}\\s*:`).test(is.metin)) return s;
  return new RegExp(`\\btablo ${kod}\\b|\\(Kemal[^()]*, ${kod}[;)]`).test(is.metin) && ayniIsMi(kisaMetin(is.metin), s.title) ? s : null;
}

/** Uzun iş metninin ilk anlamlı parçası: baştaki kod ve parantezler atılır, ilk iki nokta ya da cümlede kesilir */
export function kisaMetin(metin: string, enFazla = 90): string {
  const duz = metin.replace(/\s+/g, ' ').trim().replace(/^[A-Z]\d{2,3}\s*:\s*/, '');
  let sade = duz;
  for (let onceki = ''; onceki !== sade;) { onceki = sade; sade = sade.replace(/\s*\([^()]*\)/g, ''); }
  sade = sade.trim() || duz;
  const kes = [...sade.matchAll(/[:;.!?](?=\s|$)/g)].find(m => m.index >= 14);
  const ilk = kes ? sade.slice(0, kes.index) : sade;
  return ilk.length <= enFazla ? ilk : `${ilk.slice(0, enFazla).replace(/\s+\S*$/, '').replace(/[\s,;:–-]+$/, '')}…`;
}

const sirala = (a: KisiIsi, b: KisiIsi) =>
  Number(b.calisiyor) - Number(a.calisiyor) || (a.oncelik ?? 9) - (b.oncelik ?? 9) || (a.zaman || Infinity) - (b.zaman || Infinity) || a.kisa.localeCompare(b.kisa, 'tr');
const enOnce = (k: Kisi) => Math.min(...k.isler.map(i => i.oncelik ?? 9));

/**
 * `isler`: açık işler (bitenler, bekletilenler ve kapatılanlar çıkarılmış). `satirlar`: tablonun bütün satırları.
 * `takip`: Kemal'in istekleri ve Düzenle notları; bağlı işi olanın aşaması o işte, olmayan "Henüz üstlenilmedi"de.
 */
export function kimdeNeVar(isler: AjansIsi[], satirlar: YapilacakSatiri[], takip: TakipSatiri[] = []): KimdeNeVarListesi {
  const tabloda = satirlar.filter(s => { const k = gonderiKovasi(s); return kemaldeMi(s) || k === 'ajansta' || k === 'sirada'; });
  const kodla = new Map(tabloda.map(s => [s.code, s]));
  const kodunIsleri = new Map<string, AjansIsi[]>();
  for (const i of isler) {
    const kod = isinSatiri(i, kodla)?.code;
    if (kod) kodunIsleri.set(kod, [...(kodunIsleri.get(kod) || []), i]);
  }
  // Bir satıra birden çok iş bağlıysa hangisi olduğu belirsiz: hepsi ayrı kalır
  const satirin = new Map<string, YapilacakSatiri>();
  for (const [kod, l] of kodunIsleri) if (l.length === 1) satirin.set(l[0].id, kodla.get(kod)!);
  const birlesen = new Set([...satirin.values()].map(s => s.code));
  const takipli = new Map(takip.filter(t => t.durum.is).map(t => [t.durum.is!.id, t]));

  const kisiler = new Map<string, KisiIsi[]>();
  const koy = (kim: string, i: KisiIsi) => kisiler.set(kim, [...(kisiler.get(kim) || []), i]);
  const satirdan = (s: YapilacakSatiri) => ({
    satir: s, oncelik: oncelikOku(s.phase), ...(oncelikOku(s.phase) ? { oncelikKaynagi: `Faz ${fazAdi(s.phase!)}` } : {}),
    calisiyor: s.status === 'suruyor', zaman: Date.parse(s.sentAt || '') || 0
  });
  const satirKimde = (s: YapilacakSatiri) => (kemaldeMi(s) ? 'Kemal' : s.takenBy ? kisiyeCevir(s.takenBy) : SAHIPSIZ);

  for (const i of isler) {
    const s = satirin.get(i.id);
    const temel = s ? satirdan(s) : { calisiyor: false, zaman: Date.parse(i.tarih || i.guncellendi || '') || 0 };
    const kendi = oncelikOku(i.oncelik);
    // Satır Kemal'i bekliyorsa Kemal'de; iş bir ajandaysa ajanda; iş Kemal'de yazıp satır ajanstaysa tablo günceldir
    const isKimde = kisiyeCevir(i.kimde);
    const kim = s && (kemaldeMi(s) || (isKimde === 'Kemal' && satirKimde(s) !== SAHIPSIZ)) ? satirKimde(s) : isKimde;
    const t = takipli.get(i.id);
    koy(kim, {
      ...temel, anahtar: `is:${i.id}`, kisa: s ? s.title : kisaMetin(i.metin), metin: i.metin, is: i, ...(t ? { takip: t } : {}),
      calisiyor: temel.calisiyor || i.durum === 'calisiyor', ...(kendi ? { oncelik: kendi, oncelikKaynagi: undefined } : {})
    });
  }
  for (const s of tabloda) {
    if (!birlesen.has(s.code)) koy(satirKimde(s), { ...satirdan(s), anahtar: `satir:${s.code}:${s.from || ''}`, kisa: s.title, metin: s.title });
  }
  for (const t of takip) {
    if (!t.durum.is && !t.kapat) koy(SAHIPSIZ, { anahtar: `takip:${t.kaynak}`, kisa: kisaMetin(t.baslik), metin: t.baslik, calisiyor: false, zaman: t.zaman, takip: t });
  }

  const kisi = (kim: string): Kisi | undefined => {
    const l = kisiler.get(kim);
    return l && { kim, ad: kisiAdi(kim), isler: [...l].sort(sirala), calisan: l.filter(i => i.calisiyor).length };
  };
  const ajanlar = [...kisiler.keys()].filter(k => !['Kemal', 'Kol', SAHIPSIZ].includes(k)).map(k => kisi(k)!)
    .sort((a, b) => Number(b.calisan > 0) - Number(a.calisan > 0) || enOnce(a) - enOnce(b) || b.isler.length - a.isler.length || a.ad.localeCompare(b.ad, 'tr'));
  return {
    ajanlar, kol: kisi('Kol'), sende: kisi('Kemal'), sahipsiz: kisi(SAHIPSIZ),
    toplam: [...kisiler.values()].reduce((n, l) => n + l.length, 0)
  };
}
