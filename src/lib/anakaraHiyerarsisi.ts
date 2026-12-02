import type { Item } from '../types';
import { gercekYerMi } from './vikipediKaynagi';

/**
 * Ada dışı gerçek yerlerin idari bağlılığı (Kemal, 2 Aralık; KKM gezisi not 9).
 *
 * Viki girişinde gerçek yerler (metadata.kaynak = 'gercek') bu ağaçla
 * gösterilir. Tablo yalnız okunur: kayda hiçbir şey yazılmaz. Eşleşme madde
 * başlığıyla (büyük-küçük harf ve boşluk farkı sayılmaz). Tablodaki bir ad
 * için gerçek yer maddesi varsa ağaçta tıklanır; yoksa yalnız ad olarak
 * durur (Anakara, Çanakkale, Balıkesir, Edremit gibi).
 *
 * Tabloya yalnız Kemal'in yazdığı bağlılıklar girer; başka idari bilgi
 * eklenmez. Tabloda olmayan gerçek yer "Diğer" altında görünür.
 */

export interface HiyerarsiDugumu {
  ad: string;
  /** Ağaçta adın yanında küçük not */
  not?: string;
  alt?: HiyerarsiDugumu[];
}

export const ANAKARA_HIYERARSISI: HiyerarsiDugumu = {
  ad: 'Anakara',
  alt: [
    {
      ad: 'Çanakkale',
      alt: [
        {
          ad: 'Ayvacık',
          alt: [
            { ad: 'Küçükkuyu' },
            { ad: 'Küçükkuyu Limanı' },
            { ad: 'Küçükçetmi' },
            { ad: 'Babakale' },
            { ad: 'Assos' }
          ]
        },
        { ad: 'Bozcaada' }
      ]
    },
    {
      ad: 'Balıkesir',
      alt: [
        { ad: 'Edremit', alt: [{ ad: 'Edremit Körfezi' }] },
        { ad: 'Kaz Dağı', not: 'iki ile yayılıyor' }
      ]
    }
  ]
};

const anahtar = (s: string) =>
  s.trim().replace(/\s+/g, ' ').replace(/I/g, 'ı').replace(/İ/g, 'i').toLocaleLowerCase('tr');

/** Ağaçtaki bir ad ve (varsa) ona denk gelen madde */
export interface CozulmusDugum {
  ad: string;
  not?: string;
  madde: Item | null;
  alt: CozulmusDugum[];
}

export interface AnakaraAgaci {
  kok: CozulmusDugum;
  /** Tabloda olmayan gerçek yerler */
  diger: Item[];
  /** Ağaçta maddesi bulunan gerçek yer sayısı */
  eslesen: number;
}

const tabloAdlari = (d: HiyerarsiDugumu): string[] => [d.ad, ...(d.alt || []).flatMap(tabloAdlari)];

/**
 * Gerçek yer maddelerini tabloya oturtur. Ağaçta hiç gerçek yer yoksa ve
 * "diğer" de boşsa null döner (ekranda bölüm görünmez).
 */
export function anakaraAgaci(maddeler: Item[], tablo: HiyerarsiDugumu = ANAKARA_HIYERARSISI): AnakaraAgaci | null {
  const gercekler = maddeler.filter(i => !i.archived && !i.isProposal && gercekYerMi(i));
  const adla = new Map<string, Item>();
  for (const i of gercekler) {
    const k = anahtar(i.title);
    if (!adla.has(k)) adla.set(k, i);
  }
  let eslesen = 0;
  const coz = (d: HiyerarsiDugumu): CozulmusDugum => {
    const madde = adla.get(anahtar(d.ad)) || null;
    if (madde) eslesen++;
    return { ad: d.ad, ...(d.not ? { not: d.not } : {}), madde, alt: (d.alt || []).map(coz) };
  };
  const kok = coz(tablo);
  const tablodakiler = new Set(tabloAdlari(tablo).map(anahtar));
  const diger = gercekler
    .filter(i => !tablodakiler.has(anahtar(i.title)))
    .sort((a, b) => a.title.localeCompare(b.title, 'tr'));
  if (eslesen === 0 && diger.length === 0) return null;
  return { kok, diger, eslesen };
}

/** Ağaçta (ya da "diğer"de) duran gerçek yer kimlikleri; başka listelerde tekrar edilmesin */
export function agactakiKimlikler(agac: AnakaraAgaci | null): Set<string> {
  const s = new Set<string>();
  if (!agac) return s;
  const gez = (d: CozulmusDugum) => { if (d.madde) s.add(d.madde.id); d.alt.forEach(gez); };
  gez(agac.kok);
  agac.diger.forEach(i => s.add(i.id));
  return s;
}
