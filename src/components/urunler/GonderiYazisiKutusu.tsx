import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { gonderiYazisiCoz, kopyaMetni, onceIngilizce, type KopyaDili } from '../../lib/gonderiYazisi';
import { IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * Gönderinin yazısı ve kopyalama düğmeleri (24 Aralık): Türkçe, İngilizce, etiketler ayrı ayrı.
 * Hazır kartında, profil panosunda ve büyük görünümde aynı kutu. Yazıyı `lib/gonderiYazisi.ts` böler;
 * biçime uymayan yazı olduğu gibi görünür. Hiçbir yere yazmaz.
 */
export const GonderiYazisiKutusu: React.FC<{
  ozet: string;
  /** Büyük görünümün koyu zemini (iki temada da açık yazı) */
  koyu?: boolean;
  /** Uzun yazı kısalır, "devamı" ile açılır */
  kisalt?: boolean;
}> = ({ ozet, koyu, kisalt }) => {
  const y = useMemo(() => gonderiYazisiCoz(ozet), [ozet]);
  const [acik, setAcik] = useState(false);
  const [durum, setDurum] = useState<KopyaDili | 'olmadi' | null>(null);
  const saat = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(saat.current), []);

  const yazi = koyu ? 'text-[#F3EFE8]' : YAZI;
  const ikincil = koyu ? 'text-[#F3EFE8]/70' : IKINCIL;
  const kenar = koyu ? 'border-[#F3EFE8]/40' : 'border-[#CFC5B4] dark:border-[#3A3A3A]';
  const dolu = koyu ? 'bg-[#F3EFE8] text-[#0E1C4F] dark:text-[#1C1C1C] border-transparent' : 'bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8] border-transparent';
  const kis = kisalt && !acik ? 'line-clamp-3' : '';
  // "devamı" yalnız gerçekten kesilen yazıda
  const kutu = useRef<HTMLDivElement>(null);
  const [uzun, setUzun] = useState(false);
  useLayoutEffect(() => {
    const el = kutu.current;
    if (!el || !kisalt || acik) return;
    const olc = () => setUzun([...el.querySelectorAll('p[data-govde]')].some(p => p.scrollHeight > p.clientHeight + 1));
    olc();
    if (typeof ResizeObserver === 'undefined') return;
    const g = new ResizeObserver(olc);
    g.observe(el);
    return () => g.disconnect();
  }, [kisalt, acik, ozet]);

  const kopyala = async (dil: KopyaDili) => {
    window.clearTimeout(saat.current);
    try { await navigator.clipboard.writeText(kopyaMetni(y, dil)); setDurum(dil); } catch { setDurum('olmadi'); }
    saat.current = window.setTimeout(() => setDurum(null), 2500);
  };
  const dugme = (dil: KopyaDili, ad: string, ana = false) => (
    <button key={dil} type="button" onClick={() => void kopyala(dil)} aria-label={dil === 'hepsi' ? 'Yazının tamamını kopyala' : `${ad} yazıyı etiketleriyle kopyala`}
      className={`min-h-11 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border text-[12px] font-semibold whitespace-nowrap cursor-pointer hover:border-[#F26B6F] ${ana ? `flex-1 ${dolu}` : `${kenar} ${yazi}`}`}>
      {durum === dil ? <><Check className="w-3.5 h-3.5" /> Kopyalandı</> : <>{dil === 'hepsi' && <Copy className="w-3.5 h-3.5" />}{ad}</>}
    </button>
  );
  const bolum = (ad: string, dil: string, metin: string) => (
    <div>
      <span className={`block text-[11.5px] font-semibold ${ikincil}`}>{ad}</span>
      <p data-govde lang={dil} className={`text-[13px] leading-relaxed whitespace-pre-line break-words ${kis} ${yazi}`}>{metin}</p>
    </div>
  );

  if (!ozet.trim()) return null;
  return (
    <div ref={kutu} className="space-y-2">
      {y.not && <p className={`text-[12px] break-words ${ikincil}`}>Not: {y.not}</p>}
      {y.neZaman && <p className={`text-[12px] break-words ${ikincil}`}>Ne zaman: <b className={`font-semibold ${yazi}`}>{y.neZaman}</b></p>}
      {y.duz && <p data-govde className={`text-[13px] leading-relaxed whitespace-pre-line break-words ${kis} ${yazi}`}>{y.duz}</p>}
      {onceIngilizce(y) && y.en && bolum('İngilizce', 'en', y.en)}
      {y.tr && bolum('Türkçe', 'tr', y.tr)}
      {!onceIngilizce(y) && y.en && bolum('İngilizce', 'en', y.en)}
      {y.etiketler && <p className={`text-[12px] leading-relaxed break-words ${ikincil}`}>{y.etiketler}</p>}
      {uzun && <button type="button" onClick={() => setAcik(a => !a)} aria-expanded={acik} className={`min-h-11 pr-3 text-[12px] font-semibold underline cursor-pointer ${yazi}`}>{acik ? 'Kısalt' : 'devamı'}</button>}
      <div className="flex flex-wrap gap-1.5">
        {dugme('hepsi', 'Yazıyı kopyala', !y.duz)}
        {y.tr && y.en && <>{dugme('tr', 'Türkçe')}{dugme('en', 'İngilizce')}</>}
      </div>
      <p role="status" className={durum === 'olmadi' ? `text-[12px] ${yazi}` : 'sr-only'}>{durum === 'olmadi' ? 'Kopyalanamadı; yazıyı seçip elle kopyala.' : durum ? 'Kopyalandı' : ''}</p>
    </div>
  );
};
