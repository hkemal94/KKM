import React from 'react';
import { Link2, Sparkles } from 'lucide-react';
import type { Item } from '../../types';
import { adTahmini, hedefCinsi, HEDEF_CINSI_ADI, type HedefCinsi } from '../../lib/galeriBaglari';

/**
 * Galeri kartında "Markaya / drop'a bağla" (2 Aralık, KKM gezisi not 20).
 * Görselin adından gelen öneri yalnız bir düğmedir: Kemal basmadan bağlanmaz.
 * Seçici marka, kurum, drop ve ürünleri gruplu listeler.
 */

const CINSLER: HedefCinsi[] = ['drop', 'kurum', 'marka', 'urun'];

const HedefSecenekleri: React.FC<{ hedefler: Item[] }> = ({ hedefler }) => (
  <>
    {CINSLER.map(c => {
      const liste = hedefler.filter(h => hedefCinsi(h) === c);
      if (!liste.length) return null;
      return (
        <optgroup key={c} label={HEDEF_CINSI_ADI[c]}>
          {liste.map(h => <option key={h.id} value={h.id}>{h.title}</option>)}
        </optgroup>
      );
    })}
  </>
);

const SECICI = 'w-full text-[10px] font-mono bg-white dark:bg-[#17345A] text-[#0E1C4F] dark:text-[#F3EFE8] border border-[#CFC5B4] dark:border-[#2C3C72] rounded p-1 cursor-pointer';

export const GaleriBagSecici: React.FC<{
  gorsel: Item;
  hedefler: Item[];
  onBagla: (hedefId: string) => void;
}> = ({ gorsel, hedefler, onBagla }) => {
  const oneriler = adTahmini(gorsel, hedefler);
  return (
    <div className="mt-1.5 space-y-1">
      {oneriler.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="flex items-center gap-0.5 text-[9px] font-mono uppercase tracking-wider text-[#6A5E4C] dark:text-[#A6B0C9]"
                title="Görselin adından tahmin; basınca bağlanır">
            <Sparkles className="w-2.5 h-2.5" /> öneri
          </span>
          {oneriler.map(h => (
            <button
              key={h.id}
              type="button"
              onClick={() => onBagla(h.id)}
              title={`${HEDEF_CINSI_ADI[hedefCinsi(h)]}: ${h.title} kaydına bağla`}
              className="max-w-full text-left leading-tight px-1.5 py-0.5 text-[10px] font-mono rounded border border-dashed
                         border-[#F26B6F] text-[#F26B6F] hover:bg-[#F26B6F]/10 cursor-pointer"
            >
              {h.title} <span className="opacity-60">· {HEDEF_CINSI_ADI[hedefCinsi(h)].toLocaleLowerCase('tr')}</span>
            </button>
          ))}
        </div>
      )}
      <label className="flex items-center gap-1">
        <Link2 className="w-3 h-3 shrink-0 text-[#F26B6F]" />
        <select
          value=""
          onChange={e => { if (e.target.value) onBagla(e.target.value); }}
          className={SECICI}
          aria-label="Markaya / drop'a bağla"
        >
          <option value="">Markaya / drop'a bağla…</option>
          <HedefSecenekleri hedefler={hedefler} />
        </select>
      </label>
    </div>
  );
};

/** Bağsız süzgecinde toplu bağlama çubuğu */
export const TopluBagCubugu: React.FC<{
  secili: number;
  toplam: number;
  hedefler: Item[];
  onHepsiniSec: () => void;
  onBagla: (hedefId: string) => void;
}> = ({ secili, toplam, hedefler, onHepsiniSec, onBagla }) => (
  <div className="mb-3 flex flex-wrap items-center gap-2 px-3 py-2 rounded-lg border border-[#CFC5B4] dark:border-[#2C3C72]
                  bg-[#F3EFE8] dark:bg-[#17345A] text-[11px] font-mono text-[#6A5E4C] dark:text-[#A6B0C9]">
    <button type="button" onClick={onHepsiniSec} className="underline underline-offset-2 hover:text-[#F26B6F] cursor-pointer">
      {secili === toplam ? 'Seçimi kaldır' : `Hepsini seç (${toplam})`}
    </button>
    <span>{secili} seçili</span>
    <select
      value=""
      disabled={!secili}
      onChange={e => { if (e.target.value) onBagla(e.target.value); }}
      className={`${SECICI} !w-auto max-w-[16rem] disabled:opacity-40 disabled:cursor-default`}
      aria-label="Seçilenleri bağla"
    >
      <option value="">Seçilenleri bağla…</option>
      <HedefSecenekleri hedefler={hedefler} />
    </select>
  </div>
);
