/**
 * Instagram ve Threads istatistiği, yalnız okuma (6 Aralık, Kemal: "KKM'de
 * yalnız okunsun"; paylaşım 24 Aralık'tan beri `lib/yayin.ts`). Bu dosya saf: sunucunun Meta'dan
 * aldığı ham cevabı ekrandaki biçime çevirir, anahtarın kalan gününü hesaplar.
 * Ağ işi `sosyalCekici.ts`'te (yalnız sunucu), ekran `urunler/SosyalIstatistik.tsx`.
 *
 * Hiçbir kayda yazılmaz. Gelmeyen sayı boş kalır (ekranda "veri yok");
 * uydurma ya da tahmin yok.
 */

export type SosyalPlatform = 'instagram' | 'threads';
export const SOSYAL_PLATFORMLAR: SosyalPlatform[] = ['instagram', 'threads'];
export const SOSYAL_ADI: Record<SosyalPlatform, string> = { instagram: 'Instagram', threads: 'Threads' };
/** "…'dan okunamadı" eki (Threads okunuşuyla "-ten") */
export const SOSYAL_ADI_DAN: Record<SosyalPlatform, string> = { instagram: "Instagram'dan", threads: "Threads'ten" };

/**
 * Hangi içerik profilinde (`icerik.json` kimlikleri) hangi hesap okunur (25 Aralık, Kemal: ikinci hesap). Değer beklenen
 * hesap adıdır; anahtar başka hesabınsa sayı gösterilmez (`hesabiDogrula`). Anahtarların yeri `src/sunucu/sosyalYollari.ts`.
 */
export type SosyalProfil = 'kems-company' | 'duzada-games';
export const SOSYAL_PROFILLERI: Record<SosyalProfil, Partial<Record<SosyalPlatform, string>>> = {
  'kems-company': { instagram: 'kemscompany', threads: 'kemscompany' },
  'duzada-games': { instagram: 'duzadagames' },
};
export const VARSAYILAN_SOSYAL_PROFIL: SosyalProfil = 'kems-company';
export const sosyalProfilMi = (v: unknown): v is SosyalProfil => typeof v === 'string' && Object.hasOwn(SOSYAL_PROFILLERI, v);
/** Profilin okunan platformları, ekrandaki sırayla */
export const profilPlatformlari = (p: SosyalProfil): SosyalPlatform[] => SOSYAL_PLATFORMLAR.filter(x => SOSYAL_PROFILLERI[p][x]);

/** Anahtarın ömrü (Meta'nın uzun ömürlü anahtarı 60 gün) ve uyarı eşiği */
export const ANAHTAR_OMRU_GUN = 60;
export const UYARI_ESIGI_GUN = 10;
/** Kaç gönderi okunur */
export const GONDERI_SAYISI = 12;
/** Hesabın görüntülenmesi son kaç gün için okunur */
export const GORUNTULENME_GUNU = 28;

export interface SosyalHesap {
  kullaniciAdi?: string;
  takipci?: number;
  /** Yalnız Instagram */
  gonderiSayisi?: number;
  /** Hesabın son GORUNTULENME_GUNU gündeki görüntülenmesi (Instagram) */
  goruntulenme?: number;
}

export interface SosyalGonderi {
  id: string;
  /** ISO zaman */
  tarih?: string;
  /** Açıklamanın / yazının başı */
  metinBasi?: string;
  /** Instagram: Görsel, Video, Reels, Albüm */
  tur?: string;
  baglanti?: string;
  // Instagram
  erisim?: number;
  begeni?: number;
  yorum?: number;
  kaydetme?: number;
  // Threads
  goruntulenme?: number;
  yanit?: number;
  yenidenPaylasim?: number;
}

export interface AnahtarDurumu {
  /** YYYY-AA-GG */
  bitis?: string;
  kalanGun?: number;
  /** Tarih yerine "suresiz" yazılmış: anahtarın süresi dolmaz, uyarı çıkmaz */
  suresiz?: true;
}

/** Sunucu ucunun (her hesap için aynı) cevabı */
export interface SosyalCevap {
  bagli: boolean;
  hesap?: SosyalHesap;
  gonderiler: SosyalGonderi[];
  anahtar: AnahtarDurumu;
  hata?: string;
  /** Anahtar beklenen hesabın değil; bu durumda sayı ve gönderi gelmez */
  yanlisHesap?: { beklenen: string; gelen: string };
}

/**
 * Anahtar beklenen hesabın mı; değilse başka hesabın sayıları bu kartta görünmesin diye atılır, yalnız iki ad kalır.
 * Hesap adı okunamadıysa (ör. anahtar geçersiz) cevap olduğu gibi döner.
 */
export function hesabiDogrula(profil: SosyalProfil, platform: SosyalPlatform, c: SosyalCevap): SosyalCevap {
  const beklenen = SOSYAL_PROFILLERI[profil][platform];
  const gelen = c.hesap?.kullaniciAdi;
  if (!beklenen || !gelen || gelen.toLowerCase() === beklenen) return c;
  return { bagli: c.bagli, gonderiler: [], anahtar: c.anahtar, yanlisHesap: { beklenen, gelen } };
}

/** Yanlış anahtarın kartta görünen uyarısı; hesap doğruysa null */
export const yanlisHesapUyarisi = (platform: SosyalPlatform, c: Pick<SosyalCevap, 'yanlisHesap'>): string | null =>
  c.yanlisHesap ? `Yanlış hesap: ${SOSYAL_ADI[platform]} anahtarı @${c.yanlisHesap.gelen} hesabının, burada @${c.yanlisHesap.beklenen} olmalı. Sayılar gösterilmedi.` : null;

// ---------------------------------------------------------------- anahtar

const GUN_MS = 86_400_000;

/** "2026-12-06" → o günün UTC gece yarısı; geçersizse null */
function gunOku(gun: string | undefined): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((gun || '').trim());
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(t);
  // 2026-02-31 gibi taşan tarih geçersiz
  if (d.getUTCFullYear() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) return null;
  return t;
}

const gunYaz = (t: number): string => new Date(t).toISOString().slice(0, 10);

/** Bugünün tarihi İstanbul'a göre, YYYY-AA-GG */
export const istanbulBugun = (simdi = new Date()): string => simdi.toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });

/**
 * Anahtarın alındığı gün + 60 gün = bitiş. Tarih yoksa ya da bozuksa boş
 * döner (ekranda "bitiş tarihi bilinmiyor").
 */
export function anahtarDurumu(alinmaTarihi: string | undefined, bugun: string): AnahtarDurumu {
  if (/^s[uü]resiz$/i.test((alinmaTarihi || '').trim())) return { suresiz: true };
  const alinma = gunOku(alinmaTarihi);
  const simdi = gunOku(bugun);
  if (alinma === null || simdi === null) return {};
  const bitis = alinma + ANAHTAR_OMRU_GUN * GUN_MS;
  return { bitis: gunYaz(bitis), kalanGun: Math.round((bitis - simdi) / GUN_MS) };
}

/**
 * Kartta anahtar uyarısı; gerek yoksa null. Bağlı değilken uyarı yok
 * (kart zaten "bağlı değil" der).
 */
export function anahtarUyarisi(platform: SosyalPlatform, c: Pick<SosyalCevap, 'bagli' | 'anahtar'>): string | null {
  if (!c.bagli || c.anahtar.suresiz) return null;
  const ad = SOSYAL_ADI[platform];
  const k = c.anahtar.kalanGun;
  if (k === undefined) return `${ad} anahtarının bitiş tarihi bilinmiyor`;
  if (k <= 0) return `${ad} anahtarının süresi doldu; yenile`;
  if (k <= UYARI_ESIGI_GUN) return `${ad} anahtarı ${k} gün sonra bitiyor; yenile`;
  return null;
}

// ---------------------------------------------------------------- ham cevabı okuma

/** Sayı mı; değilse boş (uydurma yok) */
export function sayiAl(v: unknown): number | undefined {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : undefined;
}

const yaziAl = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

/** Yazının başı: tek satıra iner, uzunsa sözcük sınırında kesilir */
export function metinBasi(metin: unknown, uzunluk = 80): string | undefined {
  const y = yaziAl(metin)?.replace(/\s+/g, ' ');
  if (!y) return undefined;
  if (y.length <= uzunluk) return y;
  const kes = y.slice(0, uzunluk);
  const bosluk = kes.lastIndexOf(' ');
  return `${(bosluk > uzunluk * 0.6 ? kes.slice(0, bosluk) : kes).trimEnd()}…`;
}

/**
 * Meta'nın "insights" cevabından tek ölçü. İki biçim var:
 * `{ name, values: [{ value }] }` ve `{ name, total_value: { value } }`.
 */
export function olcuDegeri(ham: unknown, ad: string): number | undefined {
  const liste = (ham as { data?: unknown } | null)?.data;
  if (!Array.isArray(liste)) return undefined;
  const o = liste.find(x => (x as { name?: unknown })?.name === ad) as { values?: Array<{ value?: unknown }>; total_value?: { value?: unknown } } | undefined;
  if (!o) return undefined;
  const t = sayiAl(o.total_value?.value);
  if (t !== undefined) return t;
  return Array.isArray(o.values) && o.values.length ? sayiAl(o.values[o.values.length - 1]?.value) : undefined;
}

const IG_TURLERI: Record<string, string> = { IMAGE: 'Görsel', VIDEO: 'Video', CAROUSEL_ALBUM: 'Albüm' };

/** Instagram gönderisinin türü; Reels ayrı ürün türüyle gelir */
export function instagramTuru(mediaType: unknown, urunTuru?: unknown): string | undefined {
  if (urunTuru === 'REELS') return 'Reels';
  if (urunTuru === 'STORY') return 'Hikâye';
  return typeof mediaType === 'string' ? IG_TURLERI[mediaType] : undefined;
}

type Ham = Record<string, unknown>;
const nesne = (v: unknown): Ham => (v && typeof v === 'object' ? v as Ham : {});

/** Instagram: /me cevabı ve hesabın görüntülenme ölçüsü → hesap */
export function instagramHesabi(ham: unknown, olculer?: unknown): SosyalHesap {
  const h = nesne(ham), goruntulenme = olcuDegeri(olculer, 'views');
  return { kullaniciAdi: yaziAl(h.username), takipci: sayiAl(h.followers_count), gonderiSayisi: sayiAl(h.media_count), ...(goruntulenme !== undefined ? { goruntulenme } : {}) };
}

/** Instagram: /me/media'daki bir gönderi + insights cevabı → gönderi */
export function instagramGonderisi(ham: unknown, olculer?: unknown): SosyalGonderi {
  const g = nesne(ham);
  return {
    id: String(g.id ?? ''),
    tarih: yaziAl(g.timestamp),
    metinBasi: metinBasi(g.caption),
    tur: instagramTuru(g.media_type, g.media_product_type),
    baglanti: yaziAl(g.permalink),
    begeni: sayiAl(g.like_count),
    yorum: sayiAl(g.comments_count),
    erisim: olcuDegeri(olculer, 'reach'),
    kaydetme: olcuDegeri(olculer, 'saved'),
  };
}

/** Threads: /me ve takipçi insights cevabı → hesap */
export function threadsHesabi(ham: unknown, takipciOlcusu?: unknown): SosyalHesap {
  const h = nesne(ham);
  return { kullaniciAdi: yaziAl(h.username), takipci: olcuDegeri(takipciOlcusu, 'followers_count') };
}

/** Threads: /me/threads'teki bir gönderi + insights cevabı → gönderi */
export function threadsGonderisi(ham: unknown, olculer?: unknown): SosyalGonderi {
  const g = nesne(ham);
  return {
    id: String(g.id ?? ''),
    tarih: yaziAl(g.timestamp),
    metinBasi: metinBasi(g.text),
    baglanti: yaziAl(g.permalink),
    goruntulenme: olcuDegeri(olculer, 'views'),
    begeni: olcuDegeri(olculer, 'likes'),
    yanit: olcuDegeri(olculer, 'replies'),
    yenidenPaylasim: olcuDegeri(olculer, 'reposts'),
  };
}

/** Gönderi listesi cevabından ilk 12 */
export function gonderiListesi(ham: unknown): Ham[] {
  const d = nesne(ham).data;
  return Array.isArray(d) ? d.filter(x => x && typeof x === 'object').slice(0, GONDERI_SAYISI) as Ham[] : [];
}

/**
 * Meta'nın hata cevabını Kemal'in okuyacağı cümleye çevirir. Yazıda anahtar
 * geçerse silinir (anahtar ekrana ve loga gitmez).
 */
export function metaHatasi(platform: SosyalPlatform, ham: unknown, anahtar?: string): string {
  const ad = SOSYAL_ADI[platform];
  const e = nesne(nesne(ham).error);
  const kod = Number(e.code);
  if (kod === 190) return `${ad} anahtarı geçersiz ya da süresi dolmuş; yenile`;
  if ([4, 17, 32, 613].includes(kod)) return `${ad} okuma sınırı doldu; biraz sonra yeniden dene`;
  if (kod === 10 || kod === 200) return `${ad} anahtarının izni eksik`;
  let mesaj = typeof e.message === 'string' ? e.message.slice(0, 160) : '';
  if (anahtar) mesaj = mesaj.split(anahtar).join('…');
  return mesaj ? `${SOSYAL_ADI_DAN[platform]} okunamadı (${mesaj})` : `${SOSYAL_ADI_DAN[platform]} okunamadı`;
}

// ---------------------------------------------------------------- ekran yazıları

/** Sayı ya da "veri yok" */
export const sayiYaz = (n: number | undefined): string => (n === undefined ? 'veri yok' : n.toLocaleString('tr-TR'));

/** "6 Ara 2026" */
export function kisaTarih(iso: string | undefined): string {
  const t = iso ? new Date(iso) : null;
  return t && !Number.isNaN(t.getTime()) ? t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Istanbul' }) : 'tarih yok';
}

/** "6 Aralık 2026" (YYYY-AA-GG için) */
export function bitisYazisi(gun: string | undefined): string {
  const t = gunOku(gun);
  return t === null ? '' : new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
