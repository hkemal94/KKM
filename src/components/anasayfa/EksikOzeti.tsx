import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { Eksik } from '../../lib/eksikler';
import { IKINCIL, KUTU, YAZI } from './stil';

/** Vikinin eksikleri, en çok işi olan üstte (Düzada → Eksikler). Satıra basınca Eksikler sayfası o liste açık gelir. */
export const EksikOzeti: React.FC<{ eksikler: Eksik[]; onAc: (anahtar: string | null) => void }> = ({ eksikler, onAc }) => (
  <section aria-label="Eksikler" className={KUTU}>
    {!eksikler.length && <p className={`text-[14px] ${IKINCIL}`}>Takip edilen eksik kalmadı.</p>}
    <ul>
      {[...eksikler].sort((a, b) => b.sayi - a.sayi).map(e => (
        <li key={e.anahtar} className="border-t border-[#CFC5B4]/60 dark:border-[#3A3A3A] first:border-t-0">
          <button type="button" onClick={() => onAc(e.anahtar)} className="w-full min-h-14 flex items-center gap-4 py-3 text-left cursor-pointer">
            <b className="w-12 shrink-0 text-[20px] font-semibold text-[#D6484C] dark:text-[#F26B6F] tabular-nums">{e.sayi}</b>
            <span className="flex-1 min-w-0">
              <span className={`block text-[15px] font-semibold leading-snug ${YAZI}`}>{e.baslik}</span>
              <span className={`block mt-0.5 text-[13px] leading-snug ${IKINCIL}`}>{e.aciklama}</span>
            </span>
            <ChevronRight className={`w-5 h-5 shrink-0 ${IKINCIL}`} aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  </section>
);
