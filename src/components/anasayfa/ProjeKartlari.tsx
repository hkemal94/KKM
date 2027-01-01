import React from 'react';
import { BASAMAKLAR, basamakAdi, type ProjeKarti } from '../../lib/projeDurumu';
import type { ProjeOyunu } from '../../lib/projeOyunlari';
import { useProjeKartlari } from '../ajans/useProjeKartlari';
import { KLASOR, oyunIkonuBul } from '../oyun/OyunIkonlari';
import { OyunLogosu } from '../oyun/OyunKapagi';
import { IKINCIL, YAZI } from './stil';

/** "Son güncelleme: 24 Aralık 15:59"; bir haftadan eski ya da tarihsiz kayıtta yanında nedeni. oyunun Bugün'ünde */
export const SonGuncelleme: React.FC<{ k: ProjeKarti }> = ({ k }) => (
  <>
    Son güncelleme: {k.tarih || 'yazılmamış'}
    {k.tarih && k.eski && <> · <b className={`font-semibold ${YAZI}`}>{k.eski}</b></>}
    {k.yedek && ' · oyunun yol haritasından'}
  </>
);

/**
 * Ana sayfa → Oyunlar (23–24 Aralık, Kemal: her oyunda aynı düzen, yayına yakın olan üstte). 1 Ocak 2027: sağda oyunun
 * yayın yolundaki yeri, altında dört basamaklı çizgi (`basamak`; ajans yazar, yazılmamışsa çizgi yok). Kayıt eskiyse
 * yaşı görünür. Simge oyunun onaylı uygulama ikonu. Yalnız okur.
 */
export const ProjeKartlari: React.FC<{ oyunlar: ProjeOyunu[]; onGit: () => void }> = ({ oyunlar, onGit }) => {
  const durumu = useProjeKartlari(oyunlar.map(o => o.depo));
  return (
    <ul className="flex-1 flex flex-col justify-between">
      {oyunlar.map(o => {
        const { kart: k, yerine } = durumu(o.depo);
        const ikon = oyunIkonuBul(o.depo);
        return (
          <li key={o.depo} className="border-t border-[#CFC5B4]/60 dark:border-[#3A3A3A] first:border-t-0">
            <button type="button" onClick={onGit} className="w-full flex items-start gap-4 py-4 text-left min-w-0 cursor-pointer group">
              {ikon
                ? <img src={`${KLASOR}/${ikon.dosya}-kucuk.webp`} alt="" width={192} height={192} className="w-[52px] h-[52px] rounded-[14px] object-cover shrink-0" />
                : <OyunLogosu depo={o.depo} className="w-[52px] h-[52px] rounded-[14px] shrink-0" />}
              <span className="flex-1 min-w-0">
                <span className="flex items-baseline justify-between gap-3">
                  <span className={`min-w-0 text-[15px] font-semibold leading-snug ${YAZI} group-hover:text-[#D6484C] dark:group-hover:text-[#F26B6F]`}>{ikon?.ad || o.ad}</span>
                  {k?.basamak !== undefined && <span className={`shrink-0 text-[13px] font-medium ${IKINCIL}`}>{basamakAdi(k.basamak)}</span>}
                </span>
                <span className={`block mt-0.5 text-[13px] leading-relaxed break-words ${IKINCIL}`}>{k ? k.simdi || 'Şu anki durumu yazılmamış' : yerine}</span>
                {k?.siradaki && <span className={`block text-[13px] leading-relaxed break-words ${IKINCIL}`}>Sırada: {k.siradaki}</span>}
                {k?.eski && <span className={`block text-[13px] leading-relaxed font-semibold ${YAZI}`}>{k.eski}</span>}
                {!!k?.basamak && (
                  <span role="img" aria-label={`Yayın yolu: ${basamakAdi(k.basamak)}, ${k.basamak}. basamak`} className="mt-2.5 grid grid-cols-4 gap-[5px]">
                    {BASAMAKLAR.map((b, i) => <span key={b} className={`h-1.5 rounded-full ${i < k.basamak! ? 'bg-[#F26B6F]' : 'bg-[#E4DCCD] dark:bg-[#3A3A3A]'}`} />)}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
};
