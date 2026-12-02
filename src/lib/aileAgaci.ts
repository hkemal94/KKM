import type { Item } from '../types';
import { aileUyeleri } from './aileUyeligi';
import { maddeGorselleri, portreMi, siluetMi } from './maddeGorseli';
import { agacDiz, anaAileId, soyVerisi, yasamOku, type AgacKenari, type AgacOlcu, type SoyKisi } from './soyAgaci';

/**
 * Aile sayfası (24 Kasım, Kemal'in kararları):
 *  - (1 Aralık, Kemal: "ikisi birlikte"; harf monogramı kalktı, arma yok) Başlıkta her
 *    ailede jenerik üç kişilik ikon (`AILE_IKONU`); ailenin fotoğrafı varsa sayfanın
 *    üstünde (`aileFotografi`).
 *  - Üyeler portreli kuşak ağacı olarak dizilir: en eski kuşak üstte, eşler yan
 *    yana, çocuklar altta. Hesap soy ağacınınki (`soyAgaci.ts` → `diz`).
 *  - Hayatta olmayan kişinin görseli her yerde yalnız sepya, hafif soluk (2 Aralık,
 *    Kemal 15. not; künyedeki yan yana ikinci görsel kalktı).
 * Hiçbir şey kayda yazılmaz.
 */

/** Ailenin jenerik ikonu (1 Aralık, Kemal: "ikisi birlikte"; 5 Kasım'da seçilen üç kişilik silüet). Başlıkta yuvarlak görünür. */
export const AILE_IKONU = '/viki/siluet-aile.png';

/**
 * Ailenin fotoğrafı (1 Aralık): aile maddesinin görsellerinden silüet, portre (`/viki/portre-…`)
 * ve tam boy (`/viki/tamboy-…`) olmayan ilki (ör. `/viki/cizim-yilmaz-ailesi.jpg`). Yoksa boş.
 */
export function aileFotografi(aile: Item, items: Item[] = []): string | undefined {
  return maddeGorselleri(aile, items).find(g => !siluetMi(g) && !portreMi(g) && !g.startsWith('/viki/tamboy-'));
}

/**
 * Kişi hayatta değil mi: Yaşam'da ölüm yılı ya da aralığı yazılı
 * ("1890'lar–1950'ler/1960'lar", "1920'ler–1990'lar", "1980–2020").
 * Çizginin arkası boşsa ("1951–", "1950'ler başı–") ya da yalnız doğum yazılıysa hayatta sayılır.
 */
export function hayattaDegil(dogumHam: string, yasamHam: string): boolean {
  const { yasam, yasamMetni } = yasamOku(dogumHam, yasamHam);
  return !!yasam && typeof yasam.bit === 'number' && !!yasamMetni && /[–—-]\s*\d/.test(yasamMetni);
}

/**
 * Kişinin bu ailedeki yeri (24 Kasım, B1 "Albüm"):
 *  - 'uye': ailenin soyadını taşıyan, burada doğan
 *  - 'gelen': evlilikle gelen ya da buradan ayrılanın eşi (gelin, damat)
 *  - 'dogan': burada doğup başka soyadına geçen
 *  - 'soy': burada doğup ayrılanın çocuğu (başka soyadıyla)
 */
export type AileYeri = 'uye' | 'gelen' | 'dogan' | 'soy';

export interface AileAgaciKisisi extends SoyKisi {
  yer: AileYeri;
  /** Doğumdaki soyadı (künyeden; ailesi yoksa da yazılır) */
  dogumSoyadi?: string;
  /** Kısa ok: başka bir aileye geçiş ("↗ Demir Ailesi"), basınca o aile açılır */
  baglar: Array<{ aileId: string; ad: string; neden: 'dogum' | 'ev' }>;
  /**
   * Evlilikle gelenin doğduğu aile (2 Aralık, Kemal 13. not): yüzük simgesinin
   * üzerinde "Ercan Ailesi'nden evlilikle". Doğduğu aile maddesi yoksa
   * doğumdaki soyadından "… Ailesi"; ikisi de yoksa boş.
   */
  geldigiAile?: string;
  /** Hayatta değil (Yaşam'da ölüm yılı ya da aralığı yazılı) */
  olmus: boolean;
}

export interface AileAgaci {
  kisiler: AileAgaciKisisi[];
  /** Yalnız ebeveyni, eşi ve kardeşi bağları (iki ucu da ağaçta) */
  kenarlar: AgacKenari[];
  kusak: Map<string, number>;
  konum: Map<string, { x: number; y: number }>;
  en: number;
  boy: number;
}

/**
 * Ailenin kuşak ağacı: üyeler `aileUyeleri`'nden (üye, doğduğu aile, evlilikle),
 * bu aileden doğup başka soyadına geçenlerin çocukları da (bir kuşak) girer.
 * Burada doğup evlenerek ayrılanın eşi de ağaçtadır, eşinin yanında 'gelen' olarak
 * (1 Aralık, Kemal: "gelin de damat da iki ailede görünür"; Ercan'da doğup Özdemir'e
 * gelin gidenin kocası Ercan ağacında damat).
 * Yerleşim soy ağacının `agacDiz`'i: eşler yan yana, çocuklar ortalı altta.
 */
export function aileAgaci(aile: Item, items: Item[], degerOku: (i: Item, alanId: string) => string, o: AgacOlcu): AileAgaci {
  const uyeler = aileUyeleri(aile, items);
  const veri = soyVerisi(items, degerOku);
  const sk = new Map(veri.kisiler.map(k => [k.id, k]));
  const aileAdi = new Map(veri.aileler.map(a => [a.id, a.ad]));
  const madde = new Map(items.map(i => [i.id, i]));
  const ic = new Map<string, AileYeri>();
  const kucuk = (x: string) => x.trim().toLocaleLowerCase('tr');
  const aileSoyadi = kucuk(aile.title.replace(/\s+ailesi\s*$/i, ''));
  for (const u of uyeler) {
    const k = sk.get(u.kisi.id);
    if (!k) continue;
    const ana = anaAileId(k);
    const dogumda = kucuk(degerOku(u.kisi, 'dogumSoyadi'));
    const soyadi = kucuk(degerOku(u.kisi, 'soyadi'));
    const buradaDogdu = k.dogumAileId === aile.id || (!!dogumda && dogumda === aileSoyadi);
    const yer: AileYeri = buradaDogdu
      ? ((ana && ana !== aile.id) || (soyadi && soyadi !== aileSoyadi) ? 'dogan' : 'uye')
      : u.yol === 'evlilik' || (k.dogumAileId && k.dogumAileId !== aile.id) || (dogumda && dogumda !== aileSoyadi) ? 'gelen'
      : u.yol === 'dogum' ? 'dogan' : 'uye';
    ic.set(k.id, yer);
  }
  // Burada doğup ayrılanın çocukları (ör. kızının kızı)
  for (const b of veri.baglar) {
    if (b.tur === 'ebeveyni' && ic.get(b.b) === 'dogan' && !ic.has(b.a) && sk.has(b.a)) ic.set(b.a, 'soy');
  }
  const kisiler: AileAgaciKisisi[] = [...ic.entries()].map(([id, yer]) => {
    const k = sk.get(id)!;
    const i = madde.get(id)!;
    const ana = anaAileId(k);
    const baglar: AileAgaciKisisi['baglar'] = [];
    if (ana && ana !== aile.id) baglar.push({ aileId: ana, ad: aileAdi.get(ana) || '', neden: 'ev' });
    if (k.dogumAileId && k.dogumAileId !== aile.id && k.dogumAileId !== ana) baglar.push({ aileId: k.dogumAileId, ad: aileAdi.get(k.dogumAileId) || '', neden: 'dogum' });
    const dogumSoyadi = degerOku(i, 'dogumSoyadi').trim();
    const geldigiAile = yer !== 'gelen' ? ''
      : k.dogumAileId && k.dogumAileId !== aile.id && aileAdi.get(k.dogumAileId) ? aileAdi.get(k.dogumAileId)!
      : dogumSoyadi && kucuk(dogumSoyadi) !== aileSoyadi ? `${dogumSoyadi} Ailesi`
      : ana && ana !== aile.id && aileAdi.get(ana) ? aileAdi.get(ana)! : '';
    return {
      ...k, yer, baglar,
      ...(dogumSoyadi ? { dogumSoyadi } : {}),
      ...(geldigiAile ? { geldigiAile } : {}),
      olmus: hayattaDegil(degerOku(i, 'dogumYili'), degerOku(i, 'yasam'))
    };
  });
  const kenarlar: AgacKenari[] = veri.baglar
    .filter(b => ic.has(b.a) && ic.has(b.b) && (b.tur === 'ebeveyni' || b.tur === 'eşi' || b.tur === 'kardeşi'))
    .map(b => ({ a: b.a, b: b.b, tur: b.tur as AgacKenari['tur'] }));
  const y = agacDiz(kisiler.map(k => ({ id: k.id, ad: k.ad, ...(k.yasam ? { dogum: k.yasam.bas } : {}) })), kenarlar, o);
  return { kisiler, kenarlar, ...y };
}

/** Kuşak sayısı */
export const kusakSayisi = (a: AileAgaci) => new Set(a.kusak.values()).size;
