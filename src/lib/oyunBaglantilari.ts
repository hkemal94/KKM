import { depoSayfasi, gecerliOyunAdresi } from './depoBelgesi';

/**
 * Oyun sayfasındaki "Bağlantılar" (15 Aralık, Kemal; yayın hazırlığı planı 3c).
 * Her oyunda aynı dokuz satır. Açık bağlantılar kendiliğinden gelir (oyun adresi,
 * GitHub, gizlilik, app-ads.txt, mağaza sayfası; Play Console ve AdMob için yalnız
 * genel giriş adresi); KKM yalnız okur. Drive, Canva gibi özel bağlantıları Kemal
 * oyun kaydına kendisi yazar: `metadata.baglantilar` = { <tür kimliği>: "https://…" }
 * (düz nesne, yalnız yazı; boş alan anahtarıyla çıkar). Kayıt yalnız "Kaydet"le değişir.
 *
 * Yalnız bağlantı: şifre, anahtar, kod, hesap numarası taşıyan adres kaydedilmez
 * (`baglantiDenetle`). Depolar herkese açık; özel bağlantı oraya yazılmaz.
 */

export type BaglantiTuru = 'oyun' | 'github' | 'playConsole' | 'magaza' | 'admob' | 'gizlilik' | 'appAds' | 'tuval' | 'drive';

export interface BaglantiTanimi {
  id: BaglantiTuru;
  ad: string;
  /** Düzenleme kutusunda kısa açıklama */
  ipucu: string;
}

export const BAGLANTI_TURLERI: BaglantiTanimi[] = [
  { id: 'oyun', ad: 'Oyun adresi', ipucu: 'Tarayıcıda açılan deneme sürümü' },
  { id: 'github', ad: 'GitHub deposu', ipucu: 'Oyunun kodu' },
  { id: 'playConsole', ad: 'Play Console uygulaması', ipucu: 'Hesap numarası içeren adres yazılmaz' },
  { id: 'magaza', ad: 'Mağaza sayfası', ipucu: 'play.google.com/store/apps/details?id=…' },
  { id: 'admob', ad: 'AdMob uygulaması ve reklam birimleri', ipucu: 'Hesap numarası içeren adres yazılmaz' },
  { id: 'gizlilik', ad: 'Gizlilik sayfası', ipucu: 'Herkese açık gizlilik politikası' },
  { id: 'appAds', ad: 'app-ads.txt', ipucu: 'Sitedeki app-ads.txt' },
  { id: 'tuval', ad: 'Canva / beyaz tahta', ipucu: 'Canva tasarımı ya da tahta' },
  { id: 'drive', ad: 'Drive klasörü', ipucu: 'Oyunun Drive klasörü' }
];
const TUR_KIMLIKLERI = new Set<string>(BAGLANTI_TURLERI.map(t => t.id));

/** Konsolların genel giriş adresleri (hesap numarası yok) */
export const GENEL_GIRIS: Partial<Record<BaglantiTuru, string>> = {
  playConsole: 'https://play.google.com/console/',
  admob: 'https://apps.admob.com/'
};

/** Bütün oyunların ortak app-ads.txt'si (Kems Company sitesi; 15 Aralık'ta yayında) */
export const APP_ADS_ADRESI = 'https://kems.company/app-ads.txt';

/** Yayında olduğu bilinen gizlilik sayfaları (depo kısa adı, küçük harf) */
const BILINEN_GIZLILIK: Record<string, string> = {
  'dk-lite': 'https://kems.company/dk-lite/gizlilik/'
};

export const EN_UZUN_ADRES = 500;

/** Sorguda ya da # sonrasında bu adlar geçerse gizli değer sayılır */
const GIZLI_AD = /(^|[_\-.])(sig|signature|auth|code|otp)($|[_\-.])|key|token|secret|password|passwd|pwd|sifre|şifre|parola|credential|session/i;

export type Denetim = { tamam: true; adres: string } | { tamam: false; neden: string };

/**
 * Bağlantıyı denetler. Boş yazı `tamam` ve boş adres döner (alan silinir).
 * Kabul: tek parça `https://` adresi. Ret: başka şema, kullanıcı adı ya da şifre,
 * sorguda ya da # sonrasında anahtar / token / şifre / kod, 10 ve daha uzun rakam
 * dizisi (hesap numarası), reklam yayıncı kimliği (`ca-app-pub-`), çok uzun adres.
 */
export function baglantiDenetle(girdi: string): Denetim {
  const ham = (girdi ?? '').trim();
  if (!ham) return { tamam: true, adres: '' };
  if (/\s/.test(ham)) return { tamam: false, neden: 'Adreste boşluk var; tek bir bağlantı yapıştır.' };
  if (ham.length > EN_UZUN_ADRES) return { tamam: false, neden: 'Adres çok uzun.' };
  if (!/^https:\/\//i.test(ham)) return { tamam: false, neden: 'Yalnız "https://" ile başlayan adres kabul edilir.' };
  let url: URL;
  try { url = new URL(ham); } catch { return { tamam: false, neden: 'Bu bir adres gibi görünmüyor.' }; }
  if (url.protocol !== 'https:' || !url.hostname.includes('.')) return { tamam: false, neden: 'Bu bir adres gibi görünmüyor.' };
  if (url.username || url.password || /^https:\/\/[^/]*@/i.test(ham)) return { tamam: false, neden: 'Adreste kullanıcı adı ya da şifre var; kaydedilmez.' };
  const parametreler = [...url.searchParams.keys(), ...new URLSearchParams(url.hash.replace(/^#/, '')).keys()];
  if (parametreler.some(ad => GIZLI_AD.test(ad))) return { tamam: false, neden: 'Adreste anahtar, şifre ya da kod var; kaydedilmez. "?" sonrasını silip yeniden dene.' };
  if (/ca-app-pub-/i.test(ham)) return { tamam: false, neden: 'Adreste reklam hesabının kimliği var; kaydedilmez. Genel giriş adresini yaz.' };
  if (/\d{10,}/.test(ham)) return { tamam: false, neden: 'Adreste hesap numarasına benzeyen uzun bir sayı var; kaydedilmez. Genel giriş adresini yaz.' };
  return { tamam: true, adres: ham };
}

/** Geçerliyse adresi, değilse boş yazıyı döner */
const gecerli = (v: unknown): string => {
  if (typeof v !== 'string') return '';
  const d = baglantiDenetle(v);
  return d.tamam ? d.adres : '';
};

/** Oyun kaydındaki Kemal'in bağlantıları: yalnız tanınan tür ve geçerli adres okunur */
export function kayittakiBaglantilar(metadata: unknown): Partial<Record<BaglantiTuru, string>> {
  const sonuc: Partial<Record<BaglantiTuru, string>> = {};
  const b = metadata && typeof metadata === 'object' ? (metadata as Record<string, unknown>).baglantilar : null;
  if (!b || typeof b !== 'object' || Array.isArray(b)) return sonuc;
  for (const [k, v] of Object.entries(b as Record<string, unknown>)) {
    if (!TUR_KIMLIKLERI.has(k)) continue;
    const a = gecerli(v);
    if (a) sonuc[k as BaglantiTuru] = a;
  }
  return sonuc;
}

/** Depodaki çıkış dosyasından gelenler (yalnız okunur) */
export interface DepodanBaglantilar {
  /** `yayin.baglantilar` alanı (ajans yazar) */
  baglantilar?: Record<string, string>;
  /** 8. madde (gizlilik) ve 25. madde (mağaza) kanıtı, 10. madde (app-ads) kanıtı */
  gizlilikKaniti?: string;
  magazaKaniti?: string;
  appAdsKaniti?: string;
}

/** Depo olmadan ya da depoyla kendiliğinden gelen açık bağlantılar */
export function acikBaglantilar(depo: string, d: DepodanBaglantilar = {}): Partial<Record<BaglantiTuru, string>> {
  const s: Partial<Record<BaglantiTuru, string>> = {};
  const b = d.baglantilar || {};
  const kisa = depo.split('/')[1]?.toLowerCase() || '';
  if (depo) {
    s.oyun = gecerli(gecerliOyunAdresi(depo, gecerli(b.oyun)));
    s.github = gecerli(depoSayfasi(depo));
  }
  s.playConsole = GENEL_GIRIS.playConsole;
  s.admob = GENEL_GIRIS.admob;
  const magaza = gecerli(b.magaza) || gecerli(d.magazaKaniti);
  if (/^https:\/\/play\.google\.com\/store\//i.test(magaza)) s.magaza = magaza;
  if (depo) {
    s.gizlilik = gecerli(b.gizlilik) || gecerli(d.gizlilikKaniti) || BILINEN_GIZLILIK[kisa] || '';
    s.appAds = gecerli(b.appAds) || gecerli(d.appAdsKaniti) || APP_ADS_ADRESI;
  }
  for (const k of Object.keys(s) as BaglantiTuru[]) if (!s[k]) delete s[k];
  return s;
}

export type BaglantiKaynagi = 'senin' | 'depodan' | 'genel';
export interface BaglantiSatiri extends BaglantiTanimi { adres: string; kaynak: BaglantiKaynagi | null }

/** Ekrandaki dokuz satır: Kemal'in yazdığı önce gelir, yoksa açık bağlantı, yoksa boş */
export function baglantiSatirlari(acik: Partial<Record<BaglantiTuru, string>>, kemalin: Partial<Record<BaglantiTuru, string>>): BaglantiSatiri[] {
  return BAGLANTI_TURLERI.map(t => {
    if (kemalin[t.id]) return { ...t, adres: kemalin[t.id]!, kaynak: 'senin' };
    const a = acik[t.id];
    if (a) return { ...t, adres: a, kaynak: GENEL_GIRIS[t.id] === a ? 'genel' : 'depodan' };
    return { ...t, adres: '', kaynak: null };
  });
}

/**
 * "Kaydet"te kayda yazılacak metadata: düz nesne, yalnız dolu ve geçerli alanlar;
 * hiç bağlantı yoksa `baglantilar` anahtarı çıkar (undefined yazılmaz). Geçersiz
 * alan varsa null (kaydedilmez).
 */
export function kaydaYazilacak(metadata: Record<string, unknown> | undefined, girdiler: Partial<Record<BaglantiTuru, string>>): Record<string, unknown> | null {
  const temiz: Record<string, string> = {};
  for (const t of BAGLANTI_TURLERI) {
    const d = baglantiDenetle(girdiler[t.id] ?? '');
    if (!d.tamam) return null;
    if (d.adres) temiz[t.id] = d.adres;
  }
  const { baglantilar: _eski, ...geri } = metadata || {};
  return Object.keys(temiz).length ? { ...geri, baglantilar: temiz } : geri;
}
