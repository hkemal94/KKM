import { depoAdi, oynaAdresi } from './depoBelgesi';

/**
 * KKM'nin içinde oynanan deneme (22 Aralık, Kemal: "Oyunlar sayfasında sağdaki oyun denemesini Minigolf için de
 * yapabilir mi?"). Oyunun yayındaki adresi çerçevede açılır; oyuna ve kayda bir şey yazılmaz.
 */
export interface DenemeGirisi { ad: string; alt?: string; adres: string }

/** Oyunun ana ekranı dışında hazır girişler; ekrandaki sırayla. `ek` boşsa ana ekran. Başka oyuna buradan eklenir. */
const GIRISLER: Record<string, Array<{ ad: string; alt?: string; ek: string }>> = {
  minigolf: [
    { ad: 'Imperial denemeleri (taslak)', alt: '17. delikle açılır, öbürleri alttaki listede', ek: '?imperialOnizleme=1' },
    { ad: 'Stadyum turu', alt: 'Oyunun ana ekranından başlar', ek: '' }
  ]
};
/** Yatay oynanan oyunlar; öbürleri dik */
const YATAY = new Set(['dondurmacikizlar', 'dondumacikizlar']);

const kisaAd = (depo: string) => depoAdi(depo)?.split('/')[1]?.toLowerCase() || '';
export const yatayOyunMu = (depo: string) => YATAY.has(kisaAd(depo));

/** Çerçevede açılacak girişler; oynanacak sürüm yoksa boş. `depodaki`: oyunun deposunda yazan adres. */
export function denemeGirisleri(depo: string, depodaki?: string | null): DenemeGirisi[] {
  const adres = oynaAdresi(depo, depodaki);
  if (!adres || !/^https:\/\//.test(adres)) return [];
  const hazir = GIRISLER[kisaAd(depo)];
  if (!hazir) return [{ ad: 'Burada oyna', adres }];
  return hazir.map(g => ({ ad: g.ad, ...(g.alt ? { alt: g.alt } : {}), adres: g.ek ? new URL(g.ek, adres).href : adres }));
}
