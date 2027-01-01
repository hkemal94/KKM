import React, { useEffect, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useMasaustu } from '../../kabuk/KatlanirBolum';
import { BAGLANTI, IKINCIL, KUTU, YAZI } from '../../anasayfa/stil';

export interface Oge {
  anahtar: string;
  baslik: string;
  /** Başlığın altında: "Viki, onay" */
  alt: string;
  resim?: React.ReactNode;
  /** Ayrıntının en üstünde, başlığın üstündeki küçük yazı */
  ust?: string;
  ayrinti: () => React.ReactNode;
}

/**
 * Bilgisayarda solda liste, sağda açık satır; telefonda önce liste, dokununca satır. Telefonun geri hareketi listeye döner:
 * satır açılınca geçmişe işaretli bir adım eklenir (`StudyoPaneli.tsx` ile aynı yol).
 */
const ISARET = 'onayAyrintisi';
const isaretli = (d: unknown) => !!d && typeof d === 'object' && (d as Record<string, unknown>)[ISARET] === true;

export const IkiSutun: React.FC<{ ogeler: Oge[]; acik: string | null; onAc: (k: string | null) => void }> = ({ ogeler, acik, onAc }) => {
  const masa = useMasaustu();
  const secili = ogeler.find(o => o.anahtar === acik) ?? (masa ? ogeler[0] : undefined);
  const acRef = useRef(onAc), bas = useRef<HTMLDivElement>(null), ilk = useRef(true);
  acRef.current = onAc;
  useEffect(() => {
    const geri = (e: PopStateEvent) => { if (!isaretli(e.state)) acRef.current(null); };
    window.addEventListener('popstate', geri);
    return () => window.removeEventListener('popstate', geri);
  }, []);
  // Telefonda satır değişince başından okunsun
  useEffect(() => { if (ilk.current) ilk.current = false; else if (!masa && secili) window.scrollTo({ top: 0 }); }, [secili?.anahtar, masa]);
  const ac = (k: string) => {
    if (!masa && !isaretli(history.state)) history.pushState({ ...(history.state as object | null), [ISARET]: true }, '', location.pathname + location.search);
    onAc(k);
  };
  const kapat = () => { if (isaretli(history.state)) history.back(); else onAc(null); };
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:grid-cols-[360px_minmax(0,1fr)] lg:gap-4 items-start">
      {(masa || !secili) && (
        <ul className="space-y-2">
          {ogeler.map(o => {
            const bu = o === secili;
            return (
              <li key={o.anahtar}>
                <button type="button" aria-current={bu || undefined} onClick={() => ac(o.anahtar)}
                  className={`w-full min-h-16 flex items-center gap-3 px-4 py-3 rounded-[18px] border-2 text-left cursor-pointer bg-[#FAF8F5] dark:bg-[#262626] ${bu ? 'border-[#F26B6F]' : 'border-transparent hover:bg-[#F3EFE8] dark:hover:bg-[#303030]'}`}>
                  <span className="flex-1 min-w-0">
                    <span className={`block text-[15px] font-semibold leading-snug line-clamp-3 break-words ${YAZI}`}>{o.baslik}</span>
                    <span className={`block mt-0.5 text-[13px] leading-snug ${IKINCIL}`}>{o.alt}</span>
                  </span>
                  {o.resim}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {secili && (
        <div ref={bas} className={`${KUTU} max-lg:!p-0 max-lg:!bg-transparent max-lg:!border-0 lg:sticky lg:top-24`}>
          {!masa && <button type="button" onClick={kapat} className={`${BAGLANTI} !my-0 mb-2 inline-flex items-center gap-1.5`}><ArrowLeft className="w-4 h-4" aria-hidden /> Listeye dön</button>}
          <p className={`text-[13px] ${IKINCIL}`}>{secili.ust ?? secili.alt}</p>
          <h2 className={`mt-0.5 mb-4 text-[20px] lg:text-[22px] font-semibold leading-snug break-words ${YAZI}`}>{secili.baslik}</h2>
          <div key={secili.anahtar}>{secili.ayrinti()}</div>
        </div>
      )}
    </div>
  );
};
