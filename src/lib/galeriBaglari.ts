import type { Item } from '../types';
import { kurumMu, markaYapisi } from './markaYapisi';

/**
 * Galeri ↔ marka / drop bağları (2 Aralık, KKM gezisi not 20; Kemal:
 * "galerideki bağımsız varlıklar markalara / droplara bağlansın").
 *
 * Saf işler; hiçbiri kayda yazmaz. Kayıt yalnız Kemal Galeri'de bir hedef
 * seçip basınca değişir (`bagliKaydi` tek kaydın yeni hâlini verir, ekran
 * yazar). Bağ, galeri kaydının `metadata.bagliId` alanıdır; eski "Bir kayda
 * bağla" düğmesi de aynı alanı yazar.
 *
 *   - `bagsizGorseller`: bağı olmayan (ya da bağlı kaydı artık olmayan) görseller.
 *   - `adTahmini`: görselin adından / etiketinden olası marka, kurum, drop
 *     (yalnız öneri; tablo `AD_ESLEMELERI`).
 *   - `gorselGrubu` / `markaGaleriGruplari`: marka sayfasındaki gruplar
 *     (tablo `GRUP_KURALLARI`); tahmin edilemeyen "Gruplanmamış"ta kalır.
 */

/** Galeriden bağlanabilen kayıt türleri (marka, kurum, drop, ürün) */
export const BAG_HEDEF_TURLERI = ['marka', 'kulüp', 'drop', 'merch_urun'] as const;

/** Karşılaştırma için: küçük harf, Türkçe harfler sadeleşir, işaretler boşluk olur */
export function sadelestir(metin: string): string {
  return metin
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i').replace(/ç/g, 'c').replace(/ğ/g, 'g')
    .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[âà]/g, 'a').replace(/[îì]/g, 'i').replace(/[ûù]/g, 'u')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Anahtar bir kelimenin başında geçiyor mu ("pul" → "pullar" tutar, "kapul" tutmaz).
 * Çok kelimeli anahtar ("teknik cizim") yan yana kelimeler olarak aranır.
 */
export function anahtarVar(sade: string, anahtar: string): boolean {
  const a = sadelestir(anahtar);
  if (!a) return false;
  return (' ' + sade).includes(' ' + a);
}

const herhangi = (sade: string, anahtarlar: string[]) => anahtarlar.some(a => anahtarVar(sade, a));

/** Galerinin görselleri (Galeri ekranının listelediğiyle aynı) */
export function galeriGorselleri(items: Item[]): Item[] {
  return items.filter(i => i.type === 'ilham_gorsel' && !i.archived && (i.images || []).length > 0);
}

/** Görselin bağlı olduğu canlı kayıt; yoksa null */
export function bagliKayit(gorsel: Item, items: Item[]): Item | null {
  const id = (gorsel.metadata as { bagliId?: unknown } | undefined)?.bagliId;
  if (typeof id !== 'string' || !id) return null;
  return items.find(i => i.id === id && !i.archived) || null;
}

/** Hiçbir kayda bağlı olmayan galeri görselleri (bağlı kaydı silinmişse de bağsız sayılır) */
export function bagsizGorseller(items: Item[]): Item[] {
  return galeriGorselleri(items).filter(g => !bagliKayit(g, items));
}

/** Galeriden bağlanabilecek kayıtlar: marka, kurum, drop, ürün (öneri ve arşiv dışı) */
export function bagHedefleri(items: Item[]): Item[] {
  return items
    .filter(i => !i.archived && !i.isProposal
      && ((BAG_HEDEF_TURLERI as readonly string[]).includes(i.type) || kurumMu(i)))
    .sort((a, b) => a.title.localeCompare(b.title, 'tr'));
}

export type HedefCinsi = 'marka' | 'kurum' | 'drop' | 'urun';

export function hedefCinsi(i: Item): HedefCinsi {
  if (i.type === 'drop') return 'drop';
  if (i.type === 'merch_urun') return 'urun';
  if (kurumMu(i)) return 'kurum';
  return 'marka';
}

export const HEDEF_CINSI_ADI: Record<HedefCinsi, string> = {
  marka: 'Marka', kurum: 'Kurum', drop: 'Drop', urun: 'Ürün'
};

/** Görselin adı, etiketleri ve kaynak dosya adı tek sade metin */
function gorselMetni(gorsel: Item): string {
  const m = (gorsel.metadata || {}) as { kaynakDosya?: unknown };
  return sadelestir([
    gorsel.title || '',
    ...(gorsel.tags || []),
    typeof m.kaynakDosya === 'string' ? m.kaynakDosya : ''
  ].join(' '));
}

// ---------------------------------------------------------------- ad tahmini

/**
 * Ad tahmini tablosu. `anahtarlar` görselin adında / etiketinde aranır;
 * tutarsa başlığında `hedefAdi` geçen kayıtlar önerilir. `kurumlar: true`
 * ise (arma) bütün kurumlar önerilir. Öneri yalnız öneridir: Kemal basmadan
 * hiçbir şey bağlanmaz. Tabloda olmayan ad için öneri çıkmaz.
 */
export interface AdEslemesi {
  anahtarlar: string[];
  hedefAdi?: string[];
  kurumlar?: boolean;
}

export const AD_ESLEMELERI: AdEslemesi[] = [
  { anahtarlar: ['dirlik'], hedefAdi: ['dirlik'] },
  { anahtarlar: ['kucukcetmi', 'surek'], hedefAdi: ['kucukcetmi'] },
  { anahtarlar: ['minigolf'], hedefAdi: ['minigolf'] },
  { anahtarlar: ['pul'], hedefAdi: ['pul'] },
  { anahtarlar: ['vecfashion', 'vec fashion'], hedefAdi: ['vecfashion', 'vec fashion'] },
  { anahtarlar: ['kems'], hedefAdi: ['kems company'] },
  { anahtarlar: ['basics'], hedefAdi: ['basics'] },
  { anahtarlar: ['iskambil'], hedefAdi: ['iskambil'] },
  { anahtarlar: ['arma'], kurumlar: true }
];

/** Önerilerin sırası: drop önce, sonra kurum, marka, ürün */
const CINS_SIRASI: Record<HedefCinsi, number> = { drop: 0, kurum: 1, marka: 2, urun: 3 };

/**
 * Görselin adından olası hedefler (en çok `enCok`). Ada özel eşleşme
 * (ör. "dirlik") varsa genel olan (arma → bütün kurumlar) önerilmez.
 */
export function adTahmini(gorsel: Item, hedefler: Item[], enCok = 3): Item[] {
  const metin = gorselMetni(gorsel);
  const ozel: Item[] = [];
  const genel: Item[] = [];
  for (const k of AD_ESLEMELERI) {
    if (!herhangi(metin, k.anahtarlar)) continue;
    for (const h of hedefler) {
      const tutar = k.kurumlar
        ? hedefCinsi(h) === 'kurum'
        : (k.hedefAdi || []).some(a => anahtarVar(sadelestir(h.title), a));
      if (!tutar) continue;
      (k.kurumlar ? genel : ozel).push(h);
    }
  }
  const sirala = (l: Item[]) => l.sort((a, b) =>
    CINS_SIRASI[hedefCinsi(a)] - CINS_SIRASI[hedefCinsi(b)] || a.title.localeCompare(b.title, 'tr'));
  const sonuc: Item[] = [];
  // Ada özel eşleşme varsa genel olan (arma → bütün kurumlar) eklenmez
  for (const h of ozel.length ? sirala(ozel) : sirala(genel)) {
    if (!sonuc.some(s => s.id === h.id)) sonuc.push(h);
  }
  return sonuc.slice(0, enCok);
}

/**
 * Kemal'in seçtiği bağı yazan tek kayıt güncellemesi: galeri kaydının yeni
 * hâli. Zaten o kayda bağlıysa null (ikinci basış bir şey yapmaz). Hiçbir
 * alana boş değer yazılmaz.
 */
export function bagliKaydi(gorsel: Item, hedefId: string, simdi: number): Item | null {
  if (!hedefId) return null;
  const m = (gorsel.metadata || {}) as Record<string, unknown>;
  if (m.bagliId === hedefId) return null;
  return { ...gorsel, metadata: { ...m, bagliId: hedefId }, updatedAt: simdi };
}

// ------------------------------------------------------------------ gruplar

export interface GrupKurali {
  kod: string;
  ad: string;
  /** Hepsinden en az bir anahtar tutmalı (her iç dizi bir koşul) */
  kosullar: string[][];
  reddedilen?: boolean;
}

/**
 * Marka sayfasındaki grupların tablosu (sırayla denenir, ilk tutan kazanır).
 * Metin: görselin adı + etiketleri + kaynak dosya + bağlı olduğu kaydın adı.
 * Böylece "Dirlik Spor Kulübü" drop'una bağlanmış "arma-2" de Dirlik arma
 * ailesine düşer.
 */
export const GRUP_KURALLARI: GrupKurali[] = [
  { kod: 'reddedilen', ad: 'Reddedilen (v2)', reddedilen: true, kosullar: [['reddedil', 'rejected']] },
  { kod: 'reddedilen', ad: 'Reddedilen (v2)', reddedilen: true, kosullar: [['dirlik'], ['v2']] },
  { kod: 'dirlik-v3', ad: 'Dirlik · v3 · teknik çizim', kosullar: [['dirlik'], ['v3', 'teknik cizim']] },
  { kod: 'dirlik-arma', ad: 'Dirlik · arma ailesi', kosullar: [['dirlik'], ['arma']] },
  { kod: 'dirlik-gemi', ad: 'Dirlik · gemi', kosullar: [['dirlik'], ['gemi']] },
  { kod: 'minigolf-logo', ad: 'Minigolf · logo ailesi', kosullar: [['minigolf']] },
  { kod: 'pullar', ad: 'Pullar', kosullar: [['pul']] },
  { kod: 'vecfashion', ad: 'VecFashion', kosullar: [['vecfashion', 'vec fashion']] }
];

export const GRUPLANMAMIS = { kod: 'gruplanmamis', ad: 'Gruplanmamış' };

export interface GorselGrubu { kod: string; ad: string; reddedilen: boolean }

export function gorselGrubu(gorsel: Item, items: Item[]): GorselGrubu {
  const bagli = bagliKayit(gorsel, items);
  const metin = sadelestir(gorselMetni(gorsel) + ' ' + (bagli?.title || ''));
  for (const k of GRUP_KURALLARI) {
    if (k.kosullar.every(kosul => herhangi(metin, kosul))) {
      return { kod: k.kod, ad: k.ad, reddedilen: !!k.reddedilen };
    }
  }
  return { ...GRUPLANMAMIS, reddedilen: false };
}

/**
 * Bir marka (ya da kurum) sayfasına düşen galeri görselleri: doğrudan ona,
 * onun droplarına ya da ürünlerine bağlı olanlar. Çatı markada (Kems
 * Company) kurumlara bağlı görseller de görünür (satan tek marka o).
 */
export function markaGaleriGorselleri(markaId: string, items: Item[]): Item[] {
  const canli = items.filter(i => !i.archived);
  const yapi = markaYapisi(items);
  const anaMi = yapi.anaMarka?.id === markaId;
  const kimlikler = new Set<string>([markaId]);
  if (anaMi) yapi.kurumlar.forEach(k => kimlikler.add(k.id));
  const droplar = canli.filter(d => d.type === 'drop'
    && (kimlikler.has(d.metadata?.brandId || '') || kimlikler.has(d.metadata?.kurumId || '')));
  droplar.forEach(d => kimlikler.add(d.id));
  canli.filter(u => u.type === 'merch_urun'
    && (kimlikler.has(u.metadata?.brandId || '') || kimlikler.has(u.metadata?.dropId || '')))
    .forEach(u => kimlikler.add(u.id));
  return galeriGorselleri(items).filter(g => {
    const b = bagliKayit(g, items);
    return !!b && kimlikler.has(b.id);
  });
}

export interface MarkaGaleriGrubu extends GorselGrubu { gorseller: Item[] }

/**
 * Marka sayfasının grupları: tablo sırasıyla, sonra "Gruplanmamış", en sonda
 * "Reddedilen". Boş grup çıkmaz.
 */
export function markaGaleriGruplari(markaId: string, items: Item[]): MarkaGaleriGrubu[] {
  const gruplar = new Map<string, MarkaGaleriGrubu>();
  for (const g of markaGaleriGorselleri(markaId, items)) {
    const grup = gorselGrubu(g, items);
    const var_ = gruplar.get(grup.kod);
    if (var_) var_.gorseller.push(g);
    else gruplar.set(grup.kod, { ...grup, gorseller: [g] });
  }
  const sira = (kod: string) => {
    if (kod === 'reddedilen') return 1000;
    if (kod === GRUPLANMAMIS.kod) return 999;
    return GRUP_KURALLARI.findIndex(k => k.kod === kod);
  };
  return [...gruplar.values()]
    .map(g => ({ ...g, gorseller: g.gorseller.sort((a, b) => a.title.localeCompare(b.title, 'tr')) }))
    .sort((a, b) => sira(a.kod) - sira(b.kod));
}
