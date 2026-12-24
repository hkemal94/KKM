import { useEffect, useMemo } from 'react';
import { anahtariOku } from '../../../lib/oyunAyarlari';
import { sendenOku, type SatirOkumasi, type SendenOkumasi } from '../../../lib/yapilacaklar';
import { tablo, useTablo } from './tablo';

/** Bundan taze okuma varken sekmeye dönünce yeniden okunmaz */
const TAZE_MS = 60_000;

export type { SatirOkumasi };
/** Yapılacaklar'ın bütün satırları, yalnız okumak için; açılışta ve `tur` değişince bir kez okunur (değişmediyse inmez). Sekmeye dönünce
 * yeniden okunur: bütün gün açık kalan ana sayfada sabahki sayı durmasın (24 Aralık). */
export function useYapilacakSatirlari(tur = 0): SatirOkumasi {
  const d = useTablo();
  const anahtar = anahtariOku();
  useEffect(() => { if (anahtar) void tablo.oku(tur > 0); }, [anahtar, tur]);
  useEffect(() => {
    if (!anahtar) return;
    const don = () => { if (document.visibilityState === 'visible' && Date.now() - tablo.durum().okundu > TAZE_MS) void tablo.oku(); };
    document.addEventListener('visibilitychange', don);
    return () => document.removeEventListener('visibilitychange', don);
  }, [anahtar]);
  const satirlar = d.tablo?.satirlar;
  return useMemo((): SatirOkumasi => {
    if (!anahtar) return { satirlar: null, ajans: true, neden: 'Bu tarayıcıda GitHub anahtarı yok; Yapılacaklar okunamıyor.' };
    if (satirlar) return { satirlar: satirlar.filter(s => s && typeof s.code === 'string' && typeof s.title === 'string'), ...(d.okumaHatasi ? { eski: `Yapılacaklar okunamadı: ${d.okumaHatasi}. Son bilinen hâl.` } : {}) };
    if (d.okumaHatasi) return { satirlar: null, neden: `Yapılacaklar okunamadı: ${d.okumaHatasi}.` };
    return { satirlar: null, neden: d.yok ? 'Yapılacaklar tablosu bulunamadı.' : 'Yapılacaklar okunuyor…' };
  }, [anahtar, satirlar, d.okumaHatasi, d.yok]);
}

/** "Senden bekleyen" sayısı: Ana sayfa, Kimde ne var, zil (ajanların binası da `sendenOku`dan) */
export function useSendenBekleyen(): SendenOkumasi {
  const o = useYapilacakSatirlari();
  return useMemo(() => sendenOku(o), [o]);
}
