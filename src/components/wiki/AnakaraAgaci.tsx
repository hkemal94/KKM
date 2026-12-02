import React from 'react';
import type { AnakaraAgaci as AgacVerisi, CozulmusDugum } from '../../lib/anakaraHiyerarsisi';

/**
 * Ada dışı gerçek yerlerin idari ağacı (Kemal, 2 Aralık). Yalnız okur:
 * maddesi olan ad tıklanır, olmayan düz yazı kalır. Veri
 * `src/lib/anakaraHiyerarsisi.ts`'teki tablodan gelir.
 */

const Dugum: React.FC<{ d: CozulmusDugum; onNavigate: (id: string) => void }> = ({ d, onNavigate }) => {
  // Altında hiç madde olmayan, kendisi de madde olmayan dal gösterilmez
  const dolu = (x: CozulmusDugum): boolean => !!x.madde || x.alt.some(dolu);
  if (!dolu(d)) return null;
  const altlar = d.alt.filter(dolu);
  return (
    <li>
      <span className="inline-flex items-baseline gap-1.5">
        {d.madde ? (
          <button
            type="button"
            onClick={() => onNavigate(d.madde!.id)}
            className="text-[13px] px-2 py-0.5 rounded border border-bej/50 dark:border-lacivert-600/50 text-lacivert dark:text-krem hover:border-kiremit dark:hover:border-kiremit transition-colors"
          >
            {d.madde.title}
          </button>
        ) : (
          <span className="text-[12px] font-mono uppercase tracking-[0.08em] text-gri dark:text-bej/85">{d.ad}</span>
        )}
        {d.not && <span className="text-[11px] italic text-gri dark:text-bej/85">({d.not})</span>}
      </span>
      {altlar.length > 0 && (
        <ul className={`mt-1.5 ml-2 pl-3 border-l border-bej/50 dark:border-lacivert-600/50 ${
          // Alt dalı olmayan kardeşler yan yana dizilir (kompakt)
          altlar.every(a => a.alt.length === 0) ? 'flex flex-wrap gap-1.5' : 'space-y-1.5'}`}>
          {altlar.map(a => <Dugum key={a.ad} d={a} onNavigate={onNavigate} />)}
        </ul>
      )}
    </li>
  );
};

export const AnakaraAgaci: React.FC<{ agac: AgacVerisi; onNavigate: (id: string) => void }> = ({ agac, onNavigate }) => (
  <div className="space-y-3">
    <ul className="space-y-1.5">
      <Dugum d={agac.kok} onNavigate={onNavigate} />
    </ul>
    {agac.diger.length > 0 && (
      <div>
        <span className="block text-[12px] font-mono uppercase tracking-[0.08em] text-gri dark:text-bej/85 mb-1.5">Diğer</span>
        <ul className="flex flex-wrap gap-1.5">
          {agac.diger.map(i => (
            <li key={i.id}>
              <button
                type="button"
                onClick={() => onNavigate(i.id)}
                className="text-[13px] px-2 py-0.5 rounded border border-bej/50 dark:border-lacivert-600/50 text-lacivert dark:text-krem hover:border-kiremit dark:hover:border-kiremit transition-colors"
              >
                {i.title}
              </button>
            </li>
          ))}
        </ul>
      </div>
    )}
  </div>
);

export default AnakaraAgaci;
