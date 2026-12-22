/**
 * Büyük görünümdeki görselin ölçüsü ve yeri (`YakinlasanGorsel`). Konum, sahnenin ortasından uzaklıktır.
 * Saf iş: ekran ve tarayıcı yok.
 */
export interface Boy { w: number; h: number }
export interface Yakinlik { s: number; x: number; y: number }

export const EN_COK_YAKIN = 6;
/** Boyu eninin bu katından uzun olan görsel "ince uzun" sayılır (telefon ekranı 2,16; o sığdırılır) */
const UZUN_ORANI = 2.2;
/** İnce uzun görsel küçük dosyaysa masaüstünde en çok bu ene büyütülür (bulanıklaşmasın) */
const UZUN_EN = 720;

/**
 * İlk açılıştaki ölçü: görsel sahneye sığar. İnce uzun görsel sığınca iplik gibi kalıyorsa sahnenin enine oturur,
 * `uzun` olur ve aşağı kaydırılır (22 Aralık, Kemal: "kocaman bir ekranda ince uzun görünüyor anlamıyorum").
 */
export function acilisOlcusu(sahne: Boy, dosya: Boy): Boy & { uzun: boolean } {
  const g = dosya.w > 0 && dosya.h > 0 ? dosya : { w: 4000, h: 3000 }; // ölçüsü yazmayan SVG
  const kat = Math.min(sahne.w / g.w, sahne.h / g.h, 2); // küçük resim en çok iki katına
  const sigan = { w: g.w * kat, h: g.h * kat };
  const en = Math.min(sahne.w, Math.max(g.w, UZUN_EN));
  return g.h / g.w >= UZUN_ORANI && sigan.w < en * 0.75 ? { w: en, h: (en * g.h) / g.w, uzun: true } : { ...sigan, uzun: false };
}

const arasinda = (v: number, sinir: number) => Math.min(sinir, Math.max(-sinir, v)) || 0; // -0 yerine 0
/** Görsel sahneden kaçmaz: taşan yönde kenarına kadar kayar, sığan yönde ortada durur */
export const sinirda = (d: Yakinlik, sahne: Boy, g: Boy): Yakinlik =>
  ({ s: d.s, x: arasinda(d.x, Math.max(0, (g.w * d.s - sahne.w) / 2)), y: arasinda(d.y, Math.max(0, (g.h * d.s - sahne.h) / 2)) });

/** Açılış yeri: ince uzun görsel üstünden başlar */
export const acilisYeri = (sahne: Boy, g: Boy): Yakinlik => ({ s: 1, x: 0, y: Math.max(0, (g.h - sahne.h) / 2) });

/** En çok yakınlık: büyük dosyada kendi ölçüsünün bir buçuk katına kadar */
export const enCok = (g: Boy, dosya: Boy) => Math.max(EN_COK_YAKIN, (dosya.w / g.w) * 1.5 || 0);

/** Yakınlığı değiştirir; `p` noktasının altındaki yer yerinde kalır */
export function yakinlastir(d: Yakinlik, yeniS: number, p: { x: number; y: number }, sahne: Boy, g: Boy, cok = EN_COK_YAKIN): Yakinlik {
  const s = Math.min(cok, Math.max(1, yeniS)), k = s / d.s;
  return sinirda({ s, x: p.x - (p.x - d.x) * k, y: p.y - (p.y - d.y) * k }, sahne, g);
}
