import type { Item } from '../types';
import { aileUyeleri } from './aileUyeligi';
import { maddeGorselleri, portreMi, siluetMi } from './maddeGorseli';
import { agacDiz, anaAileId, araKartlari, soyVerisi, type AgacKenari, type AgacOlcu, type SoyKisi } from './soyAgaci';

/**
 * Aile sayfası (24 Kasım, Kemal'in kararları):
 *  - Başlıkta ikon ve arma yok (2 Aralık, Kemal 12. not; 1 Aralık'taki üç kişilik ikon
 *    kalktı). Ailenin fotoğrafı varsa sayfanın üstünde, aile şeridinin altında (`aileFotografi`).
 *  - Üyeler portreli kuşak ağacı olarak dizilir: en eski kuşak üstte, eşler yan
 *    yana, çocuklar altta. Hesap soy ağacınınki (`soyAgaci.ts` → `diz`).
 *  - Hayatta olmayan kişinin görseli her yerde yalnız sepya, hafif soluk (2 Aralık,
 *    Kemal 15. not; künyedeki yan yana ikinci görsel kalktı).
 * Hiçbir şey kayda yazılmaz.
 */

/**
 * Ailenin fotoğrafı (1 Aralık): aile maddesinin görsellerinden silüet, portre (`/viki/portre-…`)
 * ve tam boy (`/viki/tamboy-…`) olmayan ilki (ör. `/viki/cizim-yilmaz-ailesi.jpg`). Yoksa boş.
 */
export function aileFotografi(aile: Item, items: Item[] = []): string | undefined {
  return maddeGorselleri(aile, items).find(g => !siluetMi(g) && !portreMi(g) && !g.startsWith('/viki/tamboy-'));
}

/**
 * Kişi hayatta değil mi (2 Aralık, Kemal: künyede ayrı "Ölüm" alanı; boşsa hayatta): Ölüm'de yıl
 * ya da onyıl yazılı ("1987", "1950'ler/1960'lar"). Eski "Yaşam" değeri ("1920–1987") künyede boş
 * Ölüm'e okunur (`wikiSchema.ts`). Boş, "Bilinmiyor" ya da yılsız yazı hayatta sayılır.
 */
export function hayattaDegil(olumHam: string): boolean {
  const o = (olumHam || '').trim();
  return !!o && !/^\s*bilinmiyor\W*$/i.test(o) && /\d/.test(o);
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
  /**
   * Aradaki kişilerin yolu (15 Aralık): bir üyenin bağı `ara` taşıyorsa öbür uçtaki kişi (`ek`,
   * ailenin üyesi değil) ve yoldaki vikide maddesi olmayan kişiler (`bos`, boş "Adsız" kart) de ağaca
   * girer. Üye sayısına, şeride ve bağlı ailelere girmez.
   */
  ek: AileAgaciKisisi[];
  bos: SoyKisi[];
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
      olmus: hayattaDegil(degerOku(i, 'olumYili'))
    };
  });
  // Aradaki kişiler (15 Aralık): üyenin `ara` taşıyan bağının öbür ucu ve yoldaki boş kartlar
  const ekIds = new Set<string>();
  for (const b of veri.baglar) {
    if (!b.ara) continue;
    if (ic.has(b.a) && !ic.has(b.b) && sk.has(b.b)) ekIds.add(b.b);
    if (ic.has(b.b) && !ic.has(b.a) && sk.has(b.a)) ekIds.add(b.a);
  }
  const ek: AileAgaciKisisi[] = [...ekIds].map(id => ({
    ...sk.get(id)!, yer: 'soy' as const, baglar: [], olmus: hayattaDegil(degerOku(madde.get(id)!, 'olumYili'))
  }));
  const gorunen = new Set([...ic.keys(), ...ekIds]);
  const araIle = araKartlari(
    [...gorunen].map(id => sk.get(id)!),
    veri.baglar.filter(b => gorunen.has(b.a) && gorunen.has(b.b) && (!!b.ara || (ic.has(b.a) && ic.has(b.b))))
  );
  const bos = araIle.kisiler.filter(k => k.bos);
  const ekte = new Set([...gorunen, ...bos.map(k => k.id)]);
  const kenarlar: AgacKenari[] = araIle.baglar
    .filter(b => ekte.has(b.a) && ekte.has(b.b) && (b.tur === 'ebeveyni' || b.tur === 'eşi' || b.tur === 'kardeşi'))
    .map(b => ({ a: b.a, b: b.b, tur: b.tur as AgacKenari['tur'], ...(b.oneri ? { oneri: true } : {}) }));
  const y = agacDiz([...kisiler, ...ek, ...bos].map(k => ({ id: k.id, ad: k.ad, ...(k.yasam ? { dogum: k.yasam.bas } : {}) })), kenarlar, o);
  return { kisiler, ek, bos, kenarlar, ...y };
}

/** Kuşak sayısı */
export const kusakSayisi = (a: AileAgaci) => new Set(a.kisiler.map(k => a.kusak.get(k.id))).size;

/**
 * Bağlı aileler (10 Aralık, Kemal; aile sayfaları planı 3. soru A): evlilik ve doğum yoluyla
 * bu aileye bağlanan aileler ve bağı kuran kişi. Yeni veri yok, ağaçtan hesaplanır:
 *  - evlilikle gelen → doğduğu aile (`geldigiAile`)
 *  - burada doğup başka soyadına geçen → şimdiki ailesi (ana aile; maddesi yoksa soyadından "… Ailesi")
 * Burada doğup ayrılanın eşi (damat, gelin) ayrıca yazılmaz; bağı eşi kurar.
 * Aile maddesi olmayan aile `aileId`siz gelir (ekranda düz yazı). Kayda yazılmaz.
 */
export interface BagliAile {
  ad: string;
  aileId?: string;
  kisiler: Array<{ id: string; ad: string; yol: 'evlilik' | 'dogum' }>;
}

export function bagliAileler(aile: Item, agac: AileAgaci, degerOku: (i: Item, alanId: string) => string, items: Item[]): BagliAile[] {
  const kucuk = (x: string) => x.trim().toLocaleLowerCase('tr');
  const aileSoyadi = kucuk(aile.title.replace(/\s+ailesi\s*$/i, ''));
  const madde = new Map(items.map(i => [i.id, i]));
  const yer = new Map(agac.kisiler.map(k => [k.id, k.yer]));
  const esler = new Map<string, string[]>();
  for (const k of agac.kenarlar) if (k.tur === 'eşi') {
    esler.set(k.a, [...(esler.get(k.a) || []), k.b]);
    esler.set(k.b, [...(esler.get(k.b) || []), k.a]);
  }
  const gruplar = new Map<string, BagliAile & { ilk: number }>();
  const ekle = (ad: string, aileId: string | undefined, k: AileAgaciKisisi, yol: 'evlilik' | 'dogum') => {
    if (!ad.trim() || aileId === aile.id || kucuk(ad.replace(/\s+ailesi\s*$/i, '')) === aileSoyadi) return;
    const anahtar = aileId || `ad:${kucuk(ad)}`;
    if (!gruplar.has(anahtar)) gruplar.set(anahtar, { ad, ...(aileId ? { aileId } : {}), kisiler: [], ilk: Infinity });
    const g = gruplar.get(anahtar)!;
    if (g.kisiler.some(x => x.id === k.id)) return;
    g.kisiler.push({ id: k.id, ad: k.ad, yol });
    g.ilk = Math.min(g.ilk, k.yasam?.bas ?? Infinity);
  };
  for (const k of agac.kisiler) {
    if (k.yer === 'gelen') {
      // Burada doğup ayrılanın eşi: bağı eşi kurar
      if ((esler.get(k.id) || []).some(e => yer.get(e) === 'dogan')) continue;
      if (!k.geldigiAile) continue;
      const id = k.baglar.find(b => b.ad === k.geldigiAile)?.aileId;
      ekle(k.geldigiAile, id, k, 'evlilik');
    } else if (k.yer === 'dogan') {
      const ana = anaAileId(k);
      const ev = ana && ana !== aile.id ? k.baglar.find(b => b.aileId === ana) : undefined;
      if (ev?.ad) { ekle(ev.ad, ev.aileId, k, 'dogum'); continue; }
      const i = madde.get(k.id);
      const soyadi = i ? degerOku(i, 'soyadi').trim() : '';
      if (soyadi && kucuk(soyadi) !== aileSoyadi) ekle(`${soyadi} Ailesi`, undefined, k, 'dogum');
    }
  }
  return [...gruplar.values()]
    .sort((a, b) => a.ilk - b.ilk || a.ad.localeCompare(b.ad, 'tr'))
    .map(({ ilk: _ilk, ...g }) => g);
}
