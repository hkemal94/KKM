import type { Item } from '../types';
import { AJANS_DEPOSU } from './ajansDeposu';
import { ajansDosyasiOku } from './ajansOkuma';
import { base64Coz, dosyaYoksa } from './oyunAyarlari';
import { markaKartlari } from './vikiAjansa';

/**
 * Marka kiti (15 Aralık 2026, Kemal: "marka kitinin tek kaynağı ajanstaki marka kiti").
 *
 * Ajansın deposundaki `marka-kiti/` her markanın logolarını, ikonlarını, renklerini ve yazı
 * tipini tutar. Ajans kitin dizinini `marka-kiti/kit.json`'a döker (`araclar/marka_kiti_dizin.py`,
 * elle düzenlenmez) ve her logonun küçük önizlemesini `marka-kiti/_onizleme/` altına koyar.
 *
 * KKM bu dosyayı Kemal'in tarayıcısındaki GitHub anahtarıyla yalnız okur (öbür ajans dosyaları
 * gibi, `lib/ajansOkuma.ts`). Kopya tutulmaz; KKM kayıtlarına hiçbir şey yazılmaz.
 *
 * Saf işler (testli):
 *   - `kitiCoz`: dosyanın yazısından kit; bozuk satırlar atlanır.
 *   - `adAnahtari`: Türkçe harf ve büyük-küçük farkı yok sayan ad karşılaştırması.
 *   - `markaIcinKit`: Marka ve merch'te seçili kaydın kit klasörü.
 *   - `markaKitiFarklari`: Durum → Eksikler'deki "Marka kiti farkları" kartının listesi.
 */

export const KIT_YOLU = 'marka-kiti/kit.json';

export interface KitGorseli {
  /** Ajans deposunun köküne göre yol, ör. `marka-kiti/kems-company/logo/…png` */
  yol: string;
  bicim: string;
  /** Dosya adından: `ana-logo`, `kc-monogram`… */
  ad: string;
  /** Dosya adının sonundaki renk / biçim: `seffaf`, `tekrenk`, `ters-krem`… */
  varyant: string | null;
  durum: 'onayli' | 'oneri';
  genislik?: number;
  yukseklik?: number;
  /** Küçük önizleme (webp); yoksa asıl dosya gösterilir */
  onizleme: string | null;
}

export interface KitRengi { hex: string; ad?: string; grup?: string; satir?: string }

export interface KitMarkasi {
  klasor: string;
  ad: string | null;
  /** marka · oyun · kurum · kurum ürünü · içerik kanalı · evren · oyun şemsiyesi · boş (ya da DIZIN'deki metin) */
  tur: string | null;
  not: string | null;
  logolar: KitGorseli[];
  ikonlar: KitGorseli[];
  renkler: KitRengi[];
  /** DIZIN'deki yazı tipi; kayıt yoksa null */
  yaziTipi: string | null;
  tipografi: string[];
  brandBoard: string | null;
  /** Brand board'un sayfa önizlemeleri, sırayla (22 Aralık); kit eskiyse boş */
  boardSayfalari: string[];
}

export interface MarkaKiti {
  markalarKitabi: string | null;
  genelRenkler: KitRengi[];
  markalar: KitMarkasi[];
}

const yaziMi = (d: unknown): d is string => typeof d === 'string';
const nesneMi = (d: unknown): d is Record<string, unknown> => !!d && typeof d === 'object' && !Array.isArray(d);
const HEX = /^#[0-9A-Fa-f]{6}$/;

function gorselCoz(d: unknown): KitGorseli | null {
  if (!nesneMi(d) || !yaziMi(d.yol) || !yaziMi(d.ad)) return null;
  const g: KitGorseli = {
    yol: d.yol,
    bicim: yaziMi(d.bicim) ? d.bicim : (d.yol.split('.').pop() || '').toLowerCase(),
    ad: d.ad,
    varyant: yaziMi(d.varyant) && d.varyant ? d.varyant : null,
    durum: d.durum === 'oneri' ? 'oneri' : 'onayli',
    onizleme: yaziMi(d.onizleme) && d.onizleme ? d.onizleme : null,
  };
  if (typeof d.genislik === 'number') g.genislik = d.genislik;
  if (typeof d.yukseklik === 'number') g.yukseklik = d.yukseklik;
  return g;
}

function renkCoz(d: unknown): KitRengi | null {
  if (!nesneMi(d) || !yaziMi(d.hex) || !HEX.test(d.hex)) return null;
  const r: KitRengi = { hex: d.hex.toUpperCase() };
  if (yaziMi(d.ad) && d.ad.trim()) r.ad = d.ad.trim();
  if (yaziMi(d.grup) && d.grup.trim()) r.grup = d.grup.trim();
  if (yaziMi(d.satir) && d.satir.trim()) r.satir = d.satir.trim();
  return r;
}

const liste = <T,>(d: unknown, coz: (x: unknown) => T | null): T[] =>
  (Array.isArray(d) ? d : []).map(coz).filter((x): x is T => x !== null);

/** kit.json'un yazısından kit; klasörü olmayan satır atlanır */
export function kitiCoz(metin: string): MarkaKiti {
  const j = JSON.parse(metin) as unknown;
  const kok = nesneMi(j) ? j : {};
  const markalar = (Array.isArray(kok.markalar) ? kok.markalar : [])
    .filter(nesneMi)
    .filter(m => yaziMi(m.klasor) && m.klasor.trim())
    .map((m): KitMarkasi => {
      const board = nesneMi(m.board) ? m.board : {};
      return {
      klasor: String(m.klasor),
      ad: yaziMi(m.ad) && m.ad.trim() ? m.ad.trim() : null,
      tur: yaziMi(m.tur) && m.tur.trim() ? m.tur.trim() : null,
      not: yaziMi(m.not) && m.not.trim() ? m.not.trim() : null,
      logolar: liste(m.logolar, gorselCoz),
      ikonlar: liste(m.ikonlar, gorselCoz),
      renkler: liste(m.renkler, renkCoz),
      yaziTipi: yaziMi(m.yaziTipi) && m.yaziTipi.trim() ? m.yaziTipi.trim() : null,
      tipografi: (Array.isArray(m.tipografi) ? m.tipografi : []).filter(yaziMi),
      brandBoard: yaziMi(m.brandBoard) && m.brandBoard ? m.brandBoard : yaziMi(board.pdf) && board.pdf ? board.pdf : null,
      boardSayfalari: (Array.isArray(board.sayfalar) ? board.sayfalar : []).filter((y): y is string => yaziMi(y) && !!y),
      };
    });
  return {
    markalarKitabi: yaziMi(kok.markalarKitabi) && kok.markalarKitabi ? kok.markalarKitabi : null,
    genelRenkler: liste(kok.genelRenkler, renkCoz),
    markalar,
  };
}

/** Ajansın deposundan kit; dosya henüz yoksa null. İzin ve okuma sınırı hataları atılır. */
export async function markaKitiniOku(anahtar: string, taze = false): Promise<MarkaKiti | null> {
  try {
    const d = await ajansDosyasiOku(anahtar, KIT_YOLU, { taze });
    return kitiCoz(base64Coz(d.content || ''));
  } catch (e) {
    return dosyaYoksa<MarkaKiti | null>(anahtar, AJANS_DEPOSU, e, null);
  }
}

/** Ajans deposunda dosyanın GitHub sayfası (asıl dosya) */
export const githubAdresi = (yol: string) =>
  `https://github.com/${AJANS_DEPOSU}/blob/main/${yol.split('/').map(encodeURIComponent).join('/')}`;

/** Markdown işaretleri (kalın, kod) ekranda görünmesin */
export const duzYazi = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`/g, '').trim();

const HARFLER: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

/** "Küçükçetmi Sürek Kulübü" → "kucukcetmisurekkulubu"; Türkçe harf, büyük-küçük ve noktalama farkı yok */
export function adAnahtari(s: string): string {
  return s
    .toLocaleLowerCase('tr')
    .replace(/[çğıiöşüâîû]/g, h => HARFLER[h] || h)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Kit klasörünün adları: DIZIN'deki ad, parantezsiz hâli, parantezdeki tırnaklı çalışma adı
 * ("Basics 1 (çalışma adı "Kems Basics")") ve klasör adı.
 */
export function kitAdlari(m: KitMarkasi): string[] {
  const adlar = new Set<string>();
  const ekle = (s: string | null | undefined) => { const a = s ? adAnahtari(s) : ''; if (a) adlar.add(a); };
  if (m.ad) {
    ekle(m.ad);
    ekle(m.ad.replace(/\(.*?\)/g, ''));
    for (const t of m.ad.matchAll(/["“”]([^"“”]+)["“”]/g)) ekle(t[1]);
  }
  ekle(m.klasor.replace(/-/g, ' '));
  return [...adlar];
}

/** Aynı çizimin biçimleri (PNG, SVG) tek kutuda: ad + varyant + durum aynıysa */
export interface GorselGrubu { anahtar: string; ana: KitGorseli; dosyalar: KitGorseli[] }

export function gorselGruplari(liste: KitGorseli[]): GorselGrubu[] {
  const gruplar = new Map<string, GorselGrubu>();
  for (const g of liste) {
    const anahtar = `${g.yol.split('/').slice(0, -1).join('/')}|${g.ad}|${g.varyant || ''}|${g.durum}`;
    const v = gruplar.get(anahtar);
    if (!v) { gruplar.set(anahtar, { anahtar, ana: g, dosyalar: [g] }); continue; }
    v.dosyalar.push(g);
    // Önizlemede PNG (ölçüsü belli) öne geçer
    if (v.ana.bicim === 'svg' && g.bicim !== 'svg') v.ana = g;
  }
  return [...gruplar.values()];
}

/** KKM'deki marka kartı (lib/vikiAjansa.ts → markaKartlari biçimi) */
export interface KkmMarkaKarti {
  id: string;
  baslik: string;
  tur: string;
  kart: { colorPalette?: string[]; selectedFont?: string };
  logo: { birincil: boolean };
}

/** KKM'deki oyun kaydı (oyun künyesi) */
export interface KkmOyunu { id: string; baslik: string; ad?: string }

/** Kayıtlardan karşılaştırmanın girdisi: Markalar ekranındaki kartlar ve oyun künyeleri */
export function kkmMarkaGirdisi(items: Item[]): { kartlar: KkmMarkaKarti[]; oyunlar: KkmOyunu[] } {
  const kartlar = markaKartlari(items).map(k => ({
    id: k.id, baslik: k.baslik, tur: k.tur,
    kart: {
      colorPalette: Array.isArray(k.kart.colorPalette) ? k.kart.colorPalette : undefined,
      selectedFont: typeof k.kart.selectedFont === 'string' ? k.kart.selectedFont : undefined,
    },
    logo: { birincil: k.logo.birincil },
  }));
  const oyunlar = items
    .filter(i => i.type === 'oyun_tanitim' && !i.archived && !i.isProposal)
    .map(i => {
      const ad = String((i.metadata as { ad?: unknown } | undefined)?.ad || '').trim();
      return ad ? { id: i.id, baslik: i.title, ad } : { id: i.id, baslik: i.title };
    });
  return { kartlar, oyunlar };
}

/** Kaydın adı kitteki bir klasöre denk geliyorsa o klasör */
export function markaIcinKit(kit: MarkaKiti, baslik: string, ekAdlar: string[] = []): KitMarkasi | null {
  const aranan = new Set([baslik, ...ekAdlar].map(adAnahtari).filter(Boolean));
  return kit.markalar.find(m => kitAdlari(m).some(a => aranan.has(a))) || null;
}

export interface EslesenFark { kit: KitMarkasi; kayit: KkmMarkaKarti; satirlar: string[] }

export interface MarkaKitiFarklari {
  /** Kitte klasörü var, KKM'de marka kartı da oyun kaydı da yok */
  kayitsizKitler: KitMarkasi[];
  /** KKM'de marka kartı var, kitte klasörü yok */
  kitsizKartlar: KkmMarkaKarti[];
  /** Eşleşen markada farklar (yalnız farkı olanlar) */
  eslesenler: EslesenFark[];
}

const renkAdi = (r: KitRengi) => (r.ad ? `${r.hex} (${r.ad})` : r.hex);

/** Kitteki yazı tipi adları: "Fraunces + Plus Jakarta Sans" → ["Fraunces", "Plus Jakarta Sans"] */
const yaziTipiAdlari = (s: string) => s.replace(/\(.*?\)/g, '').split(/\+|,| ve /).map(x => x.trim()).filter(Boolean);

/**
 * Eşleşen kart ile kit klasörünün farkları; sıra: renk, logo, yazı tipi. Yazı tipi yalnız kitte
 * yazı tipi adı kayıtlıyken karşılaştırılır.
 */
export function kartFarklari(kit: KitMarkasi, kart: KkmMarkaKarti, genelRenkler: KitRengi[] = []): string[] {
  const satirlar: string[] = [];
  const kkmRenkleri = [...new Set((kart.kart.colorPalette || []).filter(r => HEX.test(r.trim())).map(r => r.trim().toUpperCase()))];
  const kitHexleri = new Set(kit.renkler.map(r => r.hex));
  const genel = new Set(genelRenkler.map(r => r.hex));
  for (const r of kkmRenkleri) {
    if (!kitHexleri.has(r) && !genel.has(r)) satirlar.push(`KKM'deki renk kitte yok: ${r}`);
  }
  const kkmSet = new Set(kkmRenkleri);
  const gorulen = new Set<string>();
  for (const r of kit.renkler) {
    if (gorulen.has(r.hex)) continue;
    gorulen.add(r.hex);
    if (!kkmSet.has(r.hex)) satirlar.push(`Kitteki renk KKM'de yok: ${renkAdi(r)}`);
  }
  const onayliLogo = kit.logolar.some(l => l.durum === 'onayli');
  if (onayliLogo && !kart.logo.birincil) satirlar.push('Kitte onaylı logo var, KKM kartında birincil logo yok');
  if (!onayliLogo && kart.logo.birincil) satirlar.push('KKM kartında birincil logo var, kitte onaylı logo yok');
  const kkmYazi = (kart.kart.selectedFont || '').trim();
  if (kit.yaziTipi) {
    const kucuk = kkmYazi.toLocaleLowerCase('tr');
    const eksik = yaziTipiAdlari(kit.yaziTipi).filter(a => !kucuk.includes(a.toLocaleLowerCase('tr')));
    if (eksik.length) satirlar.push(`Yazı tipi: kitte ${kit.yaziTipi}, KKM'de ${kkmYazi ? `"${kkmYazi}"` : 'boş'}`);
  }
  // Kitte yazı tipi adı kayıtlı değilken KKM'deki tarif fark sayılmaz (Kemal, 15 Aralık).
  return satirlar;
}

/**
 * Kit ile KKM'nin farkları. Eşleşme adla (Türkçe harf, büyük-küçük farkı yok). Kit klasörü
 * marka kartına ya da oyun kaydına denk gelirse kayıtlı sayılır; renk, logo ve yazı tipi yalnız
 * marka kartında karşılaştırılır (oyun kaydında bu alanlar yok).
 */
export function markaKitiFarklari(kit: MarkaKiti, kartlar: KkmMarkaKarti[], oyunlar: KkmOyunu[] = []): MarkaKitiFarklari {
  const kayitsizKitler: KitMarkasi[] = [];
  const eslesenler: EslesenFark[] = [];
  const eslesenKartlar = new Set<string>();
  for (const m of kit.markalar) {
    const adlar = new Set(kitAdlari(m));
    const uyan = kartlar.filter(k => adlar.has(adAnahtari(k.baslik)));
    const oyunVar = oyunlar.some(o => adlar.has(adAnahtari(o.baslik)) || (!!o.ad && adlar.has(adAnahtari(o.ad))));
    if (!uyan.length && !oyunVar) { kayitsizKitler.push(m); continue; }
    for (const k of uyan) {
      eslesenKartlar.add(k.id);
      const satirlar = kartFarklari(m, k, kit.genelRenkler);
      if (satirlar.length) eslesenler.push({ kit: m, kayit: k, satirlar });
    }
  }
  const kitsizKartlar = kartlar.filter(k => !eslesenKartlar.has(k.id));
  return { kayitsizKitler, kitsizKartlar, eslesenler };
}

export const farkVarMi = (f: MarkaKitiFarklari) =>
  f.kayitsizKitler.length > 0 || f.kitsizKartlar.length > 0 || f.eslesenler.length > 0;

// ---------------------------------------------------------------- Markalar sayfası (22 Aralık)

/** Boş klasör: logo, ikon, renk ve board'un hiçbiri yok; kart olmaz */
export const kitBosMu = (m: KitMarkasi) => !m.logolar.length && !m.ikonlar.length && !m.renkler.length && !m.brandBoard && !m.boardSayfalari.length;

export type MarkaGrubuId = 'kems' | 'duzada' | 'oyun' | 'kanal' | 'diger';
/** Ağacın dalları; kökte Kems Company (Kemal: "Markalar ağaç gibi") */
export const MARKA_GRUPLARI: Array<{ id: MarkaGrubuId; ad: string }> = [
  { id: 'kems', ad: 'Kems Company' },
  { id: 'duzada', ad: 'Düzada ve kurumlar' },
  { id: 'oyun', ad: 'Düzada Games ve oyunlar' },
  { id: 'kanal', ad: 'Kanallar' },
  { id: 'diger', ad: 'Diğer' },
];

/** Kitteki tür yazısından grup; tanınmayan tür "Diğer"e düşer, kaybolmaz */
export function markaGrubu(m: Pick<KitMarkasi, 'tur'>): MarkaGrubuId {
  const t = (m.tur || '').toLocaleLowerCase('tr');
  if (t.startsWith('oyun')) return 'oyun';
  if (t.startsWith('evren') || t.startsWith('kurum')) return 'duzada';
  if (t.includes('kanal')) return 'kanal';
  if (t.startsWith('marka') || t.includes('kems company')) return 'kems';
  return 'diger';
}

export interface MarkaKartiSatiri { kit: KitMarkasi | null; kayitId: string | null; ad: string }
export interface MarkaKartiGrubu { id: MarkaGrubuId; ad: string; kartlar: MarkaKartiSatiri[] }

/**
 * Sayfadaki kartlar: kitin dolu markaları kendi sırasıyla gruplu; KKM'de adı uyan kayıt varsa kimliği
 * yanında (kayıt açılmaz, yoksa null). Kitte karşılığı olmayan kayıt da kaybolmaz: ana marka Kems
 * Company'ye, kurum "Düzada ve kurumlar"a, gerisi "Diğer"e girer.
 */
export function markaKartiGruplari(
  kit: MarkaKiti | null,
  kayitlar: Array<{ id: string; baslik: string; tur: 'ana' | 'kurum' | 'diger' }>,
): MarkaKartiGrubu[] {
  const kartlar = new Map<MarkaGrubuId, MarkaKartiSatiri[]>(MARKA_GRUPLARI.map(g => [g.id, []]));
  const kullanilan = new Set<string>();
  for (const m of kit?.markalar || []) {
    if (kitBosMu(m)) continue;
    const adlar = new Set(kitAdlari(m));
    const kayit = kayitlar.find(k => !kullanilan.has(k.id) && adlar.has(adAnahtari(k.baslik)));
    if (kayit) kullanilan.add(kayit.id);
    kartlar.get(markaGrubu(m))!.push({ kit: m, kayitId: kayit?.id ?? null, ad: m.ad || m.klasor });
  }
  for (const k of kayitlar) {
    if (kullanilan.has(k.id)) continue;
    kartlar.get(k.tur === 'ana' ? 'kems' : k.tur === 'kurum' ? 'duzada' : 'diger')!.push({ kit: null, kayitId: k.id, ad: k.baslik });
  }
  return MARKA_GRUPLARI.map(g => ({ ...g, kartlar: kartlar.get(g.id)! })).filter(g => g.kartlar.length);
}

/** Karttaki görsel: onaylı ana logo; yoksa onaylı ikon; ikisi de yoksa null (öneri logosu kartta görünmez) */
export function kartGorseli(m: KitMarkasi): KitGorseli | null {
  const adPuani = (ad: string) => (/^ana/.test(ad) ? 0 : /^(harf|maskot|flama|.*rozet)/.test(ad) ? 2 : 1);
  const varyantPuani = (v: string | null) => (!v || v === 'seffaf' ? 0 : /tekrenk/.test(v) ? 2 : /(^|-)(ters|krem|beyaz)(-|$)/.test(v) ? 3 : 1);
  const puan = (g: KitGorseli) => varyantPuani(g.varyant) * 100 + adPuani(g.ad) * 10 + (g.bicim === 'svg' ? 1 : 0);
  const sec = (l: KitGorseli[]) => l.filter(g => g.durum === 'onayli').reduce<KitGorseli | null>((en, g) => (!en || puan(g) < puan(en) ? g : en), null);
  return sec(m.logolar) || sec(m.ikonlar);
}

/** Aynı renk bir kez */
export function tekilRenkler(l: KitRengi[]): KitRengi[] {
  const gorulen = new Set<string>();
  return l.filter(r => !gorulen.has(r.hex) && !!gorulen.add(r.hex));
}
