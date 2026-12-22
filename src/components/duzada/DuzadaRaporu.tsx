import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Copy, Download, FileText, MoreHorizontal } from 'lucide-react';
import type { Item } from '../../types';
import { ADA_OLCULERI, evrenRaporu, kisiTanimi, raporMarkdown, tarihliSatirlar, type RaporMaddesi } from '../../lib/evrenRaporu';
import { DUGME_BOS, DUGME_LAC, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Düzada Evren Raporu (6 Ekim Kemal ekledi; 7 Ekim: içerik kayıtlardan, `lib/evrenRaporu.ts`).
 * 22 Aralık (sadeleştirme, Kemal: "gayet iyi"): bölümler kapalı başlar, madde tek satır; basınca kısa özeti ve
 * "Maddeyi aç". Arama bütün bölümlerde. Tarihçe'de yalnız tarihi olanlar. Raporun tamamı PDF ve .md'de;
 * Yazdır düğmesi kalktı. Elle yazılmış kurgu cümlesi yok, boş olan "boş" görünür.
 */

interface DuzadaRaporuProps {
  items: Item[];
  onMaddeSec?: (id: string) => void;
}

/** Açılan bölümde ilk görünen madde sayısı */
const ILK = 10;
const CIZGI = 'border-[#E4DCCD] dark:border-[#3A3A3A]';
const USTU = 'cursor-pointer hover:bg-[#F3EFE8] dark:hover:bg-[#2F2F2F]';
const MENU = `w-full min-h-11 px-4 flex items-center gap-2 text-left text-[13px] ${YAZI} ${USTU}`;

const Alanlar: React.FC<{ l: Array<[string, string]> }> = ({ l }) => l.length ? (
  <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-[12px] leading-snug">
    {l.map(([ad, deger], n) => <React.Fragment key={`${ad}-${n}`}><dt className={IKINCIL}>{ad}</dt><dd className={`break-words ${YAZI}`}>{deger}</dd></React.Fragment>)}
  </dl>
) : null;

const Ozet: React.FC<{ metin: string }> = ({ metin }) => <p className={`text-[13px] leading-relaxed line-clamp-3 ${metin ? YAZI : `italic ${IKINCIL}`}`}>{metin || 'boş'}</p>;

/** Tek satır madde; basınca kısa özeti (mahallede künyesi) ve maddeye geçiş */
const MaddeSatiri: React.FC<{ m: RaporMaddesi; yan: string; kunye?: boolean; onAc?: (id: string) => void }> = ({ m, yan, kunye, onAc }) => {
  const [acik, setAcik] = useState(false);
  return (
    <li className={`border-t ${CIZGI}`}>
      <button type="button" onClick={() => setAcik(a => !a)} aria-expanded={acik} className={`w-full min-h-11 pl-6 pr-4 py-1.5 flex items-center gap-3 text-left ${USTU}`}>
        <span className={`flex-1 min-w-0 text-[14px] leading-snug break-words ${YAZI}`}>{m.ad}</span>
        {yan && <span className={`shrink-0 max-w-[50%] truncate text-[12px] ${IKINCIL}`}>{yan}</span>}
      </button>
      {acik && (
        <div className="pl-6 pr-4 pb-3 space-y-2">
          {kunye && <Alanlar l={m.kunye.map(f => [f.label, f.value])} />}
          <Ozet metin={m.ozet} />
          {onAc && <button type="button" onClick={() => onAc(m.id)} className={DUGME_BOS}>Maddeyi aç <ArrowRight className="w-3.5 h-3.5" /></button>}
        </div>
      )}
    </li>
  );
};

/** Kapalı başlayan bölüm; arama sürerken açık durur, uyanı yoksa gizlenir (arama silinince eski hâline döner). Boş bölüm açılmaz */
const Bolum: React.FC<{ ad: string; sayi?: number; ara: boolean; children: (hepsi: boolean) => React.ReactNode }> = ({ ad, sayi, ara, children }) => {
  const [acik, setAcik] = useState(false);
  const [hepsi, setHepsi] = useState(false);
  const gorunur = (acik || ara) && sayi !== 0;
  if (ara && sayi === 0) return null;
  return (
    <section className={`border-t first:border-t-0 ${CIZGI}`}>
      <button type="button" disabled={sayi === 0 || ara} onClick={() => setAcik(a => !a)} aria-expanded={gorunur}
        className={`w-full min-h-12 px-4 flex items-center gap-2 text-left disabled:cursor-default ${sayi === 0 || ara ? '' : USTU}`}>
        <h3 className={`text-[14px] font-semibold ${sayi === 0 ? IKINCIL : YAZI}`}>{ad}</h3>
        {sayi !== undefined && <span className={`text-[13px] tabular-nums ${IKINCIL}`}>{sayi || 'boş'}</span>}
        {sayi !== 0 && !ara && <ChevronDown className={`ml-auto w-4 h-4 shrink-0 ${acik ? 'rotate-180' : ''} ${IKINCIL}`} />}
      </button>
      {gorunur && children(hepsi)}
      {gorunur && (sayi || 0) > ILK && (
        <button type="button" onClick={() => setHepsi(h => !h)} aria-expanded={hepsi} className={`w-full min-h-11 pl-6 pr-4 text-left text-[13px] font-semibold border-t ${CIZGI} ${IKINCIL} ${USTU}`}>
          {hepsi ? 'Daha az' : `${sayi! - ILK} satır daha`}
        </button>
      )}
    </section>
  );
};

export const DuzadaRaporu: React.FC<DuzadaRaporuProps> = ({ items, onMaddeSec }) => {
  const [arama, setArama] = useState('');
  const [hamMetin, setHamMetin] = useState(false);
  const [menu, setMenu] = useState(false);
  const [kopyalandi, setKopyalandi] = useState(false);
  const [pdfDurumu, setPdfDurumu] = useState<'' | 'hazirlaniyor' | 'hata'>('');
  const menuYeri = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const kapat = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !menuYeri.current?.contains(e.target as Node)) setMenu(false); };
    document.addEventListener('pointerdown', kapat);
    document.addEventListener('keydown', kapat);
    return () => { document.removeEventListener('pointerdown', kapat); document.removeEventListener('keydown', kapat); };
  }, [menu]);

  const r = useMemo(() => evrenRaporu(items), [items]);
  const md = useMemo(() => (hamMetin ? raporMarkdown(r) : ''), [hamMetin, r]);
  const tarihler = useMemo(() => tarihliSatirlar(r.tarihce), [r]);

  const q = arama.trim().toLocaleLowerCase('tr');
  const ara = !!q;
  const gecer = (...s: string[]) => !q || s.some(x => x.toLocaleLowerCase('tr').includes(q));
  const suz = <T extends RaporMaddesi>(l: T[]) => l.filter(m => gecer(m.ad, m.ozet, m.mahalle, ...m.kunye.map(f => f.value)));

  const kopyala = async () => {
    try {
      await navigator.clipboard.writeText(raporMarkdown(r));
      setKopyalandi(true);
      setTimeout(() => setKopyalandi(false), 2000);
    } catch { /* pano izni yoksa sessiz */ }
  };
  const indirMarkdown = () => {
    const blob = new Blob([raporMarkdown(r)], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `duzada-evren-raporu-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  // PDF yazıcı (jsPDF + Poppins) yalnız tıklanınca yüklenir
  const indirPdf = async () => {
    setPdfDurumu('hazirlaniyor');
    try {
      const { evrenRaporuPdf } = await import('../../lib/raporPdf');
      await evrenRaporuPdf(items);
      setPdfDurumu('');
    } catch (e) {
      console.error('PDF hazırlanamadı:', e);
      setPdfDurumu('hata');
    }
  };

  /** Madde bölümü; yanında mahallesi (kişide mesleği) */
  const maddeBolumu = (ad: string, l: RaporMaddesi[], yan: (m: RaporMaddesi) => string = m => m.mahalle, kunye = false) => {
    const s = suz(l);
    return (
      <Bolum key={ad} ad={ad} sayi={s.length} ara={ara}>
        {hepsi => <ul>{(hepsi ? s : s.slice(0, ILK)).map(m => <MaddeSatiri key={m.id} m={m} yan={yan(m)} kunye={kunye} onAc={onMaddeSec} />)}</ul>}
      </Bolum>
    );
  };
  const tarihSuz = tarihler.filter(t => gecer(t.tarih, t.madde));
  const adaAlanlari: Array<[string, string]> = [...ADA_OLCULERI, ...(r.ada?.kunye || []).map((f): [string, string] => [f.label, f.value])];
  const adaGorunur = !ara || gecer('Ada', r.ada?.ozet || '', ...adaAlanlari.map(a => a[1]));
  const maddeListeleri: RaporMaddesi[][] = [r.mahalleler, r.kurumlar, r.mekanlar, r.yerler, r.aileler, r.olaylar, r.kisiler];
  const mahalleSayisi = new Map(r.mahalleler.map(m => [m.id, m.maddeSayisi]));
  const bolumler = [
    maddeBolumu('Mahalleler', r.mahalleler, m => `${mahalleSayisi.get(m.id)} madde`, true),
    maddeBolumu('Kurumlar', r.kurumlar), maddeBolumu('Mekânlar', r.mekanlar), maddeBolumu('Cadde, meydan ve yer adları', r.yerler),
    maddeBolumu('Aileler', r.aileler), maddeBolumu('Olaylar', r.olaylar), maddeBolumu('Kişiler', r.kisiler, m => kisiTanimi(m) || m.mahalle)
  ];

  return (
    <div className="max-w-3xl space-y-3">
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <h2 className={`text-[17px] font-bold leading-snug ${YAZI}`}>Düzada Evren Raporu</h2>
          <p className={`text-[12px] leading-snug ${IKINCIL}`}>{r.sayilar.toplam} madde · {r.sayilar.kisi} kişi · {r.sayilar.mekan + r.sayilar.kurum} mekân ve kurum · {r.sayilar.taslak} taslak</p>
        </div>
        <button type="button" onClick={() => void indirPdf()} disabled={pdfDurumu === 'hazirlaniyor'} className={`${DUGME_LAC} shrink-0 min-h-11`} title="Raporun tamamı">
          <Download className="w-3.5 h-3.5" /> {pdfDurumu === 'hazirlaniyor' ? 'Hazırlanıyor…' : 'PDF indir'}
        </button>
        <div ref={menuYeri} className="relative shrink-0">
          <button type="button" onClick={() => setMenu(a => !a)} aria-expanded={menu} aria-label="Diğer çıktılar" className={`${DUGME_BOS} min-h-11 min-w-11 justify-center`}><MoreHorizontal className="w-4 h-4" /></button>
          {menu && (
            <div className={`${KART} absolute right-0 top-full mt-1 z-20 w-56 overflow-hidden shadow-lg`}>
              <button type="button" onClick={() => void kopyala()} className={MENU}>{kopyalandi ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {kopyalandi ? 'Kopyalandı' : 'Metni kopyala'}</button>
              <button type="button" onClick={() => { indirMarkdown(); setMenu(false); }} className={MENU}><Download className="w-4 h-4" /> Metin dosyası (.md)</button>
              <button type="button" onClick={() => { setHamMetin(h => !h); setMenu(false); }} className={MENU}><FileText className="w-4 h-4" /> {hamMetin ? 'Rapora dön' : 'Ham metni göster'}</button>
            </div>
          )}
        </div>
      </div>
      {pdfDurumu === 'hata' && <p className="text-[12px] text-[#C23B40] dark:text-[#F26B6F]">PDF hazırlanamadı (yazı tipi yüklenemedi olabilir). Bağlantını kontrol edip yeniden dene.</p>}

      {hamMetin ? (
        <textarea readOnly value={md} rows={24} aria-label="Raporun ham metni" className={`${KART} w-full p-3.5 text-[13px] leading-relaxed resize-y focus:outline-hidden ${YAZI}`} />
      ) : (<>
        <input type="search" value={arama} onChange={e => setArama(e.target.value)} placeholder="Ara: madde, kişi, yer…" aria-label="Raporda ara"
          className={`w-full min-h-11 px-3.5 rounded-xl text-[16px] lg:text-[14px] bg-white dark:bg-[#2E2E2E] border border-[#CFC5B4] dark:border-[#3A3A3A] placeholder:text-[#6A5E4C] dark:placeholder:text-[#9E9C98] focus:outline-hidden focus:border-[#F26B6F] ${YAZI}`} />
        <div className={`${KART} overflow-hidden`}>
          <Bolum ad="Ada" ara={ara} sayi={adaGorunur ? undefined : 0}>{() => (
              <div className={`px-4 py-3 space-y-2 border-t ${CIZGI}`}>
                <Alanlar l={adaAlanlari} />
                <Ozet metin={r.ada?.ozet || ''} />
                {r.ada && onMaddeSec && <button type="button" onClick={() => onMaddeSec(r.ada!.id)} className={DUGME_BOS}>Maddeyi aç <ArrowRight className="w-3.5 h-3.5" /></button>}
              </div>
            )}</Bolum>
          {bolumler}
          <Bolum ad="Tarihçe" sayi={tarihSuz.length} ara={ara}>{hepsi => (
              <ul>{(hepsi ? tarihSuz : tarihSuz.slice(0, ILK)).map((t, n) => (
                <li key={n} className={`border-t ${CIZGI}`}>
                  <button type="button" onClick={() => onMaddeSec?.(t.maddeId)} title="Maddeyi aç" className={`w-full min-h-11 pl-6 pr-4 py-1.5 text-left text-[13px] leading-snug ${YAZI} ${USTU}`}>
                    <b className="font-semibold">{t.tarih}</b> · {t.madde} <span className={IKINCIL}>({t.alan.toLocaleLowerCase('tr')})</span>
                  </button>
                </li>
              ))}</ul>
            )}</Bolum>
          {ara && !adaGorunur && !tarihSuz.length && maddeListeleri.every(l => !suz(l).length) && <p className={`px-4 py-4 text-[13px] ${IKINCIL}`}>Uyan madde yok.</p>}
        </div>
        <p className={`px-1 text-[12px] ${IKINCIL}`}>Özetler burada kısa; raporun tamamı PDF'te.</p>
      </>)}
    </div>
  );
};
