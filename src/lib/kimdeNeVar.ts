import type { TakipSatiri } from './ajansta';
import { AJAN_DOSYALARI, bitisZamani, kimdeAdi, suAnMi, yanitYokMu, type AjansIsi } from './isler';
import { fazAdi, gonderiKovasi, sendenBekliyorMu, type YapilacakSatiri } from './yapilacaklar';

/**
 * Kimde ne var: ajanları tek tek izleme (22 Aralık, Kemal: her ajan şu an ne yapıyor, sırada ne var). Ajansın iş
 * listesi (`kkm/isler.json`) ile Yapılacaklar tablosunda ajansta duran satırlar, ajan ajan. Saf iş; hiçbir yere yazılmaz.
 *
 * - Şu an: yalnız başlama anı yazılı çalışan iş (`suAnMi`). Tablodaki "sürüyor" ve başlamamış "çalışıyor" üstlendiğidir.
 * - Üstlendiği: adı yazılı ama şu an çalışmadığı işler. "Sırada" değil: Sırada, henüz üstlenen olmayan tablo satırıdır
 *   (`yapilacaklar.ts` → `siradakiler`). Sıralaması: işte `oncelik` (1 acil, 2 sırada, 3 sonra), tabloda satırın fazı (1–3); önce 1, 2, 3, önceliksiz; eşitse eskisi.
 * - Aynı iş iki yerdeyse bir kez görünür. Yalnız kesin bağ sayılır (`isinSatiri`); emin olunamayan ayrı kalır. `kaynak`ı satırın
 *   kodu olan açık iş varsa satır ayrıca yazılmaz, tabloda üstlenen boş olsa da Sırada sayılmaz (`isliSatirlar`; 24 Aralık).
 * - Kemal'i bekleyen iş burada yok; tek yeri tablodaki "Senin listen". Kemal'in göndermediği ve Park'taki satırlar da girmez.
 */
export type Oncelik = 1 | 2 | 3;
/** Kadro: iş olmasa da görünenler (`Kems`, ajan dosyaları, Antigravity, `Kol`) */
export const KADRO = ['Kems', ...AJAN_DOSYALARI, 'antigravity', 'Kol'];
/** Tabloda ya da isteklerde duran, henüz üstlenilmemiş işler */
const SAHIPSIZ = 'sahipsiz';

export interface KisiIsi {
  anahtar: string;
  kisa: string;
  /** Tamamı: basınca okunur */
  metin: string;
  /** Şu an çalışılıyorsa başlama anı (ISO) */
  basladi?: string;
  oncelik?: Oncelik;
  /** Önceliğin nereden geldiği, okunur yazı ("Faz 1 · Şimdi") */
  oncelikKaynagi?: string;
  zaman: number;
  is?: AjansIsi;
  satir?: YapilacakSatiri;
  takip?: TakipSatiri;
}
export interface SonBiten { kisa: string; metin: string; /** ISO ya da yalnız gün; yazılmamışsa yok */ zaman?: string }
export interface AjanKarti { kim: string; ad: string; suan: KisiIsi[]; ustlendi: KisiIsi[]; sonBiten?: SonBiten }
export interface Izleme {
  /** Önce çalışanlar, sonra işi olanlar, en sonda boştakiler */
  ajanlar: AjanKarti[];
  /** Şu an çalışan ajan sayısı (aynı ajanın iki işi bir sayılır; uzun süredir yanıt vermeyen sayılmaz) */
  calisan: number;
  sahipsiz: KisiIsi[];
  /** İş listesinde açık işi olan tablo satırlarının kodları: bir ajan üstlenmiş demektir */
  isliSatirlar: Set<string>;
}

const oncelikOku = (v: unknown): Oncelik | undefined => { const n = Number(v); return n === 1 || n === 2 || n === 3 ? n : undefined; };

/** Tablodaki "kim" yazısı → kişi: ajanın okunur adı da dosya adı da tutar */
export function kisiyeCevir(kim: string): string {
  const k = kim.trim();
  const sade = k.toLocaleLowerCase('tr');
  if (sade === 'kol' || sade === 'ajan kolu') return 'Kol';
  if (sade === 'kems' || sade === 'ceo') return 'Kems';
  if (sade === 'kemal') return 'Kemal';
  if (sade === 'antigravity') return 'antigravity';
  return AJAN_DOSYALARI.find(a => a === k.toLowerCase() || kimdeAdi(a).toLocaleLowerCase('tr') === sade) || k;
}
const kisiAdi = (k: string) => (k === 'Kol' ? 'Ajan Kolu' : kimdeAdi(k));

/** Şu an çalışan ajan sayısı; Ana sayfadaki şerit ve izleme ekranı aynı sayıyı gösterir */
export const calisanAjanSayisi = (isler: AjansIsi[], simdi = Date.now()) => new Set(isler.filter(i => suAnMi(i) && !yanitYokMu(i.basladi!, simdi)).map(i => kisiyeCevir(i.kimde))).size;

/** Ajanın yanıt süresi geçmemiş bir işi var mı */
export const calisiyorMu = (k: AjanKarti, simdi = Date.now()) => k.suan.some(i => !yanitYokMu(i.basladi!, simdi));

const KOD = /\b[A-Z]\d{2,3}\b/g;
/** Karşılaştırma için kelimeler: en az dört harfli, ekler sayılmasın diye ilk dört harfi */
const kelimeler = (m: string) => new Set((m.toLocaleLowerCase('tr').match(/\p{L}{4,}/gu) || []).map(k => k.slice(0, 4)));
/** İki kısa yazı aynı işi mi anlatıyor: kısasının kelimelerinin en az yarısı ötekinde */
function ayniIsMi(a: string, b: string): boolean {
  const [x, y] = [kelimeler(a), kelimeler(b)].sort((p, q) => p.size - q.size);
  const ortak = [...x].filter(k => y.has(k)).length;
  return ortak > 0 && ortak * 2 >= x.size;
}
/** İşin `kaynak`ında yazan satır kodu ("K01" ya da "tablo K01") */
const kaynakKodu = (is: Pick<AjansIsi, 'kaynak'>) => (is.kaynak || '').trim().replace(/^tablo[: ]\s*/i, '');
/**
 * İşin tablodaki satırı; emin olunamazsa null (iki yerde ayrı görünür). Kesin olan: işin kaynağı satırın kodu ya da
 * metni kodla başlıyor ("W05: …"). Metin kodu yalnız kaynak gösteriyorsa ("tablo W05", "(Kemal 1 Ocak, W05)") iş o
 * satırdan doğmuş başka bir iş olabilir: başlıklar da benzemeli. Metinde birden çok kod varsa bakılmaz.
 */
export function isinSatiri(is: Pick<AjansIsi, 'metin' | 'kaynak'>, kodla: Map<string, YapilacakSatiri>): YapilacakSatiri | null {
  const kaynak = kodla.get(kaynakKodu(is));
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
  (a.oncelik ?? 9) - (b.oncelik ?? 9) || (a.zaman || Infinity) - (b.zaman || Infinity) || a.kisa.localeCompare(b.kisa, 'tr');
const enOnce = (k: AjanKarti) => k.ustlendi[0]?.oncelik ?? 9;

/** Ajanın son biten işi; zamanı `bitti`, yoksa son güncelleme (yalnız açılış tarihi varsa saat gösterilmez) */
function sonBitenler(bitenler: AjansIsi[]): Map<string, SonBiten> {
  const m = new Map<string, AjansIsi>();
  for (const i of bitenler) {
    const kim = kisiyeCevir(i.kimde), eski = m.get(kim);
    if (!eski || bitisZamani(i) >= bitisZamani(eski)) m.set(kim, i);
  }
  return new Map([...m].map(([kim, i]) => {
    const zaman = [i.bitti, i.guncellendi].find(z => !!Date.parse(z || ''));
    return [kim, { kisa: kisaMetin(i.metin), metin: i.metin, ...(zaman ? { zaman } : {}) }];
  }));
}

/**
 * `acikIsler` ve `bitenler`: iş listesinin iki öbeği (`isler.ts` → `oebekle`). `satirlar`: tablonun bütün satırları.
 * `takip`: Kemal'in istekleri ve Düzenle notları; bağlı işi olanın aşaması o işte, olmayan "Henüz üstlenilmedi"de.
 */
export function ajanIzleme(acikIsler: AjansIsi[], bitenler: AjansIsi[], satirlar: YapilacakSatiri[], takip: TakipSatiri[] = [], simdi = Date.now()): Izleme {
  const isler = acikIsler.filter(i => kisiyeCevir(i.kimde) !== 'Kemal');
  const tabloda = satirlar.filter(s => { const k = gonderiKovasi(s); return (k && k !== 'park') || sendenBekliyorMu(s); });
  const kodla = new Map(tabloda.map(s => [s.code, s]));
  const kodunIsleri = new Map<string, AjansIsi[]>();
  for (const i of isler) {
    const kod = isinSatiri(i, kodla)?.code;
    if (kod) kodunIsleri.set(kod, [...(kodunIsleri.get(kod) || []), i]);
  }
  // Bir satıra birden çok iş bağlıysa işler ayrı yazılır; satır yalnız `kaynak` onu gösteriyorsa düşer
  const satirin = new Map<string, YapilacakSatiri>();
  for (const [kod, l] of kodunIsleri) if (l.length === 1) satirin.set(l[0].id, kodla.get(kod)!);
  const isliSatirlar = new Set([...[...satirin.values()].map(s => s.code), ...isler.map(kaynakKodu).filter(k => kodla.has(k))]);
  const takipli = new Map(takip.filter(t => t.durum.is).map(t => [t.durum.is!.id, t]));

  const kisiler = new Map<string, KisiIsi[]>(KADRO.map(k => [k, []]));
  const koy = (kim: string, i: KisiIsi) => kisiler.set(kim, [...(kisiler.get(kim) || []), i]);
  const satirdan = (s: YapilacakSatiri) => ({
    satir: s, oncelik: oncelikOku(s.phase), ...(oncelikOku(s.phase) ? { oncelikKaynagi: `Faz ${fazAdi(s.phase!)}` } : {}),
    zaman: Date.parse(s.sentAt || '') || 0
  });

  for (const i of isler) {
    const s = satirin.get(i.id);
    if (s && sendenBekliyorMu(s) && !suAnMi(i)) continue; // Kemal'in cevabını bekliyor; tabloda sayılır
    const kendi = oncelikOku(i.oncelik);
    const t = takipli.get(i.id);
    const suan = suAnMi(i);
    koy(kisiyeCevir(i.kimde), {
      ...(s ? satirdan(s) : { zaman: Date.parse(i.tarih || i.guncellendi || '') || 0 }),
      anahtar: `is:${i.id}`, metin: i.metin, is: i, ...(t ? { takip: t } : {}),
      kisa: (suan && typeof i.suan === 'string' && i.suan.trim()) || (s ? s.title : kisaMetin(i.metin)),
      ...(suan ? { basladi: i.basladi } : {}), ...(kendi ? { oncelik: kendi, oncelikKaynagi: undefined } : {})
    });
  }
  for (const s of tabloda) {
    if (isliSatirlar.has(s.code) || sendenBekliyorMu(s)) continue;
    koy(s.takenBy ? kisiyeCevir(s.takenBy) : SAHIPSIZ, { ...satirdan(s), anahtar: `satir:${s.code}:${s.from || ''}`, kisa: s.title, metin: s.title });
  }
  for (const t of takip) {
    // Bağlı işi iş listesinde Kemal yazan istek kaybolmasın: Kems'in elinde
    const kim = !t.durum.is ? SAHIPSIZ : kisiyeCevir(t.durum.is.kimde) === 'Kemal' ? 'Kems' : null;
    if (kim) koy(kim, { anahtar: `takip:${t.kaynak}`, kisa: kisaMetin(t.baslik), metin: t.baslik, zaman: t.zaman, takip: t });
  }

  const son = sonBitenler(bitenler);
  const sahipsiz = [...(kisiler.get(SAHIPSIZ) || [])].sort(sirala);
  kisiler.delete(SAHIPSIZ);
  const ajanlar = [...kisiler].map(([kim, l]): AjanKarti => ({
    kim, ad: kisiAdi(kim), ustlendi: l.filter(i => !i.basladi).sort(sirala),
    suan: l.filter(i => i.basladi).sort((a, b) => Date.parse(a.basladi!) - Date.parse(b.basladi!)),
    ...(son.has(kim) ? { sonBiten: son.get(kim) } : {})
  })).sort((a, b) => Number(b.suan.length > 0) - Number(a.suan.length > 0) || Number(b.ustlendi.length > 0) - Number(a.ustlendi.length > 0)
    || enOnce(a) - enOnce(b) || b.ustlendi.length - a.ustlendi.length || a.ad.localeCompare(b.ad, 'tr'));
  return { ajanlar, calisan: ajanlar.filter(k => calisiyorMu(k, simdi)).length, sahipsiz, isliSatirlar };
}

// ------------------------------------------------------------------ saat

/** "22:08"; gün bugün değilse "21 Aralık 22:08". Yalnız gün yazılmışsa saat uydurulmaz: "21 Aralık" */
export function saatYazisi(iso: string, simdi = Date.now()): string {
  const d = new Date(iso);
  const gun = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  if (!iso.includes('T')) return gun;
  const saat = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date(simdi).toDateString() ? saat : `${gun} ${saat}`;
}
const BIRLER = ['', 'den', 'den', 'ten', 'ten', 'ten', 'dan', 'den', 'den', 'dan'];
const ONLAR = ['dan', 'dan', 'den', 'dan', 'tan', 'den'];
/** "22:08'den beri"; ek okunan son sayıya göre, tam saatte saate göre ("22:00'den") */
export function berisiYazisi(iso: string, simdi = Date.now()): string {
  const yazi = saatYazisi(iso, simdi);
  const m = /(\d\d):(\d\d)$/.exec(yazi);
  if (!m) return `${yazi} gününden beri`;
  const n = Number(m[2]) || Number(m[1]);
  return `${yazi}'${n % 10 ? BIRLER[n % 10] : ONLAR[n / 10]} beri`;
}
