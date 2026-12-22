import React from 'react';
import { ArrowRight, Bell } from 'lucide-react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { calisanAjanSayisi } from '../../lib/kimdeNeVar';
import { sendenBekleyenler } from '../../lib/yapilacaklar';
import { IKINCIL, YAZI } from '../anasayfa/stil';
import { useIsler } from './useIsler';
import { useYapilacakSatirlari } from './yapilacaklar/useSatirlar';

/**
 * Senden bekleyen (22 Aralık, Kemal: "bu ne?"; eski panel ajansın iş dosyasını sayıyordu). Sayı Yapılacaklar'daki
 * "Senden bekliyor"la aynı işlevden (`sendenBekliyorMu`). Tablo okunamadıysa null, ekranda "—". Yalnız okur.
 */
function useSendenBekleyen() {
  const okuma = useYapilacakSatirlari();
  return { n: okuma.satirlar ? sendenBekleyenler(okuma.satirlar).length : null, neden: 'neden' in okuma ? okuma.neden : undefined };
}
const USTU = 'hover:text-[#C23B40] dark:hover:text-[#F26B6F] cursor-pointer';

/** Tek satır; basınca Yapılacaklar "Senden bekliyor" grubuyla açılır */
export const SendenBekleyen: React.FC<{ onAc: () => void }> = ({ onAc }) => {
  const { n, neden } = useSendenBekleyen();
  return (
    <button type="button" onClick={onAc} title={neden ?? "Yapılacaklar'da aç"} className={`w-full min-h-11 flex items-center gap-2 text-left ${n === 0 ? IKINCIL : YAZI} ${USTU}`}>
      <Bell className={`w-4 h-4 shrink-0 ${n ? 'text-[#F26B6F]' : ''}`} />
      <span className={`flex-1 min-w-0 text-[13px] leading-snug ${n === 0 ? '' : 'font-semibold'}`}>
        {n === 0 ? 'Senden bekleyen iş yok' : <>Yapılacaklar'da senden bekleyen: <b className="tabular-nums">{n ?? '—'}</b></>}
      </span>
      <ArrowRight className={`w-4 h-4 shrink-0 ${IKINCIL}`} />
    </button>
  );
};

/** Ana sayfadaki tek şerit: "Şu an N ajan çalışıyor · Senden bekleyen M"; iki parça kendi ekranını açar */
export const IzlemeSeridi: React.FC<{ onIzle: () => void; onBekleyen: () => void }> = ({ onIzle, onBekleyen }) => {
  const { n, neden } = useSendenBekleyen();
  const { dosya } = useIsler(anahtariOku());
  const calisan = dosya ? calisanAjanSayisi(dosya.isler) : null;
  const parca = `min-h-11 text-left text-[13px] leading-snug ${YAZI} ${USTU}`;
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={onIzle} title="Ajanları tek tek izle" className={`${parca} inline-flex items-center gap-2`}>
        <span className={`w-2 h-2 shrink-0 rounded-full ${calisan ? 'bg-[#F26B6F]' : 'bg-[#CFC5B4] dark:bg-[#525252]'}`} aria-hidden />
        <span>{calisan === 0 ? 'Şu an çalışan ajan yok' : <>Şu an <b className="tabular-nums">{calisan ?? '—'}</b> ajan çalışıyor</>}</span>
      </button>
      <span className={IKINCIL} aria-hidden>·</span>
      <button type="button" onClick={onBekleyen} title={neden ?? "Yapılacaklar'da aç"} className={parca}>
        {n === 0 ? 'Senden bekleyen yok' : <>Senden bekleyen <b className="tabular-nums">{n ?? '—'}</b></>}
      </button>
    </div>
  );
};
