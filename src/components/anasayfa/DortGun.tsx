import React, { useEffect, useMemo, useState } from 'react';
import type { Item } from '../../types';
import { gunYaz } from '../../lib/ajanlar';
import { kisaTarih, ozelGunleriAyikla, type OzelGun } from '../../lib/ozelGunler';
import { takvimOlaylari } from '../../lib/takvim';
import { planYeri } from '../../lib/icerikPlani';
import { useIcerikPlani } from '../takvim/IcerikPlani';
import { Kutu } from './Kutu';
import { IC_KUTU, IKINCIL, YAZI } from './stil';

interface Satir { anahtar: string; yazi: string; renk: string; ek?: string; ac?: () => void; paylasim?: boolean }

const PAYLASIM = 'bg-[#F26B6F]', HAZIRLANAN = 'border-2 border-[#F26B6F]', DROP = 'bg-[#8FC4A8]', OZEL = 'bg-[#9E9C98]';

/**
 * Bugün ve sonraki üç gün (1 Ocak 2027, Kemal): paylaşımlar, drop çıkışları ve özel günler. Kaynakları Takvim'le aynı;
 * yalnız okur. Paylaşımı olmayan gün kesik kenarlıdır; içerik planı okunamadıysa "Paylaşım yok" denmez, nedeni yazar.
 */
export const DortGun: React.FC<{ items: Item[]; anahtar: string; onTakvim: () => void; onIcerik: (id: string) => void }> = ({ items, anahtar, onTakvim, onIcerik }) => {
  const [ozel, setOzel] = useState<OzelGun[]>([]);
  const plan = useIcerikPlani(anahtar);
  useEffect(() => {
    let iptal = false;
    fetch('/ozel-gunler.json', { cache: 'no-cache' }).then(y => y.json()).then(v => { if (!iptal) setOzel(ozelGunleriAyikla(v)); }).catch(() => { /* özel gün yazmaz */ });
    return () => { iptal = true; };
  }, []);
  const bugun = gunYaz(new Date());
  const gunler = useMemo(() => {
    const [y, a, g] = bugun.split('-').map(Number);
    return Array.from({ length: 4 }, (_, n) => {
      const d = new Date(y, a - 1, g + n), t = gunYaz(d);
      const satirlar: Satir[] = [
        ...ozel.filter(o => o.baslangic <= t && o.bitis >= t).map(o => ({ anahtar: `o${o.id}`, yazi: o.ad, renk: OZEL })),
        ...(takvimOlaylari(items, d.getFullYear(), d.getMonth()).get(t) || []).map(o => ({
          anahtar: `t${o.id}`, yazi: `${o.saat ? `${o.saat} ` : ''}${o.baslik}`, renk: o.tur === 'drop' ? DROP : PAYLASIM, paylasim: o.tur === 'gonderi', ...(o.tur === 'drop' ? { ek: 'Drop çıkışı' } : {}),
        })),
        ...plan.satirlar.filter(s => s.gun === t).map(s => ({
          anahtar: `p${s.id}`, yazi: s.baslik, renk: s.planli ? PAYLASIM : HAZIRLANAN, ek: [s.asamaAdi, planYeri(s)].filter(Boolean).join(' · '), ac: () => onIcerik(s.id), paylasim: s.planli,
        })),
      ];
      return { t, ad: n ? d.toLocaleDateString('tr-TR', { weekday: 'long' }) : 'Bugün', satirlar, bos: !plan.not && !satirlar.some(s => s.paylasim) };
    });
  }, [items, ozel, plan, bugun, onIcerik]);
  const son = gunler[3].t;
  const sonraki = plan.satirlar.filter(s => s.planli && s.gun > son).slice(0, 2);
  return (
    <Kutu baslik="Bugün ve sonraki üç gün" git={onTakvim} gitAdi="Takvimi aç">
      <div className="grid gap-3 grid-flow-col auto-cols-[62%] sm:auto-cols-[38%] lg:grid-flow-row lg:grid-cols-4 lg:auto-cols-auto max-lg:overflow-x-auto max-lg:-mx-[18px] max-lg:px-[18px] max-lg:scroll-px-[18px] max-lg:snap-x [scrollbar-width:none]">
        {gunler.map(g => (
          <div key={g.t} className={`snap-start min-h-[136px] min-w-0 rounded-2xl px-4 pt-3.5 pb-4 ${g.bos ? 'outline-[1.5px] outline-dashed -outline-offset-[1.5px] outline-[#CFC5B4] dark:outline-[#525252]' : IC_KUTU}`}>
            <div className="flex items-baseline justify-between gap-2 mb-2.5">
              <span className={`text-[15px] font-semibold ${YAZI}`}>{g.ad}</span>
              <span className={`text-[13px] whitespace-nowrap ${IKINCIL}`}>{kisaTarih(g.t)}</span>
            </div>
            <ul className="space-y-2">
              {g.satirlar.map(s => {
                const ic = <>
                  <span aria-hidden className={`w-2 h-2 mt-1.5 shrink-0 rounded-full ${s.renk}`} />
                  <span className="min-w-0 break-words"><span className="line-clamp-2">{s.yazi}</span>{s.ek && <span className={`block text-[13px] ${IKINCIL}`}>{s.ek}</span>}</span>
                </>;
                const sinif = `w-full flex gap-2.5 text-left text-[14px] leading-snug ${YAZI}`;
                return <li key={s.anahtar}>{s.ac ? <button type="button" onClick={s.ac} className={`${sinif} min-h-11 hover:text-[#D6484C] dark:hover:text-[#F26B6F] cursor-pointer`}>{ic}</button> : <div className={sinif}>{ic}</div>}</li>;
              })}
              {g.bos && <li className={`text-[14px] leading-snug ${IKINCIL}`}>Paylaşım yok</li>}
            </ul>
          </div>
        ))}
      </div>
      {(plan.not || sonraki.length > 0) && <p className={`mt-3.5 text-[13px] leading-relaxed ${IKINCIL}`}>{plan.not || `Sonra: ${sonraki.map(s => `${kisaTarih(s.gun)} ${s.baslik}`).join(', ')}`}</p>}
    </Kutu>
  );
};
