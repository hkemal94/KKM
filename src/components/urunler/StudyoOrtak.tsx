import React from 'react';
import { asamaAdi, TUR_ADI, type Icerik } from '../../lib/icerikProfilleri';
import { gunuGecti, takvimGunu } from '../../lib/icerikMasasi';
import { onizlemeYollari } from '../../lib/icerikTakvimi';
import { kisaTarih } from '../../lib/ozelGunler';
import { IC_KUTU, IKINCIL, YAZI } from '../anasayfa/stil';
import { OnizlemeResmi } from './IcerikOnizleme';

/** Stüdyo'nun ortak parçaları (1 Ocak 2027): içerik kartı, kutunun boş hâli, durum yazısı */

export const KIRMIZI = 'text-[#B23A40] dark:text-[#F26B6F]';
export const BOS = `rounded-2xl border border-[#CFC5B4] dark:border-[#3A3A3A] p-5 text-[14px] leading-relaxed ${IKINCIL}`;
export const ALAN = `min-w-0 px-4 rounded-[13px] border border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#F3EFE8] dark:bg-[#1C1C1C] text-[16px] ${YAZI} placeholder:text-[#6A5E4C] dark:placeholder:text-[#B8B6B2] focus:outline-2 focus:outline-[#F26B6F]`;

export const Gorsel: React.FC<{ anahtar: string; i: Icerik; className: string }> = ({ anahtar, i, className }) => {
  const yol = onizlemeYollari(i)[0];
  return <span aria-hidden className={`block shrink-0 overflow-hidden ${IC_KUTU} ${className}`}>{yol && <OnizlemeResmi anahtar={anahtar} yol={yol} alt="" />}</span>;
};

/** "Günü geçti" · "Paylaşıldı" · aşamanın adı */
export const durumYazisi = (i: Icerik, bugun: string): string => (gunuGecti(i, bugun) ? 'Günü geçti' : asamaAdi(i.asama));

export const IcerikKarti: React.FC<{ anahtar: string; i: Icerik; bugun: string; onAc: () => void; /** Aşaması da yazsın (karışık listelerde) */ asamali?: boolean; duz?: boolean }> = ({ anahtar, i, bugun, onAc, asamali, duz }) => {
  const gun = takvimGunu(i), gecti = gunuGecti(i, bugun);
  return (
    <button type="button" onClick={onAc} className={`w-full min-w-0 grid grid-cols-[72px_1fr] items-center gap-3 rounded-2xl text-left cursor-pointer ${duz ? '' : 'p-2 bg-[#FAF8F5] dark:bg-[#262626]'} hover:bg-[#E4DCCD] dark:hover:bg-[#303030]`}>
      <Gorsel anahtar={anahtar} i={i} className="w-[72px] h-[90px] rounded-[10px]" />
      <span className="min-w-0">
        <span className={`block text-[14px] font-medium leading-snug break-words line-clamp-3 ${YAZI}`}>{i.baslik}</span>
        <span className={`block mt-1 text-[13px] leading-snug ${gecti ? KIRMIZI : IKINCIL}`}>{gecti ? `Günü geçti, ${kisaTarih(gun)}` : [asamali && asamaAdi(i.asama), TUR_ADI[i.tur] ?? i.tur, gun && kisaTarih(gun)].filter(Boolean).join(', ')}</span>
      </span>
    </button>
  );
};
