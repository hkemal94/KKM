/**
 * Paylaşım altyapısı, sunucu ile ekranın ortak dili (24 Aralık, Kemal: "Buffer yok; tek yerden zamanlı paylaşım, önce
 * ücretsiz API'ler"). Bu dosya saf: türler, platform listesi, gönderim öncesi denetim. Ağ işi `src/sunucu/`da.
 *
 * Hiçbir paylaşım kendiliğinden gitmez: Kemal o gönderide özeti görüp onaylar. "Paylaşıldı"yı yine Kemal işaretler.
 */

export type YayinPlatformu = 'youtube' | 'instagram' | 'facebook' | 'threads' | 'pinterest' | 'tiktok' | 'x';

export interface PlatformSatiri {
  id: YayinPlatformu;
  ad: string;
  /** api: KKM'den bağlanır · sirada: sonraki aşama · kol: Kol, platformun kendi zamanlayıcısına girer (`lib/tiktokKol.ts`) · sonra: ücretli, sonra değerlendirilecek */
  yol: 'api' | 'sirada' | 'kol' | 'sonra';
}

/** Yeni platform eklenince `yol` 'api' olur; uçları `src/sunucu/yayinYollari.ts`e eklenir */
export const YAYIN_PLATFORMLARI: PlatformSatiri[] = [
  { id: 'youtube', ad: 'YouTube', yol: 'api' },
  { id: 'instagram', ad: 'Instagram', yol: 'sirada' },
  { id: 'facebook', ad: 'Facebook', yol: 'sirada' },
  { id: 'threads', ad: 'Threads', yol: 'sirada' },
  { id: 'pinterest', ad: 'Pinterest', yol: 'sirada' },
  { id: 'tiktok', ad: 'TikTok', yol: 'kol' },
  { id: 'x', ad: 'X', yol: 'sonra' }
];
export const YOL_YAZISI: Record<Exclude<PlatformSatiri['yol'], 'api'>, string> = {
  sirada: 'sırada', kol: "Kol, TikTok Studio'dan zamanlar", sonra: 'sonra (ücretli)'
};

export interface BagliKanal { id: string; ad: string; /** YYYY-AA-GG */ baglandi?: string }

/**
 * aciliyor: kilit konuldu, YouTube'dan adres isteniyor · yukleniyor: video gidiyor ya da yarım kaldı ·
 * zamanlandi: YouTube aldı · belirsiz: yükleme adresi eskidi, sonucu YouTube'da bakılmalı · olmadi: YouTube reddetti
 */
export type YayinIsDurumu = 'aciliyor' | 'yukleniyor' | 'zamanlandi' | 'belirsiz' | 'olmadi';

export interface YayinIsi {
  gonderiId: string;
  platform: 'youtube';
  durum: YayinIsDurumu;
  kanalId: string;
  kanalAdi: string;
  baslik: string;
  /** ISO, UTC */
  yayinZamani: string;
  dosya: DosyaBilgisi;
  /** Kaydın açıldığı an (ms) */
  basladi?: number;
  videoId?: string;
  /** YouTube'un cevabı onayladığımızla (gizli + aynı saat) aynı değilse true */
  saatTutmadi?: boolean;
  hata?: string;
}

/** Yarım kalan yükleme ancak aynı dosyayla sürer */
export interface DosyaBilgisi { ad: string; boyut: number; degisim: number }

export interface YayinDurumu {
  /** Kasaya (Firestore'daki sunucu alanı) erişim; sorun varsa sade yazısı */
  kasaSorunu?: string;
  youtube: { ayarVar: boolean; kanallar: BagliKanal[] };
  isler: YayinIsi[];
}

/**
 * Kanalın bağlantısı kesilince silinecek kayıtlar (24 Aralık). YouTube kuralı: izin geri alınınca o izinle saklanan veri
 * en geç 7 günde silinir (Developer Policies, "Revocation"); KKM hemen siler. YouTube'daki videolara dokunulmaz.
 */
export interface KesmeOzeti {
  kayitlar: YayinIsi[];
  /** Zamanlandı, saati gelmedi: video YouTube'da kalır ve saatinde açılır */
  bekleyen: YayinIsi[];
  /** Yükleme bitmedi: bırakılır */
  yarim: YayinIsi[];
  /** Sonucu bilinmiyor: video YouTube'da olabilir */
  belirsiz: YayinIsi[];
}
export function kesmeOzeti(isler: YayinIsi[], kanalId: string, simdi: number): KesmeOzeti {
  const kayitlar = isler.filter(i => i.kanalId === kanalId);
  return {
    kayitlar,
    bekleyen: kayitlar.filter(i => i.durum === 'zamanlandi' && new Date(i.yayinZamani).getTime() > simdi),
    yarim: kayitlar.filter(i => i.durum === 'aciliyor' || i.durum === 'yukleniyor'),
    belirsiz: kayitlar.filter(i => i.durum === 'belirsiz')
  };
}
/** Bağlantısı daha önce kesilmiş ama kaydı kalmış kanallar */
export function sahipsizKanallar(d: YayinDurumu): BagliKanal[] {
  const bagli = new Set(d.youtube.kanallar.map(k => k.id));
  return [...new Map(d.isler.filter(i => !bagli.has(i.kanalId)).map(i => [i.kanalId, { id: i.kanalId, ad: i.kanalAdi }])).values()];
}
/**
 * YouTube kuralı III.E.4.c: istatistik dışındaki izinli veri (bizde video kimliği, kanalın adı ve kimliği) en çok 30 gün
 * tutulur, sonra silinir ya da yenilenir. Saati gelmemiş, bitmemiş ya da sonucu belirsiz gönderi listeye girmez.
 */
export const KAYIT_GUNU = 30;
export const eskiKayitlar = (isler: YayinIsi[], simdi: number): YayinIsi[] => isler.filter(i =>
  (i.durum === 'zamanlandi' || i.durum === 'olmadi') && new Date(i.yayinZamani).getTime() <= simdi
  && !!i.basladi && i.basladi < simdi - KAYIT_GUNU * 86_400_000);

/** Kanalın izni Google'da: geciyor · kalkmis (Google anahtarı açıkça reddetti) · bakilamadi (ağ, sunucu, ayar; bir şey söylemez) */
export type IzinDurumu = 'geciyor' | 'kalkmis' | 'bakilamadi';

/** Kemal'in ekranda gördüğü kayıtlar; sunucudakiyle tutmazsa hiçbir şey silinmez */
export const kayitIzleri = (isler: Array<Pick<YayinIsi, 'gonderiId' | 'durum'>>) => isler.map(i => `${i.gonderiId}:${i.durum}`).sort();

/** Sunucunun hata cevabı */
export interface YayinHatasi { kod: string; hata: string; is?: YayinIsi }

export interface YoutubeIstegi {
  gonderiId: string;
  kanalId: string;
  baslik: string;
  aciklama: string;
  yayinZamani: string;
  /** Kemal'in seçimi; önden doldurulmaz */
  cocuklarIcin: boolean;
  yapayIcerik: boolean;
  dosya: DosyaBilgisi & { tur: string };
}

// ---------------------------------------------------------------- denetim

export const BASLIK_SINIRI = 100;
/** YouTube bayt sayar (Türkçe harf iki bayt) */
export const ACIKLAMA_SINIRI_BAYT = 5000;
export const DOSYA_SINIRI = 256 * 1024 ** 3;
/** Saat geçince YouTube videoyu hemen yayınlar; yükleme bitmeden geçmesin diye pay */
export const EN_AZ_PAY_DK = 15;

/** Karttaki tarih ve saat İstanbul saatidir (yıl boyu UTC+3); cihazın saat dilimine bakılmaz */
export function yayinZamaniYap(tarih: string, saat: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih) || !/^\d{2}:\d{2}$/.test(saat)) return null;
  const d = new Date(`${tarih}T${saat}:00+03:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export const zamanYazisi = (iso: string) => new Date(iso).toLocaleString('tr-TR', {
  timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', weekday: 'long', hour: '2-digit', minute: '2-digit'
});

export function zamanSorunu(iso: string | null, simdi: number): string | null {
  if (!iso) return 'Önce karta tarih ve saat yaz.';
  if (new Date(iso).getTime() < simdi + EN_AZ_PAY_DK * 60_000) return `Yayın saati en az ${EN_AZ_PAY_DK} dakika sonrası olmalı.`;
  return null;
}

export function metinSorunu(baslik: string, aciklama: string): string | null {
  if (!baslik.trim()) return 'Başlık boş.';
  if ([...baslik].length > BASLIK_SINIRI) return `Başlık en çok ${BASLIK_SINIRI} harf olabilir.`;
  if (/[<>]/.test(baslik + aciklama)) return 'Başlıkta ve açıklamada < ve > olamaz.';
  if (new TextEncoder().encode(aciklama).length > ACIKLAMA_SINIRI_BAYT) return 'Açıklama YouTube sınırından uzun.';
  return null;
}

export function dosyaSorunu(d: { tur: string; boyut: number }): string | null {
  if (!/^video\/[\w.+-]+$/.test(d.tur)) return 'Bir video dosyası seç.';
  if (!Number.isSafeInteger(d.boyut) || d.boyut <= 0) return 'Dosya boş.';
  if (d.boyut > DOSYA_SINIRI) return 'Dosya YouTube sınırından büyük.';
  return null;
}

/** Kartın YouTube açıklaması: metin ve etiketler, "Metni kopyala"daki gibi */
export const aciklamaYap = (metin: string, hashtag: string) => [metin, hashtag].map(s => s.trim()).filter(Boolean).join('\n\n');

const yazi = (v: unknown, sinir: number): v is string => typeof v === 'string' && v.length <= sinir;
/** Kayıt ve kanal kimliği; adrese yazıldığı için dar */
export const kimlikUygun = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v);

/** Gelen isteği tanır; seçilmemiş "çocuklar için" ya da "yapay içerik" kabul edilmez. Uygun değilse sade yazı */
export function istegiCoz(ham: unknown, simdi: number): YoutubeIstegi | string {
  const h = (ham && typeof ham === 'object' ? ham : {}) as Record<string, unknown>;
  const d = (h.dosya && typeof h.dosya === 'object' ? h.dosya : {}) as Record<string, unknown>;
  if (h.onay !== true) return 'Onay gelmedi.';
  if (!kimlikUygun(h.gonderiId) || !kimlikUygun(h.kanalId)) return 'Gönderi ya da kanal tanınmadı.';
  if (!yazi(h.baslik, 500) || !yazi(h.aciklama, 20_000) || !yazi(h.yayinZamani, 40)) return 'Gönderinin bilgisi eksik.';
  if (typeof h.cocuklarIcin !== 'boolean') return '"Çocuklar için mi" seçilmedi.';
  if (typeof h.yapayIcerik !== 'boolean') return '"Yapay ya da değiştirilmiş içerik" seçilmedi.';
  if (!yazi(d.ad, 500) || !yazi(d.tur, 100) || typeof d.boyut !== 'number' || typeof d.degisim !== 'number') return 'Dosya bilgisi eksik.';
  const z = new Date(h.yayinZamani);
  const sorun = metinSorunu(h.baslik, h.aciklama) || dosyaSorunu({ tur: d.tur, boyut: d.boyut })
    || (Number.isNaN(z.getTime()) ? 'Yayın saati okunamadı.' : zamanSorunu(z.toISOString(), simdi));
  if (sorun) return sorun;
  return {
    gonderiId: h.gonderiId, kanalId: h.kanalId, baslik: h.baslik.trim(), aciklama: h.aciklama, yayinZamani: z.toISOString(),
    cocuklarIcin: h.cocuklarIcin, yapayIcerik: h.yapayIcerik,
    dosya: { ad: d.ad, boyut: d.boyut, degisim: d.degisim, tur: d.tur }
  };
}
