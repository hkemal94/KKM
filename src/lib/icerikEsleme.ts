import type { IcerikTuru, Platform } from './icerikProfilleri';

/**
 * Eşleme tablosu: ne atılınca nereye gider (Kemal onayladı, 26 Aralık 2026). İçerik → gönderi kartındaki
 * "Nereye gidecek" listesinin tek kaynağı; hesabı `lib/nereyeGidecek.ts` yapar. Yalnız veri: değişiklik
 * Kemal'in kararıyla burada yapılır. `tiktok:kems-company` = o mecrada başka profilin hesabı.
 * Hesabın açık olup olmadığı önce ajansın `kkm/icerik.json`'undaki kanaldan okunur; buradaki `acik` yedektir.
 * `null` sınır = resmî sayfada doğrulanamadı ya da yok; ekranda öyle yazar, sayı uydurulmaz.
 * X ve Threads'e yalnız duyurular gider (Kemal, 26 Aralık).
 */
export type Hedef = Platform | `${Platform}:${string}`;

export interface Mecra {
  arac: string | null;
  hesaplar: Record<string, { hesap: string; acik: boolean }>;
  /** Yazının (iki dil ve etiketler birlikte) en çok harf sayısı */
  metin: number | null;
  /** Ayrı başlığı olan mecrada başlığın sınırı */
  baslik?: number;
  etiket: number | null;
  /** Bir gönderide en çok görsel */
  sayfa?: number;
  zamanlama?: string;
  not?: string;
}

const KEMS = 'kems-company', DUZADA = 'duzada-games', EYLUL = 'eylul-altunkaya';

export const MECRALAR: Record<Platform, Mecra> = {
  instagram: {
    arac: 'Meta Business Suite', metin: 2200, etiket: 5, sayfa: 20,
    hesaplar: { [KEMS]: { hesap: '@kemscompany', acik: true }, [DUZADA]: { hesap: '@duzadagames', acik: true } },
    not: 'Hesap Business Suite\'e bağlanana kadar elle paylaşılır.',
  },
  facebook: {
    arac: 'Meta Business Suite', metin: null, etiket: null,
    hesaplar: { [KEMS]: { hesap: 'Kems Company', acik: false }, [DUZADA]: { hesap: 'Düzada Games', acik: false } },
    not: 'Açılınca Instagram\'ın aynısı.',
  },
  tiktok: {
    arac: 'TikTok Studio · Kol', metin: null, etiket: 5,
    hesaplar: { [KEMS]: { hesap: '@kemscompany', acik: true } },
    zamanlama: 'en çok 10 gün sonrası (güncel sınır doğrulanmadı)',
  },
  youtube: {
    arac: 'YouTube Studio ya da KKM', metin: 5000, baslik: 100, etiket: 5,
    hesaplar: { [KEMS]: { hesap: '@kemscompany', acik: true }, [EYLUL]: { hesap: '@eylulaltunkaya', acik: true } },
  },
  pinterest: {
    arac: 'Pinterest sitesi', metin: 800, baslik: 100, etiket: null, sayfa: 5,
    hesaplar: { [KEMS]: { hesap: 'kemscompany', acik: true } },
    zamanlama: 'en çok 30 gün sonrası, aynı anda 10 pin',
  },
  x: { arac: 'X sitesi', metin: 280, etiket: null, sayfa: 4, hesaplar: { [KEMS]: { hesap: '@KemsCompany', acik: true } } },
  threads: { arac: null, metin: null, etiket: null, hesaplar: { [KEMS]: { hesap: '@kemscompany', acik: false } } },
  whatsapp: { arac: null, metin: null, etiket: null, hesaplar: { [KEMS]: { hesap: 'Kems Company', acik: false } } },
};

/** `kisa` kartta, `ek` ayrıntıda; `ayriBoy`: aynı görsel kullanılamaz, o mecraya ayrı boy hazırlanır */
export interface Olcu { kisa: string; ek?: string; ayriBoy?: boolean }

export interface TurKurali {
  hedefler: Record<string, Hedef[]>;
  olculer: Partial<Record<Platform, Olcu>>;
  /** Reklama uygunluk, tek satır */
  reklam: string;
  /** Mecranın genel yazı sınırı yerine geçen; `null` = bu türde yazı gitmez */
  metin?: number | null;
  not?: string;
}

/** Düzada Games'in video, gönderi, karusel ve hikâyesinde Facebook şimdilik yok (Kemal, 28 Aralık) */
const OYUN_VIDEOSU: Hedef[] = ['instagram', `tiktok:${KEMS}`, `youtube:${KEMS}`];
const DIK_INSTAGRAM: Olcu = { kisa: '1080×1920 (9:16)', ek: '3 sn–15 dk, MP4 ya da MOV, en çok 300 MB' };
const LISTE_NOTU = 'Kems Company\'nin TikTok ve YouTube\'unda oyun ve marka videoları ayrı oynatma listelerinde.';

export const TURLER: Record<IcerikTuru, TurKurali> = {
  video: {
    hedefler: { [KEMS]: ['youtube'], [DUZADA]: OYUN_VIDEOSU, [EYLUL]: ['youtube'] },
    olculer: { instagram: DIK_INSTAGRAM, tiktok: { kisa: '1080×1920 (9:16)', ek: 'yalnız dik video; MP4 ya da WebM' }, youtube: { kisa: '1920×1080 (16:9)' } },
    reklam: 'dikse ve müziği bizimse uygun', not: LISTE_NOTU,
  },
  short: {
    hedefler: { [KEMS]: ['instagram', 'facebook', 'tiktok', 'youtube'], [DUZADA]: OYUN_VIDEOSU, [EYLUL]: ['youtube'] },
    olculer: { instagram: DIK_INSTAGRAM, tiktok: { kisa: '1080×1920 (9:16)', ek: 'MP4 ya da WebM' }, youtube: { kisa: '1080×1920 (9:16)', ek: 'en çok 3 dk; 1 dakikayı aşanda telifli müzik videoyu engeller' } },
    reklam: 'müzik bizimse ya da Meta\'nın ücretsiz arşivindense uygun', not: LISTE_NOTU,
  },
  gonderi: {
    hedefler: { [KEMS]: ['instagram', 'facebook', 'pinterest'], [DUZADA]: ['instagram'], [EYLUL]: [] },
    olculer: { instagram: { kisa: '1080×1350 (4:5)', ek: 'JPG, en çok 8 MB' }, pinterest: { kisa: '1000×1500 (2:3)', ek: 'PNG ya da JPG, en çok 20 MB', ayriBoy: true } },
    reklam: 'uygun; reklam yazısı 125 harf',
  },
  karusel: {
    hedefler: { [KEMS]: ['instagram', 'facebook', 'pinterest'], [DUZADA]: ['instagram'], [EYLUL]: [] },
    olculer: { instagram: { kisa: '1080×1350 (4:5)', ek: 'en çok 20 sayfa' }, pinterest: { kisa: '1000×1500 (2:3)', ek: '2–5 sayfa; kare de olur', ayriBoy: true } },
    reklam: 'uygun; kaydırmalı reklamın sınırları doğrulanmadı',
  },
  hikaye: {
    hedefler: { [KEMS]: ['instagram', 'facebook'], [DUZADA]: ['instagram'], [EYLUL]: [] },
    olculer: { instagram: { kisa: '1080×1920 (9:16)', ek: 'video 3–60 sn, en çok 100 MB; yazı üstten 250, alttan 400 piksel içeride' } },
    reklam: 'uygun; üstte %14, altta %35 boş kalır', metin: null, not: 'Yazı görselin içinde. Kol zamanlar, onay sende.',
  },
  duyuru: {
    hedefler: { [KEMS]: ['instagram', 'facebook', 'x', 'threads'], [DUZADA]: ['instagram', 'facebook', `x:${KEMS}`, `threads:${KEMS}`], [EYLUL]: [] },
    olculer: { instagram: { kisa: '1080×1350 (4:5)', ek: 'video ya da hikâye ise 1080×1920' }, x: { kisa: 'en çok 4 görsel', ek: 'görsel en çok 5 MB; video 140 sn' } },
    reklam: 'çıkış tarihi kesinleşince uygun', not: 'Büyük haberde Kems Company ile Düzada Games ortak paylaşır.',
  },
  reklam: {
    hedefler: { [KEMS]: ['instagram', 'facebook'], [DUZADA]: ['instagram', 'facebook'], [EYLUL]: [] },
    olculer: { instagram: { kisa: 'video 1080×1920, görsel 1440×1800', ek: 'başlık 40 harf; Reels reklamında yazı 44 harf; popüler şarkı kullanılamaz' } },
    reklam: 'kendisi reklam, profilde gönderi olmaz; yayın ve para yalnız senin onayınla', metin: 125,
  },
};
