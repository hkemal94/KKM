/**
 * Sunucunun Firestore'daki kendi alanı (24 Aralık): paylaşım anahtarları ve gönderim defteri.
 *
 *   yayin_kasasi/{…}  bağlı hesabın yenileme anahtarı, bir de süren bağlanma isteği
 *   yayin_isleri/{…}  hangi gönderi hangi kanala gönderildi (aynı gönderi iki kez gitmesin diye kilit)
 *
 * `firestore.rules` bu iki yolu tanımaz, tanımadığını da reddeder: tarayıcı sahibinin girişiyle bile okuyamaz.
 * Sunucu Cloud Run'ın kendi hizmet hesabıyla girer (IAM; kurallardan geçmez). Ek paket yok: Firestore'un REST ucu.
 * Anahtar loga, hataya, cevaba yazılmaz; hatalarda yalnız `kod` taşınır.
 */

export type Deger = string | number | boolean | null | Deger[] | { [k: string]: Deger };
export type Belge = Record<string, Deger>;
export interface Okunan { veri: Belge; surum: string }

/** cakisma: belge zaten var ya da arada değişmiş · yetki · erisim: hizmet hesabı / ağ yok */
export class KasaHatasi extends Error {
  constructor(readonly kod: 'cakisma' | 'yetki' | 'erisim') { super(kod); }
}
export const KASA_YAZISI: Record<KasaHatasi['kod'], string> = {
  cakisma: 'Kayıt bu arada değişti, yeniden dene',
  yetki: 'Sunucunun veritabanı izni yok',
  erisim: 'Sunucu veritabanına ulaşamadı'
};

export interface Kasa {
  oku(yol: string): Promise<Okunan | null>;
  /** surum: yok → üstüne yazar · 'yeni' → yalnız belge yoksa · başka → yalnız o sürümse */
  yaz(yol: string, veri: Belge, surum?: string): Promise<string>;
  /** surum verilirse yalnız o sürümü siler (tek kullanımlık belge) */
  sil(yol: string, surum?: string): Promise<void>;
  listele(koleksiyon: string, alanlar: string[]): Promise<Array<{ id: string; veri: Belge }>>;
}

type Ham = Record<string, unknown>;
const degeriYaz = (v: Deger): Ham =>
  v === null ? { nullValue: null }
    : typeof v === 'string' ? { stringValue: v }
      : typeof v === 'boolean' ? { booleanValue: v }
        : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
          : Array.isArray(v) ? { arrayValue: { values: v.map(degeriYaz) } }
            : { mapValue: { fields: alanlariYaz(v) } };
const alanlariYaz = (b: Belge) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, degeriYaz(v)]));
function degeriOku(h: Ham): Deger {
  if ('integerValue' in h || 'doubleValue' in h) return Number(h.integerValue ?? h.doubleValue);
  if ('stringValue' in h) return String(h.stringValue);
  if ('booleanValue' in h) return h.booleanValue === true;
  if ('mapValue' in h) return alanlariOku((h.mapValue as { fields?: Record<string, Ham> }).fields);
  if ('arrayValue' in h) return ((h.arrayValue as { values?: Ham[] }).values || []).map(degeriOku);
  return null;
}
const alanlariOku = (f?: Record<string, Ham>): Belge => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, degeriOku(v)]));

const BELIRTEC_ADRESI = 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token';

/** Cloud Run'ın hizmet hesabı belirteci; bir dakika erken yenilenir */
export function hizmetHesabi(getir: typeof fetch = fetch): () => Promise<string> {
  let son: { deger: string; bitis: number } | null = null;
  return async () => {
    if (son && son.bitis > Date.now()) return son.deger;
    try {
      const y = await getir(BELIRTEC_ADRESI, { headers: { 'Metadata-Flavor': 'Google' }, signal: AbortSignal.timeout(3000) });
      const v = await y.json() as { access_token?: string; expires_in?: number };
      if (!y.ok || !v.access_token) throw 0;
      son = { deger: v.access_token, bitis: Date.now() + ((v.expires_in || 60) - 60) * 1000 };
      return son.deger;
    } catch { throw new KasaHatasi('erisim'); }
  };
}

export function firestoreKasasi(a: { proje: string; veritabani: string; belirtec: () => Promise<string>; getir?: typeof fetch; kok?: string }): Kasa {
  const getir = a.getir || fetch;
  const kok = `${a.kok || 'https://firestore.googleapis.com'}/v1/projects/${a.proje}/databases/${a.veritabani}/documents`;
  const adres = (yol: string) => `${kok}/${yol.split('/').map(encodeURIComponent).join('/')}`;

  async function iste(url: string, secenek: RequestInit = {}): Promise<Ham | null> {
    const belirtec = await a.belirtec();
    let y: Response;
    try {
      y = await getir(url, { ...secenek, headers: { authorization: `Bearer ${belirtec}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(10_000) });
    } catch { throw new KasaHatasi('erisim'); }
    const v = await y.json().catch(() => null) as Ham | null;
    if (y.ok) return v || {};
    const durum = String((v?.error as { status?: string } | undefined)?.status || '');
    if (durum === 'ALREADY_EXISTS' || durum === 'FAILED_PRECONDITION' || durum === 'ABORTED') throw new KasaHatasi('cakisma');
    if (y.status === 401 || y.status === 403) throw new KasaHatasi('yetki');
    // Veritabanının kendisi bulunamadıysa "belge yok" sayılmaz
    if (y.status === 404 && !/database .*does not exist/i.test(String((v?.error as { message?: string } | undefined)?.message || ''))) return null;
    throw new KasaHatasi('erisim');
  }
  /** Koşullu yazma ve silme: koşul tutmazsa Firestore hiçbir şey yapmaz (aynı anda gelen iki istekten biri geçer) */
  const isle = async (is: Ham, surum?: string): Promise<string> => {
    const v = await iste(`${kok}:commit`, {
      method: 'POST',
      body: JSON.stringify({ writes: [{ ...is, ...(surum === undefined ? {} : { currentDocument: surum === 'yeni' ? { exists: false } : { updateTime: surum } }) }] })
    });
    if (!v) throw new KasaHatasi('cakisma'); // koşuldaki belge silinmiş
    return String((v.writeResults as Array<{ updateTime?: string }> | undefined)?.[0]?.updateTime || v.commitTime);
  };
  const ad = (yol: string) => `projects/${a.proje}/databases/${a.veritabani}/documents/${yol}`;

  return {
    async oku(yol) {
      const v = await iste(adres(yol));
      return v && { veri: alanlariOku(v.fields as Record<string, Ham>), surum: String(v.updateTime) };
    },
    yaz: (yol, veri, surum) => isle({ update: { name: ad(yol), fields: alanlariYaz(veri) } }, surum),
    async sil(yol, surum) { await isle({ delete: ad(yol) }, surum); },
    async listele(koleksiyon, alanlar) {
      const cikti: Array<{ id: string; veri: Belge }> = [];
      let sayfa = '';
      do {
        const q = new URLSearchParams({ pageSize: '300', ...(sayfa ? { pageToken: sayfa } : {}) });
        for (const f of alanlar) q.append('mask.fieldPaths', f);
        const v = await iste(`${adres(koleksiyon)}?${q}`);
        for (const d of (v?.documents as Array<{ name: string; fields?: Record<string, Ham> }> | undefined) || [])
          cikti.push({ id: d.name.slice(d.name.lastIndexOf('/') + 1), veri: alanlariOku(d.fields) });
        sayfa = String(v?.nextPageToken || '');
      } while (sayfa);
      return cikti;
    }
  };
}
