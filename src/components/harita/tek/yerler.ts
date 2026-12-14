import { rakim, sahneye, tabanaUzaklik, type Koleksiyon, type Nokta, type Zemin } from './tekVeri';
import { YER_ADLARI } from '../../../lib/yasayanHarita';

/**
 * Yaşayan harita: yapı olmayan yerler (14 Aralık, Kemal: "zirveler, Kuzey Plajı, Merkez Meydanı ve
 * mahalleler de dokununca kart açsın"; yollar açmaz). Hepsi harita verisinden okunur, yeni ad konmaz:
 *
 * - Zirveler: `duzada-sinirlar.geojson` → `katman: 'zirve'` noktaları (ad veriden).
 * - Mahalleler: aynı dosyada `katman: 'mahalle'` alanları (ad veriden).
 * - Kuzey Plajı: aynı dosyada `kuzey_plaji_kiyi` noktası (`katman: 'yer'`; adı künyeden, `YER_ADLARI`).
 *   Dokunma hattı: noktanın üstünden geçen kumsal kıyı çizgisi (`katman: 'kiyi'`, `tur: 'kum'`).
 * - Merkez Meydanı: `duzada-yollar.geojson` → `katman: 'korunan'`, `tur: 'meydan'` alanı (ad ve viki bağı veriden).
 *
 * Saf iş: yalnız okur, hiçbir şey yazmaz.
 */

export type YerTuru = 'zirve' | 'mahalle' | 'plaj' | 'meydan';

export interface Yer {
  /** Kartın anahtarı: "yer:" + verideki kimlik (yapı kimlikleriyle karışmaz) */
  anahtar: string;
  /** Verideki kimlik (tepe_ana, yer_liman, kuzey_plaji_kiyi; meydanda viki bağı) */
  id: string;
  ad: string;
  tur: YerTuru;
  /** Sahne x, z: adın ve kameranın noktası */
  merkez: Nokta;
  kot: number;
  /** Verideki viki bağı (meydan) */
  vikiId: string | null;
  /** İçinde bulunduğu mahalle (mahallenin kendisinde null) */
  mahalle: string | null;
  /** Alan (mahalle parçaları, meydan); sahne x, z */
  alanlar: Nokta[][];
  /** Çizgi (plajın kumsal kıyısı); sahne x, z */
  hat: Nokta[];
}

export const YER_ONEKI = 'yer:';

/** Nokta çokgenin içinde mi */
export function icinde(n: Nokta, h: Nokta[]): boolean {
  let ic = false;
  for (let i = 0, j = h.length - 1; i < h.length; j = i++) {
    const [ax, az] = h[i], [bx, bz] = h[j];
    if ((az > n[1]) !== (bz > n[1]) && n[0] < ((bx - ax) * (n[1] - az)) / (bz - az) + ax) ic = !ic;
  }
  return ic;
}

/** Noktanın çizgiye uzaklığı */
export function hattaUzaklik(n: Nokta, hat: Nokta[]): number {
  let enAz = Infinity;
  for (let i = 1; i < hat.length; i++) {
    const [ax, az] = hat[i - 1], [bx, bz] = hat[i];
    const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
    const t = l ? Math.max(0, Math.min(1, ((n[0] - ax) * dx + (n[1] - az) * dz) / l)) : 0;
    enAz = Math.min(enAz, Math.hypot(n[0] - (ax + t * dx), n[1] - (az + t * dz)));
  }
  return hat.length === 1 ? Math.hypot(n[0] - hat[0][0], n[1] - hat[0][1]) : enAz;
}

/** Alanın (en büyük parçasının) ağırlık merkezi */
function agirlikMerkezi(parcalar: Nokta[][]): Nokta {
  let enIyi = { a: 0, x: 0, z: 0 };
  for (const h of parcalar) {
    let a = 0, cx = 0, cz = 0;
    for (let n = 0; n < h.length - 1; n++) {
      const k = h[n][0] * h[n + 1][1] - h[n + 1][0] * h[n][1];
      a += k; cx += (h[n][0] + h[n + 1][0]) * k; cz += (h[n][1] + h[n + 1][1]) * k;
    }
    if (Math.abs(a) > Math.abs(enIyi.a)) enIyi = { a, x: cx / (3 * a), z: cz / (3 * a) };
  }
  return enIyi.a ? [enIyi.x, enIyi.z] : parcalar[0]?.[0] ?? [0, 0];
}

/** Plajın noktasından kumsal kıyı çizgisine en çok bu kadar (m) uzaksa o çizgi plajın hattıdır */
const PLAJ_HATTI_PAYI = 30;

export function yerleriOku(z: Zemin, sinirlar: Koleksiyon, yollar: Koleksiyon): Yer[] {
  const cikti: Yer[] = [];
  const mahalleler: Array<{ id: string; alanlar: Nokta[][] }> = [];
  const kumHatlari: Nokta[][] = [];
  for (const f of sinirlar.features) {
    const p = f.properties;
    if (p.katman === 'mahalle' && typeof p.ad === 'string' && (f.geometry.type === 'MultiPolygon' || f.geometry.type === 'Polygon')) {
      const cok = f.geometry.type === 'MultiPolygon' ? (f.geometry.coordinates as number[][][][]) : [f.geometry.coordinates as number[][][]];
      const alanlar = cok.map(poly => poly[0].map(q => sahneye(z.b, q)));
      mahalleler.push({ id: String(p.id), alanlar });
      const m = agirlikMerkezi(alanlar);
      cikti.push({ anahtar: YER_ONEKI + String(p.id), id: String(p.id), ad: p.ad, tur: 'mahalle', merkez: m, kot: Math.max(0, rakim(z, m[0], m[1])), vikiId: null, mahalle: null, alanlar, hat: [] });
    } else if (p.katman === 'kiyi' && p.tur === 'kum' && f.geometry.type === 'LineString') {
      kumHatlari.push((f.geometry.coordinates as number[][]).map(q => sahneye(z.b, q)));
    }
  }
  for (const f of sinirlar.features) {
    const p = f.properties;
    if (f.geometry.type !== 'Point') continue;
    const m = sahneye(z.b, f.geometry.coordinates as number[]);
    if (p.katman === 'zirve' && typeof p.ad === 'string') {
      cikti.push({ anahtar: YER_ONEKI + String(p.id), id: String(p.id), ad: p.ad, tur: 'zirve', merkez: m, kot: Math.max(0, rakim(z, m[0], m[1])), vikiId: null, mahalle: null, alanlar: [], hat: [] });
    } else if (p.katman === 'yer' && YER_ADLARI[String(p.id)]) {
      // Plajın hattı: noktanın üstünden geçen kumsal; bulunmazsa yalnız nokta
      const hat = kumHatlari.map(h => ({ h, u: hattaUzaklik(m, h) })).filter(a => a.u <= PLAJ_HATTI_PAYI).sort((a, b) => a.u - b.u)[0]?.h ?? [m];
      cikti.push({ anahtar: YER_ONEKI + String(p.id), id: String(p.id), ad: YER_ADLARI[String(p.id)], tur: 'plaj', merkez: m, kot: 0, vikiId: null, mahalle: null, alanlar: [], hat });
    }
  }
  yollar.features.forEach((f, n) => {
    const p = f.properties;
    if (p.katman !== 'korunan' || p.tur !== 'meydan' || typeof p.ad !== 'string' || f.geometry.type !== 'Polygon') return;
    const alan = (f.geometry.coordinates as number[][][])[0].map(q => sahneye(z.b, q));
    const m = agirlikMerkezi([alan]);
    const vikiId = typeof p.vikiId === 'string' && p.vikiId ? p.vikiId : null;
    const id = vikiId ?? `meydan_${n}`;
    cikti.push({ anahtar: YER_ONEKI + id, id, ad: p.ad, tur: 'meydan', merkez: m, kot: Math.max(0, rakim(z, m[0], m[1])), vikiId, mahalle: null, alanlar: [alan], hat: [] });
  });
  // Mahallesi: noktanın düştüğü mahalle alanı (mahallenin kendisinde yok)
  for (const y of cikti) {
    if (y.tur === 'mahalle') continue;
    y.mahalle = mahalleler.find(mh => mh.alanlar.some(a => icinde(y.merkez, a)))?.id ?? null;
  }
  return cikti;
}

/**
 * Zemindeki dokunma noktasından yer: önce küçük yerler (meydan, plaj, zirve), en son mahalle.
 * `u` kameranın hedefe uzaklığı (m): uzaklaştıkça dokunma payı büyür. Mahalle yalnız mahalle adları
 * ekrandayken (`mahalleUzakligi`'ndan uzakta) açılır; yakında boş zemine dokunmak kartı kapatır.
 */
export function yerBul(yerler: Yer[], n: Nokta, u: number, mahalleUzakligi: number): Yer | null {
  const adaylar: Array<{ y: Yer; d: number }> = [];
  for (const y of yerler) {
    if (y.tur === 'meydan') {
      const d = Math.min(...y.alanlar.map(a => tabanaUzaklik(n, a)));
      if (d <= Math.min(40, Math.max(8, u / 40))) adaylar.push({ y, d });
    } else if (y.tur === 'plaj') {
      const d = hattaUzaklik(n, y.hat);
      if (d <= Math.min(120, Math.max(25, u / 25))) adaylar.push({ y, d });
    } else if (y.tur === 'zirve') {
      const d = Math.hypot(n[0] - y.merkez[0], n[1] - y.merkez[1]);
      if (d <= Math.min(450, Math.max(60, u / 12))) adaylar.push({ y, d });
    }
  }
  const yakin = adaylar.sort((a, b) => a.d - b.d)[0];
  if (yakin) return yakin.y;
  if (u < mahalleUzakligi) return null;
  return yerler.find(y => y.tur === 'mahalle' && y.alanlar.some(a => icinde(n, a))) ?? null;
}
