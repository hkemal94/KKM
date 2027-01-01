import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, ExternalLink, ImageOff, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { gorselAdresi } from '../../lib/geceTuru';
import { asamaAdi, PLATFORM_ADI, TUR_ADI, type Icerik } from '../../lib/icerikProfilleri';
import { onizlemeAdimi, onizlemeAdimiMi, sayfaGec, sayfaSirasi } from '../../lib/icerikOnizleme';
import { onizlemeYollari } from '../../lib/icerikTakvimi';
import { asilKaynaklar, gosterilecekBaglanti, onizlemeKaynaklari, resimHatasi, type GorselKaynagi } from '../../lib/gonderiGorseli';
import { useGorunur } from '../../lib/gorunur';
import { GonderiYazisiKutusu } from './GonderiYazisiKutusu';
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
 * 24 Aralık (Kemal: "neden ta GitHub'a gidiyorum?"): büyük görünümde asıl (tam boy) dosya, yazıyı kopyalama ve
 * görseli indirme; resim inmezse sebebi yazar. Görselin yerleri `lib/gonderiGorseli.ts`.
 */

type ResimDurumu = { adres: string | null; hata: string | null; kaynak: GorselKaynagi | null };
const BEKLIYOR: ResimDurumu = { adres: null, hata: null, kaynak: null };

/** Kaynakları sırayla dener, ilk ineni verir. `acik` değilken hiçbir şey indirmez */
function useAjansResmi(anahtar: string, kaynaklar: GorselKaynagi[], acik = true): ResimDurumu & { yenile: () => void } {
  const [d, setD] = useState<ResimDurumu>(BEKLIYOR);
  const [deneme, setDeneme] = useState(0);
  const iz = JSON.stringify(kaynaklar);
  useEffect(() => {
    setD(BEKLIYOR);
    const liste = JSON.parse(iz) as GorselKaynagi[];
    if (!acik || !liste.length) return;
    let iptal = false;
    void (async () => {
      let sebep = '';
      for (const k of liste) {
        try {
          const adres = await gorselAdresi(anahtar, k.dal, k.yol);
          if (!iptal) setD({ adres, hata: null, kaynak: k });
          return;
        } catch (e) {
          // "Bulunamadı" en zayıf sebep: başka yerde izin ya da bağlantı hatası çıktıysa o yazılır
          if (!sebep || !/\(404\)/.test(String(e))) sebep = resimHatasi(e);
        }
        if (iptal) return;
      }
      if (!iptal) setD({ adres: null, hata: sebep, kaynak: null });
    })();
    return () => { iptal = true; };
  }, [anahtar, iz, acik, deneme]);
  return { ...d, yenile: () => setDeneme(n => n + 1) };
}

const DOSYA_BOZUK = 'Dosya indi ama resim olarak açılmadı.';
const ZEMIN = 'w-full h-full flex items-center justify-center bg-[#F3EFE8] dark:bg-[#1C1C1C] text-[#6A5E4C] dark:text-[#B8B6B2]';
const Donen = () => <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-label="Resim yükleniyor" />;

/** Küçük kare; resim ekrana yaklaşınca iner */
export const OnizlemeResmi: React.FC<{ anahtar: string; yol: string; alt: string }> = ({ anahtar, yol, alt }) => {
  const kutu = useRef<HTMLSpanElement>(null);
  const { adres, hata } = useAjansResmi(anahtar, onizlemeKaynaklari(yol), useGorunur(kutu));
  if (adres) return <img src={adres} alt={alt} loading="lazy" className="w-full h-full object-cover" />;
  return <span ref={kutu} title={hata || undefined} className={ZEMIN}>{hata ? <ImageOff className="w-4 h-4" aria-label={hata} /> : <Donen />}</span>;
};

/** Gönderinin bir sayfası: kendi oranında, kırpılmadan. İnmezse sebebi ve "Yeniden dene" */
const Sayfa: React.FC<{ anahtar: string; kaynaklar: GorselKaynagi[]; alt: string; acik: boolean; onAc: () => void; onOran?: (oran: number) => void }> = ({ anahtar, kaynaklar, alt, acik, onAc, onOran }) => {
  const { adres, hata, yenile } = useAjansResmi(anahtar, kaynaklar, acik);
  const [bozuk, setBozuk] = useState<string | null>(null);
  const sebep = hata || (adres && bozuk === adres ? DOSYA_BOZUK : null);
  return (
    <div className="snap-start shrink-0 w-full h-full">
      {sebep ? (
        <div className={`${ZEMIN} flex-col gap-2 p-4 text-center`} role="img" aria-label={`${alt}: ${sebep}`}>
          <ImageOff className="w-5 h-5" aria-hidden />
          <span className="text-[13px] leading-snug">{sebep}</span>
          {hata && <button type="button" onClick={yenile} className="min-h-11 px-3 inline-flex items-center gap-1.5 text-[13px] font-semibold underline cursor-pointer"><RotateCw className="w-3.5 h-3.5" /> Yeniden dene</button>}
        </div>
      ) : (
        <button type="button" onClick={onAc} aria-label={`${alt}: büyüt`} className="block w-full h-full cursor-zoom-in">
          {adres
            ? <img src={adres} alt={alt} className="w-full h-full object-contain" onError={() => setBozuk(adres)}
                onLoad={e => { const r = e.currentTarget; if (r.naturalWidth && r.naturalHeight) onOran?.(r.naturalWidth / r.naturalHeight); }} />
            : <span className={ZEMIN}><Donen /></span>}
        </button>
      )}
    </div>
  );
};

/**
 * Kartta gönderinin kendisi: kendi oranında, kırpılmadan (kutu ilk sayfanın oranını alır; 4:5'ten uzun görselin
 * iki yanı boş kalır, kart uzamaz); çok sayfalıda yana
 * kaydırılır ya da okla geçilir, köşede "2/5". Dokununca büyür. Yalnız ekrana yaklaşan sayfa iner.
 */
export const OnizlemeSeridi: React.FC<{ anahtar: string; icerik: Icerik; onAc: (sira: number) => void; className?: string }> = ({ anahtar, icerik, onAc, className = '' }) => {
  const yollar = onizlemeYollari(icerik);
  const asil = asilKaynaklar(icerik);
  const [sira, setSira] = useState(0);
  /** Şimdiye kadar gelinen en ileri sayfa: inmiş sayfa geri dönünce yeniden istenmez */
  const [enIleri, setEnIleri] = useState(0);
  const [oran, setOran] = useState(4 / 5);
  const serit = useRef<HTMLDivElement>(null);
  const gorunur = useGorunur(serit);
  if (!yollar.length) return null;
  const git = (yon: 1 | -1) => { const el = serit.current; el?.scrollTo({ left: (sira + yon) * el.clientWidth, behavior: 'smooth' }); };
  const ok = (yon: 1 | -1) => (
    <button type="button" onClick={() => git(yon)} aria-label={`${icerik.baslik}: ${yon === 1 ? 'sonraki' : 'önceki'} sayfa`}
      className={`absolute top-1/2 -translate-y-1/2 ${yon === 1 ? 'right-1' : 'left-1'} w-11 h-11 hidden sm:flex items-center justify-center cursor-pointer`}>
      <span className="w-8 h-8 rounded-full flex items-center justify-center bg-[#FAF8F5]/90 dark:bg-[#1C1C1C]/85 text-[#0E1C4F] dark:text-[#ECECEA]">{yon === 1 ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}</span>
    </button>
  );
  return (
    <div className={`relative overflow-hidden bg-[#F3EFE8] dark:bg-[#1C1C1C] ${className}`}>
      <div ref={serit} style={{ aspectRatio: oran }} className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none]"
        onScroll={e => { const el = e.currentTarget; const n = sayfaSirasi(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)), yollar.length); setSira(n); setEnIleri(e0 => Math.max(e0, n)); }}>
        {yollar.map((y, i) => (
          <Sayfa key={y} anahtar={anahtar} kaynaklar={[...onizlemeKaynaklari(y), ...(asil[i] ? [asil[i]!] : [])]} acik={gorunur && i <= enIleri + 1}
            alt={yollar.length > 1 ? `${icerik.baslik} (${i + 1}/${yollar.length})` : icerik.baslik} onAc={() => onAc(i)} onOran={i === 0 ? o => setOran(Math.max(o, 4 / 5)) : undefined} />
        ))}
      </div>
      {yollar.length > 1 && (
        <>
          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#0E1C4F]/80 dark:bg-[#1C1C1C]/85 text-[#F3EFE8] text-[12px] font-semibold tabular-nums pointer-events-none">{sira + 1}/{yollar.length}</span>
          {sira > 0 && ok(-1)}
          {sira < yollar.length - 1 && ok(1)}
        </>
      )}
    </div>
  );
};

/** Takvim satırında küçük kare; çok sayfalıda "+n" */
export const KucukOnizleme: React.FC<{ anahtar: string; yollar: string[]; baslik: string; onAc: () => void; boy?: string }> = ({ anahtar, yollar, baslik, onAc, boy = 'w-16 h-16' }) => (
  <button type="button" onClick={onAc} aria-label={`${baslik}: resmi büyüt`}
    className={`relative shrink-0 ${boy} rounded-lg overflow-hidden border border-[#CFC5B4]/80 dark:border-[#3A3A3A] cursor-zoom-in`}>
    <OnizlemeResmi anahtar={anahtar} yol={yollar[0]} alt={baslik} />
    {yollar.length > 1 && <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-[#0E1C4F]/80 dark:bg-[#1C1C1C]/80 text-[#F3EFE8] text-[10px] font-semibold tabular-nums">+{yollar.length - 1}</span>}
  </button>
);

/** Büyük görünüm: yakınlaşır, çok sayfalıda yana kaydırılır (pul görünümüyle aynı el); altında kartın bilgisi */
export const OnizlemeBuyuk: React.FC<{ anahtar: string; yollar: string[]; baslik: string; ilk: number; icerik?: Icerik; /** Gösterilecek kanallar (eşleme tablosundan); yoksa kayıttakiler */ kanallar?: Icerik['kanallar']; onKapat: () => void }> = ({ anahtar, yollar, baslik, ilk, icerik, kanallar, onKapat }) => {
  const [sira, setSira] = useState(() => sayfaSirasi(ilk, yollar.length));
  const [olcek, setOlcek] = useState(1);
  const gorsel = useRef<YakinlasanGorselTutamagi>(null);
  const coklu = yollar.length > 1;
  const gec = (yon: 1 | -1) => setSira(i => sayfaGec(i, yon, yollar.length));
  const gecRef = useRef(gec);
  gecRef.current = gec;
  const kapatRef = useRef(onKapat);
  kapatRef.current = onKapat;
  // Önce hemen görünen önizleme, asıl dosya inince o; asıl dosya inmezse önizleme kalır
  const asilYeri = icerik ? asilKaynaklar(icerik)[sira] ?? null : null;
  const onizleme = useAjansResmi(anahtar, onizlemeKaynaklari(yollar[sira]));
  const asil = useAjansResmi(anahtar, asilYeri ? [asilYeri] : []);
  const [bozuk, setBozuk] = useState<string | null>(null);
  const resim = [asil, onizleme].find(r => r.adres && r.adres !== bozuk);
  const adres = resim?.adres ?? null;
  const bekliyor = !(onizleme.adres || onizleme.hata) || (!!asilYeri && !(asil.adres || asil.hata));
  const hata = bekliyor ? null : onizleme.hata || DOSYA_BOZUK;
  const baglanti = icerik ? gosterilecekBaglanti(icerik) : null;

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
    <a href={baglanti} target="_blank" rel="noreferrer" title="Taslağı yeni sekmede aç"
      className="inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-full bg-[#F3EFE8] text-[#0E1C4F] dark:text-[#1C1C1C] text-[12.5px] font-semibold hover:bg-[#F26B6F] shrink-0">
      Taslağı aç <ExternalLink className="w-3.5 h-3.5" />
    </a>
  );
  const indirDugmesi = resim?.adres && (
    <a href={resim.adres} download={resim.kaynak?.yol.split('/').pop() || 'gorsel.jpg'} title={resim === asil ? 'Tam boy dosya' : 'Küçük önizleme'}
      className="inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-full border border-[#F3EFE8]/40 text-[12.5px] font-semibold hover:border-[#F26B6F] shrink-0">
      <Download className="w-3.5 h-3.5" /> {resim === asil ? 'Görseli indir' : 'Önizlemeyi indir'}
    </a>
  );

  return (
    <div className="m-0! fixed inset-0 z-[60] flex flex-col bg-[#0E1C4F]/95 dark:bg-[#1C1C1C]/95 backdrop-blur-md text-[#F3EFE8]"
      role="dialog" aria-modal="true" aria-label={`${baslik} büyük görünüm`}>
      <div className="flex items-center gap-2 px-3 sm:px-5 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <div className="min-w-0 flex-1">
          <span className="block text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#F3EFE8]/60">{icerik?.asama === 'hazir' ? 'Paylaşıma hazır' : 'Taslak önizleme'}</span>
          <span className="block text-[14px] font-semibold truncate">{baslik}{coklu && <span className="ml-2 text-[11px] font-normal tabular-nums text-[#F3EFE8]/60">{sira + 1} / {yollar.length}</span>}</span>
        </div>
        <button type="button" onClick={() => gorsel.current?.yakinlastir(1 / 1.4)} disabled={olcek <= 1} aria-label="Uzaklaştır" className={`${yuvarlak} hidden sm:inline-flex`}><ZoomOut className="w-5 h-5" /></button>
        <button type="button" onClick={() => gorsel.current?.yakinlastir(1.4)} disabled={olcek >= 6} aria-label="Yakınlaştır" className={`${yuvarlak} hidden sm:inline-flex`}><ZoomIn className="w-5 h-5" /></button>
        <button type="button" onClick={kapat} aria-label="Kapat" className={yuvarlak}><X className="w-5 h-5" /></button>
      </div>
      <div className="flex-1 min-h-0 flex items-center gap-2 px-2 sm:px-4">
        {coklu && <span className="hidden sm:inline-flex">{ok(-1)}</span>}
        {adres ? (
          <YakinlasanGorsel ref={gorsel} adres={adres} alt={`${baslik} (${sira + 1}/${yollar.length})`} onKaydir={gec} onBosTik={kapat} onOlcek={setOlcek} onHata={() => setBozuk(adres)}
            className="flex-1 h-full min-w-0" />
        ) : (
          <div className="flex-1 h-full flex items-center justify-center text-[13px] text-[#F3EFE8]/70" onClick={kapat}>{hata || 'Resim yükleniyor…'}</div>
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
                {(kanallar ?? icerik.kanallar).map(k => <span key={k} className="px-2 py-0.5 rounded-full border border-[#F3EFE8]/25">{PLATFORM_ADI[k] ?? k}</span>)}
                <span className="px-2 py-0.5 rounded-full bg-[#F26B6F] text-[#0E1C4F] dark:text-[#1C1C1C] font-semibold">{asamaAdi(icerik.asama)}</span>
              </div>
            </div>
            {taslakDugmesi}
          </div>
          {indirDugmesi}
          {icerik.ozet
            ? <GonderiYazisiKutusu ozet={icerik.ozet} koyu />
            : <p className="text-[12px] text-[#F3EFE8]/55">Açıklama yok.</p>}
        </div>
      ) : <div className="pb-[max(0.5rem,env(safe-area-inset-bottom))]" />}
    </div>
  );
};
