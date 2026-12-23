import { belgeyiOku } from './depoBelgesi';
import { hamAdres } from './depoOkuma';

/**
 * Minigolf bölümleri (9 Aralık, Kemal: oyun sayfasında kalıcı bir "Bölümler"
 * kısmı; her delik bir kart, solda kroki, sağda oyundan görüntü). Oyunun
 * deposundaki `docs/bolumler.json` her açılışta ana daldan okunur; görseller
 * oyunun deposunda durur, KKM'ye kopyalanmaz. Yalnız gösterir: KKM kayıtlarına
 * ve oyunun deposuna hiçbir şey yazılmaz. Par ve zorluk yalnız dosyadan gelir;
 * dosyada yoksa kartta boş kalır.
 *
 * Biçim: `{ surum, guncellendi, turlar: [{ id, ad, delikler: [{ no, yer, par,
 * zorluk, durum, deneme, kroki, oyunda, goruntuTarihi }] }] }`. Yollar oyun
 * deposunun köküne göre.
 */

export const BOLUMLER_YOLU = 'docs/bolumler.json';

export type Zorluk = 'kolay' | 'orta' | 'zor';

export interface BolumDeligi {
  no: number;
  yer: string;
  par?: number;
  zorluk?: Zorluk;
  durum: 'oyunda' | 'taslak';
  /** Par ve zorluk Kemal'in onayını bekleyen deneme değeri */
  deneme: boolean;
  goruntuTarihi?: string;
  kroki?: { yol: string; adres: string };
  oyunda?: { yol: string; adres: string };
}

export interface BolumTuru { id: string; ad: string; delikler: BolumDeligi[] }

const metin = (d: unknown) => (typeof d === 'string' ? d.trim() : '');

/**
 * Görselin adresi: ana daldaki dosya. Çekim tarihi adrese eklenir; görsel
 * yenilenince tarih değişir, tarayıcı eski çekimi önbellekten göstermez.
 */
function gorsel(depo: string, ham: unknown, tarih?: string): { yol: string; adres: string } | undefined {
  const yol = metin(ham).replace(/^\.?\//, '');
  if (!yol) return undefined;
  const adres = hamAdres(depo, yol);
  return { yol, adres: tarih ? `${adres}?v=${encodeURIComponent(tarih)}` : adres };
}

/** bolumler.json'u çözer; bozuk satır atlanır, delikler numaraya göre sıralanır */
export function bolumleriCoz(depo: string, kaynak: string): BolumTuru[] {
  const veri = JSON.parse(kaynak) as { turlar?: unknown };
  const turlar = Array.isArray(veri?.turlar) ? veri.turlar : [];
  return turlar
    .filter((t): t is Record<string, unknown> => !!t && typeof t === 'object')
    .map((t, i) => {
      const satirlar = Array.isArray(t.delikler) ? t.delikler : [];
      const delikler = satirlar
        .filter((d): d is Record<string, unknown> => !!d && typeof d === 'object' && typeof (d as { no?: unknown }).no === 'number')
        .map(d => {
          const tarih = metin(d.goruntuTarihi) || undefined;
          const delik: BolumDeligi = {
            no: d.no as number,
            yer: metin(d.yer),
            durum: d.durum === 'oyunda' ? 'oyunda' : 'taslak',
            deneme: d.deneme === true
          };
          if (typeof d.par === 'number') delik.par = d.par;
          if (d.zorluk === 'kolay' || d.zorluk === 'orta' || d.zorluk === 'zor') delik.zorluk = d.zorluk;
          if (tarih) delik.goruntuTarihi = tarih;
          const kroki = gorsel(depo, d.kroki, tarih);
          const oyunda = gorsel(depo, d.oyunda, tarih);
          if (kroki) delik.kroki = kroki;
          if (oyunda) delik.oyunda = oyunda;
          return delik;
        })
        .sort((a, b) => a.no - b.no);
      return { id: metin(t.id) || `tur-${i + 1}`, ad: metin(t.ad) || metin(t.id) || `Tur ${i + 1}`, delikler };
    })
    .filter(t => t.delikler.length > 0);
}

/** Dosyayı okur; dosya yoksa ya da okunamazsa null (ekranda "henüz hazır değil") */
export async function bolumleriOku(depo: string): Promise<BolumTuru[] | null> {
  try {
    const { metin: kaynak } = await belgeyiOku(depo, [BOLUMLER_YOLU]);
    return bolumleriCoz(depo, kaynak);
  } catch {
    return null;
  }
}

/** Ajansa giden notun metni: hangi deliğe ait olduğu başta yazar */
export const delikNotu = (turAdi: string, no: number, not: string) => `Minigolf · ${turAdi} · Delik ${no}: ${not.trim()}`;
