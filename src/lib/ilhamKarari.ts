import type { Item } from '../types';
import { takmaAdlar } from './alanSablonu';
import { alanAdi, baglantiDuzelt, bagHedefleri, etiketleriAyir, ilhamMi, ILHAM_TURU_ADI, type IlhamTuru } from './ilhamlar';
import { BOLUM_ADI, bolumMu, type IlhamBolumu } from './ilhamBolumleri';

/**
 * Ajansın `ilhamEkle` kararı (8 Aralık, Kemal: "İlham kısmına konuştuklarımızdan örnek
 * ilhamlar hazırlar mısın, nasıl kullanıldığını göreyim"). Ürünler → İlham ve kaynaklar'a
 * ajans kayıt önerir; kayıt yalnız Kemal Onay bekleyenler'de "Uygula"ya basınca açılır.
 *
 * Açılan kayıt, ekrandaki "Kaydet"in yazdığı `ilham_madde`nin aynısıdır
 * (`IlhamVeKaynaklar.tsx` → `yeniKaydet` / `kayitAlanlari`): not `notes`'a, etiketler
 * `tags`'e, tür, bağlantı ve bağlar `metadata`ya; bölüm verilirse ekrandaki "Taşı"nın
 * yazdığı `metadata.ilhamBolumu`. Görsel yok (ileride).
 *
 * Bağlar ad ya da kimlikle verilir; ekranın bağ seçicisinin gösterdiği kayıtlardan
 * (`bagHedefleri`: marka, kurum, drop, ürün, viki maddesi) aranır. Bulunamayan ya da
 * aynı adla birden çok olan bağ atlanır, listede not olarak görünür.
 * Aynı başlıkta canlı bir ilham kaydı varsa karar yapılmış sayılır.
 * Bu dosya saf fonksiyonlardır; kayda yalnız `kararlariUygula` (Kemal'in düğmesi) yazar.
 */

export interface IlhamEkleIslemi {
  kimlik: string;
  tur: 'ilhamEkle';
  baslik: string;
  ilhamTuru: IlhamTuru;
  baglanti?: string;
  not?: string;
  etiketler?: string[];
  bolum?: IlhamBolumu;
  baglar?: string[];
  neden?: string;
}

const kucuk = (s: string) => (s || '').trim().replace(/I/g, 'ı').replace(/İ/g, 'i').toLocaleLowerCase('tr');

/** Bağ hedefini bulur: önce kimlik, sonra başlık, sonra takma ad; tek eşleşme yoksa null */
export function ilhamBagHedefi(items: Item[], ad: string): Item | null {
  const hedefler = bagHedefleri(items);
  const a = kucuk(ad);
  if (!a) return null;
  const kimlikle = hedefler.find(i => i.id === ad.trim());
  if (kimlikle) return kimlikle;
  const bas = hedefler.filter(i => kucuk(i.title) === a);
  if (bas.length) return bas.length === 1 ? bas[0] : null;
  const tak = hedefler.filter(i => takmaAdlar(i).some(t => kucuk(t) === a));
  return tak.length === 1 ? tak[0] : null;
}

/** Aynı başlıkta canlı ilham kayıtları */
export const ayniBaslikliIlham = (items: Item[], baslik: string) =>
  items.filter(i => ilhamMi(i) && kucuk(i.title) === kucuk(baslik));

/** Karar yapılmış mı: aynı başlıkta canlı ilham kaydı var */
export const ilhamYapilmis = (items: Item[], i: IlhamEkleIslemi) => !!i.baslik?.trim() && ayniBaslikliIlham(items, i.baslik).length > 0;

export type IlhamKaydi = Omit<Item, 'createdAt' | 'updatedAt' | 'userId'> & { id: string };

/**
 * Ne olacak (saf iş): yazılacak kayıt, atlanan bağlar ve kararın bütünüyle uygulanamama
 * nedeni (`engel`). `engel` varsa kayıt açılmaz.
 */
export function ilhamEklePlani(items: Item[], i: IlhamEkleIslemi, id: string) {
  const baslik = typeof i.baslik === 'string' ? i.baslik.trim() : '';
  const atlanan: string[] = [];
  const engel = !baslik ? 'başlık boş'
    : i.ilhamTuru !== 'ilham' && i.ilhamTuru !== 'kaynak' ? `"${String(i.ilhamTuru)}" tür değil (ilham ya da kaynak olur)`
    : i.bolum !== undefined && !bolumMu(i.bolum) ? `"${String(i.bolum)}" ilhamın bölümü değil`
    : ayniBaslikliIlham(items, baslik).length ? 'aynı başlıkta ilham kaydı zaten var'
    : null;
  const baglar: string[] = [];
  const bagAdlari: string[] = [];
  for (const b of Array.isArray(i.baglar) ? i.baglar : []) {
    const h = typeof b === 'string' ? ilhamBagHedefi(items, b) : null;
    if (!h) { atlanan.push(`bağ kurulmadı: ${typeof b === 'string' && b.trim() ? b : '?'} bulunamadı ya da aynı adla birden çok var`); continue; }
    if (!baglar.includes(h.id)) { baglar.push(h.id); bagAdlari.push(h.title); }
  }
  const baglanti = baglantiDuzelt(typeof i.baglanti === 'string' ? i.baglanti : '');
  const tags = etiketleriAyir((Array.isArray(i.etiketler) ? i.etiketler : []).filter((e): e is string => typeof e === 'string').join(','));
  const tur: IlhamTuru = i.ilhamTuru === 'kaynak' ? 'kaynak' : 'ilham';
  // Ekrandaki "Kaydet"in kaydı (IlhamVeKaynaklar → yeniKaydet); undefined alan yok
  const kayit: IlhamKaydi = {
    id, title: baslik, area: 'ilham', type: 'ilham_madde', status: 'Fikir', priority: 'orta', links: [],
    isProposal: false, archived: false,
    notes: typeof i.not === 'string' ? i.not.trim() : '',
    tags, images: [],
    metadata: {
      ilhamTuru: tur, baglar,
      ...(baglanti ? { baglanti } : {}),
      ...(i.bolum !== undefined && bolumMu(i.bolum) ? { ilhamBolumu: i.bolum } : {})
    }
  };
  return { kayit, engel, atlanan, bagAdlari };
}

/** Onay listesindeki satır: tür, bölüm, bağlantı, etiketler, bağlar (atlanacaklar dahil), not */
export function ilhamKarariOnizleme(items: Item[], i: IlhamEkleIslemi, sinir = 180): string {
  const p = ilhamEklePlani(items, i, 'onizleme');
  const m = p.kayit.metadata as Record<string, unknown>;
  const parca = [
    ILHAM_TURU_ADI[m.ilhamTuru as IlhamTuru],
    bolumMu(m.ilhamBolumu) ? BOLUM_ADI[m.ilhamBolumu] : '',
    typeof m.baglanti === 'string' ? alanAdi(m.baglanti) : '',
    p.kayit.tags.length ? `etiketler: ${p.kayit.tags.join(', ')}` : '',
    p.bagAdlari.length ? `bağlar: ${p.bagAdlari.join(', ')}` : '',
    ...p.atlanan
  ].filter(Boolean).join(' · ');
  const not = (p.kayit.notes || '').replace(/\s+/g, ' ').trim();
  const kisa = not.length > sinir ? `${not.slice(0, sinir).trimEnd()}…` : not;
  const bas = p.engel ? `Çakışma, uygulanmaz: ${p.engel}. ` : '';
  return `${bas}${parca}${kisa ? ` → ${kisa}` : ''}`;
}
