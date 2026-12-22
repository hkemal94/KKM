import React, { useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronRight } from 'lucide-react';
import { ayrilmayaIzinVar } from '../../lib/kaydedilmemis';
import { DUGME_BOS, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Oyun sayfasının ortak parçaları (22 Aralık, Oyunlar planı): uzun içerik kapalı gelir.
 * `Ayrintilar`: kapalı satırlar kartı, aynı anda biri açık · `Katla`: tek başına açılır kart ·
 * `SatirListesi` ve `AltSayfa`: basınca kendi sayfasında açılan satırlar (Dosyalar, Görseller).
 */
export const CIZGI = 'border-[#E4DCCD] dark:border-[#3A3A3A]';
export const KIREMIT = 'text-[#C23B40] dark:text-[#F26B6F]';
const SATIR_USTU = 'hover:bg-[#F3EFE8] dark:hover:bg-[#2F2F2F] cursor-pointer';

export interface Ayrinti { id: string; ad: string; sag?: React.ReactNode; icerik: React.ReactNode }
/** Kapalı satırlar; masaüstünde yan yana, açılan içerik sıranın altında tam ende. */
export const Ayrintilar: React.FC<{ liste: Ayrinti[] }> = ({ liste }) => {
  const [acik, setAcik] = useState<string | null>(null);
  // İçindeki formda kaydedilmemiş yazı varsa kapanmadan sorulur
  const degis = (id: string) => { if (!acik || ayrilmayaIzinVar()) setAcik(a => (a === id ? null : id)); };
  const son = liste.length % 3;
  if (!liste.length) return null;
  return (
    <section className={`${KART} overflow-hidden grid ${liste.length === 1 ? '' : son === 1 || liste.length === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'} lg:[grid-auto-flow:row_dense]`}>
      {liste.map((a, i) => (
        <React.Fragment key={a.id}>
          <button type="button" onClick={() => degis(a.id)} aria-expanded={acik === a.id}
            className={`min-h-[52px] px-4 py-2 flex items-center gap-3 text-left border-b ${CIZGI} ${son === 2 && liste.length > 2 && i === liste.length - 1 ? 'lg:col-span-2' : ''} ${SATIR_USTU}`}>
            <span className={`flex-1 min-w-0 text-[14px] font-semibold leading-snug ${YAZI}`}>{a.ad}</span>
            {a.sag !== undefined && <span className={`shrink-0 text-[12px] tabular-nums ${IKINCIL}`}>{a.sag}</span>}
            <ChevronDown className={`w-4 h-4 shrink-0 ${acik === a.id ? 'rotate-180' : ''} ${IKINCIL}`} />
          </button>
          {acik === a.id && <div className={`min-w-0 p-3 lg:p-4 border-b ${CIZGI} lg:col-span-full bg-[#F3EFE8]/60 dark:bg-[#1C1C1C]/60`}>{a.icerik}</div>}
        </React.Fragment>
      ))}
    </section>
  );
};

/** Açılır kart. İçerik ilk açılışta çizilir, kapanınca gizlenir (içindeki yazı kaybolmaz). `acik` verilirse dışarıdan yönetilir. */
export const Katla: React.FC<{ baslik: React.ReactNode; alt?: React.ReactNode; sag?: React.ReactNode; acik?: boolean; ilkAcik?: boolean; onDegis?: (a: boolean) => void; className?: string; children: React.ReactNode }> = ({ baslik, alt, sag, acik, ilkAcik = false, onDegis, className = '', children }) => {
  const [ic, setIc] = useState(ilkAcik);
  const gorunur = acik ?? ic;
  const cizildi = useRef(false);
  if (gorunur) cizildi.current = true;
  const kutu = useRef<HTMLElement>(null);
  const degis = () => {
    if (onDegis) onDegis(!gorunur); else setIc(!gorunur);
    // Üstte açık olan kapanınca ya da uzun içerik kapanınca başlık ekranın dışında kalmasın
    requestAnimationFrame(() => { if ((kutu.current?.getBoundingClientRect().top ?? 0) < 0) kutu.current?.scrollIntoView(); });
  };
  return (
    <section ref={kutu} className={`${KART} min-w-0 overflow-hidden scroll-mt-20 ${className}`}>
      <button type="button" onClick={degis} aria-expanded={gorunur} className={`w-full min-h-[52px] px-4 py-2 flex items-center gap-3 text-left ${SATIR_USTU}`}>
        <span className="flex-1 min-w-0">
          <span className={`block text-[14px] font-semibold leading-snug break-words ${YAZI}`}>{baslik}</span>
          {alt && <span className={`block text-[12px] leading-snug ${IKINCIL}`}>{alt}</span>}
        </span>
        {sag !== undefined && <span className={`shrink-0 text-[12px] tabular-nums ${IKINCIL}`}>{sag}</span>}
        <ChevronDown className={`w-4 h-4 shrink-0 ${gorunur ? 'rotate-180' : ''} ${IKINCIL}`} />
      </button>
      {cizildi.current && <div hidden={!gorunur} className={`min-w-0 px-4 py-3 border-t ${CIZGI}`}>{children}</div>}
    </section>
  );
};

export interface SayfaSatiri<T extends string> { id: T; ad: string; alt?: string; sag?: React.ReactNode; simge: React.FC<{ className?: string }> }
/** Basınca kendi sayfasında açılan satırlar */
export function SatirListesi<T extends string>({ satirlar, onSec }: { satirlar: SayfaSatiri<T>[]; onSec: (id: T) => void }) {
  return (
    <ul className={`${KART} overflow-hidden grid ${satirlar.length > 1 ? 'lg:grid-cols-2' : ''}`}>
      {satirlar.map((s, i) => (
        <li key={s.id} className={`-mb-px border-b ${CIZGI} ${satirlar.length > 1 && satirlar.length % 2 && i === satirlar.length - 1 ? 'lg:col-span-2' : ''}`}>
          <button type="button" onClick={() => onSec(s.id)} className={`w-full h-full min-h-[56px] px-4 py-2 flex items-center gap-3 text-left ${SATIR_USTU}`}>
            <s.simge className={`w-4 h-4 shrink-0 ${IKINCIL}`} />
            <span className="flex-1 min-w-0">
              <span className={`block text-[14px] font-semibold leading-snug ${YAZI}`}>{s.ad}</span>
              {s.alt && <span className={`block text-[12px] leading-snug ${IKINCIL}`}>{s.alt}</span>}
            </span>
            {s.sag !== undefined && <span className={`shrink-0 text-[12px] tabular-nums ${IKINCIL}`}>{s.sag}</span>}
            <ChevronRight className={`w-4 h-4 shrink-0 ${IKINCIL}`} />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** `SatirListesi`nden açılan sayfa: üstte geri ve adı */
export const AltSayfa: React.FC<{ baslik: string; geri: string; onGeri: () => void; children: React.ReactNode }> = ({ baslik, geri, onGeri, children }) => (
  <div className="space-y-3">
    <div className="flex items-center gap-3">
      <button type="button" onClick={onGeri} className={`${DUGME_BOS} lg:min-h-9 shrink-0`}><ArrowLeft className="w-3.5 h-3.5" /> {geri}</button>
      <h2 className={`flex-1 min-w-0 text-[16px] font-bold leading-snug ${YAZI}`}>{baslik}</h2>
    </div>
    {children}
  </div>
);
