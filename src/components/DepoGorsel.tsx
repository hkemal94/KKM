import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ImageOff } from 'lucide-react';
import { useGorunur } from '../lib/gorunur';
import { anahtarlaOkunur, depoErisimi, depoErisimiDinle, depoGorseliAl, gorselAcilmadi } from '../lib/depoOkuma';
import { IKINCIL, KART } from './anasayfa/stil';

/**
 * Oyun depolarındaki görsel (23 Aralık, `gizli-depo-resim`; `lib/depoOkuma.ts`). Tarayıcıda GitHub anahtarı varsa
 * onunla okunur (depo gizli de olsa görünür), yoksa herkese açık adresten. Depoda olmayan adres (KKM'nin kendi
 * görseli, yüklenen resim) olduğu gibi gösterilir. Açılmazsa kırık resim değil kısa açıklama çıkar.
 */
export function useDepoGorseli(adres: string | null, acik = true): { src: string | null; hata: boolean } {
  const [d, setD] = useState<{ adres: string | null; src: string | null; hata: boolean }>({ adres: null, src: null, hata: false });
  const anahtarli = !!adres && !!anahtarlaOkunur(adres);
  useEffect(() => {
    if (!adres || !anahtarli || !acik) return;
    let iptal = false;
    const { istek, birak } = depoGorseliAl(adres);
    istek.then(src => { if (!iptal) setD({ adres, src, hata: false }); }).catch(() => { if (!iptal) setD({ adres, src: null, hata: true }); });
    return () => { iptal = true; birak(); };
  }, [adres, anahtarli, acik]);
  if (adres && !anahtarli) return { src: adres, hata: false };
  return d.adres === adres ? { src: d.src, hata: d.hata } : { src: null, hata: false };
}

interface Props {
  src: string;
  alt: string;
  className?: string;
  title?: string;
  /** Beklerken ve açılmayınca kutunun ek sınıfı (kendi boyu olmayan görselde yükseklik verir) */
  kutuSinifi?: string;
  /** Küçük resim: açılmayınca yazı yerine simge */
  kucuk?: boolean;
  /** Verilirse açılmayınca burası bir şey çizmez, çağıran yedeğini gösterir */
  onHata?: () => void;
}

export const DepoGorsel: React.FC<Props> = ({ src: adres, alt, className = '', title, kutuSinifi = '', kucuk, onHata }) => {
  const kutu = useRef<HTMLSpanElement>(null);
  const gorunur = useGorunur(kutu);
  const { src, hata } = useDepoGorseli(adres, gorunur);
  const [bozuk, setBozuk] = useState('');
  const olmadi = hata || bozuk === adres;
  const hataRef = useRef(onHata);
  hataRef.current = onHata;
  useEffect(() => { if (olmadi) hataRef.current?.(); }, [olmadi]);

  if (olmadi) return onHata ? null : (
    <span role="img" aria-label={`${alt || 'Görsel'}: okunamadı`} title="Görsel okunamadı" className={`${className} ${kutuSinifi} inline-flex items-center justify-center p-1 text-center text-[11px] leading-snug ${IKINCIL}`}>
      {kucuk ? <ImageOff className="w-4 h-4 max-w-full" aria-hidden /> : 'Görsel okunamadı'}
    </span>
  );
  if (!src) return <span ref={kutu} title={title} aria-label="Yükleniyor" className={`${className} ${kutuSinifi} block bg-[#F3EFE8] dark:bg-[#1C1C1C] animate-pulse`} />;
  return <img src={src} alt={alt} title={title} loading="lazy" className={className} onError={() => { gorselAcilmadi(adres); setBozuk(adres); }} />;
};

const useErisim = (depo: string) => useSyncExternalStore(depoErisimiDinle, () => (depo ? depoErisimi(depo) : null));

/** "Henüz yok" yazısı; depo okunamadıysa yok denmez, okunamadı denir */
export const DepodaYok: React.FC<{ depo: string; children: React.ReactNode }> = ({ depo, children }) =>
  useErisim(depo) ? <>Oyunun deposu okunamadığı için burası boş.</> : <>{children}</>;

/** Oyunun deposu okunamıyorsa nedeni, oyun sayfasının üstünde tek satır; okunuyorsa hiçbir şey */
export const DepoErisimNotu: React.FC<{ depo: string }> = ({ depo }) => {
  const neden = useErisim(depo);
  if (!neden) return null;
  return <p role="status" className={`${KART} px-4 py-3 text-[13px] leading-relaxed ${IKINCIL}`}>{neden}. Sonra sayfayı yenile.</p>;
};
