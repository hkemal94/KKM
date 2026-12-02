import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { aracHakkiSatirlari, uyariSatirlari } from '../../lib/aracHaklari';
import { ETIKET, KART, YAZI } from '../anasayfa/stil';

/**
 * Araç hakları (2 Aralık, Kemal: araç hakları bitince gece özetinde de yazılsın).
 *
 *   AracHaklariKutusu — sabah tepsisinin üstünde küçük, kiremit vurgulu kutu;
 *                       turun `aracHaklari` alanı yoksa hiç görünmez
 *   LimitUyarisiKutusu — ajansın limit uyarısı, satırları alt alta
 *
 * Yalnız gösterir; kayda bir şey yazılmaz.
 */

export const AracHaklariKutusu: React.FC<{ yazi?: string }> = ({ yazi }) => {
  const satirlar = aracHakkiSatirlari(yazi);
  if (!satirlar.length) return null;
  return (
    <div className="flex items-start gap-2 px-2.5 py-2 rounded-lg border border-[#F26B6F] bg-[#F26B6F]/10">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#F26B6F]" />
      <div className="min-w-0">
        <p className={ETIKET}>Araç hakları</p>
        <ul className={`text-[12px] leading-snug ${YAZI}`}>
          {satirlar.map((s, i) => <li key={i}>{s}</li>)}
        </ul>
      </div>
    </div>
  );
};

export const LimitUyarisiKutusu: React.FC<{ uyari: string; zaman?: string }> = ({ uyari, zaman }) => {
  const satirlar = uyariSatirlari(uyari);
  if (!satirlar.length) return null;
  return (
    <div className={`${KART} p-3 flex items-start gap-2 text-[12px] ${YAZI} border-[#F26B6F]`}>
      <AlertTriangle className="w-4 h-4 shrink-0 text-[#F26B6F]" />
      <div className="min-w-0">
        <b>Limit</b>{zaman ? ` · ${zaman}` : ''}
        <ul className="leading-snug">
          {satirlar.map((s, i) => <li key={i}>{s}</li>)}
        </ul>
      </div>
    </div>
  );
};
