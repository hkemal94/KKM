import { depoAdi } from './depoBelgesi';
import { sendenBekleyenler, type YapilacakSatiri } from './yapilacaklar';

/**
 * Oyunun Yapılacaklar'da Kemal'de duran işleri (22 Aralık, Kemal: oyunu açınca "senden beklenen" görünsün).
 * Yalnız okur; tabloya ve kayda bir şey yazılmaz.
 *
 * - Kemal'de duran: Yapılacaklar'daki "Senden bekliyor" satırları (`sendenBekliyorMu`; KKM'nin her yerinde aynı kural).
 * - Oyunu: satırın bölümü (D–H). Birden çok konuyu toplayan V ve W bölümlerinde başlığı oyunun adıyla
 *   başlayan satır o oyunundur ("Cards Club: …"). Bir satır en çok bir oyunda sayılır.
 */
interface OyunBolumu { bolum: string; depolar: string[]; /** `kucuk` hâliyle */ adlar: string[] }
const OYUN_BOLUMLERI: OyunBolumu[] = [
  { bolum: 'D', depolar: ['dk-lite'], adlar: ['dk lite'] },
  { bolum: 'E', depolar: ['minigolf'], adlar: ['düzada minigolf club', 'minigolf'] },
  { bolum: 'F', depolar: ['kart-oyunu'], adlar: ['düzada cards club', 'cards club'] },
  { bolum: 'G', depolar: ['dondurmacikizlar', 'dondumacikizlar'], adlar: ['dondurmaci kizlar'] },
  { bolum: 'H', depolar: ['theimperialkemskoy'], adlar: ['the imperial kemskoy', 'imperial kemskoy'] }
];
const KARMA_BOLUMLER = ['V', 'W'];

/** Türkçe küçük harf; ı / i farkı sayılmaz ("Imperial" İngilizce yazılır) */
const kucuk = (s?: string) => (s || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr').replace(/ı/g, 'i');
/** Başlık bu adla mı başlıyor; ad kelimenin ortasında bitmez ("Minigolfçü" tutmaz) */
const adlaBaslar = (baslik: string, ad: string) => baslik.startsWith(ad) && !/[\p{L}\p{N}]/u.test(baslik.charAt(ad.length));

/** Oyunun tablodaki bölümü: önce deposundan, depo yoksa adından; tanınmayan oyunda null */
export function oyunBolumu(depo?: string, ad?: string): string | null {
  const kisa = depoAdi(depo || '')?.split('/')[1]?.toLowerCase();
  if (kisa) return OYUN_BOLUMLERI.find(o => o.depolar.includes(kisa))?.bolum ?? null;
  const a = kucuk(ad);
  return (a && OYUN_BOLUMLERI.find(o => o.adlar.includes(a))?.bolum) || null;
}

/** Satırın oyunu (bölüm harfiyle); oyuna ait değilse null */
export function satirinOyunu(s: YapilacakSatiri): string | null {
  if (OYUN_BOLUMLERI.some(o => o.bolum === s.cat)) return s.cat;
  if (!KARMA_BOLUMLER.includes(s.cat)) return null;
  const baslik = kucuk(s.title);
  return OYUN_BOLUMLERI.find(o => o.adlar.some(ad => adlaBaslar(baslik, ad)))?.bolum ?? null;
}

/** Oyunun Kemal'de duran satırları: faza ve tablodaki sıraya göre */
export function oyundaBekleyenler(satirlar: YapilacakSatiri[], bolum: string | null): YapilacakSatiri[] {
  if (!bolum) return [];
  const faz = (s: YapilacakSatiri) => s.phase || '9';
  return sendenBekleyenler(satirlar).filter(s => satirinOyunu(s) === bolum).sort((a, b) =>
    faz(a).localeCompare(faz(b)) || (a.order ?? 0) - (b.order ?? 0) || a.code.localeCompare(b.code));
}
