import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BolumBasligi } from '../kabuk/Parcalar';
import { IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { depoAdi } from '../../lib/depoBelgesi';

/**
 * Oyunların uygulama ikonları (30 Kasım, Kemal: "Hepsi uygun, Cards Club'ı
 * ileride değiştiririz"). Veri sabit: dosyalar `public/oyun/ikonlar/` altında,
 * her ikonun büyük (en çok 512) ve küçük (192) hâli. Kayda bir şey yazılmaz.
 * Cards Club ile Imperial'in ikonu toplu sayfadan kırpıldı; büyütülmedi.
 */
export interface OyunIkonu {
  ad: string;
  dosya: string;
  /** Oyunun GitHub deposunun kısa adları (küçük harf); oyun kartı ikonu bununla bulur */
  depolar: string[];
  /** İkonun altındaki kısa notlar */
  notlar?: string[];
}

export const KLASOR = '/oyun/ikonlar';

const IKONLAR: OyunIkonu[] = [
  { ad: 'Düzada Minigolf Club', dosya: 'minigolf-club', depolar: ['minigolf'] },
  { ad: 'Düzada Cards Club', dosya: 'cards-club', depolar: ['kart-oyunu'], notlar: ['İleride yenilenecek (Kemal, 30 Kasım)', 'Tam boy sonra'] },
  { ad: 'Dondurmacı Kızlar', dosya: 'dondurmaci-kizlar', depolar: ['dondurmacikizlar', 'dondumacikizlar'] },
  { ad: 'DK Lite', dosya: 'dk-lite', depolar: ['dk-lite'] },
  { ad: 'The Imperial Kemskoy', dosya: 'imperial-kemskoy', depolar: ['theimperialkemskoy'], notlar: ['Tam boy sonra'] }
];

/**
 * Oyun kartının ikonu (30 Kasım, Kemal): önce kartın deposundan ("hkemal94/minigolf" ya da
 * GitHub adresi), depo yoksa adın bu listedeki adla birebir tutmasından bulunur. Bulunmazsa
 * null; kart eski kapağını gösterir. Kayda bir şey yazılmaz.
 */
export function oyunIkonuBul(depo?: string, ad?: string): OyunIkonu | null {
  const kisa = (depoAdi(depo || '') || '').split('/')[1]?.toLowerCase() || '';
  if (kisa) {
    const bulunan = IKONLAR.find(ik => ik.depolar.includes(kisa));
    if (bulunan) return bulunan;
  }
  const temiz = (ad || '').trim().toLocaleLowerCase('tr');
  return temiz ? IKONLAR.find(ik => ik.ad.toLocaleLowerCase('tr') === temiz) || null : null;
}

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
