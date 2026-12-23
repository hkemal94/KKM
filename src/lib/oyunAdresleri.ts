/**
 * Oyunların web adresleri (23 Aralık, `gizli-depo-resim`). "Oyna", "Burada oyna", Bağlantılar ve haritadaki
 * "Oyunu aç" adresini yalnız buradan alır. Oyun başka yere taşınınca (Cloudflare Pages) yalnız o oyunun
 * satırı değişir; oyunun deposunda yazan eski github.io adresi bu satırın önüne geçmez (`depoBelgesi.ts` → `gecerliOyunAdresi`).
 *
 * Anahtar: deponun kısa adı, küçük harf. GitHub Pages adresi büyük-küçük harfe duyarlı.
 */
export const OYUN_ADRESLERI: Record<string, string> = {
  minigolf: 'https://hkemal94.github.io/minigolf/',
  'kart-oyunu': 'https://hkemal94.github.io/kart-oyunu/',
  'dk-lite': 'https://hkemal94.github.io/DK-Lite/',
  dondurmacikizlar: 'https://hkemal94.github.io/DondurmaciKizlar/',
  theimperialkemskoy: 'https://hkemal94.github.io/TheImperialKemskoy/'
};

/** Kayıtta eski yazımla duran depo adları */
export const ESKI_YAZIMLAR: Record<string, string> = { dondumacikizlar: 'dondurmacikizlar' };

/** Eski yayın yeri: burada yazan adres tablodaki satırın önüne geçmez */
export const ESKI_YAYIN_YERI = /^https:\/\/[a-z0-9-]+\.github\.io\//i;
