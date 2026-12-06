import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, X, ZoomIn, ZoomOut } from 'lucide-react';
import { gorselAdresi } from '../../lib/geceTuru';
import { YakinlasanGorsel, type YakinlasanGorselTutamagi } from './YakinlasanGorsel';

/**
 * İçerik satırlarının önizleme resimleri (6 Aralık, Kemal: "Görmüyorum ki
 * bunları, KKM'de bana gösterdiğin bir sayfa olsun"). Yollar ajansın gizli
 * deposunda (`lib/icerikTakvimi.ts` → `onizlemeYollari`); resim anahtarla
 * indirilir, önce gece turu görsellerinin dalında, yoksa ana dalda aranır
 * (pullardaki gibi). Yalnız okuma; kayda ve dosyaya bir şey yazılmaz.
 */

const RESIM_DALLARI = ['gece-turu-gorseller', 'main'];

function useAjansResmi(anahtar: string, yol: string | undefined): { adres: string | null; hata: boolean } {
  const [d, setD] = useState<{ adres: string | null; hata: boolean }>({ adres: null, hata: false });
  useEffect(() => {
    setD({ adres: null, hata: false });
    if (!yol) return;
    if (/^https?:\/\//.test(yol)) { setD({ adres: yol, hata: false }); return; }
    let iptal = false;
    RESIM_DALLARI.reduce<Promise<string>>(
      (onceki, dal) => onceki.catch(() => gorselAdresi(anahtar, dal, yol)),
      Promise.reject(new Error('dal yok')),
    ).then(a => { if (!iptal) setD({ adres: a, hata: false }); }).catch(() => { if (!iptal) setD({ adres: null, hata: true }); });
    return () => { iptal = true; };
  }, [anahtar, yol]);
  return d;
}

const Resim: React.FC<{ anahtar: string; yol: string; alt: string; className?: string }> = ({ anahtar, yol, alt, className = '' }) => {
  const { adres, hata } = useAjansResmi(anahtar, yol);
  if (adres) return <img src={adres} alt={alt} loading="lazy" className={`w-full h-full object-cover ${className}`} />;
  return (
    <span className={`w-full h-full flex items-center justify-center bg-[#F3EFE8] dark:bg-[#0B132B] text-[#6A5E4C] dark:text-[#A6B0C9] ${className}`}>
      {hata ? <ImageOff className="w-4 h-4" aria-label="Resim okunamadı" /> : <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-label="Resim yükleniyor" />}
    </span>
  );
};

/** Kartta: kare resim; çok sayfalıda yana kaydırılır, köşede "2/5". Dokununca büyür. */
export const OnizlemeSeridi: React.FC<{ anahtar: string; yollar: string[]; baslik: string; onAc: (sira: number) => void }> = ({ anahtar, yollar, baslik, onAc }) => {
  const [sira, setSira] = useState(0);
  const serit = useRef<HTMLDivElement>(null);
  if (!yollar.length) return null;
  return (
    <div className="relative max-w-[260px]">
      <div ref={serit} className="flex overflow-x-auto snap-x snap-mandatory rounded-lg [scrollbar-width:none]"
        onScroll={e => { const el = e.currentTarget; setSira(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))); }}>
        {yollar.map((y, i) => (
          <button key={y} type="button" onClick={() => onAc(i)} aria-label={`${baslik}: ${i + 1}. sayfayı büyüt`}
            className="snap-start shrink-0 w-full aspect-square cursor-zoom-in">
            <Resim anahtar={anahtar} yol={y} alt={`${baslik} (${i + 1}/${yollar.length})`} />
          </button>
        ))}
      </div>
      {yollar.length > 1 && (
        <>
          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-[#0E1C4F]/80 text-[#F3EFE8] text-[10.5px] font-semibold tabular-nums">{Math.min(sira, yollar.length - 1) + 1}/{yollar.length}</span>
          <span className="absolute bottom-1.5 inset-x-0 flex justify-center gap-1 pointer-events-none">
            {yollar.map((y, i) => <span key={y} className={`w-1.5 h-1.5 rounded-full ${i === sira ? 'bg-[#F3EFE8]' : 'bg-[#F3EFE8]/45'}`} />)}
          </span>
        </>
      )}
    </div>
  );
};

/** Takvim satırında küçük kare; çok sayfalıda "+n" */
export const KucukOnizleme: React.FC<{ anahtar: string; yollar: string[]; baslik: string; onAc: () => void }> = ({ anahtar, yollar, baslik, onAc }) => (
  <button type="button" onClick={onAc} aria-label={`${baslik}: resmi büyüt`}
    className="relative shrink-0 w-16 h-16 rounded-lg overflow-hidden border border-[#CFC5B4]/80 dark:border-[#2C3C72] cursor-zoom-in">
    <Resim anahtar={anahtar} yol={yollar[0]} alt={baslik} />
    {yollar.length > 1 && <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-[#0E1C4F]/80 text-[#F3EFE8] text-[10px] font-semibold tabular-nums">+{yollar.length - 1}</span>}
  </button>
);

/** Büyük görünüm: yakınlaşır, çok sayfalıda yana kaydırılır (pul görünümüyle aynı el) */
export const OnizlemeBuyuk: React.FC<{ anahtar: string; yollar: string[]; baslik: string; ilk: number; onKapat: () => void }> = ({ anahtar, yollar, baslik, ilk, onKapat }) => {
  const [sira, setSira] = useState(() => Math.min(Math.max(0, ilk), yollar.length - 1));
  const [olcek, setOlcek] = useState(1);
  const gorsel = useRef<YakinlasanGorselTutamagi>(null);
  const coklu = yollar.length > 1;
  const gec = (yon: 1 | -1) => { if (coklu) setSira(i => (i + yon + yollar.length) % yollar.length); };
  const gecRef = useRef(gec);
  gecRef.current = gec;
  const kapatRef = useRef(onKapat);
  kapatRef.current = onKapat;
  const { adres, hata } = useAjansResmi(anahtar, yollar[sira]);

  useEffect(() => {
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); kapatRef.current(); }
      else if (e.key === 'ArrowRight') gecRef.current(1);
      else if (e.key === 'ArrowLeft') gecRef.current(-1);
    };
    window.addEventListener('keydown', tus);
    return () => window.removeEventListener('keydown', tus);
  }, []);

  const yuvarlak = 'w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-full bg-[#F3EFE8]/10 text-[#F3EFE8] hover:bg-[#F26B6F] hover:text-[#0E1C4F] disabled:opacity-30 cursor-pointer';
  const ok = (yon: 1 | -1) => (
    <button type="button" onClick={() => gec(yon)} aria-label={yon === 1 ? 'Sonraki sayfa' : 'Önceki sayfa'} className={yuvarlak}>
      {yon === 1 ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
    </button>
  );

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#0E1C4F]/95 dark:bg-[#0B132B]/95 backdrop-blur-md text-[#F3EFE8]"
      role="dialog" aria-modal="true" aria-label={`${baslik} büyük görünüm`}>
      <div className="flex items-center gap-2 px-3 sm:px-5 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <div className="min-w-0 flex-1">
          <span className="block text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#F3EFE8]/60">Taslak önizleme</span>
          <span className="block text-[14px] font-semibold truncate">{baslik}{coklu && <span className="ml-2 text-[11px] font-normal tabular-nums text-[#F3EFE8]/60">{sira + 1} / {yollar.length}</span>}</span>
        </div>
        <button type="button" onClick={() => gorsel.current?.yakinlastir(1 / 1.4)} disabled={olcek <= 1} aria-label="Uzaklaştır" className={`${yuvarlak} hidden sm:inline-flex`}><ZoomOut className="w-5 h-5" /></button>
        <button type="button" onClick={() => gorsel.current?.yakinlastir(1.4)} disabled={olcek >= 6} aria-label="Yakınlaştır" className={`${yuvarlak} hidden sm:inline-flex`}><ZoomIn className="w-5 h-5" /></button>
        <button type="button" onClick={onKapat} aria-label="Kapat" className={yuvarlak}><X className="w-5 h-5" /></button>
      </div>
      <div className="flex-1 min-h-0 flex items-center gap-2 px-2 sm:px-4">
        {coklu && <span className="hidden sm:inline-flex">{ok(-1)}</span>}
        {adres ? (
          <YakinlasanGorsel ref={gorsel} adres={adres} alt={`${baslik} (${sira + 1}/${yollar.length})`} onKaydir={gec} onBosTik={onKapat} onOlcek={setOlcek}
            className="flex-1 h-full min-w-0" />
        ) : (
          <div className="flex-1 h-full flex items-center justify-center text-[13px] text-[#F3EFE8]/70" onClick={onKapat}>{hata ? 'Resim okunamadı.' : 'Resim yükleniyor…'}</div>
        )}
        {coklu && <span className="hidden sm:inline-flex">{ok(1)}</span>}
      </div>
      <div className="flex items-center justify-center gap-3 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {coklu && <span className="sm:hidden">{ok(-1)}</span>}
        <span className="text-[11px] text-[#F3EFE8]/55 text-center">
          <span className="hidden sm:inline">Tekerlek ya da çift tıklama: yakınlaştır{coklu ? ' · ← →: öbür sayfalar' : ''} · Esc: kapat</span>
          <span className="sm:hidden">İki parmak ya da çift dokunuş: yakınlaştır{coklu ? ' · yana kaydır: öbür sayfa' : ''}</span>
        </span>
        {coklu && <span className="sm:hidden">{ok(1)}</span>}
      </div>
    </div>
  );
};
