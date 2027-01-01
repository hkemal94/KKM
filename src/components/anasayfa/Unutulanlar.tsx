import React, { useMemo, useState } from 'react';
import { unutulanlar } from '../../lib/anaSayfa';
import { gonderDegisikligi, satirKimligi, type YapilacakSatiri } from '../../lib/yapilacaklar';
import { tablo } from '../ajans/yapilacaklar/tablo';
import { useYapilacakSatirlari } from '../ajans/yapilacaklar/useSatirlar';
import { Kutu } from './Kutu';
import { DUGME_SADE, IKINCIL, YAZI } from './stil';

/**
 * Unutulanlar (28 Aralık, Kemal): 14 gündür dokunulmayan işler, her pazartesi yenilenir, en çok 5 satır. "Hatırlat"
 * satırı ajansa yeniden gönderir (Yapılacaklar'daki Yeniden gönder'in aynısı). Hesap `lib/anaSayfa.ts`.
 */
export const Unutulanlar: React.FC<{ onSatir: (kod: string) => void }> = ({ onSatir }) => {
  const { satirlar, neden } = useYapilacakSatirlari();
  // Hatırlatılan satır hemen kaybolmasın: sayfa açık kaldıkça basıştan önceki hâliyle durur
  const [basilan, setBasilan] = useState<Record<string, YapilacakSatiri>>({});
  const liste = useMemo(() => unutulanlar((satirlar || []).map(s => basilan[satirKimligi(s)] || s), new Date()), [satirlar, basilan]);
  return (
    <Kutu baslik="Unutulanlar" yan={<span className={`shrink-0 text-[13px] ${IKINCIL}`}>Her pazartesi</span>}>
      {!liste.length && <p className={`text-[15px] leading-relaxed ${IKINCIL}`}>{satirlar ? '14 gündür dokunulmayan iş yok.' : neden}</p>}
      <ul>
        {liste.map(({ satir: s, gun }) => {
          const k = satirKimligi(s);
          return (
            <li key={k} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0 border-t border-[#CFC5B4]/60 dark:border-[#3A3A3A] first:border-t-0">
              <button type="button" onClick={() => onSatir(s.code)} className="flex-1 min-w-0 min-h-11 text-left cursor-pointer hover:opacity-80">
                <span className={`block text-[15px] font-semibold leading-snug line-clamp-2 break-words ${YAZI}`}>{s.title}</span>
                <span className={`block text-[13px] ${IKINCIL}`}>{gun} gündür dokunulmadı</span>
              </button>
              <button type="button" disabled={!!basilan[k]} className={`${DUGME_SADE} shrink-0`}
                onClick={() => { setBasilan(b => ({ ...b, [k]: s })); tablo.satir(k, gonderDegisikligi(new Date(), s), true); }}>{basilan[k] ? 'Hatırlatıldı' : 'Hatırlat'}</button>
            </li>
          );
        })}
      </ul>
    </Kutu>
  );
};
