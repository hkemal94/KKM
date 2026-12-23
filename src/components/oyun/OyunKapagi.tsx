import React, { useEffect, useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import { DepoGorsel } from '../DepoGorsel';
import { oyunKimliginiOku, oyunLogosunuOku, type OyunKimligi } from '../../lib/oyunKimligi';

/** Oyunun kapağı ve logosu, deposundan. Durum özeti 22 Aralık'tan beri `OyunBugun.tsx`'te. */

/** Oyunun kapağı: depodaki `kapak` işaretli ekran görüntüsü; yoksa yedek görsel, o da yoksa simge */
export const OyunKapagi: React.FC<{ depo?: string; yedek?: string; className: string }> = ({ depo, yedek, className }) => {
  const [kimlik, setKimlik] = useState<OyunKimligi | null>(null);
  const [kirik, setKirik] = useState(false);
  useEffect(() => {
    let iptal = false;
    if (depo) void oyunKimliginiOku(depo).then(k => { if (!iptal) setKimlik(k); });
    return () => { iptal = true; };
  }, [depo]);
  const kaynak = (!kirik && kimlik?.kapak) || yedek;
  return kaynak
    ? <DepoGorsel src={kaynak} alt="" className={`${className} object-cover`} onHata={() => setKirik(true)} />
    : <span className={`${className} bg-[#0E1C4F] dark:bg-[#3A3A3A] flex items-center justify-center`}><Gamepad2 className="w-8 h-8 text-[#F26B6F]" /></span>;
};

/**
 * Oyunun logosu (2 Aralık, Kemal: "oyun kartlarında oyunun logosu görünsün").
 * Açık zeminde, sığdırılarak; logosu olmayan oyunda bugünkü kapak kalır.
 */
export const OyunLogosu: React.FC<{ depo: string; className: string }> = ({ depo, className }) => {
  const [logo, setLogo] = useState<string | null | undefined>(undefined);
  const [kirik, setKirik] = useState(false);
  useEffect(() => {
    let iptal = false;
    setLogo(undefined);
    setKirik(false);
    void oyunLogosunuOku(depo).then(l => { if (!iptal) setLogo(l); });
    return () => { iptal = true; };
  }, [depo]);
  if (logo === undefined) return <span className={`${className} bg-[#F3EFE8] dark:bg-[#1C1C1C] animate-pulse`} />;
  if (!logo || kirik) return <OyunKapagi depo={depo} className={className} />;
  if (logo.endsWith('/ikon.svg')) return <img src={logo} alt="" className={`${className} object-cover`} onError={() => setKirik(true)} />;
  return (
    <span className={`${className} bg-[#FAF8F5] border border-[#CFC5B4] dark:border-[#3A3A3A] p-1 flex items-center justify-center`}>
      <DepoGorsel src={logo} alt="" className="max-w-full max-h-full object-contain" kutuSinifi="w-full h-full" onHata={() => setKirik(true)} />
    </span>
  );
};
