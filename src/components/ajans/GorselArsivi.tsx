import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, RefreshCw, X } from 'lucide-react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { ajansOnbelleginiTemizle } from '../../lib/ajansOkuma';
import { ajanAdi, GECE_TURU_YOLU, geceTurunuOku, gorselAdresi, gorselYolu, turGunuYazi, yazilarHazir } from '../../lib/geceTuru';
import { geceGorselleri, gunlereAyir, mesaiGorselleriniOku, type ArsivGorseli, type ArsivKaynagi } from '../../lib/gorselArsivi';
import { SayfaBasi } from '../kabuk/SayfaBasi';
import { DUGME_BOS, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Görsel arşivi (5 Aralık, Kemal): gece turunun ve Mesai Modu'nun görselleri
 * tarihe göre tek ekranda (`lib/gorselArsivi.ts`). Ajans → Görsel arşivi.
 *
 * - Küçük resimde önizleme iner (varsa), yalnız ekrana gelince; büyük hâl basınca.
 * - Her görselde tarih (gün başlığı), ajan, kısa not ve "Yapay zekâ taslağı
 *   (Kemal onaylamadı)" etiketi; oyunun ekran görüntüsünde yerine "Ekran görüntüsü" (24 Aralık).
 * - Yalnız okur: kayda ve ajansın deposuna hiçbir şey yazılmaz.
 */

const ETIKET_YAZISI = 'Yapay zekâ taslağı (Kemal onaylamadı)';
const KAYNAK_ADI: Record<ArsivKaynagi, string> = { gece: 'Gece turu', mesai: 'Mesai Modu' };
type Suzgec = 'hepsi' | ArsivKaynagi;

/** Ekrana gelince indirilen görsel; inene kadar krem iskelet, inmezse "açılamadı" */
const ArsivResmi: React.FC<{ anahtar: string; g: ArsivGorseli; boy: 'kucuk' | 'buyuk'; className: string }> = ({ anahtar, g, boy, className }) => {
  const kutu = useRef<HTMLSpanElement>(null);
  const [gorundu, setGorundu] = useState(boy === 'buyuk');
  const [src, setSrc] = useState<string | null>(null);
  const [hata, setHata] = useState(false);
  const yol = gorselYolu(g, boy);
  useEffect(() => {
    if (gorundu || !kutu.current) return;
    const g_ = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) setGorundu(true); }, { rootMargin: '300px' });
    g_.observe(kutu.current);
    return () => g_.disconnect();
  }, [gorundu]);
  useEffect(() => {
    if (!gorundu) return;
    let iptal = false;
    setSrc(null); setHata(false);
    gorselAdresi(anahtar, g.dal, yol).then(s => { if (!iptal) setSrc(s); }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [anahtar, g.dal, yol, gorundu]);
  if (src) return <img src={src} alt={g.not || 'Görsel'} className={`${className} object-contain bg-[#F3EFE8] dark:bg-[#1C1C1C]`} />;
  return (
    <span ref={kutu} className={`${className} flex items-center justify-center gap-1 bg-[#F3EFE8] dark:bg-[#1C1C1C] text-[11px] ${IKINCIL} ${hata ? '' : 'animate-pulse'}`}>
      {hata && <><ImageOff className="w-3.5 h-3.5" /> Açılamadı</>}
    </span>
  );
};

const Etiket: React.FC<{ g: ArsivGorseli; className?: string }> = ({ g, className = '' }) => (g.ekran
  ? <span className={`inline-block px-1.5 py-0.5 rounded-md border border-[#CFC5B4] dark:border-[#3A3A3A] text-[10px] font-semibold leading-tight ${IKINCIL} ${className}`}>Ekran görüntüsü</span>
  : <span className={`inline-block px-1.5 py-0.5 rounded-md border border-[#F26B6F]/50 text-[10px] font-semibold leading-tight text-[#B5474B] dark:text-[#F26B6F] ${className}`}>{ETIKET_YAZISI}</span>
);

export const GorselArsivi: React.FC = () => {
  const anahtar = anahtariOku();
  const [liste, setListe] = useState<ArsivGorseli[] | null>(null);
  const [hata, setHata] = useState('');
  const [mesaiHatasi, setMesaiHatasi] = useState('');
  const [yenile, setYenile] = useState(0);
  const [suzgec, setSuzgec] = useState<Suzgec>('hepsi');
  const [ajan, setAjan] = useState('');
  const [buyuk, setBuyuk] = useState<string | null>(null);

  useEffect(() => {
    if (!anahtar) return;
    let iptal = false;
    setHata(''); setMesaiHatasi('');
    Promise.all([
      geceTurunuOku(anahtar).then(geceGorselleri),
      mesaiGorselleriniOku(anahtar).catch(e => { if (!iptal) setMesaiHatasi(e instanceof Error ? e.message : String(e)); return [] as ArsivGorseli[]; })
    ]).then(([gece, mesai]) => { if (!iptal) setListe([...gece, ...mesai]); })
      .catch(e => { if (!iptal) setHata(e instanceof Error ? e.message : String(e)); })
      .finally(() => yazilarHazir());
    return () => { iptal = true; };
  }, [anahtar, yenile]);

  const yenidenOku = useCallback(() => { ajansOnbelleginiTemizle(GECE_TURU_YOLU); setListe(null); setYenile(n => n + 1); }, []);

  const ajanlar = useMemo(() => [...new Set<string>((liste ?? []).map(g => g.ajan).filter(Boolean))].sort((a, b) => ajanAdi(a).localeCompare(ajanAdi(b), 'tr')), [liste]);
  const suzulmus = useMemo(() => (liste ?? []).filter(g => (suzgec === 'hepsi' || g.kaynak === suzgec) && (!ajan || g.ajan === ajan)), [liste, suzgec, ajan]);
  const gunler = useMemo(() => gunlereAyir(suzulmus), [suzulmus]);
  // Büyütmede sıra ekrandakiyle aynı (gün gün)
  const sirali = useMemo(() => gunler.flatMap(g => g.gorseller), [gunler]);
  const buyukSira = buyuk ? sirali.findIndex(g => g.id === buyuk) : -1;
  const buyukGorsel = buyukSira >= 0 ? sirali[buyukSira] : null;
  const kaydir = useCallback((d: number) => {
    if (buyukSira < 0) return;
    const y = sirali[buyukSira + d];
    if (y) setBuyuk(y.id);
  }, [buyukSira, sirali]);

  useEffect(() => {
    if (!buyuk) return;
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBuyuk(null);
      else if (e.key === 'ArrowLeft') kaydir(-1);
      else if (e.key === 'ArrowRight') kaydir(1);
    };
    window.addEventListener('keydown', tus);
    return () => window.removeEventListener('keydown', tus);
  }, [buyuk, kaydir]);

  const cip = (secili: boolean) => `min-h-9 lg:min-h-0 inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${secili ? 'bg-[#0E1C4F] dark:bg-[#525252] border-[#0E1C4F] dark:border-[#3A3A3A] text-[#F3EFE8]' : 'border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] hover:border-[#F26B6F]'}`;

  return (
    <div className="space-y-3">
      <SayfaBasi baslik="Görsel arşivi">
        <button type="button" onClick={yenidenOku} disabled={!anahtar || (liste === null && !hata)} className={DUGME_BOS}>
          <RefreshCw className="w-3.5 h-3.5" /> Yenile
        </button>
      </SayfaBasi>

      {!anahtar ? (
        <p className={`${KART} p-3.5 text-[12px] ${IKINCIL}`}>Bu tarayıcıda GitHub anahtarı yok; ajansın görselleri okunamıyor. Anahtar Ajanlar ve otomasyonlar → Ajans bağlantısı'nda bir kez girilir.</p>
      ) : hata ? (
        <p className={`${KART} p-3.5 text-[12px] ${IKINCIL}`}>Görseller okunamadı: {hata}</p>
      ) : liste === null ? (
        <p className={`text-[12px] ${IKINCIL}`}>Görseller okunuyor…</p>
      ) : (
        <>
          <div className={`${KART} p-2.5 flex flex-wrap items-center gap-1.5`}>
            {(['hepsi', 'gece', 'mesai'] as const).map(s => (
              <button key={s} type="button" onClick={() => setSuzgec(s)} aria-pressed={suzgec === s} className={cip(suzgec === s)}>
                {s === 'hepsi' ? 'Hepsi' : KAYNAK_ADI[s]}
              </button>
            ))}
            <select value={ajan} onChange={e => setAjan(e.target.value)} aria-label="Ajan"
              className="min-h-9 lg:min-h-0 px-2 py-1 rounded-lg border border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#FAF8F5] dark:bg-[#262626] text-[11px] font-semibold text-[#0E1C4F] dark:text-[#ECECEA] cursor-pointer">
              <option value="">Bütün ajanlar</option>
              {ajanlar.map(a => <option key={a} value={a}>{ajanAdi(a)}</option>)}
            </select>
            <span className={`ml-auto text-[11px] ${IKINCIL}`}>{suzulmus.length} görsel · {gunler.length} gün</span>
          </div>
          <p className={`text-[12px] ${IKINCIL}`}>Ekran görüntüsü yazmayanlar yapay zekâ taslağı; sen onaylamadan hiçbir yere gitmez. Görsele basınca büyür.</p>
          {mesaiHatasi && <p className={`text-[12px] ${IKINCIL}`}>Mesai Modu dalları okunamadı ({mesaiHatasi}); yalnız gece turu görünüyor.</p>}
          {!gunler.length && <p className={`${KART} p-3.5 text-[12px] ${IKINCIL}`}>Bu süzgeçte görsel yok.</p>}
          {gunler.map(gun => (
            <section key={gun.tarih} className={`${KART} p-3`}>
              <h2 className={`mb-2 text-[13px] font-bold ${YAZI}`}>
                {turGunuYazi(gun.tarih)} <span className={`font-normal text-[11px] ${IKINCIL}`}>· {gun.gorseller.length} görsel</span>
              </h2>
              <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
                {gun.gorseller.map(g => (
                  <figure key={g.id} className="min-w-0">
                    <button type="button" onClick={() => setBuyuk(g.id)} title="Büyüt" className="block w-full cursor-zoom-in">
                      <ArsivResmi anahtar={anahtar} g={g} boy="kucuk" className="w-full h-36 lg:h-40 rounded-lg border border-[#CFC5B4]/70 dark:border-[#3A3A3A]" />
                    </button>
                    <figcaption className="mt-1 space-y-0.5">
                      <div className={`text-[11px] font-semibold truncate ${YAZI}`}>{g.ajan ? ajanAdi(g.ajan) : 'Ajan yazılmamış'} <span className={`font-normal ${IKINCIL}`}>· {KAYNAK_ADI[g.kaynak]}</span></div>
                      {g.not && <div className={`text-[11px] leading-snug line-clamp-2 ${IKINCIL}`} title={g.not}>{g.not}</div>}
                      <Etiket g={g} />
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          ))}
        </>
      )}

      {buyukGorsel && anahtar && (
        <div className="fixed inset-0 z-[95] flex flex-col bg-[#F3EFE8] dark:bg-[#1C1C1C]" role="dialog" aria-label={buyukGorsel.not || 'Görsel'}>
          <div className="flex items-start gap-2 px-4 py-3 border-b border-[#CFC5B4] dark:border-[#3A3A3A]">
            <div className="flex-1 min-w-0">
              <div className={`text-[13px] font-semibold truncate ${YAZI}`}>{buyukGorsel.not || 'Görsel'}</div>
              <div className={`text-[11px] ${IKINCIL}`}>{turGunuYazi(buyukGorsel.tarih)} · {buyukGorsel.ajan ? ajanAdi(buyukGorsel.ajan) : 'Ajan yazılmamış'} · {KAYNAK_ADI[buyukGorsel.kaynak]}</div>
              <Etiket g={buyukGorsel} className="mt-1" />
            </div>
            <button type="button" onClick={() => setBuyuk(null)} className={`inline-flex items-center gap-1 min-h-11 px-3 rounded-lg border border-[#CFC5B4] dark:border-[#3A3A3A] text-[12px] font-semibold ${YAZI} cursor-pointer`}>
              <X className="w-3.5 h-3.5" /> Kapat
            </button>
          </div>
          <div className="relative flex-1 min-h-0 p-3 flex items-center justify-center">
            <ArsivResmi key={buyukGorsel.id} anahtar={anahtar} g={buyukGorsel} boy="buyuk" className="max-w-full max-h-full h-full w-full rounded-xl" />
            <button type="button" onClick={() => kaydir(-1)} disabled={buyukSira <= 0} aria-label="Önceki görsel"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-full bg-[#FAF8F5]/90 dark:bg-[#262626]/90 border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] disabled:opacity-30 cursor-pointer">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button type="button" onClick={() => kaydir(1)} disabled={buyukSira >= sirali.length - 1} aria-label="Sonraki görsel"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-full bg-[#FAF8F5]/90 dark:bg-[#262626]/90 border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] disabled:opacity-30 cursor-pointer">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GorselArsivi;
