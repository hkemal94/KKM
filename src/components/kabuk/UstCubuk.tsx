import React from 'react';
import { ArrowLeft, Moon, Search, Sun } from 'lucide-react';

/**
 * Üst çubuk (2 Kasım): her sayfada, telefonda da masaüstünde de. Arama, zil,
 * karanlık / aydınlık. Telefonda geri oku, logo ve Yaz tuşu da burada; Yaz
 * aramanın yanında (9 Aralık, Kemal; masaüstünde Yaz sol çubukta). Telefonda
 * düğmeler arası dar tutulur; uzun sayfa adı kesilmez, iki satıra iner (23 Aralık). Her düğme 44 px. Logo telefonda
 * yalnız ana sayfada (öbür sayfalarda geri oku var; Ana sayfa alt menüde).
 */
export function UstCubuk({ geriVar, onGeri, onAnaSayfa, logo, grupAdi, sayfaAdi, onAra, yaz, zil, koyu, onTema }: {
  geriVar: boolean;
  onGeri: () => void;
  onAnaSayfa: () => void;
  logo: React.ReactNode;
  grupAdi: string;
  sayfaAdi: string;
  onAra: () => void;
  /** Yaz tuşu; yalnız telefonda görünür */
  yaz: React.ReactNode;
  zil: React.ReactNode;
  koyu: boolean;
  onTema: () => void;
}) {
  const TemaSimgesi = koyu ? Sun : Moon;
  return (
    <header className="sticky top-0 z-30 flex items-center gap-1 lg:gap-2 px-3 lg:px-6 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 bg-[#F3EFE8]/95 dark:bg-[#262626]/95 backdrop-blur-xs border-b border-[#CFC5B4] dark:border-[#3A3A3A]">
      {geriVar && (
        <button type="button" onClick={onGeri} aria-label="Geri" className="lg:hidden -ml-1 w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-[#0E1C4F] dark:text-[#ECECEA] cursor-pointer active:bg-[#E4DCCD] dark:active:bg-[#2F2F2F]">
          <ArrowLeft className="w-5 h-5" />
        </button>
      )}
      {/* Telefonda logo yalnız ana sayfada; öbür sayfalarda yerini geri oku alır (Ana sayfa alt menüde), sayfa adı sığsın */}
      {!geriVar && <button type="button" onClick={onAnaSayfa} aria-label="Ana sayfa" className="lg:hidden mr-1 shrink-0 cursor-pointer">{logo}</button>}
      <span className="flex-1 min-w-0 leading-tight">
        <span className="block leading-none lg:leading-tight mb-px text-[12px] font-bold uppercase tracking-[0.1em] text-[#6A5E4C] dark:text-[#B8B6B2] truncate">{grupAdi}</span>
        <span className="block font-bold text-[15px] leading-[1.1] text-balance lg:truncate lg:text-[16px] lg:leading-tight">{sayfaAdi}</span>
      </span>
      <button type="button" onClick={onAra} className="hidden lg:flex items-center gap-2 w-56 px-3 py-2 rounded-xl border border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#FAF8F5] dark:bg-[#262626] text-[12px] text-[#6A5E4C] dark:text-[#B8B6B2] hover:border-[#F26B6F] cursor-pointer">
        <Search className="w-3.5 h-3.5" /> Ara <kbd className="ml-auto text-[10px]">⌘K</kbd>
      </button>
      <button type="button" onClick={onAra} title="Ara" aria-label="Ara" className="lg:hidden w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-[#6A5E4C] dark:text-[#B8B6B2] cursor-pointer">
        <Search className="w-[18px] h-[18px]" />
      </button>
      <div className="lg:hidden flex">{yaz}</div>
      {zil}
      <button type="button" onClick={onTema} aria-label="Aydınlık / karanlık" title={koyu ? 'Aydınlık' : 'Karanlık'} className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-[#6A5E4C] dark:text-[#B8B6B2] cursor-pointer hover:text-[#0E1C4F] dark:hover:text-white">
        <TemaSimgesi className="w-[18px] h-[18px]" />
      </button>
    </header>
  );
}

export default UstCubuk;
