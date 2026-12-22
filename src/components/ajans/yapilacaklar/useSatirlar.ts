import { useEffect, useMemo } from 'react';
import { anahtariOku } from '../../../lib/oyunAyarlari';
import type { YapilacakSatiri } from '../../../lib/yapilacaklar';
import { tablo, useTablo } from './tablo';

export type SatirOkumasi = { satirlar: YapilacakSatiri[] } | { satirlar: null; neden: string; ajans?: boolean };
/** Yapılacaklar'ın bütün satırları, yalnız okumak için; açılışta ve `tur` değişince bir kez okunur (değişmediyse inmez) */
export function useYapilacakSatirlari(tur = 0): SatirOkumasi {
  const d = useTablo();
  const anahtar = anahtariOku();
  useEffect(() => { if (anahtar) void tablo.oku(tur > 0); }, [anahtar, tur]);
  const satirlar = d.tablo?.satirlar;
  return useMemo((): SatirOkumasi => {
    if (!anahtar) return { satirlar: null, ajans: true, neden: 'Bu tarayıcıda GitHub anahtarı yok; Yapılacaklar okunamıyor.' };
    if (satirlar) return { satirlar: satirlar.filter(s => s && typeof s.code === 'string' && typeof s.title === 'string') };
    if (d.okumaHatasi) return { satirlar: null, neden: `Yapılacaklar okunamadı: ${d.okumaHatasi}.` };
    return { satirlar: null, neden: d.yok ? 'Yapılacaklar tablosu bulunamadı.' : 'Yapılacaklar okunuyor…' };
  }, [anahtar, satirlar, d.okumaHatasi, d.yok]);
}
