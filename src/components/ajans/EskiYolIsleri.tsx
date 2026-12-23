import React, { useEffect, useMemo } from 'react';
import type { Item } from '../../types';
import { eskiYolIsleri } from '../../lib/kkmAyari';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { eskiIslerdenSatirlar, type YapilacakSatiri } from '../../lib/yapilacaklar';
import { DUGME_BOS, DUGME_LAC, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { tablo, useTablo } from './yapilacaklar/tablo';

/**
 * Kalkan Yol haritası sekmesinden kalan tek şey (23 Aralık, Kemal): kayıtta (`kkm_ayar`) Kemal'in eklediği ve
 * Yapılacaklar'a alınmamış iş varken sekme bu kartla durur; hepsi alınınca ikisi de kaybolur. Kayda yazılmaz.
 */
export interface EskiIsler { sekmeVar: boolean; okunuyor: boolean; alinacak: YapilacakSatiri[]; neden: string | null }

export function useEskiYolIsleri(items: Item[]): EskiIsler {
  const isler = useMemo(() => eskiYolIsleri(items), [items]);
  const d = useTablo();
  const anahtar = anahtariOku();
  const varMi = isler.length > 0;
  useEffect(() => { if (anahtar && varMi) void tablo.oku(); }, [anahtar, varMi]);
  const satirlar = d.tablo?.satirlar;
  return useMemo(() => {
    const alinacak = satirlar ? eskiIslerdenSatirlar(isler, satirlar) : [];
    const neden = satirlar ? null
      : !anahtar ? 'Bu tarayıcıda GitHub anahtarı yok; Yapılacaklar okunamıyor.'
      : d.okumaHatasi ? `Yapılacaklar okunamadı: ${d.okumaHatasi}.`
      : d.yok ? 'Yapılacaklar tablosu bulunamadı.' : null;
    // Tablo okunamadıysa hangisinin alındığı bilinmez: işler gözden kaybolmasın
    return { sekmeVar: varMi && (alinacak.length > 0 || !!neden), okunuyor: varMi && !satirlar && !neden, alinacak, neden };
  }, [isler, varMi, satirlar, anahtar, d.okumaHatasi, d.yok]);
}

export const EskiYolIsleri: React.FC<{ eski: EskiIsler; onAlindi: () => void; onAjans: () => void }> = ({ eski, onAlindi, onAjans }) => (
  <section className={`${KART} p-4 space-y-3`}>
    <h2 className={`text-[15px] font-bold ${YAZI}`}>Eski yol haritasından al{eski.alinacak.length > 0 && ` · ${eski.alinacak.length}`}</h2>
    {eski.neden ? (
      <>
        <p className={`text-[13px] ${IKINCIL}`}>{eski.neden} Eklediğin eski işler kayıtta duruyor.</p>
        <button type="button" onClick={onAjans} className={DUGME_BOS}>Ajans bağlantısı</button>
      </>
    ) : (
      <>
        <p className={`text-[13px] ${IKINCIL}`}>Yol haritası kalktı. Oraya eklediğin bitmemiş işler Yapılacaklar'a geçer; bu sekme sonra kaybolur.</p>
        <ul className={`space-y-1 text-[13px] leading-snug ${YAZI}`}>{eski.alinacak.map(s => <li key={s.from} className="break-words">· {s.title}</li>)}</ul>
        <button type="button" onClick={() => { tablo.satirEkle(eski.alinacak); onAlindi(); }} className={DUGME_LAC}>Yapılacaklar'a al</button>
      </>
    )}
  </section>
);
