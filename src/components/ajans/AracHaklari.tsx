import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { uyariSatirlari } from '../../lib/aracHaklari';
import { KART, YAZI } from '../anasayfa/stil';

/**
 * Araç hakları (2 Aralık, Kemal: araç hakları bitince gece özetinde de yazılsın).
 * `LimitUyarisiKutusu`: ajansın limit uyarısı, satırları alt alta.
 * Yalnız gösterir; kayda bir şey yazılmaz.
 */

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
