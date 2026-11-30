import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BolumBasligi } from '../kabuk/Parcalar';
import { IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Oyunların uygulama ikonları (30 Kasım, Kemal: "Hepsi uygun, Cards Club'ı
 * ileride değiştiririz"). Veri sabit: dosyalar `public/oyun/ikonlar/` altında,
 * her ikonun büyük (en çok 512) ve küçük (192) hâli. Kayda bir şey yazılmaz.
 * Cards Club ile Imperial'in ikonu toplu sayfadan kırpıldı; büyütülmedi.
 */
interface OyunIkonu {
  ad: string;
  dosya: string;
  /** İkonun altındaki kısa notlar */
  notlar?: string[];
}

const KLASOR = '/oyun/ikonlar';

const IKONLAR: OyunIkonu[] = [
  { ad: 'Düzada Minigolf Club', dosya: 'minigolf-club' },
  { ad: 'Düzada Cards Club', dosya: 'cards-club', notlar: ['İleride yenilenecek (Kemal, 30 Kasım)', 'Tam boy sonra'] },
  { ad: 'Dondurmacı Kızlar', dosya: 'dondurmaci-kizlar' },
  { ad: 'DK Lite', dosya: 'dk-lite' },
  { ad: 'The Imperial Kemskoy', dosya: 'imperial-kemskoy', notlar: ['Tam boy sonra'] }
];

export const OyunIkonlari: React.FC = () => {
  const [buyuk, setBuyuk] = useState<OyunIkonu | null>(null);
  useEffect(() => {
    if (!buyuk) return;
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') setBuyuk(null); };
    window.addEventListener('keydown', tus);
    return () => window.removeEventListener('keydown', tus);
  }, [buyuk]);

  return (
    <section className="space-y-2">
      <BolumBasligi baslik="Oyun ikonları (onaylı, 30 Kasım)" sayi={IKONLAR.length} renk="bitti" />
      <div className={`${KART} p-3 grid grid-cols-3 sm:grid-cols-5 gap-3`}>
        {IKONLAR.map(ik => (
          <button key={ik.dosya} type="button" onClick={() => setBuyuk(ik)}
            className="flex flex-col items-center gap-1.5 text-center cursor-zoom-in group min-w-0">
            <img src={`${KLASOR}/${ik.dosya}-kucuk.webp`} alt={ik.ad} width={192} height={192} loading="lazy"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover shadow-sm group-hover:ring-2 group-hover:ring-[#F26B6F]/50" />
            <span className={`text-[12px] font-semibold leading-tight ${YAZI}`}>{ik.ad}</span>
            {ik.notlar?.map(n => <span key={n} className={`text-[11px] leading-tight ${IKINCIL}`}>{n}</span>)}
          </button>
        ))}
      </div>
      {buyuk && (
        <div role="dialog" aria-label={buyuk.ad} className="fixed inset-0 z-50 bg-black/80 flex flex-col items-center justify-center gap-3 p-4" onClick={() => setBuyuk(null)}>
          <button type="button" onClick={() => setBuyuk(null)} aria-label="Kapat"
            className="absolute top-3 right-3 w-11 h-11 rounded-full bg-white/10 text-white flex items-center justify-center cursor-pointer"><X className="w-5 h-5" /></button>
          <img src={`${KLASOR}/${buyuk.dosya}.webp`} alt={buyuk.ad} className="max-w-[min(80vw,512px)] max-h-[75vh] object-contain rounded-[22%]" />
          <div className="text-[14px] font-semibold text-[#F3EFE8]">{buyuk.ad}</div>
          {buyuk.notlar?.map(n => <div key={n} className="text-[12px] text-[#C9D0E3]">{n}</div>)}
        </div>
      )}
    </section>
  );
};

export default OyunIkonlari;
