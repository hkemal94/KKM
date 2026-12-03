import type { Item } from '../types';

/**
 * Kitap rafı ve okuma masası (KKM gezisi, 19. not; Kemal, 2 Aralık).
 *
 * Saf işler: ana kitabı seçer, bölümleri sayar ve sıra numaralarındaki
 * tutarsızlığı bulur, ajansın Onay bekleyenler'deki öykü taslaklarını
 * (sürümleriyle) bölüm listesine yerleştirir. KKM kayıtlarına hiçbir şey
 * yazmaz; son açılan bölüm yalnız tarayıcının belleğinde durur.
 */

/**
 * Ana kitabın adı, öncelik sırasıyla (Kemal, 2 Aralık: ana kitap "Yarınlara Umut
 * Bağlayanlar Serisi"). Kayıttaki başlık henüz eski adda olabilir; adı kod
 * değiştirmez, Kemal KKM'de değiştirir. Sonra eski kural: "Düzada öyküleri".
 */
export const ANA_KITAP_ADLARI = ['yarınlara umut bağlayanlar serisi', 'yarınlara umut bağlayanlar', 'düzada öyküleri'];

const kucuk = (s: string) => (s || '').trim().toLocaleLowerCase('tr-TR');
const oyunKitabi = (i: Item) => (i.tags || []).includes('oyun-tasarimi');

export const canliKitaplar = (items: Item[]) =>
  items.filter(i => i.area === 'kitap' && i.type === 'kitap_proje' && !i.archived);
export const canliBolumler = (items: Item[]) =>
  items.filter(i => i.area === 'kitap' && i.type === 'kitap_bolum' && !i.archived);

/** Kitabın bölümleri, sırasına göre (sırası olmayan sona) */
export function kitabinBolumleri(bolumler: Item[], kitapId: string): Item[] {
  const sira = (b: Item) => (Number.isFinite(Number(b.metadata?.chapterIndex)) && Number(b.metadata?.chapterIndex) > 0 ? Number(b.metadata?.chapterIndex) : Infinity);
  return bolumler.filter(b => b.metadata?.bookId === kitapId).sort((a, b) => sira(a) - sira(b) || a.createdAt - b.createdAt);
}

/**
 * Ana kitap: adı listede olan ilk kitap; yoksa oyun tasarımı olmayan,
 * en çok bölümü olan kitap.
 */
export function anaKitabiSec(kitaplar: Item[], bolumler: Item[]): Item | null {
  for (const ad of ANA_KITAP_ADLARI) {
    const k = kitaplar.find(b => kucuk(b.title) === ad);
    if (k) return k;
  }
  const adaylar = kitaplar.filter(k => !oyunKitabi(k));
  if (!adaylar.length) return kitaplar[0] || null;
  const say = (k: Item) => bolumler.filter(b => b.metadata?.bookId === k.id).length;
  return [...adaylar].sort((a, b) => say(b) - say(a) || a.createdAt - b.createdAt)[0];
}

/** Başlıktaki "Bölüm 3:" numarası */
const basliktakiNumara = (t: string) => {
  const m = /^\s*bölüm\s+(\d+)\s*[:.\-–—]/i.exec(t || '');
  return m ? Number(m[1]) : null;
};

/** Bölüm sayısı ve sıra numaraları tutuyor mu (yalnız uyarı; kayda dokunmaz) */
export function sayimSorunlari(bolumler: Item[]): string[] {
  const sorunlar: string[] = [];
  const sirali = new Map<number, Item[]>();
  for (const b of bolumler) {
    const n = Number(b.metadata?.chapterIndex);
    if (!Number.isFinite(n) || n <= 0) { sorunlar.push(`"${b.title}" bölümünün sırası yok`); continue; }
    sirali.set(n, [...(sirali.get(n) || []), b]);
    const bn = basliktakiNumara(b.title);
    if (bn !== null && bn !== n) sorunlar.push(`"${b.title}": başlıkta ${bn} yazıyor, sırası ${n}`);
  }
  for (const [n, l] of [...sirali.entries()].sort((a, b) => a[0] - b[0])) {
    if (l.length > 1) sorunlar.push(`${n}. sırada ${l.length} bölüm var (${l.map(b => `"${b.title}"`).join(', ')})`);
  }
  const enBuyuk = Math.max(0, ...sirali.keys());
  const eksik: number[] = [];
  for (let n = 1; n <= enBuyuk; n++) if (!sirali.has(n)) eksik.push(n);
  if (eksik.length) sorunlar.push(`Sırada boşluk: ${eksik.join(', ')}. bölüm kayıtta yok`);
  return sorunlar;
}

/** Kitabı silinmiş ya da hiç olmayan bölümler (rafta görünmezler) */
export const sahipsizBolumler = (bolumler: Item[], kitaplar: Item[]) => {
  const idler = new Set(kitaplar.map(k => k.id));
  return bolumler.filter(b => !idler.has(b.metadata?.bookId));
};

/** Ajansın Onay bekleyenler'e koyduğu öykü taslağı (kayda girmemiş) */
export interface OykuTaslagi {
  oneriId: string;
  baslik: string;
  oyku: number;
  surum: number;
  baglanti?: string;
  /** Bir önceki sürümün dosyası (bağlantının adından çıkarılır) */
  onceki?: string;
  tarih: string;
}

interface OneriGibi { id: string; baslik: string; tur?: string; baglanti?: string; tarih?: string }

/** "…-v2-01-12-2026.md" → "…-01-12-2026.md"; "-v3-" → "-v2-" */
export function oncekiSurumBaglantisi(baglanti: string | undefined, surum: number): string | undefined {
  if (!baglanti || surum < 2) return undefined;
  const m = new RegExp(`-v${surum}-`, 'i');
  if (!m.test(baglanti)) return undefined;
  return baglanti.replace(m, surum === 2 ? '-' : `-v${surum - 1}-`);
}

/**
 * Onay bekleyenler'deki "Düzada kitabı 2. öykü: 2. sürüm (taslak)" gibi
 * satırlar. Aynı öykünün birden çok satırı varsa en yüksek sürüm kalır.
 * Kemal'in silindi / arşiv dediği satırlar atlanır.
 */
export function oykuTaslaklari(oneriler: OneriGibi[], kararlar: Record<string, { durum?: string }> = {}): OykuTaslagi[] {
  const enSon = new Map<number, OykuTaslagi>();
  for (const o of oneriler) {
    if (o.tur === 'eksik') continue;
    const d = kararlar[o.id]?.durum;
    if (d === 'silindi' || d === 'arsiv') continue;
    const b = o.baslik || '';
    if (!/kitab/i.test(b)) continue;
    const oyku = /(\d+)\s*\.\s*öykü/i.exec(b);
    if (!oyku) continue;
    const surum = /(\d+)\s*\.\s*sürüm/i.exec(b);
    const t: OykuTaslagi = {
      oneriId: o.id, baslik: b, oyku: Number(oyku[1]), surum: surum ? Number(surum[1]) : 1,
      baglanti: o.baglanti, tarih: o.tarih || '',
    };
    t.onceki = oncekiSurumBaglantisi(t.baglanti, t.surum);
    const eski = enSon.get(t.oyku);
    if (!eski || t.surum > eski.surum || (t.surum === eski.surum && t.tarih > eski.tarih)) enSon.set(t.oyku, t);
  }
  return [...enSon.values()].sort((a, b) => a.oyku - b.oyku);
}

/** Okuma masasındaki bir satır: kayıttaki bölüm, onun üstüne gelen yeni taslak ya da ikisi */
export interface MasaSatiri {
  sira: number | null;
  bolum?: Item;
  taslak?: OykuTaslagi;
}

export function masaSatirlari(bolumler: Item[], taslaklar: OykuTaslagi[]): MasaSatiri[] {
  const satirlar: MasaSatiri[] = [];
  const kullanilan = new Set<number>();
  for (const b of bolumler) {
    const n = Number(b.metadata?.chapterIndex);
    const sira = Number.isFinite(n) && n > 0 ? n : null;
    const t = sira !== null && !kullanilan.has(sira) ? taslaklar.find(x => x.oyku === sira) : undefined;
    if (t && sira !== null) kullanilan.add(sira);
    satirlar.push({ sira, bolum: b, taslak: t });
  }
  for (const t of taslaklar) if (!kullanilan.has(t.oyku) && !satirlar.some(s => s.sira === t.oyku)) satirlar.push({ sira: t.oyku, taslak: t });
  return satirlar.sort((a, b) => (a.sira ?? Infinity) - (b.sira ?? Infinity));
}

/** Son açılan bölüm: yalnız bu tarayıcının belleğinde (kayda yazılmaz) */
export const SON_BOLUM_YERI = 'kkm_kitap_son_bolum';

export function sonBolumuOku(): string {
  try { return localStorage.getItem(SON_BOLUM_YERI) || ''; } catch { return ''; }
}
export function sonBolumuYaz(id: string) {
  try { localStorage.setItem(SON_BOLUM_YERI, id); } catch { /* tarayıcı izin vermezse geçilir */ }
}

/** "Devam et": bu tarayıcıda en son açılan bölüm; yoksa en son değişen bölüm */
export function devamBolumu(bolumler: Item[], sonId: string): Item | null {
  const son = sonId ? bolumler.find(b => b.id === sonId) : undefined;
  if (son) return son;
  const yazilar = bolumler.filter(b => !(b.tags || []).includes('oyun-tasarimi'));
  return [...yazilar].sort((a, b) => b.updatedAt - a.updatedAt)[0] || null;
}

export const kelimeSayisi = (t: string) => (t || '').trim().split(/\s+/).filter(Boolean).length;
