import React from 'react';
import { alanNoktasi, sayiYazisi, type Alan } from './alanlar';

export const SOL_SATIR = 'relative w-full min-h-[46px] rounded-[13px] flex items-center gap-3 px-3 text-left text-[15px] font-medium text-[#C3CADC] dark:text-[#B8B6B2] hover:text-white hover:bg-white/5 cursor-pointer [&>svg]:w-5 [&>svg]:h-5';

/** Bilgisayardaki sol menü: hep açık ve yazılı (28 Aralık, Kemal; eskiden ince simge çubuğuydu, üstüne gelince sayfayı örtüyordu) */
export function SolMenu<S extends string>({ alanlar, aktif, logo, onAna, onGit, alt }: {
  alanlar: Array<Alan<S>>; aktif?: string; logo: React.ReactNode; onAna: () => void; onGit: (a: Alan<S>) => void; alt: React.ReactNode;
}) {
  const satir = (a: Alan<S>) => {
    const Simge = a.simge, bu = a.id === aktif;
    return (
      <button key={a.id} type="button" onClick={() => onGit(a)} aria-current={bu ? 'page' : undefined}
        aria-label={a.sayi ? `${a.ad}, ${a.sayi} iş` : a.ad} className={`${SOL_SATIR} ${bu ? '!text-white bg-white/10 dark:!bg-[#303030]' : ''}`}>
        <Simge className={`w-5 h-5 shrink-0 ${bu ? 'text-[#F26B6F]' : ''}`} />
        <span className="flex-1 min-w-0 whitespace-nowrap">{a.ad}</span>
        {a.sayi ? <span className="min-w-6 h-6 px-1.5 rounded-full grid place-items-center bg-[#D6484C] text-white text-[13px] font-semibold tabular-nums">{sayiYazisi(a.sayi)}</span>
          : alanNoktasi(a) && <span className="w-2 h-2 rounded-full bg-[#F26B6F]" />}
      </button>
    );
  };
  return (
    <nav aria-label="Ana menü" className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-64 flex-col gap-1 px-3.5 pt-[22px] pb-4 overflow-y-auto [scrollbar-width:thin] bg-[#0E1C4F] dark:bg-[#161616]">
      <button type="button" onClick={onAna} aria-label="Ana sayfa" className="flex items-center gap-2.5 px-2.5 mb-4 cursor-pointer text-left">
        {logo}<span className="text-[17px] font-semibold text-white">KKM</span>
      </button>
      {alanlar.filter(a => !a.sonda).map(satir)}
      <div className="mt-auto pt-4 flex flex-col gap-1">
        {alanlar.filter(a => a.sonda).map(satir)}
        {alt}
      </div>
    </nav>
  );
}
