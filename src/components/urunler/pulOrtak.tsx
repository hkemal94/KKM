import React, { useEffect, useId, useState } from 'react';
import { gorselAdresi } from '../../lib/geceTuru';
import type { PulTasarimDurumu } from '../../lib/pullar';

/** Pullar sayfasının ve Onay panosunun ortak parçaları: pulun resmi ve kodla çizilen pul */

/**
 * Ajansın taslak görselleri ana dala girmez, bu dalda durur (gece turuyla aynı dal).
 * Pulun resmi önce burada, yoksa ana dalda aranır (17 Kasım, Kemal: "KKM o daldan da okusun").
 */
const PUL_GORSEL_DALLARI = ['gece-turu-gorseller', 'main'];

/** Pulun küçük resmi: tam adres olduğu gibi; ajansın deposundaki yol anahtarla indirilir */
export function useResim(anahtar: string | null, gorsel?: string): string | null {
  const [adres, setAdres] = useState<string | null>(null);
  useEffect(() => {
    setAdres(null);
    if (!gorsel) return;
    if (/^https?:\/\//.test(gorsel)) { setAdres(gorsel); return; }
    if (!anahtar) return;
    let iptal = false;
    const yol = gorsel.replace(/^\/+/, '');
    PUL_GORSEL_DALLARI.reduce<Promise<string>>(
      (onceki, dal) => onceki.catch(() => gorselAdresi(anahtar, dal, yol)),
      Promise.reject(new Error('dal yok')),
    ).then(a => { if (!iptal) setAdres(a); }).catch(() => undefined);
    return () => { iptal = true; };
  }, [anahtar, gorsel]);
  return adres;
}

// Ölçüler pul biriminde; ekrandaki boyutu sınıf verir
const OLCU = { kucuk: { en: 50, boy: 60, pay: 6.5 }, buyuk: { en: 66, boy: 80, pay: 7 } };

function tirtiklar(en: number, boy: number, r = 2.1, aralik = 6.2) {
  const d: Array<[number, number]> = [];
  const yatay = Math.max(2, Math.round(en / aralik)), dikey = Math.max(2, Math.round(boy / aralik));
  for (let i = 0; i < yatay; i++) { const x = ((i + 0.5) * en) / yatay; d.push([x, 0], [x, boy]); }
  for (let i = 0; i < dikey; i++) { const y = ((i + 0.5) * boy) / dikey; d.push([0, y], [en, y]); }
  return d.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill="#000" />);
}

/** Kodla çizilen pul: tırtıklı kenar, ince çerçeve; resim varsa içinde */
export const PulCizimi: React.FC<{ durum: PulTasarimDurumu; buyuk?: boolean; resim?: string | null; soluk?: boolean; className?: string }> = ({ durum, buyuk, resim, soluk, className = '' }) => {
  const id = useId().replace(/:/g, '');
  const o = buyuk ? OLCU.buyuk : OLCU.kucuk;
  const ic = { x: o.pay, y: o.pay, w: o.en - 2 * o.pay, h: o.boy - 2 * o.pay };
  const tasarli = durum !== 'tasarlanmadi';
  const zemin = tasarli ? '#F3EFE8' : '#4A5478';
  const cizgi = tasarli ? '#0E1C4F' : '#7983A6';
  const sus = 3.2;
  return (
    <svg viewBox={`0 0 ${o.en} ${o.boy}`} className={`${className} ${soluk ? 'opacity-45' : ''}`} aria-hidden="true">
      <defs>
        <mask id={`t-${id}`}>
          <rect width={o.en} height={o.boy} fill="#fff" />
          {tirtiklar(o.en, o.boy)}
        </mask>
      </defs>
      <rect width={o.en} height={o.boy} fill={zemin} mask={`url(#t-${id})`} />
      {resim && <image href={resim} x={ic.x} y={ic.y} width={ic.w} height={ic.h} preserveAspectRatio="xMidYMid slice" />}
      <rect x={ic.x} y={ic.y} width={ic.w} height={ic.h} fill="none" stroke={cizgi} strokeWidth={0.8} />
      {buyuk && (
        <>
          <rect x={ic.x + sus} y={ic.y + sus} width={ic.w - 2 * sus} height={ic.h - 2 * sus} fill="none" stroke={cizgi} strokeWidth={0.6} />
          {[[ic.x, ic.y], [ic.x + ic.w, ic.y], [ic.x, ic.y + ic.h], [ic.x + ic.w, ic.y + ic.h]].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y - 2.2} L${x + 2.2} ${y} L${x} ${y + 2.2} L${x - 2.2} ${y} Z`} fill={cizgi} />
          ))}
        </>
      )}
    </svg>
  );
};

