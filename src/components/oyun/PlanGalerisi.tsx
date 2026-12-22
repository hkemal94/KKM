import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ExternalLink, RefreshCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { BolumBasligi, Rozet } from '../kabuk/Parcalar';
import { DUGME_BOS, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { YakinlasanGorsel, type YakinlasanGorselTutamagi } from '../urunler/YakinlasanGorsel';
import { onizlemeAdimi, onizlemeAdimiMi, sayfaGec, sayfaSirasi } from '../../lib/icerikOnizleme';
import { depoSayfasi } from '../../lib/depoBelgesi';
import { tarihYazisi } from '../../lib/ekranGoruntuleri';
import { CIZIM_SIRASI, durumYazisi, galeriyiOku, GALERI_YOLU, kumele, type GaleriBolumu, type GaleriGorseli } from '../../lib/planGalerisi';

/**
 * Planlar ve çizimler (19 Kasım, Kemal: minigolf planları KKM'deki oyun
 * galerisinde saklansın). Oyunun deposundaki `docs/galeri.json`'u okur
 * (`lib/planGalerisi.ts`); bölümler listeden gelir, "Delikler" her deliğin
 * çizimlerini yan yana, "Eski sürümler" kümeleriyle gösterir. Yalnız gösterir.
 */

const KART_DUGME = `${KART} p-2 flex flex-col gap-1 text-left cursor-zoom-in hover:ring-2 hover:ring-[#F26B6F]/40`;

const Kart: React.FC<{ g: GaleriGorseli; onAc: (g: GaleriGorseli) => void }> = ({ g, onAc }) => (
  <button type="button" title={g.yol} onClick={() => onAc(g)} className={KART_DUGME}>
    <span className={`aspect-[4/3] w-full flex items-center justify-center overflow-hidden rounded-lg ${g.yol.endsWith('.svg') ? 'bg-white' : 'bg-[#F3EFE8] dark:bg-[#1C1C1C]'}`}>
      <img src={g.adres} alt={g.baslik} loading="lazy" className="w-full h-full object-contain" />
    </span>
    <span className={`text-[12px] font-semibold leading-snug ${YAZI}`}>{g.baslik}</span>
    <span className={`text-[11px] ${IKINCIL}`}>{[tarihYazisi(g.tarih), durumYazisi(g)].filter(Boolean).join(' · ')}</span>
  </button>
);

const Izgara: React.FC<{ gorseller: GaleriGorseli[]; onAc: (g: GaleriGorseli) => void }> = ({ gorseller, onAc }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
    {gorseller.map(g => <Kart key={g.yol} g={g} onAc={onAc} />)}
  </div>
);

/** Delikler: her delik bir satır, delik ekranı · atış ekranı · ölçülü şema */
const DelikSatirlari: React.FC<{ gorseller: GaleriGorseli[]; onAc: (g: GaleriGorseli) => void }> = ({ gorseller, onAc }) => {
  const kumeler = useMemo(() => kumele(gorseller, g => g.delik ?? null)
    .sort((a, b) => (a.anahtar ?? 999) - (b.anahtar ?? 999)), [gorseller]);
  return (
    <div className="space-y-3">
      {kumeler.map(k => (
        <div key={String(k.anahtar)} className="space-y-1.5">
          {k.anahtar !== null && <p className={`text-[13px] font-semibold ${YAZI}`}>Delik {k.anahtar}</p>}
          <div className="grid grid-cols-3 gap-2">
            {[...k.gorseller].sort((a, b) => CIZIM_SIRASI.indexOf(a.tur ?? 'sema') - CIZIM_SIRASI.indexOf(b.tur ?? 'sema'))
              .map(g => <Kart key={g.yol} g={g} onAc={onAc} />)}
          </div>
        </div>
      ))}
    </div>
  );
};

export interface BuyukOge {
  baslik: string;
  /** Hazır adres ya da açılınca indiren işlev */
  adres: string | (() => Promise<string | Blob>);
  beyazZemin?: boolean;
  satirlar?: string[];
}

/** Ögenin adresi; işlevse sırası gelince iner, `Blob`un geçici adresi bırakılır */
function useOgeAdresi(adres: BuyukOge['adres']): { src: string | null; hata: boolean; bozuk: () => void } {
  const [d, setD] = useState<{ adres: BuyukOge['adres']; src: string | null; hata: boolean }>({ adres, src: null, hata: false });
  useEffect(() => {
    if (typeof adres === 'string') return;
    let iptal = false, gecici = '';
    setD({ adres, src: null, hata: false });
    adres().then(a => {
      if (iptal) return;
      if (typeof a !== 'string') gecici = URL.createObjectURL(a);
      setD({ adres, src: typeof a === 'string' ? a : gecici, hata: false });
    }).catch(() => { if (!iptal) setD({ adres, src: null, hata: true }); });
    return () => { iptal = true; if (gecici) URL.revokeObjectURL(gecici); };
  }, [adres]);
  const bozuk = () => setD({ adres, src: null, hata: true });
  const buOge = d.adres === adres;
  return { src: buOge && d.hata ? null : typeof adres === 'string' ? adres : buOge ? d.src : null, hata: buOge && d.hata, bozuk };
}

const BUYUK_DUGME = 'w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-full bg-[#F3EFE8]/10 text-[#F3EFE8] hover:bg-[#F26B6F] hover:text-[#1C1C1C] disabled:opacity-30 cursor-pointer';

/**
 * Görsele dokununca açılan tam ekran pencere (KKM'nin ortak büyütmesi): yakınlaşır (`YakinlasanGorsel`), birden çok
 * görselde öncekine ve sonrakine geçer. ✕, görselin dışına basma, Esc ve telefonun geri tuşu kapatır.
 */
export const BuyukGorsel: React.FC<{ ogeler: BuyukOge[]; ilk?: number; onKapat: () => void }> = ({ ogeler, ilk = 0, onKapat }) => {
  const [sira, setSira] = useState(() => sayfaSirasi(ilk, ogeler.length));
  const [olcek, setOlcek] = useState(1);
  const [uzun, setUzun] = useState(false);
  const pencere = useRef<HTMLDivElement>(null);
  const gorsel = useRef<YakinlasanGorselTutamagi>(null);
  const oge = ogeler[Math.min(sira, ogeler.length - 1)];
  const { src, hata, bozuk } = useOgeAdresi(oge.adres);
  const coklu = ogeler.length > 1;
  const gec = (yon: 1 | -1) => setSira(i => sayfaGec(i, yon, ogeler.length));
  // Kapatma tek yoldan: geçmişte pencerenin adımı varsa geri gidilir, kapanışı geri olayı yapar
  const kapat = () => { if (onizlemeAdimiMi(history.state)) history.back(); else onKapat(); };
  const guncel = useRef({ gec, kapat, onKapat });
  guncel.current = { gec, kapat, onKapat };

  useEffect(() => {
    if (!onizlemeAdimiMi(history.state)) history.pushState(onizlemeAdimi(history.state), '', location.pathname + location.search);
    const geri = () => guncel.current.onKapat();
    const tus = (e: KeyboardEvent) => {
      const g = gorsel.current;
      if (e.key === 'Escape') guncel.current.kapat();
      else if (e.key === 'ArrowRight') guncel.current.gec(1);
      else if (e.key === 'ArrowLeft') guncel.current.gec(-1);
      else if (e.key === 'ArrowDown') g?.kaydir(80);
      else if (e.key === 'ArrowUp') g?.kaydir(-80);
      else if (e.key === 'PageDown') g?.kaydir(window.innerHeight * 0.7);
      else if (e.key === 'PageUp') g?.kaydir(-window.innerHeight * 0.7);
      else if (e.key === '0') g?.sifirla();
      else if (['+', '=', '-'].includes(e.key) && !e.ctrlKey && !e.metaKey) g?.yakinlastir(e.key === '-' ? 1 / 1.4 : 1.4);
      else return;
      e.preventDefault();
    };
    // iPhone: düğmelerin üstünde başlayan iki parmak da sayfayı yakınlaştırmasın
    const dur = (e: Event) => e.preventDefault();
    const el = pencere.current, onceki = document.activeElement as HTMLElement | null;
    el?.focus({ preventScroll: true });
    window.addEventListener('popstate', geri);
    window.addEventListener('keydown', tus);
    el?.addEventListener('gesturestart', dur, { passive: false });
    el?.addEventListener('wheel', dur, { passive: false });
    return () => {
      window.removeEventListener('popstate', geri);
      window.removeEventListener('keydown', tus);
      el?.removeEventListener('gesturestart', dur);
      el?.removeEventListener('wheel', dur);
      onceki?.focus?.({ preventScroll: true });
    };
  }, []);

  const ok = (yon: 1 | -1) => (
    <button type="button" onClick={() => gec(yon)} aria-label={yon === 1 ? 'Sonraki görsel' : 'Önceki görsel'} className={BUYUK_DUGME}>
      {yon === 1 ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
    </button>
  );
  return (
    <div ref={pencere} tabIndex={-1} role="dialog" aria-modal="true" aria-label={oge.baslik}
      className="fixed inset-0 z-50 flex flex-col bg-[#1C1C1C] text-[#F3EFE8] touch-none outline-none">
      <div className="flex items-center gap-2 px-3 sm:px-5 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-semibold leading-snug line-clamp-2 break-words">{oge.baslik}</div>
          {coklu && <div className="text-[12px] tabular-nums text-[#D0CEC9]">{sira + 1} / {ogeler.length}</div>}
        </div>
        <button type="button" onClick={() => gorsel.current?.yakinlastir(1 / 1.4)} disabled={olcek <= 1} aria-label="Uzaklaştır" className={BUYUK_DUGME}><ZoomOut className="w-5 h-5" /></button>
        <button type="button" onClick={() => gorsel.current?.yakinlastir(1.4)} disabled={!src} aria-label="Yakınlaştır" className={BUYUK_DUGME}><ZoomIn className="w-5 h-5" /></button>
        <button type="button" onClick={kapat} aria-label="Kapat" className={BUYUK_DUGME}><X className="w-5 h-5" /></button>
      </div>
      <div className="flex-1 min-h-0 flex items-center gap-2 sm:px-4">
        {coklu && <span className="hidden sm:inline-flex">{ok(-1)}</span>}
        {src
          ? <YakinlasanGorsel ref={gorsel} adres={src} alt={oge.baslik} onKaydir={coklu ? gec : undefined} onBosTik={kapat} onOlcek={setOlcek} onUzun={setUzun} onHata={bozuk}
            className="flex-1 h-full min-w-0" gorselSinifi={oge.beyazZemin ? 'bg-white' : ''} />
          : <button type="button" onClick={kapat} className="flex-1 h-full text-[13px] text-[#D0CEC9]">{hata ? 'Görsel okunamadı.' : 'Görsel yükleniyor…'}</button>}
        {coklu && <span className="hidden sm:inline-flex">{ok(1)}</span>}
      </div>
      <div className="flex items-center justify-center gap-3 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {coklu && <span className="sm:hidden">{ok(-1)}</span>}
        <div className="text-center text-[12px] text-[#D0CEC9] max-h-[20vh] overflow-hidden">
          {oge.satirlar?.filter(Boolean).map((s, i) => <div key={i}>{s}</div>)}
          <div className="text-[11px] opacity-80">
            <span className="hidden sm:inline">{uzun ? 'Tekerlek: aşağı kaydır · tıkla: yakınlaştır' : 'Tekerlek ya da tıkla: yakınlaştır'} · Esc: kapat</span>
            <span className="sm:hidden">{uzun ? 'Aşağı kaydır · ' : ''}iki parmak ya da çift dokunuş: yakınlaştır</span>
          </div>
        </div>
        {coklu && <span className="sm:hidden">{ok(1)}</span>}
      </div>
    </div>
  );
};

export const PlanGalerisi: React.FC<{ depo: string }> = ({ depo }) => {
  const [bolumler, setBolumler] = useState<GaleriBolumu[] | null | undefined>(undefined);
  const [tur, setTur] = useState(0);
  const [eskiAcik, setEskiAcik] = useState(false);
  const [buyuk, setBuyuk] = useState<GaleriGorseli | null>(null);

  useEffect(() => {
    let iptal = false;
    setBolumler(undefined);
    void galeriyiOku(depo).then(b => { if (!iptal) setBolumler(b); });
    return () => { iptal = true; };
  }, [depo, tur]);

  const toplam = (bolumler || []).reduce((t, b) => t + b.gorseller.length, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`text-[13px] ${IKINCIL}`}>{bolumler ? `${toplam} çizim` : ''}</span>
        <span className="flex-1" />
        <button type="button" onClick={() => setTur(t => t + 1)} className={DUGME_BOS}><RefreshCw className="w-3.5 h-3.5" /> Yenile</button>
        <a href={depoSayfasi(depo, GALERI_YOLU)} target="_blank" rel="noreferrer" className={DUGME_BOS}><ExternalLink className="w-3.5 h-3.5" /> Depoda aç</a>
      </div>

      <div className={`${KART} p-4 flex gap-3 items-start`}>
        <Rozet renk="dikkat">taslak</Rozet>
        <p className={`flex-1 text-[13px] leading-relaxed ${IKINCIL}`}>
          Oyun ajanlarının çizimleri; birleşmiş PR'lardan gelir. Kemal açıkça onaylamadıkça "taslak" yazar. Eski sürümler silinmez, en altta durur. Oyun verisi; vikiye girmez.
        </p>
      </div>

      {bolumler === undefined && <p className={`text-[14px] ${IKINCIL}`}>Okunuyor…</p>}
      {bolumler === null && <p className={`${KART} px-4 py-3 text-[14px] ${IKINCIL}`}>Oyunun deposunda galeri listesi henüz yok ({GALERI_YOLU}). Oyun ajanının galeri PR'ı birleşince burada görünür.</p>}
      {bolumler && bolumler.length === 0 && <p className={`${KART} px-4 py-3 text-[14px] ${IKINCIL}`}>Listede henüz çizim yok.</p>}

      {(bolumler || []).map(b => (
        <section key={b.id} className="space-y-2">
          {b.id === 'eski' ? (
            <button type="button" onClick={() => setEskiAcik(a => !a)} className="w-full flex items-center gap-1.5 cursor-pointer">
              {eskiAcik ? <ChevronDown className={`w-4 h-4 ${IKINCIL}`} /> : <ChevronRight className={`w-4 h-4 ${IKINCIL}`} />}
              <BolumBasligi baslik={b.baslik} sayi={b.gorseller.length} renk="bekliyor" className="flex-1" />
            </button>
          ) : (
            <BolumBasligi baslik={b.baslik} sayi={b.gorseller.length} renk="lacivert" />
          )}
          {b.id === 'delik' && <DelikSatirlari gorseller={b.gorseller} onAc={setBuyuk} />}
          {b.id === 'eski' && eskiAcik && kumele(b.gorseller, g => g.grup ?? '').map(k => (
            <div key={k.anahtar} className="space-y-1.5">
              {k.anahtar && <p className={`text-[13px] font-semibold ${YAZI}`}>{k.anahtar} <span className={`font-normal ${IKINCIL}`}>· {k.gorseller.length}</span></p>}
              <Izgara gorseller={k.gorseller} onAc={setBuyuk} />
            </div>
          ))}
          {b.id !== 'delik' && b.id !== 'eski' && <Izgara gorseller={b.gorseller} onAc={setBuyuk} />}
        </section>
      ))}

      {buyuk && <BuyukGorsel ogeler={[{ adres: buyuk.adres, baslik: buyuk.baslik, beyazZemin: buyuk.yol.endsWith('.svg'),
        satirlar: [[tarihYazisi(buyuk.tarih), durumYazisi(buyuk)].filter(Boolean).join(' · '), buyuk.not || ''] }]} onKapat={() => setBuyuk(null)} />}
    </div>
  );
};

export default PlanGalerisi;
