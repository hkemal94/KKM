import { AJANS_DEPOSU } from './ajansDeposu';
import { guncelHaleYaz } from './cakisma';
import { base64, base64Coz, dosyaYoksa, github, githubKosullu, GithubHatasi } from './oyunAyarlari';
import { projeDurumunuCoz, type ProjeKaydi } from './projeDurumu';
import { gizliDepoDali } from './tepsiAjansa';
import { bekleyenSayisi, birlestir, tabloMetni, tabloyuCoz, type Bekleyen, type YapilacaklarDosyasi } from './yapilacaklar';

/**
 * Yapılacaklar tablosunun ajansın gizli deposundan okunup yazılması (22 Aralık).
 *
 * - Okuma koşulludur (`If-None-Match`): dosya değişmediyse GitHub 304 döner, içerik inmez ve saatlik
 *   5000 istek sınırından düşmez. 30 sn'de bir okuma saatte en çok 120 istek.
 * - Yazmadan hemen önce dosya taze okunur, Kemal'in değişiklikleri onun üstüne uygulanır; araya Kems'in
 *   yazması girerse (409) yeniden okunup birleştirilir.
 * - İleti `[CF-Pages-Skip]` ile BAŞLAR: Cloudflare Pages bu işareti yalnız iletinin başında tanır
 *   (developers.cloudflare.com/pages/configuration/git-integration/github-integration).
 */
export const YAPILACAKLAR_DALI = 'yapilacaklar';
export const YAPILACAKLAR_YOLU = 'yapilacaklar.json';
/** Ana sayfadaki Projeler kartlarının kaynağı; yalnız ajans yazar, KKM okur */
export const PROJE_DURUMU_YOLU = 'proje-durumu.json';
export const GORSEL_KLASORU = 'gorseller';
export const YAYINI_ATLA = '[CF-Pages-Skip]';

const dosyaYolu = `/repos/${AJANS_DEPOSU}/contents/${YAPILACAKLAR_YOLU}?ref=${YAPILACAKLAR_DALI}`;

interface DosyaYaniti { sha: string; content?: string; encoding?: string }
function coz(d: DosyaYaniti): YapilacaklarDosyasi {
  // GitHub 1 MB'tan büyük dosyanın içeriğini bu uçtan vermez; boş sanılıp ezilmesin
  if (d.encoding !== 'base64' || typeof d.content !== 'string') throw new Error('tablo dosyası çok büyümüş, okunamadı');
  return tabloyuCoz(base64Coz(d.content));
}

export type Okunan = { tur: 'ayni' } | { tur: 'yok' } | { tur: 'dosya'; dosya: YapilacaklarDosyasi; sha: string; etag?: string };

/** `etag` verilirse yalnız değiştiyse iner */
export async function tabloyuOku(anahtar: string, etag?: string): Promise<Okunan> {
  try {
    const y = await githubKosullu<DosyaYaniti>(anahtar, dosyaYolu, etag);
    return y ? { tur: 'dosya', dosya: coz(y.veri), sha: y.veri.sha, etag: y.etag } : { tur: 'ayni' };
  } catch (e) {
    return dosyaYoksa<Okunan>(anahtar, AJANS_DEPOSU, e, { tur: 'yok' }); // dal ya da dosya yok
  }
}

/** Projelerin durumu; `etag` verilirse yalnız değiştiyse iner (değişmediyse null). Dosya yoksa boş liste. */
export async function projeDurumunuOku(anahtar: string, etag?: string): Promise<{ kayitlar: ProjeKaydi[]; etag?: string } | null> {
  try {
    const y = await githubKosullu<DosyaYaniti>(anahtar, `/repos/${AJANS_DEPOSU}/contents/${PROJE_DURUMU_YOLU}?ref=${YAPILACAKLAR_DALI}`, etag);
    return y ? { kayitlar: projeDurumunuCoz(base64Coz(y.veri.content || '')), etag: y.etag } : null;
  } catch (e) {
    return dosyaYoksa(anahtar, AJANS_DEPOSU, e, { kayitlar: [] });
  }
}

/** Bu dala yazmalar sırayla gider (tablo ve görseller) */
let kuyruk: Promise<unknown> = Promise.resolve();
function siraya<T>(is: () => Promise<T>): Promise<T> {
  const p = kuyruk.then(is);
  kuyruk = p.catch(() => undefined);
  return p;
}

export interface Yazilan { dosya: YapilacaklarDosyasi; sha: string; eskiSha: string; eksik: string[]; cakisan: string[] }

export function tabloyaYaz(anahtar: string, b: Bekleyen): Promise<Yazilan> {
  return siraya(async () => {
    await gizliDepoDali(anahtar, 'tablo');
    return guncelHaleYaz(
      async () => {
        try {
          const d = await github<DosyaYaniti>(anahtar, `${dosyaYolu}&t=${Date.now()}`);
          return { sha: d.sha, dosya: coz(d) };
        } catch (e) {
          return dosyaYoksa(anahtar, AJANS_DEPOSU, e, null).then(() => { throw new Error('tablo ajansın deposunda bulunamadı'); });
        }
      },
      async ({ sha, dosya }) => {
        const { dosya: yeni, eksik, cakisan } = birlestir(dosya, b);
        if (JSON.stringify(yeni) === JSON.stringify(dosya)) return { dosya, sha, eskiSha: sha, eksik, cakisan }; // önceki deneme zaten yazmış
        const sonHal = { ...yeni, guncellendi: new Date().toISOString() };
        const s = await github<{ content: { sha: string } }>(anahtar, `/repos/${AJANS_DEPOSU}/contents/${YAPILACAKLAR_YOLU}`, {
          method: 'PUT',
          govde: { message: `${YAYINI_ATLA} KKM: yapılacaklar tablosu (${bekleyenSayisi(b)} değişiklik)`, content: base64(tabloMetni(sonHal)), branch: YAPILACAKLAR_DALI, sha }
        });
        return { dosya: sonHal, sha: s.content.sha, eskiSha: sha, eksik, cakisan };
      },
      { deneme: 4 }
    );
  });
}

/** Görseli `gorseller/<ad>` olarak yazar; `veri` base64 (data: başı olmadan) */
export function gorseliYaz(anahtar: string, ad: string, veri: string): Promise<void> {
  return siraya(async () => {
    await gizliDepoDali(anahtar, 'görsel');
    const yol = `/repos/${AJANS_DEPOSU}/contents/${GORSEL_KLASORU}/${encodeURIComponent(ad)}`;
    await guncelHaleYaz(
      async () => undefined,
      async () => {
        try {
          await github(anahtar, yol, { method: 'PUT', govde: { message: `${YAYINI_ATLA} KKM: yapılacaklar görseli`, content: veri, branch: YAPILACAKLAR_DALI } });
        } catch (e) {
          // 422: bu ad zaten var; ad zamanla kurulduğu için önceki denemenin yazdığıdır
          if (!(e instanceof GithubHatasi) || e.durum !== 422) throw e;
          await github(anahtar, `${yol}?ref=${YAPILACAKLAR_DALI}`);
        }
      },
      { deneme: 4 }
    );
  });
}
