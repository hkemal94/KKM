import React, { useState } from 'react';
import { gorselAdresi } from '../../../lib/geceTuru';
import { anahtariOku } from '../../../lib/oyunAyarlari';
import { ciktiyiIndir, satirCiktilari } from '../../../lib/satirCiktilari';
import type { YapilacakSatiri } from '../../../lib/yapilacaklar';
import { GORSEL_KLASORU, YAPILACAKLAR_DALI } from '../../../lib/yapilacaklarDeposu';
import { BuyukGorsel, type BuyukOge } from '../../oyun/PlanGalerisi';
import { tablo } from './tablo';

export const resimAdresi = async (ad: string) => tablo.yerelResim(ad) || gorselAdresi(anahtariOku(), YAPILACAKLAR_DALI, `${GORSEL_KLASORU}/${ad}`);

/** Satırın büyütülebilen bütün görselleri, ekrandaki sırayla: ajansın çıktıları, sonra eklenen resimler */
export function satirGorselleri(s: YapilacakSatiri): Array<BuyukOge & { ad: string; adres: () => Promise<string | Blob> }> {
  return [
    ...satirCiktilari(s).filter(c => c.tur === 'gorsel').map(c => ({
      ad: c.ad, baslik: `${s.code} · ${c.baslik?.trim() || c.ad}`, adres: () => ciktiyiIndir(anahtariOku(), c, () => undefined, new AbortController().signal)
    })),
    ...(Array.isArray(s.images) ? s.images : []).map(ad => ({ ad, baslik: `${s.code} · ${s.title}`, adres: () => resimAdresi(ad) }))
  ];
}

/** Satırdaki bir görsel (`dosya`: deposundaki adı) büyük açılır; satırın öbür görselleri önceki / sonraki. Liste açılışta kurulur, tablo yenilense de değişmez. */
export const SatirBuyutme: React.FC<{ satirlar: YapilacakSatiri[]; dosya: string; baslik: string; onKapat: () => void }> = ({ satirlar, dosya, baslik, onKapat }) => {
  const [ogeler] = useState(() => satirlar.map(satirGorselleri).find(l => l.some(o => o.ad === dosya)) || [{ ad: dosya, baslik, adres: () => resimAdresi(dosya) }]);
  return <BuyukGorsel ogeler={ogeler} ilk={ogeler.findIndex(o => o.ad === dosya)} onKapat={onKapat} />;
};
