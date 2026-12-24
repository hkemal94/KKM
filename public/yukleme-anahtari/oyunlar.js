/*
 * Yükleme anahtarı oluşturulabilen oyunlar (24 Aralık). Yeni oyun tek satır: buraya eklenince hem sayfa
 * hem KKM'deki "Anahtarı oluştur" düğmesi o oyunda çalışır. Sayfa yalnız bu listedeki depolara yönlendirir.
 * kod: adresteki kısa kod (?oyun=…) · takma ad ve dosya her oyunda ayrı, düz ASCII; anahtar üretildikten sonra değişmez.
 */
export const ANAHTAR_OYUNLARI = [
  { kod: 'dklite', ad: 'DK Lite', depo: 'hkemal94/DK-Lite', takmaAd: 'dklite-yukleme', dosya: 'dklite-yukleme.p12' },
  { kod: 'cardsclub', ad: 'Düzada Cards Club', depo: 'hkemal94/kart-oyunu', takmaAd: 'cardsclub-yukleme', dosya: 'cardsclub-yukleme.p12' },
];

/** Adresteki oyun (`?oyun=kod`): kod yoksa, listede değilse ya da birden çoksa null */
export function adrestekiOyun(sorgu) {
  const kodlar = new URLSearchParams(sorgu).getAll('oyun');
  return (kodlar.length === 1 && ANAHTAR_OYUNLARI.find(o => o.kod === kodlar[0])) || null;
}

export const sayfaAdresi = oyun => `/yukleme-anahtari.html?oyun=${oyun.kod}`;
export const sirSayfasi = oyun => `https://github.com/${oyun.depo}/settings/secrets/actions/new`;
