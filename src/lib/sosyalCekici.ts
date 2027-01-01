import {
  anahtarDurumu, GONDERI_SAYISI, GORUNTULENME_GUNU, gonderiListesi, instagramGonderisi, instagramHesabi, istanbulBugun, metaHatasi,
  threadsGonderisi, threadsHesabi, type SosyalCevap, type SosyalPlatform
} from './sosyalIstatistik';

/**
 * Meta'dan okuma (6 Aralık). Yalnız sunucu (`server.ts`) çağırır; anahtar
 * buradan dışarı çıkmaz: cevaba, hataya, loga yazılmaz. Yalnız GET; Meta'ya
 * hiçbir şey yazılmaz, KKM kayıtlarına hiç dokunulmaz.
 *
 * Bir ölçü hata verirse yalnız o alan boş kalır ("veri yok"); kart çökmez.
 * Ağ işlevi dışarıdan verilebilir (deneme için).
 */

export const INSTAGRAM_ADRESI = 'https://graph.instagram.com';
/** Meta'nın yeni uygulamalarında (26 Aralık, "Unified login") Instagram, Facebook tarafındaki adresten okunur */
export const META_ADRESI = 'https://graph.facebook.com/v27.0';
/** Yeni yolun anahtarı "EAA" ile başlar, eski Instagram girişinin anahtarı "IG" ile; adres buna göre seçilir */
export const metaAnahtariMi = (anahtar: string): boolean => anahtar.startsWith('EAA');
export const THREADS_ADRESI = 'https://graph.threads.net/v1.0';
const ZAMAN_ASIMI_MS = 10_000;

export type Getirici = (adres: string) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

const varsayilanGetirici: Getirici = adres => fetch(adres, { signal: AbortSignal.timeout(ZAMAN_ASIMI_MS) });

/** Hata taşıyan okuma sonucu */
type Sonuc = { ok: true; veri: unknown } | { ok: false; veri: unknown };

async function oku(getir: Getirici, kok: string, yol: string, alanlar: Record<string, string>, anahtar: string): Promise<Sonuc> {
  const q = new URLSearchParams({ ...alanlar, access_token: anahtar });
  try {
    const y = await getir(`${kok}${yol}?${q}`);
    const veri = await y.json().catch(() => null);
    return y.ok && !(veri && typeof veri === 'object' && 'error' in veri) ? { ok: true, veri } : { ok: false, veri };
  } catch {
    // Ağ hatasının yazısında adres (dolayısıyla anahtar) olabilir; yazı alınmaz
    return { ok: false, veri: { error: { message: 'bağlantı kurulamadı' } } };
  }
}

/**
 * Bir gönderinin ölçüleri: önce hepsi birden; olmazsa tek tek (biri hata
 * verirse öbürleri yine gelsin). Hiçbiri gelmezse boş.
 */
async function olculeriOku(getir: Getirici, kok: string, id: string, olculer: string[], anahtar: string): Promise<unknown> {
  const hepsi = await oku(getir, kok, `/${id}/insights`, { metric: olculer.join(',') }, anahtar);
  if (hepsi.ok) return hepsi.veri;
  const tek = await Promise.all(olculer.map(m => oku(getir, kok, `/${id}/insights`, { metric: m }, anahtar)));
  return { data: tek.flatMap(s => (s.ok && Array.isArray((s.veri as { data?: unknown[] })?.data) ? (s.veri as { data: unknown[] }).data : [])) };
}

export interface CekmeAyari {
  anahtar?: string;
  /** Anahtarın alındığı gün, YYYY-AA-GG */
  tarih?: string;
  bugun?: string;
  /** Şu an (ms); deneme için */
  simdi?: number;
  getir?: Getirici;
  /** Beklenen hesap, ör. "kemscompany"; yeni yolun anahtarı birden çok hesap görebilir, okunacak olan adıyla bulunur */
  hesapAdi?: string;
}

type HamHesap = { id?: unknown; username?: unknown };
type HamListe = { data?: Array<HamHesap & { instagram_business_account?: HamHesap }> };
const dizi = (v: unknown) => { const l = (v as HamListe | null)?.data; return Array.isArray(l) ? l : []; };

/** Yeni yolda "/me" hesabın kendisi değildir: hesabın numarası önce atanmış hesaplardan, olmazsa sayfalardan bulunur */
async function hesapNoBul(getir: Getirici, ad: string | undefined, anahtar: string): Promise<{ no: string } | { hata: string }> {
  const bul = (l: Array<HamHesap | undefined>) =>
    l.find(x => typeof x?.id === 'string' && /^\d+$/.test(x.id) && typeof x.username === 'string' && x.username.toLowerCase() === ad?.toLowerCase())?.id as string | undefined;
  const atanan = await oku(getir, META_ADRESI, '/me/assigned_instagram_accounts', { fields: 'id,username', limit: '100' }, anahtar);
  const no = atanan.ok ? bul(dizi(atanan.veri)) : undefined;
  if (no) return { no };
  const sayfa = await oku(getir, META_ADRESI, '/me/accounts', { fields: 'instagram_business_account{id,username}', limit: '100' }, anahtar);
  const sayfadan = sayfa.ok ? bul(dizi(sayfa.veri).map(x => x?.instagram_business_account)) : undefined;
  if (sayfadan) return { no: sayfadan };
  return { hata: atanan.ok || sayfa.ok ? `Instagram: bu anahtar @${ad} hesabını görmüyor; anahtar alınırken bu hesap da seçilmeli` : metaHatasi('instagram', atanan.veri, anahtar) };
}

export async function instagramOku(a: CekmeAyari): Promise<SosyalCevap> {
  const anahtar = (a.anahtar || '').trim();
  const durum = anahtarDurumu(a.tarih, a.bugun || istanbulBugun());
  if (!anahtar) return { bagli: false, gonderiler: [], anahtar: {} };
  const getir = a.getir || varsayilanGetirici;
  const yeni = metaAnahtariMi(anahtar);
  const k = yeni ? META_ADRESI : INSTAGRAM_ADRESI;
  let kim = '/me';
  if (yeni) {
    const b = await hesapNoBul(getir, a.hesapAdi, anahtar);
    if ('hata' in b) return { bagli: true, gonderiler: [], anahtar: durum, hata: b.hata };
    kim = `/${b.no}`;
  }

  const hesap = await oku(getir, k, kim, { fields: `${yeni ? 'id' : 'user_id'},username,followers_count,media_count` }, anahtar);
  if (!hesap.ok) return { bagli: true, gonderiler: [], anahtar: durum, hata: metaHatasi('instagram', hesap.veri, anahtar) };

  const medya = await oku(getir, k, `${kim}/media`, {
    fields: 'id,caption,media_type,media_product_type,timestamp,permalink,like_count,comments_count', limit: String(GONDERI_SAYISI)
  }, anahtar);
  if (!medya.ok) return { bagli: true, hesap: instagramHesabi(hesap.veri), gonderiler: [], anahtar: durum, hata: metaHatasi('instagram', medya.veri, anahtar) };

  const liste = gonderiListesi(medya.veri);
  // Hesabın görüntülenmesi ayrı uçtan, son 28 gün (Meta bir seferde en çok 30 gün verir); gelmezse yalnız o "veri yok"
  const bitis = Math.floor((a.simdi ?? Date.now()) / 1000);
  const [olculer, goruntulenme] = await Promise.all([
    Promise.all(liste.map(g => olculeriOku(getir, k, String(g.id), ['reach', 'saved'], anahtar))),
    oku(getir, k, `${kim}/insights`, {
      metric: 'views', period: 'day', metric_type: 'total_value', since: String(bitis - GORUNTULENME_GUNU * 86_400), until: String(bitis)
    }, anahtar)
  ]);
  return { bagli: true, hesap: instagramHesabi(hesap.veri, goruntulenme.ok ? goruntulenme.veri : undefined), gonderiler: liste.map((g, i) => instagramGonderisi(g, olculer[i])), anahtar: durum };
}

export async function threadsOku(a: CekmeAyari): Promise<SosyalCevap> {
  const anahtar = (a.anahtar || '').trim();
  const durum = anahtarDurumu(a.tarih, a.bugun || istanbulBugun());
  if (!anahtar) return { bagli: false, gonderiler: [], anahtar: {} };
  const getir = a.getir || varsayilanGetirici;
  const k = THREADS_ADRESI;

  const hesap = await oku(getir, k, '/me', { fields: 'id,username' }, anahtar);
  if (!hesap.ok) return { bagli: true, gonderiler: [], anahtar: durum, hata: metaHatasi('threads', hesap.veri, anahtar) };
  // Takipçi ayrı uçtan; gelmezse yalnız o "veri yok"
  const takipci = await oku(getir, k, '/me/threads_insights', { metric: 'followers_count' }, anahtar);
  const h = threadsHesabi(hesap.veri, takipci.ok ? takipci.veri : undefined);

  const akis = await oku(getir, k, '/me/threads', { fields: 'id,text,timestamp,permalink,media_type', limit: String(GONDERI_SAYISI) }, anahtar);
  if (!akis.ok) return { bagli: true, hesap: h, gonderiler: [], anahtar: durum, hata: metaHatasi('threads', akis.veri, anahtar) };

  const liste = gonderiListesi(akis.veri);
  const olculer = await Promise.all(liste.map(g => olculeriOku(getir, k, String(g.id), ['views', 'likes', 'replies', 'reposts'], anahtar)));
  return { bagli: true, hesap: h, gonderiler: liste.map((g, i) => threadsGonderisi(g, olculer[i])), anahtar: durum };
}

export const OKUYUCULAR: Record<SosyalPlatform, (a: CekmeAyari) => Promise<SosyalCevap>> = { instagram: instagramOku, threads: threadsOku };
