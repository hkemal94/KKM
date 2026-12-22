import { useEffect, useState } from 'react';
import { isleriOku, type IsDosyasi } from '../../lib/isler';

/** İş listesi sayfa açık ve görünürken bu aralıkla yeniden okunur */
const YENILEME_ARALIGI_MS = 60_000;

/**
 * Ajansın iş listesi, canlı (22 Aralık; izleme ekranı ve Ana sayfadaki şerit). İlk okuma ortak önbellekten
 * (`lib/ajansOkuma.ts`), sonrakiler dakikada bir taze; sekme gizliyken okunmaz. Yenileme tutmazsa son okunan hâl
 * kalır, `hata` dolar. `sayac` her yenilemede artar. Yalnız okur.
 */
export function useIsler(anahtar: string | null, tur = 0) {
  const [d, setD] = useState<{ dosya?: IsDosyasi | null; hata?: string; sayac: number }>({ sayac: 0 });
  useEffect(() => {
    if (!anahtar) return;
    let iptal = false, sonOkuma = 0;
    const oku = (taze: boolean) => {
      sonOkuma = Date.now();
      isleriOku(anahtar, { taze })
        .then(dosya => { if (!iptal) setD(o => ({ dosya, sayac: o.sayac + 1 })); })
        .catch(e => { if (!iptal) setD(o => ({ ...o, hata: e instanceof Error ? e.message : String(e) })); });
    };
    oku(false);
    const gerekirse = () => { if (document.visibilityState === 'visible' && Date.now() - sonOkuma >= YENILEME_ARALIGI_MS - 1000) oku(true); };
    const z = setInterval(gerekirse, YENILEME_ARALIGI_MS);
    document.addEventListener('visibilitychange', gerekirse);
    return () => { iptal = true; clearInterval(z); document.removeEventListener('visibilitychange', gerekirse); };
  }, [anahtar, tur]);
  return d;
}
