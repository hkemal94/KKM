import React, { useState } from 'react';
import { secenekleriAyir, secenekNotu } from '../../../lib/anaSayfa';
import { gonderDegisikligi, kemalAdimi, NOT_SINIRI, type SatirDegisikligi, type YapilacakSatiri } from '../../../lib/yapilacaklar';
import { DUGME_ANA, DUGME_SADE, IC_KUTU, IKINCIL, YAZI } from '../../anasayfa/stil';

/** Not kutusu ve Gönder; ana sayfa ile Onay bekleyenler aynı kutuyu kullanır */
export const NotKutusu: React.FC<{ ilk?: string; yer: string; etiket: string; mesgul?: boolean; sade?: boolean; onGonder: (not: string) => void }> = ({ ilk = '', yer, etiket, mesgul, sade, onGonder }) => {
  const [not, setNot] = useState(ilk);
  return (
    <div className="flex flex-wrap gap-2 items-end">
      <textarea value={not} onChange={e => setNot(e.target.value)} maxLength={NOT_SINIRI} rows={2} aria-label={etiket} placeholder={yer}
        className={`flex-1 min-w-[200px] px-4 py-3 rounded-[13px] text-[16px] lg:text-[14px] leading-snug resize-y border border-[#CFC5B4] dark:border-[#3A3A3A] bg-white dark:bg-[#1C1C1C] ${YAZI} placeholder:text-[#6A5E4C] dark:placeholder:text-[#B8B6B2] focus:outline-hidden focus:border-[#F26B6F]`} />
      <button type="button" disabled={mesgul || !not.trim()} onClick={() => onGonder(not.trim())} className={`${sade ? DUGME_SADE : DUGME_ANA} max-sm:w-full`}>Gönder</button>
    </div>
  );
};

/** Satırın seçenekleri ve not kutusu. Seçeneğe basınca cevap nota yazılır ve satır ajansa gider; `ne`: bildirimde okunacak cevap */
export const CevapDugmeleri: React.FC<{ s: YapilacakSatiri; onIslem: (d: SatirDegisikligi, ne: string) => void }> = ({ s, onIslem }) => {
  const { secenekler } = secenekleriAyir(s.desc);
  const gonder = (not: string, ne: string) => onIslem({ comment: not.slice(0, NOT_SINIRI), ...gonderDegisikligi(new Date(), s) }, ne);
  return (
    <div className="space-y-2">
      {secenekler.map(x => (
        <button key={x.no} type="button" onClick={() => gonder(secenekNotu(x, s.comment), x.metin)}
          className={`w-full min-h-12 px-4 py-2.5 rounded-[13px] text-left text-[14px] font-medium leading-snug break-words ${IC_KUTU} ${YAZI} hover:bg-[#E4DCCD] dark:hover:bg-[#3A3A3A] cursor-pointer`}>
          {x.metin}{x.onerilen && <span className={`block text-[13px] font-normal ${IKINCIL}`}>Önerimiz</span>}
        </button>
      ))}
      <NotKutusu ilk={s.comment} yer={secenekler.length ? 'Kendi cevabını yaz' : 'Cevabını yaz'} etiket={`${s.title}: notun`} onGonder={n => gonder(n, n)} />
    </div>
  );
};

/** Satırın adımı ve sorusu (seçenekler düğmelerde) */
export const SoruYazisi: React.FC<{ s: YapilacakSatiri }> = ({ s }) => {
  const adim = kemalAdimi(s), { soru } = secenekleriAyir(s.desc);
  return (
    <>
      {adim && <p className={`text-[14px] leading-relaxed break-words ${YAZI}`}>{adim}</p>}
      {soru && <p className={`text-[14px] leading-relaxed whitespace-pre-line break-words ${adim ? IKINCIL : YAZI}`}>{soru}</p>}
    </>
  );
};
