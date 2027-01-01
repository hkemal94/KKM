import React from 'react';
import type { Alan } from './alanlar';

/** Alanın sayfaları, sayfanın en üstünde yan yana (ör. Düzada: Viki · Harita · Görünümler); tek sayfalı alanda yok */
export function AlanSekmeleri<S extends string>({ alan, aktif, onGit }: { alan?: Alan<S>; aktif: string; onGit: (id: S) => void }) {
  if (!alan || alan.sayfalar.length < 2) return null;
  return (
    <nav aria-label={alan.ad} className="flex gap-2 overflow-x-auto [scrollbar-width:none] px-4 lg:px-9 pt-3 lg:pt-0 lg:pb-1">
      {alan.sayfalar.map(s => (
        <button key={s.id} type="button" onClick={() => onGit(s.id)} aria-current={aktif === s.id ? 'page' : undefined}
          className={`shrink-0 min-h-11 px-4 rounded-[13px] text-[14px] font-semibold cursor-pointer inline-flex items-center gap-2 ${aktif === s.id
            ? 'bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8]'
            : 'bg-[#FAF8F5] dark:bg-[#262626] text-[#6A5E4C] dark:text-[#B8B6B2] hover:text-[#0E1C4F] dark:hover:text-white'}`}>
          {s.ad}{s.nokta && <span className="w-2 h-2 rounded-full bg-[#F26B6F]" />}
        </button>
      ))}
    </nav>
  );
}
