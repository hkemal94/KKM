import React, { useMemo } from 'react';
import type { Item } from '../../types';
import { adaParcasi } from '../../lib/anaSayfa';
import { gunYaz } from '../../lib/ajanlar';
import { GorselImg } from '../GorselImg';
import { IKINCIL, KUTU, YAZI } from './stil';

/** Düzada'dan bir parça (28 Aralık, Kemal): her gün bir viki maddesi, kendi çizimi ve kendi ilk cümleleriyle. Uygun madde yoksa kutu yok. */
export const AdaParcasi: React.FC<{ items: Item[]; onAc: (item: Item) => void; className?: string }> = ({ items, onAc, className = '' }) => {
  const bugun = gunYaz(new Date());
  const p = useMemo(() => adaParcasi(items, new Date()), [items, bugun]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p) return null;
  return (
    <button type="button" onClick={() => onAc(p.item)} className={`${KUTU} !p-0 overflow-hidden flex flex-col text-left cursor-pointer group ${className}`}>
      <GorselImg src={p.gorsel} alt="" className="block w-full aspect-[4/3] lg:aspect-[21/9] xl:aspect-auto xl:flex-1 xl:min-h-[210px] xl:h-0 object-cover bg-[#F3EFE8]" />
      <span className="block px-[18px] py-[18px] lg:px-6 lg:py-5">
        <span className={`block text-[17px] lg:text-[19px] font-semibold leading-snug ${YAZI} group-hover:text-[#D6484C] dark:group-hover:text-[#F26B6F]`}>{p.item.title}</span>
        <span className={`block mt-1 text-[14px] leading-relaxed ${IKINCIL}`}>{p.yazi}</span>
      </span>
    </button>
  );
};
