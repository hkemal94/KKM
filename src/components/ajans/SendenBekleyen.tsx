import React from 'react';
import { ArrowRight, Bell } from 'lucide-react';
import { IKINCIL, YAZI } from '../anasayfa/stil';
import { useSendenBekleyen } from './yapilacaklar/useSatirlar';

/**
 * Senden bekleyen (22 Aralık, Kemal: "bu ne?"; eski panel ajansın iş dosyasını sayıyordu). Sayı Yapılacaklar'daki
 * "Senin listen"le aynı işlevden (`sendenBekliyorMu`). Tablo okunamadıysa null, ekranda "—". Yalnız okur.
 */
const USTU = 'hover:text-[#C23B40] dark:hover:text-[#F26B6F] cursor-pointer';

/** Tek satır; basınca Yapılacaklar "Senin listen"le açılır */
export const SendenBekleyen: React.FC<{ onAc: () => void }> = ({ onAc }) => {
  const { satirlar, neden, eski } = useSendenBekleyen();
  const n = satirlar ? satirlar.length : null;
  return (
    <button type="button" onClick={onAc} title={neden ?? "Yapılacaklar'da aç"} className={`w-full min-h-11 flex items-center gap-2 text-left ${n === 0 ? IKINCIL : YAZI} ${USTU}`}>
      <Bell className={`w-4 h-4 shrink-0 ${n ? 'text-[#F26B6F]' : ''}`} />
      <span className={`flex-1 min-w-0 text-[13px] leading-snug ${n === 0 ? '' : 'font-semibold'}`}>
        {n === 0 ? 'Senden bekleyen iş yok' : <>Yapılacaklar'da senden bekleyen: <b className="tabular-nums">{n ?? '—'}</b>{eski && ' (son bilinen)'}</>}
      </span>
      <ArrowRight className={`w-4 h-4 shrink-0 ${IKINCIL}`} />
    </button>
  );
};
