import React from 'react';
import { kartTarihi } from '../../lib/projeDurumu';
import type { ProjeOyunu } from '../../lib/projeOyunlari';
import { useProjeKartlari } from '../ajans/useProjeKartlari';
import { oyunIkonuBul } from '../oyun/OyunIkonlari';
import { OyunLogosu } from '../oyun/OyunKapagi';
import { IKINCIL, YAZI } from './stil';

/** Eskiyen durumun işareti; ana sayfada ve Oyunlar'da aynı */
export const Guncellenecek: React.FC = () => (
  <span className={`inline-block px-1.5 rounded-full border border-[#F26B6F] text-[11px] font-semibold ${YAZI}`}>güncellenecek</span>
);

const Satir: React.FC<{ ad: string; children: React.ReactNode }> = ({ ad, children }) => (
  <span className={`block text-[13px] leading-snug break-words ${YAZI}`}><span className={IKINCIL}>{ad}: </span>{children}</span>
);

/**
 * Ana sayfa → Projeler (23 Aralık, Kemal: eski ve yarıda kesilen yazı kalmasın). Her oyunda üç bilgi: şu an,
 * sırada, son güncelleme; yazı hiçbir boyda kesilmez. Eskiyen kart "güncellenecek" der (`lib/projeDurumu.ts`). Yalnız okur.
 */
export const ProjeKartlari: React.FC<{ oyunlar: ProjeOyunu[]; onGit: () => void }> = ({ oyunlar, onGit }) => {
  const durumu = useProjeKartlari(oyunlar.map(o => o.depo));

  return (
    <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
      {oyunlar.map(o => {
        const { kart: k, yerine } = durumu(o.depo);
        return (
          <button key={o.depo} type="button" onClick={onGit} className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer group sm:last:odd:col-span-2">
            <OyunLogosu depo={o.depo} className="w-12 h-12 rounded-lg shrink-0" />
            <span className="flex-1 min-w-0 space-y-0.5">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className={`text-[13px] font-semibold ${YAZI} group-hover:text-[#F26B6F]`}>{oyunIkonuBul(o.depo)?.ad || o.ad}</span>
                {k?.eski && <Guncellenecek />}
              </span>
              {k ? (
                <>
                  {k.simdi && <Satir ad={k.eski ? 'Son bilinen' : 'Şu an'}>{k.simdi}</Satir>}
                  {k.siradaki && <Satir ad="Sırada">{k.siradaki}</Satir>}
                  <span className={`block text-[11px] leading-snug ${IKINCIL}`}>
                    {kartTarihi(k)}
                  </span>
                </>
              ) : (
                <span className={`block text-[13px] leading-snug ${IKINCIL}`}>{yerine}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};
