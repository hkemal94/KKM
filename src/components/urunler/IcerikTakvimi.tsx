import React, { useMemo } from 'react';
import { ExternalLink } from 'lucide-react';
import { asamaAdi, PLATFORM_ADI, TUR_ADI, type Icerik, type Profil } from '../../lib/icerikProfilleri';
import { HAFTALIK_HEDEF, HAFTALIK_PROFIL, haftaAraligiYazisi, haftaninTaslaklari, isoHaftaKodu } from '../../lib/icerikHaftalik';
import { ETIKET_ADI, onizlemeYollari, takvimGrupla } from '../../lib/icerikTakvimi';
import { gorunenKanallar } from '../../lib/nereyeGidecek';
import { gosterilecekBaglanti } from '../../lib/gonderiGorseli';
import { ETIKET, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { KucukOnizleme } from './IcerikOnizleme';

/**
 * İçerik → Profiller → profil → Takvim (6 Aralık, Kemal: "Diğer haftaları
 * bilmiyorum, KKM'nin neresinde?"). Haftalar alt alta: bu hafta, gelecek hafta,
 * daha ileriler, sonra önceki haftalar; satırın haftası `hafta` alanı
 * (`lib/icerikTakvimi.ts`). Haftası yazılmamışlar en altta "Haftası yok".
 * Yalnız okuma; aşama değişikliği Pano görünümünde.
 */

const Satir: React.FC<{ anahtar: string; i: Icerik; profiller: Profil[]; onAc: (i: Icerik, sira: number) => void }> = ({ anahtar, i, profiller, onAc }) => {
  const yollar = onizlemeYollari(i);
  const baglanti = gosterilecekBaglanti(i);
  return (
    <li className="flex items-start gap-2.5 py-2 first:pt-0 last:pb-0">
      {yollar.length > 0 && <KucukOnizleme anahtar={anahtar} yollar={yollar} baslik={i.baslik} onAc={() => onAc(i, 0)} />}
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className={`text-[13px] font-semibold leading-snug line-clamp-2 ${YAZI}`}>{i.baslik}</div>
        <div className={`text-[11px] ${IKINCIL}`}>
          {TUR_ADI[i.tur] ?? i.tur} · {gorunenKanallar(i, profiller).map(k => PLATFORM_ADI[k]).join(', ')}
          {' · '}<b className={`font-semibold ${YAZI}`}>{asamaAdi(i.asama)}</b>
          {yollar.length > 1 ? ` · ${yollar.length} sayfa` : ''}
        </div>
        {baglanti && <a href={baglanti} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-1 min-h-8 text-[11px] font-semibold underline ${YAZI}`}>Taslağı aç <ExternalLink className="w-3 h-3" /></a>}
      </div>
    </li>
  );
};

export const IcerikTakvimi: React.FC<{
  anahtar: string;
  /** profilin satırları, tür ve kanal süzgecinden geçmiş */
  liste: Icerik[];
  /** haftalık sayaç için süzülmemiş satırlar */
  hepsi: Icerik[];
  profiller: Profil[];
  profilId: string;
  onAc: (i: Icerik, sira: number) => void;
}> = ({ anahtar, liste, hepsi, profiller, profilId, onAc }) => {
  const takvim = useMemo(() => takvimGrupla(liste), [liste]);
  const bu = isoHaftaKodu(new Date());
  const hedefli = profilId === HAFTALIK_PROFIL;
  return (
    <div className="space-y-2.5">
      {takvim.haftalar.map(h => {
        const n = hedefli ? haftaninTaslaklari(hepsi, profilId, h.kod).length : 0;
        return (
          <section key={h.kod} className={`${KART} p-3 space-y-2 ${h.kod === bu ? 'ring-2 ring-[#F26B6F]/50' : ''}`}>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className={`text-[14px] font-bold ${YAZI}`}>{h.etiket ? ETIKET_ADI[h.etiket] : haftaAraligiYazisi(h.kod)}</span>
              {h.etiket && <span className={`text-[12px] ${IKINCIL}`}>{haftaAraligiYazisi(h.kod)}</span>}
              <span className={`ml-auto ${ETIKET}`}>{h.kod}</span>
            </div>
            {hedefli && (h.kod >= bu || n > 0) && (
              <div className={`text-[12px] ${YAZI}`}>Taslak gönderi: <b className="tabular-nums">{Math.min(n, 99)}/{HAFTALIK_HEDEF}</b></div>
            )}
            {h.satirlar.length
              ? <ul className="divide-y divide-[#CFC5B4]/60 dark:divide-[#3A3A3A]">{h.satirlar.map(i => <Satir key={i.id} anahtar={anahtar} i={i} profiller={profiller} onAc={onAc} />)}</ul>
              : <p className={`text-[12px] ${IKINCIL}`}>Bu haftaya içerik yok.</p>}
          </section>
        );
      })}
      {takvim.haftasiz.length > 0 && (
        <section className={`${KART} p-3 space-y-2`}>
          <div className="flex items-baseline gap-2">
            <span className={`text-[14px] font-bold ${YAZI}`}>Haftası yok</span>
            <span className={`text-[12px] ${IKINCIL}`}>{takvim.haftasiz.length} içerik</span>
          </div>
          <ul className="divide-y divide-[#CFC5B4]/60 dark:divide-[#3A3A3A]">{takvim.haftasiz.map(i => <Satir key={i.id} anahtar={anahtar} i={i} profiller={profiller} onAc={onAc} />)}</ul>
        </section>
      )}
    </div>
  );
};
