/**
 * Kişi künyesinin kuralları: cinsiyete, role ve yaşadığı yere göre künyede
 * görünmeyen ya da eksik sayılmayan alanlar
 * (1 Aralık, Kemal: "erkeklerin doğumdaki soyadı gibi bir şey söz konusu değil").
 *
 *   - Künyede "Cinsiyet" alanı (`metadata.profile.cinsiyet`): "Erkek", "Kadın" ya da boş
 *     (seçilmemiş). Boşsa eski davranış sürer.
 *   - Erkekte "Doğumdaki soyadı" ve "Doğduğu aile" künyede görünmez, eksik sayılmaz.
 *     Kayıttaki değer silinmez; aile sayfası (`aileUyeligi.ts`) yine kayda bakar.
 *   - Rolü "Emekli" ya da "Ev hanımı" olan kişide "Çalıştığı yer" eksik sayılmaz
 *     (alan görünmeye devam eder).
 *   - Köken alanı (`metadata.profile.origin`) "Anakarada yaşar" olan kişi adada oturmaz:
 *     "Mahalle" künyede görünmez (düzenleyicide durur), eksik sayılmaz (1 Aralık, Kemal).
 *     24 Aralık (Kemal: "Öneri ok"): "Anakarada yaşar" ile başlayan her köken sayılır ("Anakarada
 *     yaşar; adaya gelmedi" gibi); "Evi" de eksik sayılmaz ama alan durur, doldurulabilir.
 *   - "Lakabı" (Kemal'in şablona eklediği alan) herkeste isteğe bağlıdır: künyede görünür, boşsa
 *     eksik sayılmaz (24 Aralık). Alan adıyla tanınır; kayıttaki şablona dokunulmaz.
 *
 * Saf iş: kayda bir şey yazmaz. Mevcut kişilerin cinsiyetini ajans
 * `alaniDegistir` kararıyla önerir; kayda Kemal "Uygula"ya basınca girer.
 */

export const CINSIYETLER = ['Erkek', 'Kadın'] as const;
export type Cinsiyet = (typeof CINSIYETLER)[number];

const kucuk = (s: string) => s.trim().replace(/\s+/g, ' ').replace(/I/g, 'ı').replace(/İ/g, 'i').toLocaleLowerCase('tr');

/** Yazılı değeri "Erkek" / "Kadın"a çevirir (büyük küçük harf, boşluk farkı yok); tanınmazsa boş */
export function cinsiyetOku(deger: unknown): Cinsiyet | '' {
  if (typeof deger !== 'string') return '';
  const k = kucuk(deger);
  return CINSIYETLER.find(c => kucuk(c) === k) || '';
}

/** Erkekte künyede görünmeyen alanlar (alan kimlikleri) */
export const ERKEKTE_OLMAYAN_ALANLAR: ReadonlySet<string> = new Set(['dogumSoyadi', 'dogumAilesi']);

/** Bu kişide alan künyede görünmesin mi (düzenlemede de, okumada da) */
export const cinsiyeteGoreGizli = (cinsiyet: unknown, alanId: string): boolean =>
  cinsiyetOku(cinsiyet) === 'Erkek' && ERKEKTE_OLMAYAN_ALANLAR.has(alanId);

/**
 * Köken alanı "Anakarada yaşar" ile mi başlıyor (büyük küçük harf ve boşluk farkı yok). Ardından başka
 * söz gelebilir ("Anakarada yaşar; adaya gelmedi"); "Anakarada yaşardı", "Anakaradan geldi" sayılmaz.
 */
export const anakaradaMi = (koken: unknown): boolean => typeof koken === 'string' && /^anakarada yaşar(?!\p{L})/u.test(kucuk(koken));

/** Alanın adı "Lakabı" ya da "Lakap" mı (alan Kemal'in şablonunda; kimliği değişebilir, adı okunur) */
export const lakapAlaniMi = (alanAdi: unknown): boolean => typeof alanAdi === 'string' && /^(lakabı|lakap)$/.test(kucuk(alanAdi));

/**
 * Boş kalması olağan alan (24 Aralık, Kemal): herkeste Lakabı, anakarada yaşayanda Evi. Künyede boş
 * görünür ve doldurulabilir; yalnız eksik ve taslak sayımına girmez.
 */
export const kisiAlaniBosKalabilir = (kisi: { koken?: unknown }, alanId: string, alanAdi?: string): boolean =>
  lakapAlaniMi(alanAdi) || (alanId === 'evi' && anakaradaMi(kisi.koken));

/** Künyeyi okurken görünmeyen kişi alanı: erkekte iki alan, anakarada yaşayanda Mahalle */
export const kisiAlaniGizli = (kisi: { cinsiyet?: unknown; koken?: unknown }, alanId: string): boolean =>
  cinsiyeteGoreGizli(kisi.cinsiyet, alanId) || (alanId === 'region' && anakaradaMi(kisi.koken));

/** "Çalıştığı yer" alanı beklenmeyen roller */
const CALISMAYAN_ROLLER = new Set(['emekli', 'ev hanımı']);
export const calismayanRolMu = (rol: unknown): boolean => typeof rol === 'string' && CALISMAYAN_ROLLER.has(kucuk(rol));

/** Kişi künyesinde boş kalınca eksik sayılmayan alan */
export function kisiAlaniEksikSayilmaz(kisi: { cinsiyet?: unknown; rol?: unknown; koken?: unknown }, alanId: string): boolean {
  if (kisiAlaniGizli(kisi, alanId)) return true;
  return alanId === 'workplace' && calismayanRolMu(kisi.rol);
}
