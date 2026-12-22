import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, X } from 'lucide-react';
import { onizlemeAdimi, onizlemeAdimiMi } from '../../lib/icerikOnizleme';
import type { DenemeGirisi } from '../../lib/oyunDenemesi';
import { DUGME_BOS, IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * Oyun KKM'nin içinde (22 Aralık, Kemal). Bilgisayarda sağ sütunda telefon boyunda; telefonda tam ekran pencere,
 * Kapat, Esc ve telefonun geri tuşu kapatır. Kapanınca çerçeve sayfadan kalkar: oyun ve sesi durur.
 *
 * Çerçeve başka adresten geldiği için `allow-same-origin` yalnız oyunun kendi adresini açar (kaydı çalışsın);
 * KKM'nin kayıtlarına ve anahtarına ulaşamaz. İzin yalnız ses ve tam ekran.
 */
const Cerceve: React.FC<{ giris: DenemeGirisi; className: string; style?: React.CSSProperties }> = ({ giris, className, style }) => (
  <iframe src={giris.adres} title={`Oyun: ${giris.ad}`} allow="autoplay; fullscreen" sandbox="allow-scripts allow-same-origin"
    referrerPolicy="no-referrer" className={`block border-0 bg-[#0E1C4F] dark:bg-[#161616] ${className}`} style={style} />
);

const YeniSekme: React.FC<{ adres: string; className?: string }> = ({ adres, className = '' }) => (
  <a href={adres} target="_blank" rel="noreferrer" className={`${DUGME_BOS} ${className}`}><ExternalLink className="w-3.5 h-3.5" /> Yeni sekmede aç</a>
);

const adimYaz = () => history.pushState(onizlemeAdimi(history.state), '', location.pathname + location.search);
/** Çerçeve kalktıktan sonra pencerenin ve oyunun geçmişe yazdığı adımları geri alır; `kac` bilinen sayı, artan olursa tek tek (en çok 12) */
function adimlariSil(kac: number, kalan = 12) {
  setTimeout(() => {
    if (!kalan || !onizlemeAdimiMi(history.state)) return;
    history.go(-Math.max(1, kac));
    adimlariSil(1, kalan - 1);
  }, kalan === 12 ? 0 : 200);
}

export const OyunDenemesi: React.FC<{ giris: DenemeGirisi; baslik: string; yatay: boolean; onKapat: () => void }> = ({ giris, baslik, yatay, onKapat }) => {
  /** Açılıştaki ekran; oynarken pencere boyu değişse de oyun yeniden yüklenmez */
  const [genis] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const kutu = useRef<HTMLDivElement>(null);
  const kapatDugmesi = useRef<HTMLButtonElement>(null);
  /** Geçmişin, pencerenin ilk adımı yazılınca boyu */
  const ilkBoy = useRef(0);
  const kapat = (geriyle = false) => {
    onKapat();
    if (!genis) adimlariSil(history.length - ilkBoy.current + (geriyle ? 0 : 1));
  };
  const guncel = useRef(kapat);
  guncel.current = kapat;

  useEffect(() => {
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') guncel.current(); };
    window.addEventListener('keydown', tus);
    kapatDugmesi.current?.focus({ preventScroll: true });
    if (genis) {
      // Oyunun tamamı görünsün (üstteki asılı çubuğun altında)
      kutu.current?.scrollIntoView({ block: 'nearest' });
      return () => window.removeEventListener('keydown', tus);
    }
    /*
     * Telefonun geri tuşu. Oyunlar da geri tuşunu kendilerine almak için geçmişe adım yazar; o zaman ilk "geri" oyuna
     * giderdi. Oyun adım yazdıkça (geçmişin boyu uzar) üstüne pencerenin adımı yeniden konur: "geri" hep pencereyi kapatır.
     */
    if (!onizlemeAdimiMi(history.state)) adimYaz();
    let boy = history.length;
    ilkBoy.current = boy;
    const bekci = setInterval(() => { if (history.length > boy) { adimYaz(); boy = history.length; } }, 400);
    const geri = () => guncel.current(true);
    window.addEventListener('popstate', geri);
    // Arkadaki sayfa kaymasın, aşağı çekince sayfa yenilenmesin
    const kok = document.documentElement, eski = { overflow: kok.style.overflow, overscroll: kok.style.overscrollBehavior };
    kok.style.overflow = 'hidden';
    kok.style.overscrollBehavior = 'none';
    return () => {
      clearInterval(bekci);
      window.removeEventListener('keydown', tus);
      window.removeEventListener('popstate', geri);
      kok.style.overflow = eski.overflow;
      kok.style.overscrollBehavior = eski.overscroll;
    };
  }, [genis]);

  if (genis) return (
    <div ref={kutu} className="space-y-2 scroll-mt-20 scroll-mb-4">
      <div className="flex items-center gap-2">
        <span className={`flex-1 min-w-0 text-[13px] font-semibold truncate ${YAZI}`}>{baslik}</span>
        <YeniSekme adres={giris.adres} />
        <button ref={kapatDugmesi} type="button" onClick={() => kapat()} className={DUGME_BOS}><X className="w-3.5 h-3.5" /> Kapat</button>
      </div>
      {/* overscroll: oyunun üstünde dönen tekerlek sayfayı kaydırmasın */}
      <div className="rounded-xl overflow-hidden overscroll-contain">
        <Cerceve giris={giris} className="w-full mx-auto" style={yatay
          ? { aspectRatio: '844 / 390', maxHeight: 'calc(100dvh - 11rem)' }
          : { aspectRatio: '390 / 844', maxHeight: 'calc(100dvh - 11rem)' }} />
      </div>
      <p className={`text-[12px] leading-snug ${IKINCIL}`}>Oyundaki ilerleme burada ayrı tutulur; yeni sekmedeki oyunla ortak değildir.</p>
    </div>
  );

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Oyun: ${baslik}`} className="fixed inset-0 z-50 flex flex-col bg-[#1C1C1C] text-[#F3EFE8] overscroll-none">
      <div className="flex items-center gap-1 pl-4 pr-2 pt-[env(safe-area-inset-top)]">
        <span className="flex-1 min-w-0 text-[14px] font-semibold truncate">{baslik}</span>
        <a href={giris.adres} target="_blank" rel="noreferrer" aria-label="Yeni sekmede aç" className="w-11 h-11 inline-flex items-center justify-center"><ExternalLink className="w-4 h-4" /></a>
        <button ref={kapatDugmesi} type="button" onClick={() => kapat()} className="min-h-11 px-2 inline-flex items-center gap-1.5 text-[14px] font-semibold cursor-pointer"><X className="w-5 h-5" /> Kapat</button>
      </div>
      <Cerceve giris={giris} className="flex-1 min-h-0 w-full" />
    </div>,
    document.body
  );
};

export default OyunDenemesi;
