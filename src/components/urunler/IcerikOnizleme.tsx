import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, ImageOff, X, ZoomIn, ZoomOut } from 'lucide-react';
import { gorselAdresi } from '../../lib/geceTuru';
import { asamaAdi, PLATFORM_ADI, TUR_ADI, type Icerik } from '../../lib/icerikProfilleri';
import { onizlemeAdimi, onizlemeAdimiMi, sayfaGec, sayfaSirasi, taslakBaglantisi } from '../../lib/icerikOnizleme';
import { YakinlasanGorsel, type YakinlasanGorselTutamagi } from './YakinlasanGorsel';

/**
 * İçerik satırlarının önizleme resimleri (6 Aralık, Kemal: "Görmüyorum ki
 * bunları, KKM'de bana gösterdiğin bir sayfa olsun"). Yollar ajansın gizli
 * deposunda (`lib/icerikTakvimi.ts` → `onizlemeYollari`); resim anahtarla
 * indirilir, önce gece turu görsellerinin dalında, yoksa ana dalda aranır
 * (pullardaki gibi). Yalnız okuma; kayda ve dosyaya bir şey yazılmaz.
 * 8 Aralık (Kemal: taslağı Canva'ya gitmeden görmek): büyük görünümün altında
 * kartın tam başlığı, türü, kanalları, aşaması ve tam açıklaması, "Taslağı aç";
 * telefonun geri hareketi pencereyi kapatır (`lib/icerikOnizleme.ts`).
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
    <span className={`w-full h-full flex items-center justify-center bg-[#F3EFE8] dark:bg-[#1C1C1C] text-[#6A5E4C] dark:text-[#B8B6B2] ${className}`}>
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
          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-[#0E1C4F]/80 dark:bg-[#1C1C1C]/80 text-[#F3EFE8] text-[10.5px] font-semibold tabular-nums">{Math.min(sira, yollar.length - 1) + 1}/{yollar.length}</span>
          <span className="absolute bottom-1.5 inset-x-0 flex justify-center gap-1 pointer-events-none">
            {yollar.map((y, i) => <span key={y} className={`w-1.5 h-1.5 rounded-full ${i === sira ? 'bg-[#F3EFE8]' : 'bg-[#F3EFE8]/45'}`} />)}
          </span>
        </>
      )}
    </div>
  );
};

/** Takvim satırında küçük kare; çok sayfalıda "+n" */
export const KucukOnizleme: React.FC<{ anahtar: string; yollar: string[]; baslik: string; onAc: () => void; boy?: string }> = ({ anahtar, yollar, baslik, onAc, boy = 'w-16 h-16' }) => (
  <button type="button" onClick={onAc} aria-label={`${baslik}: resmi büyüt`}
    className={`relative shrink-0 ${boy} rounded-lg overflow-hidden border border-[#CFC5B4]/80 dark:border-[#3A3A3A] cursor-zoom-in`}>
    <Resim anahtar={anahtar} yol={yollar[0]} alt={baslik} />
    {yollar.length > 1 && <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-[#0E1C4F]/80 dark:bg-[#1C1C1C]/80 text-[#F3EFE8] text-[10px] font-semibold tabular-nums">+{yollar.length - 1}</span>}
  </button>
);

/** Büyük görünüm: yakınlaşır, çok sayfalıda yana kaydırılır (pul görünümüyle aynı el); altında kartın bilgisi */
export const OnizlemeBuyuk: React.FC<{ anahtar: string; yollar: string[]; baslik: string; ilk: number; icerik?: Icerik; onKapat: () => void }> = ({ anahtar, yollar, baslik, ilk, icerik, onKapat }) => {
  const [sira, setSira] = useState(() => sayfaSirasi(ilk, yollar.length));
  const [olcek, setOlcek] = useState(1);
  const gorsel = useRef<YakinlasanGorselTutamagi>(null);
  const coklu = yollar.length > 1;
  const gec = (yon: 1 | -1) => setSira(i => sayfaGec(i, yon, yollar.length));
  const gecRef = useRef(gec);
  gecRef.current = gec;
  const kapatRef = useRef(onKapat);
  kapatRef.current = onKapat;
  const { adres, hata } = useAjansResmi(anahtar, yollar[sira]);
  const baglanti = taslakBaglantisi(icerik?.baglanti);

  /** Kapatma tek yoldan: geçmişte pencerenin adımı varsa geri gidilir, kapanışı geri olayı yapar */
  const kapat = () => {
    if (typeof history !== 'undefined' && onizlemeAdimiMi(history.state)) history.back();
    else kapatRef.current();
  };
  const kapatIcin = useRef(kapat);
  kapatIcin.current = kapat;

  // Telefonun geri hareketi pencereyi kapatsın: açılınca geçmişe işaretli bir adım eklenir
  useEffect(() => {
    if (!onizlemeAdimiMi(history.state)) history.pushState(onizlemeAdimi(history.state), '', location.pathname + location.search);
    const geri = () => kapatRef.current();
    window.addEventListener('popstate', geri);
    return () => window.removeEventListener('popstate', geri);
  }, []);

  useEffect(() => {
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); kapatIcin.current(); }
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
  const taslakDugmesi = baglanti && (
    <a href={baglanti} target="_blank" rel="noreferrer" title="Taslağı Canva'da düzenlemek için aç"
      className="inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-full bg-[#F3EFE8] text-[#0E1C4F] dark:text-[#1C1C1C] text-[12.5px] font-semibold hover:bg-[#F26B6F] shrink-0">
      Taslağı aç <ExternalLink className="w-3.5 h-3.5" />
    </a>
  );

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#0E1C4F]/95 dark:bg-[#1C1C1C]/95 backdrop-blur-md text-[#F3EFE8]"
      role="dialog" aria-modal="true" aria-label={`${baslik} büyük görünüm`}>
      <div className="flex items-center gap-2 px-3 sm:px-5 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <div className="min-w-0 flex-1">
          <span className="block text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#F3EFE8]/60">Taslak önizleme</span>
          <span className="block text-[14px] font-semibold truncate">{baslik}{coklu && <span className="ml-2 text-[11px] font-normal tabular-nums text-[#F3EFE8]/60">{sira + 1} / {yollar.length}</span>}</span>
        </div>
        <button type="button" onClick={() => gorsel.current?.yakinlastir(1 / 1.4)} disabled={olcek <= 1} aria-label="Uzaklaştır" className={`${yuvarlak} hidden sm:inline-flex`}><ZoomOut className="w-5 h-5" /></button>
        <button type="button" onClick={() => gorsel.current?.yakinlastir(1.4)} disabled={olcek >= 6} aria-label="Yakınlaştır" className={`${yuvarlak} hidden sm:inline-flex`}><ZoomIn className="w-5 h-5" /></button>
        <button type="button" onClick={kapat} aria-label="Kapat" className={yuvarlak}><X className="w-5 h-5" /></button>
      </div>
      <div className="flex-1 min-h-0 flex items-center gap-2 px-2 sm:px-4">
        {coklu && <span className="hidden sm:inline-flex">{ok(-1)}</span>}
        {adres ? (
          <YakinlasanGorsel ref={gorsel} adres={adres} alt={`${baslik} (${sira + 1}/${yollar.length})`} onKaydir={gec} onBosTik={kapat} onOlcek={setOlcek}
            className="flex-1 h-full min-w-0" />
        ) : (
          <div className="flex-1 h-full flex items-center justify-center text-[13px] text-[#F3EFE8]/70" onClick={kapat}>{hata ? 'Resim okunamadı.' : 'Resim yükleniyor…'}</div>
        )}
        {coklu && <span className="hidden sm:inline-flex">{ok(1)}</span>}
      </div>
      <div className="flex items-center justify-center gap-3 px-3 pt-2">
        {coklu && <span className="sm:hidden">{ok(-1)}</span>}
        <span className="text-[11px] text-[#F3EFE8]/55 text-center">
          {coklu && <b className="block sm:hidden text-[12px] font-semibold tabular-nums text-[#F3EFE8]/80">{sira + 1} / {yollar.length}</b>}
          <span className="hidden sm:inline">Tekerlek ya da tıklama: yakınlaştır{coklu ? ' · ← →: öbür sayfalar' : ''} · Esc: kapat</span>
          <span className="sm:hidden">İki parmak ya da çift dokunuş: yakınlaştır{coklu ? ' · yana kaydır: öbür sayfa' : ''}</span>
        </span>
        {coklu && <span className="sm:hidden">{ok(1)}</span>}
      </div>
      {icerik ? (
        <div className="mx-auto w-full max-w-3xl max-h-[38vh] overflow-y-auto px-4 sm:px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[#F3EFE8]/15 mt-2 space-y-2">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <h2 className="text-[15px] font-semibold leading-snug break-words">{icerik.baslik}</h2>
              <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                <span className="px-2 py-0.5 rounded-full bg-[#F3EFE8]/10">{TUR_ADI[icerik.tur] ?? icerik.tur}</span>
                {icerik.kanallar.map(k => <span key={k} className="px-2 py-0.5 rounded-full border border-[#F3EFE8]/25">{PLATFORM_ADI[k] ?? k}</span>)}
                <span className="px-2 py-0.5 rounded-full bg-[#F26B6F] text-[#0E1C4F] dark:text-[#1C1C1C] font-semibold">{asamaAdi(icerik.asama)}</span>
              </div>
            </div>
            {taslakDugmesi}
          </div>
          {icerik.ozet
            ? <p className="text-[13px] leading-relaxed whitespace-pre-line break-words text-[#F3EFE8]/90">{icerik.ozet}</p>
            : <p className="text-[12px] text-[#F3EFE8]/55">Açıklama yok.</p>}
        </div>
      ) : <div className="pb-[max(0.5rem,env(safe-area-inset-bottom))]" />}
    </div>
  );
};
