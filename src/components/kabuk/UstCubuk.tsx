import React from 'react';
import { ArrowLeft, Moon, Search, Sun } from 'lucide-react';

/**
 * Üst çubuk: sayfanın adı (1 Ocak 2027'den beri yalnız burada; ana sayfada günün tarihi), tek arama kutusu, zil,
 * karanlık / aydınlık. Telefonda geri oku, logo (yalnız ana sayfada) ve Yaz da burada; ana sayfada arama ikinci
 * satırda tam genişlikte, öbür sayfalarda simge. Uzun ad kesilmez, iki satıra iner. Her düğme 44 px.
 */
const YUVARLAK = 'w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-[#6A5E4C] dark:text-[#B8B6B2] cursor-pointer hover:text-[#0E1C4F] dark:hover:text-white';

export function UstCubuk({ geriVar, onGeri, onAnaSayfa, logo, sayfaAdi, onAra, yaz, zil, koyu, onTema }: {
  geriVar: boolean;
  onGeri: () => void;
  onAnaSayfa: () => void;
  logo: React.ReactNode;
  sayfaAdi: string;
  onAra: () => void;
  /** Yaz tuşu; yalnız telefonda görünür */
  yaz: React.ReactNode;
  zil: React.ReactNode;
  koyu: boolean;
  onTema: () => void;
}) {
  const TemaSimgesi = koyu ? Sun : Moon;
  const arama = (sinif: string) => (
    <button type="button" onClick={onAra} className={`items-center gap-2.5 min-h-12 px-4 rounded-[15px] bg-[#FAF8F5] dark:bg-[#262626] border border-[#CFC5B4]/60 dark:border-transparent text-[15px] text-[#6A5E4C] dark:text-[#B8B6B2] hover:text-[#0E1C4F] dark:hover:text-white cursor-pointer ${sinif}`}>
      <Search className="w-[18px] h-[18px]" /> KKM'de ara
    </button>
  );
  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center gap-x-1 gap-y-2 lg:gap-x-3 px-4 lg:px-9 pt-[max(0.5rem,env(safe-area-inset-top))] lg:pt-5 pb-2 lg:pb-4 bg-[#F3EFE8]/95 dark:bg-[#1C1C1C]/95 backdrop-blur-xs">
      {geriVar && (
        <button type="button" onClick={onGeri} aria-label="Geri" className={`lg:hidden -ml-2 ${YUVARLAK}`}>
          <ArrowLeft className="w-5 h-5" />
        </button>
      )}
      {!geriVar && <button type="button" onClick={onAnaSayfa} aria-label="Ana sayfa" className="lg:hidden mr-2 shrink-0 cursor-pointer">{logo}</button>}
      <h1 className="flex-1 min-w-0 font-semibold text-[19px] lg:text-[30px] leading-[1.15] tracking-[-.02em] text-balance text-[#0E1C4F] dark:text-[#ECECEA]">{sayfaAdi}</h1>
      {arama('hidden lg:flex w-72 xl:w-96')}
      {geriVar && <button type="button" onClick={onAra} title="Ara" aria-label="Ara" className={`lg:hidden ${YUVARLAK}`}><Search className="w-[18px] h-[18px]" /></button>}
      <div className="lg:hidden flex">{yaz}</div>
      {zil}
      <button type="button" onClick={onTema} aria-label="Aydınlık / karanlık" title={koyu ? 'Aydınlık' : 'Karanlık'} className={YUVARLAK}>
        <TemaSimgesi className="w-[18px] h-[18px]" />
      </button>
      {!geriVar && arama('flex lg:hidden w-full')}
    </header>
  );
}

export default UstCubuk;
