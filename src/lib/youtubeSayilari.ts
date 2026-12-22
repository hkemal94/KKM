/**
 * YouTube sayıları, yalnız bugünkü (22 Aralık, Kemal: "bugünkü sayılar"). YouTube Data API v3 → channels.list; anahtar yalnız
 * sunucuda (`server.ts` → `/api/youtube`), kalıbı Instagram'ınki (`sosyalCekici.ts`).
 *
 * Hiçbir kayda ve dosyaya yazılmaz: YouTube şartı, anahtarla okunan sayı 30 günden uzun saklanamaz. Yalnız sunucunun
 * belleğinde kısa süre durur. Gelmeyen sayı boş kalır ("veri yok"); abone sayısını YouTube üç basamağa yuvarlar.
 */
export interface YoutubeKanali {
  /** İçerik profilinin kimliği */
  profil: string;
  /** "@ad" ya da "UC…" */
  hesap: string;
  abone?: number;
  aboneGizli?: boolean;
  izlenme?: number;
  video?: number;
  hata?: string;
}
export interface YoutubeCevabi { bagli: boolean; kanallar: YoutubeKanali[]; /** Okunduğu an, ISO */ okundu?: string }

export const YOUTUBE_ADRESI = 'https://www.googleapis.com/youtube/v3/channels';
/** Ayar yoksa okunan kanallar (`icerikProfilleri.ts` profil kimlikleriyle); başka kanal `YOUTUBE_KANALLAR` ortam değişkeniyle eklenir */
export const VARSAYILAN_KANALLAR = 'eylul-altunkaya=@eylulaltunkaya, kems-company=@kemscompany';

/** "@ad", "UC…" ya da kanalın adresi → tek biçim; tanınmazsa null */
export function kanalHesabi(yazi: string): string | null {
  const y = yazi.trim().replace(/^https?:\/\/(www\.|m\.)?youtube\.com\/(channel\/)?/i, '').replace(/[/?#].*$/, '');
  return /^@[\p{L}\p{N}._·-]{3,30}$/u.test(y) || /^UC[\w-]{22}$/.test(y) ? y : null;
}

/** "profil=@ad, profil=https://www.youtube.com/@ad" → kanallar; tanınmayan parça ve yinelenen profil atlanır */
export function kanallariCoz(ayar: string | undefined): Array<{ profil: string; hesap: string }> {
  const m = new Map<string, string>();
  for (const p of (ayar?.trim() || VARSAYILAN_KANALLAR).split(/[,\n]/)) {
    const i = p.indexOf('=');
    const profil = p.slice(0, i).trim(), hesap = i > 0 ? kanalHesabi(p.slice(i + 1)) : null;
    if (profil && hesap && !m.has(profil)) m.set(profil, hesap);
  }
  return [...m].map(([profil, hesap]) => ({ profil, hesap }));
}

const sayi = (v: unknown): number | undefined => {
  const n = typeof v === 'string' && v.trim() ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** Google'ın hata nedeni → sade yazı. Gelen yazı hiç aktarılmaz */
export function youtubeHatasi(veri: unknown): string {
  const h = (veri as { error?: { errors?: Array<{ reason?: string }>; details?: Array<{ reason?: string }> } } | null)?.error;
  const neden = [...(h?.errors || []), ...(h?.details || [])].map(x => x?.reason || '').join(' ');
  if (/quota|rateLimit/i.test(neden)) return 'günlük okuma hakkı doldu, yarın yeniden okunur';
  if (/accessNotConfigured|SERVICE_DISABLED/i.test(neden)) return 'YouTube Data API v3 açık değil';
  if (/keyInvalid|API_KEY|keyExpired|ipRefererBlocked/i.test(neden)) return 'anahtar geçersiz ya da kısıtlı';
  return 'okunamadı';
}

export type YoutubeGetirici = (adres: string, basliklar: Record<string, string>) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;
const varsayilanGetirici: YoutubeGetirici = (adres, headers) => fetch(adres, { headers, signal: AbortSignal.timeout(10_000) });

async function kanalOku(k: { profil: string; hesap: string }, anahtar: string, getir: YoutubeGetirici): Promise<YoutubeKanali> {
  const q = new URLSearchParams({ part: 'statistics', fields: 'items(statistics)', [k.hesap.startsWith('@') ? 'forHandle' : 'id']: k.hesap });
  try {
    // Anahtar adreste değil başlıkta: adres bir yere yazılsa da anahtar görünmez
    const y = await getir(`${YOUTUBE_ADRESI}?${q}`, { 'X-Goog-Api-Key': anahtar });
    const veri = await y.json().catch(() => null);
    if (!y.ok) return { ...k, hata: youtubeHatasi(veri) };
    const s = (veri as { items?: Array<{ statistics?: Record<string, unknown> }> } | null)?.items?.[0]?.statistics;
    if (!s) return { ...k, hata: 'kanal bulunamadı' };
    const gizli = s.hiddenSubscriberCount === true;
    return { ...k, ...(gizli ? { aboneGizli: true } : { abone: sayi(s.subscriberCount) }), izlenme: sayi(s.viewCount), video: sayi(s.videoCount) };
  } catch {
    return { ...k, hata: 'bağlantı kurulamadı' };
  }
}

export async function youtubeOku(a: { anahtar?: string; kanallar?: string; getir?: YoutubeGetirici; simdi?: Date }): Promise<YoutubeCevabi> {
  const anahtar = a.anahtar?.trim();
  if (!anahtar) return { bagli: false, kanallar: [] };
  const kanallar = await Promise.all(kanallariCoz(a.kanallar).map(k => kanalOku(k, anahtar, a.getir || varsayilanGetirici)));
  return { bagli: true, kanallar, okundu: (a.simdi || new Date()).toISOString() };
}
