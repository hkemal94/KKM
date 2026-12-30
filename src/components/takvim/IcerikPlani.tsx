import React, { useEffect, useState } from 'react';
import { icerikOku, VARSAYILAN } from '../../lib/icerikProfilleri';
import { icerikPlani, PLAN_ANAHTARSIZ, planHatasi, planYeri, type PlanSatiri } from '../../lib/icerikPlani';
import { GithubHatasi } from '../../lib/oyunAyarlari';
import { ASAMA_RENGI } from '../../lib/sosyal';
import { IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * Takvim'de ajansın içerik planı (30 Aralık). Dosya İçerik → Profiller'deki okuyucuyla okunur
 * (`icerikOku`); yalnız gösterilir, sürüklenmez, hiçbir yere yazılmaz. Mantık `lib/icerikPlani.ts`.
 */

/** `not`: plan ekranda yokken nedeni (okunuyor ya da okunamadı) */
export function useIcerikPlani(anahtar: string): { satirlar: PlanSatiri[]; not: string | null } {
  const [d, setD] = useState<{ satirlar: PlanSatiri[]; not: string | null }>({ satirlar: [], not: 'Ajansın içerik planı okunuyor…' });
  useEffect(() => {
    if (!anahtar) return;
    let iptal = false;
    icerikOku(anahtar)
      .then(v => {
        // Dosya bulunamayınca `icerikOku` varsayılanı döner; takvimde bu "boş" değil "okunamadı"dır
        if (v === VARSAYILAN) throw new GithubHatasi(404, '');
        if (!iptal) setD({ satirlar: icerikPlani(v), not: null });
      })
      .catch(e => { if (!iptal) setD({ satirlar: [], not: planHatasi(e) }); });
    return () => { iptal = true; };
  }, [anahtar]);
  return anahtar ? d : { satirlar: [], not: PLAN_ANAHTARSIZ };
}

/** Hazır ve Paylaşıldı düz kenarlı; Fikir ve Taslak kesik kenarlı ve soluk */
export const PlanCipi: React.FC<{ s: PlanSatiri; renk: string; ince?: boolean; onAc: () => void }> = ({ s, renk, ince, onAc }) => (
  <button type="button" onClick={onAc} title={`${s.asamaAdi} · ${s.baslik} · ${planYeri(s)}`}
    className={`block w-full min-w-0 text-left rounded-lg cursor-pointer hover:bg-white dark:hover:bg-[#2F2F2F] ${ince ? 'px-1.5 py-1' : 'min-h-11 px-3 py-2.5'} ${s.planli
      ? 'border-l-4 bg-[#FAF8F5] dark:bg-[#262626] shadow-[0_1px_2px_rgba(14,28,79,0.06)]'
      : 'border-[1.5px] border-dashed border-[#CFC5B4] dark:border-[#525252]'}`}
    style={s.planli ? { borderLeftColor: renk } : undefined}>
    <span className={`font-semibold leading-snug break-words line-clamp-2 ${s.planli ? YAZI : IKINCIL} ${ince ? 'text-[11px]' : 'text-[14px]'}`}>{s.baslik}</span>
    <span className={`flex flex-wrap items-center gap-1 mt-0.5 min-w-0 ${IKINCIL} ${ince ? 'text-[10px]' : 'text-[12px]'}`}>
      <span className={`font-bold px-1 rounded ${ASAMA_RENGI[s.asama === 'hazir' ? 'Onaylandı' : s.asama === 'paylasildi' ? 'Paylaşıldı' : 'Fikir']}`}>{s.asamaAdi}</span>
      <span className={`min-w-0 break-words ${ince ? 'line-clamp-2' : ''}`}>{planYeri(s)}</span>
    </span>
  </button>
);
