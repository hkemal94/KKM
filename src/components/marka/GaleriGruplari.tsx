import React, { useMemo, useState } from 'react';
import { ChevronDown, Images } from 'lucide-react';
import type { Item } from '../../types';
import { GorselImg } from '../GorselImg';
import { markaGaleriGruplari, bagliKayit, type MarkaGaleriGrubu } from '../../lib/galeriBaglari';

/**
 * Marka sayfasında galeri grupları (2 Aralık, KKM gezisi not 20). Markaya,
 * droplarına, ürünlerine (çatı markada kurumlara da) bağlı galeri görselleri
 * gruplanır: grup görselin adından / etiketinden ya da bağlı kaydın adından
 * gelir (`src/lib/galeriBaglari.ts`); tahmin edilemeyen "Gruplanmamış"ta.
 * "Reddedilen" katlı ve sönük başlar. Yalnız okur, kayda yazmaz.
 */

const Grup: React.FC<{ grup: MarkaGaleriGrubu; items: Item[]; onGorsel?: (g: Item) => void }> = ({ grup, items, onGorsel }) => {
  const [acik, setAcik] = useState(!grup.reddedilen);
  return (
    <div className={`border-t border-[#CFC5B4]/60 dark:border-[#2C3C72] ${grup.reddedilen ? 'opacity-55 col-span-full' : ''}`}>
      <button
        type="button"
        onClick={() => setAcik(a => !a)}
        aria-expanded={acik}
        className="w-full flex items-center justify-between gap-2 py-1.5 text-left cursor-pointer"
      >
        <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#6A5E4C] dark:text-[#A6B0C9]">
          {grup.ad} <span className="font-normal">({grup.gorseller.length})</span>
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-[#6A5E4C] dark:text-[#A6B0C9] transition-transform ${acik ? 'rotate-180' : ''}`} />
      </button>
      {acik && (
        <div className={`grid gap-2 pb-2 ${grup.reddedilen ? 'grid-cols-3 sm:grid-cols-6 lg:grid-cols-9' : 'grid-cols-3'}`}>
          {grup.gorseller.map(g => {
            const bagli = bagliKayit(g, items);
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => onGorsel?.(g)}
                title={`${g.title}${bagli ? ` · ${bagli.title}` : ''}`}
                className={`text-left rounded-lg border border-[#CFC5B4] dark:border-[#2C3C72] bg-[#F3EFE8] overflow-hidden
                  ${onGorsel ? 'cursor-pointer hover:border-[#F26B6F]' : 'cursor-default'} ${grup.reddedilen ? 'grayscale' : ''}`}
              >
                <GorselImg src={g.images?.[0]} alt={g.title} loading="lazy" className="w-full object-contain" style={{ height: 84, padding: 4 }} />
                <span className="block px-1.5 py-1 text-[9px] font-mono truncate bg-[#FAF8F5] dark:bg-[#13204A] text-[#0E1C4F] dark:text-[#F3EFE8]">
                  {g.title}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const GaleriGruplari: React.FC<{
  markaId: string;
  items: Item[];
  /** Galeriyi açar (görsele basınca) */
  onGaleri?: () => void;
}> = ({ markaId, items, onGaleri }) => {
  const gruplar = useMemo(() => markaGaleriGruplari(markaId, items), [markaId, items]);
  const toplam = gruplar.reduce((t, g) => t + g.gorseller.length, 0);
  return (
    <section className="bg-white dark:bg-[#13204A]/60 border border-[#CFC5B4] dark:border-[#2C3C72] p-4 rounded-xl space-y-1">
      <div className="flex items-center justify-between gap-2 pb-1">
        <h4 className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#6A5E4C] dark:text-[#A6B0C9] tracking-wider font-bold">
          <Images className="w-3.5 h-3.5" /> Galerideki varlıklar ({toplam})
        </h4>
        {onGaleri && (
          <button type="button" onClick={onGaleri} className="text-[10px] font-mono text-[#F26B6F] cursor-pointer">
            Galeride bağla →
          </button>
        )}
      </div>
      {toplam === 0 ? (
        <p className="text-[11px] text-stone-500 dark:text-stone-400 italic">
          Bu markaya ya da droplarına bağlı galeri görseli yok. Galeri → "Bağsız" süzgecinden bağlanır.
        </p>
      ) : (
        <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
          {gruplar.map(g => <Grup key={g.kod} grup={g} items={items} onGorsel={onGaleri ? () => onGaleri() : undefined} />)}
        </div>
      )}
    </section>
  );
};
