import React from 'react';
import type { ProjeKarti } from '../../lib/projeDurumu';
import type { ProjeOyunu } from '../../lib/projeOyunlari';
import { useProjeKartlari } from '../ajans/useProjeKartlari';
import { KLASOR, oyunIkonuBul } from '../oyun/OyunIkonlari';
import { OyunLogosu } from '../oyun/OyunKapagi';
import { IKINCIL, YAZI } from './stil';

/** "Son güncelleme: 24 Aralık 15:59"; bir haftadan eski ya da tarihsiz kayıtta yanında nedeni. Ana sayfa ve oyunun Bugün'ünde aynı */
export const SonGuncelleme: React.FC<{ k: ProjeKarti }> = ({ k }) => (
  <>
    Son güncelleme: {k.tarih || 'yazılmamış'}
    {k.tarih && k.eski && <> · <b className={`font-semibold ${YAZI}`}>{k.eski}</b></>}
    {k.yedek && ' · oyunun yol haritasından'}
  </>
);

const Satir: React.FC<{ ad: string; metin: string }> = ({ ad, metin }) => (
  <span className={`block text-[13px] leading-snug break-words ${metin ? YAZI : IKINCIL}`}><span className={IKINCIL}>{ad}: </span>{metin || 'yazılmamış'}</span>
);

/**
 * Ana sayfa → Projeler (23 Aralık, Kemal: eski ve yarıda kesilen yazı kalmasın; 24 Aralık: her oyunda aynı düzen, yayına yakın
 * olan üstte, tek kalan satır yok). Oyunlar alt alta: simge, şu an, sırada, son güncelleme. Simge oyunun onaylı uygulama
 * ikonu; depodaki logo DK Lite ile Dondurmacı Kızlar'da aynı külah olduğu için yalnız ikonu olmayan oyunda. Yalnız okur.
 */
export const ProjeKartlari: React.FC<{ oyunlar: ProjeOyunu[]; onGit: () => void }> = ({ oyunlar, onGit }) => {
  const durumu = useProjeKartlari(oyunlar.map(o => o.depo));

  return (
    <div className="grid gap-y-3.5">
      {oyunlar.map(o => {
        const { kart: k, yerine } = durumu(o.depo);
        const ikon = oyunIkonuBul(o.depo);
        return (
          <button key={o.depo} type="button" onClick={onGit} className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer group">
            {ikon
              ? <img src={`${KLASOR}/${ikon.dosya}-kucuk.webp`} alt="" width={192} height={192} className="w-12 h-12 rounded-lg object-cover shrink-0" />
              : <OyunLogosu depo={o.depo} className="w-12 h-12 rounded-lg shrink-0" />}
            <span className="flex-1 min-w-0 space-y-0.5">
              <span className={`block text-[13px] font-semibold ${YAZI} group-hover:text-[#F26B6F]`}>{ikon?.ad || o.ad}</span>
              {k ? (
                <>
                  <Satir ad="Şu an" metin={k.simdi} />
                  <Satir ad="Sırada" metin={k.siradaki} />
                  <span className={`block text-[11px] leading-snug ${IKINCIL}`}><SonGuncelleme k={k} /></span>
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
