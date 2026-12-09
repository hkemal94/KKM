import { base64Coz, dosyaYoksa } from './oyunAyarlari';
import { AJANS_DEPOSU } from './ajansDeposu';
import { ajansDosyasiOku, type OkumaSecenegi } from './ajansOkuma';
import { ajansaDosyaYaz } from './tepsiAjansa';

/**
 * Kemal'in istekleri (2 Kasım, yol haritası 7. adım).
 *
 * İki kapı, tek dosya (`kkm/istekler.json`, ajansın gizli deposu):
 *   - Ajan düğmesi: ekranların başındaki tuş; Kemal kendi cümlesiyle ister
 *     (Kemal, Tur 6: "tuş + kendi cümlem"). Kems ilgili ajana verir, sonuç
 *     Onay bekleyenler'e düşer.
 *   - Yapılacak ekle: İşler ve takvim'de not (Kemal: "Kems'in limiti yoksa
 *     bile not alabilmek isterim"). Kems'in çalışmasını beklemez; dosyaya
 *     hemen yazılır, Kems sonraki oturumda panoya ve iş listesine alır.
 *
 *   - Kapat (3 Aralık): Senden beklenenler'de Kemal bir işe "Bitti" ya da
 *     "Artık gerekmiyor" der. KKM iş listesine yazmaz; buraya `tur: 'kapat'`,
 *     `isId` ve `sonuc` ile bir satır düşer, Kems işi kapatır (`lib/sendenBeklenen.ts`).
 *
 *   - Antigravity (9 Aralık): Kemal "Antigravity'ye gönder"le bir işi Antigravity'nin kutusuna
 *     yazdı; Kems görsün diye buraya da `tur: 'antigravity'`, `ajan: 'antigravity'` satırı düşer
 *     (iş kutuda; Kems yalnız iş listesine alır ve teslimi ön elemeden geçirir).
 *
 * KKM kayıtlarına hiçbir şey yazılmaz; yalnız Kemal "Gönder"e basınca bu dosya.
 */
export const ISTEKLER_YOLU = 'kkm/istekler.json';

export type IstekTuru = 'istek' | 'yapilacak' | 'kapat' | 'antigravity';

export interface KemalIstegi {
  id: string;
  tur: IstekTuru;
  metin: string;
  /** Hangi ekrandan geldi (İçerik, Viki, …) */
  ekran?: string;
  /** Seçildiyse ajan dosyası adı; yoksa Kems dağıtır */
  ajan?: string;
  /** Kapat satırında: ajansın iş listesindeki işin kimliği */
  isId?: string;
  /** Kapat satırında: Kemal'in dediği */
  sonuc?: 'bitti' | 'gereksiz';
  /** ISO */
  tarih: string;
}

interface IstekDosyasi { istekler: KemalIstegi[] }

/** Dosyanın metninden geçerli istekler */
function istekListesi(ham: string): KemalIstegi[] {
  const j = JSON.parse(ham) as Partial<IstekDosyasi>;
  return (Array.isArray(j.istekler) ? j.istekler : []).filter(i => i && typeof i.id === 'string' && typeof i.metin === 'string');
}

export async function istekleriOku(anahtar: string, secenek?: OkumaSecenegi): Promise<KemalIstegi[]> {
  try {
    const d = await ajansDosyasiOku(anahtar, ISTEKLER_YOLU, secenek);
    return istekListesi(base64Coz(d.content || ''));
  } catch (e) {
    return dosyaYoksa<KemalIstegi[]>(anahtar, AJANS_DEPOSU, e, []); // dosya henüz yok (404); okuma sınırı atılır
  }
}

/** Yeni isteği dosyanın sonuna ekler (yazmadan hemen önce yeniden okur); güncel listeyi döner */
export async function istekEkle(anahtar: string, yeni: Omit<KemalIstegi, 'id' | 'tarih'>): Promise<KemalIstegi[]> {
  const metin = yeni.metin.trim();
  if (!metin) throw new Error('boş istek gönderilmez');
  const liste = await istekleriOku(anahtar, { taze: true });
  const simdi = new Date();
  const istek: KemalIstegi = {
    id: `${yeni.tur}-${simdi.getTime().toString(36)}`, tur: yeni.tur, metin, tarih: simdi.toISOString(),
    ...(yeni.ekran ? { ekran: yeni.ekran } : {}), ...(yeni.ajan ? { ajan: yeni.ajan } : {}),
    ...(yeni.isId ? { isId: yeni.isId } : {}), ...(yeni.sonuc ? { sonuc: yeni.sonuc } : {})
  };
  // 15 Kasım: yazarken dosya değiştiyse (Kems arada aldıklarını çıkardı) güncel listenin sonuna eklenir
  let sonraki = [...liste, istek];
  await ajansaDosyaYaz(anahtar, ISTEKLER_YOLU, ham => {
    sonraki = [...(ham === null ? liste : istekListesi(ham)).filter(i => i.id !== istek.id), istek];
    const dosya = {
      _aciklama: "Kemal'in istekleri: ajan düğmesinden (istek), İşler ve takvim'deki 'Yapılacak ekle'den (yapilacak) ve Senden beklenenler'deki 'Bitti' / 'Artık gerekmiyor'dan (kapat: isId işin kimliği, sonuc bitti|gereksiz; Kems işi kapatır) ve 'Antigravity'ye gönder'den (antigravity: iş Antigravity'nin kutusuna yazıldı; Kems yalnız iş listesine alır). KKM yazar. Kems her oturum başında okur, iş listesine (kkm/isler.json) alır, aldığını buradan çıkarır (araclar/istekler.py).",
      guncellendi: simdi.toISOString(),
      istekler: sonraki
    };
    return `${JSON.stringify(dosya, null, 2)}\n`;
  }, yeni.tur === 'kapat' ? 'KKM: Kemal bir işi kapattı' : yeni.tur === 'antigravity' ? "KKM: Kemal'in Antigravity işi (kayıt)" : `KKM: Kemal'in ${yeni.tur === 'istek' ? 'isteği' : 'yapılacak notu'}`,
  yeni.tur === 'istek' ? 'istek' : yeni.tur === 'kapat' ? 'kapatma' : yeni.tur === 'antigravity' ? 'kayıt' : 'not');
  return sonraki;
}
