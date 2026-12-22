import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { gorselAdresi } from '../../lib/geceTuru';
import { githubAdresi, type KitMarkasi } from '../../lib/markaKiti';
import { pdfAdresi } from '../ajans/AjanIsiIcerigi';
import { BuyukGorsel } from '../oyun/PlanGalerisi';
import { DUGME_BOS, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Brand board KKM'nin içinde sayfa sayfa (22 Aralık, Kemal). Sayfaların küçük kopyaları ve PDF ajansın
 * gizli deposundan bu tarayıcıdaki anahtarla okunur; hiçbir yere yazılmaz. Kitte sayfa kopyası yoksa
 * PDF'in kendisi açılır.
 */

/** Ajansın deposundaki dosyanın geçici adresi; okunamazsa `hata` */
export function useAjansGorseli(anahtar: string, yol: string | null): { src: string | null; hata: boolean } {
  const [d, setD] = useState<{ yol: string | null; src: string | null; hata: boolean }>({ yol: null, src: null, hata: false });
  useEffect(() => {
    if (!anahtar || !yol) return;
    let iptal = false;
    gorselAdresi(anahtar, 'main', yol)
      .then(src => { if (!iptal) setD({ yol, src, hata: false }); })
      .catch(() => { if (!iptal) setD({ yol, src: null, hata: true }); });
    return () => { iptal = true; };
  }, [anahtar, yol]);
  return d.yol === yol ? d : { src: null, hata: false };
}

/**
 * Ajansın deposundaki PDF'i yeni sekmede açar. Sekme hemen açılır (açılır pencere engeli), belge
 * okununca içine yüklenir; okunamazsa sekme kapanır, hata atılır.
 */
export async function ajansPdfAc(anahtar: string, yol: string | (() => Promise<string>)): Promise<string> {
  const sekme = window.open('', '_blank');
  try {
    const u = await pdfAdresi(anahtar, githubAdresi(typeof yol === 'string' ? yol : await yol()));
    if (sekme) sekme.location.href = u;
    return u;
  } catch (e) {
    sekme?.close();
    throw e;
  }
}

const KucukSayfa: React.FC<{ anahtar: string; yol: string; no: number; aktif: boolean; onSec: () => void }> = ({ anahtar, yol, no, aktif, onSec }) => {
  const { src } = useAjansGorseli(anahtar, yol);
  return (
    <button type="button" onClick={onSec} aria-label={`${no}. sayfa`} aria-current={aktif || undefined}
      className={`w-20 lg:w-auto lg:flex-1 shrink-0 lg:max-w-40 aspect-[297/210] rounded-md overflow-hidden bg-[#F3EFE8] cursor-pointer border-2 ${aktif ? 'border-[#F26B6F]' : 'border-transparent hover:border-[#CFC5B4]'}`}>
      {src ? <img src={src} alt="" className="w-full h-full object-cover" /> : <span className="text-[11px] text-[#6A5E4C]">{no}</span>}
    </button>
  );
};

export const BrandBoard: React.FC<{ m: KitMarkasi; anahtar: string }> = ({ m, anahtar }) => {
  const sayfalar = m.boardSayfalari;
  const ad = m.ad || m.klasor;
  const [sira, setSira] = useState(0);
  const [buyuk, setBuyuk] = useState(false);
  const [pdf, setPdf] = useState<{ src?: string; hata?: boolean; okunuyor?: boolean }>({});
  const { src, hata } = useAjansGorseli(anahtar, sayfalar[sira] ?? null);
  const git = useCallback((n: number) => setSira(s => Math.min(sayfalar.length - 1, Math.max(0, s + n))), [sayfalar.length]);
  const pdfYolu = m.brandBoard;
  // Sayfa kopyası yoksa geniş ekranda PDF burada açılır (telefonda PDF çerçevede görünmez; düğmeyle)
  const cercevede = !sayfalar.length && !!pdfYolu && typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;
  useEffect(() => {
    if (!cercevede || !pdfYolu) return;
    let iptal = false;
    pdfAdresi(anahtar, githubAdresi(pdfYolu)).then(u => { if (!iptal) setPdf({ src: u }); }).catch(() => { if (!iptal) setPdf({ hata: true }); });
    return () => { iptal = true; };
  }, [cercevede, pdfYolu, anahtar]);

  const pdfAc = async () => {
    if (!pdfYolu) return;
    setPdf(p => ({ ...p, okunuyor: true, hata: false }));
    try {
      setPdf({ src: await ajansPdfAc(anahtar, pdfYolu) });
    } catch {
      setPdf({ hata: true });
    }
  };

  if (!sayfalar.length && !pdfYolu) return null;
  const ok = `min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 inline-flex items-center justify-center rounded-lg border border-[#CFC5B4] dark:border-[#3A3A3A] ${YAZI} hover:border-[#F26B6F] disabled:opacity-30 cursor-pointer`;
  return (
    <section className={`${KART} p-3 lg:p-4 space-y-2.5`} aria-label={`${ad} brand board`}
      onKeyDown={e => { if (e.key === 'ArrowLeft') git(-1); else if (e.key === 'ArrowRight') git(1); }}>
      <div className="flex items-center gap-2">
        <h3 className={`flex-1 min-w-0 text-[15px] font-bold ${YAZI}`}>Brand board</h3>
        {sayfalar.length > 1 && <>
          <button type="button" className={ok} onClick={() => git(-1)} disabled={sira === 0} aria-label="Önceki sayfa"><ChevronLeft className="w-4 h-4" /></button>
          <span className={`text-[12px] tabular-nums ${IKINCIL}`}>{sira + 1} / {sayfalar.length}</span>
          <button type="button" className={ok} onClick={() => git(1)} disabled={sira === sayfalar.length - 1} aria-label="Sonraki sayfa"><ChevronRight className="w-4 h-4" /></button>
        </>}
        {pdfYolu && <button type="button" onClick={() => void pdfAc()} disabled={pdf.okunuyor} className={`${DUGME_BOS} lg:min-h-9`}><ExternalLink className="w-3.5 h-3.5" /> {pdf.okunuyor ? 'Açılıyor…' : 'PDF'}</button>}
      </div>
      {sayfalar.length > 0 && (
        <button type="button" onClick={() => src && setBuyuk(true)} aria-label={`${sira + 1}. sayfayı büyüt`}
          className="block w-full max-w-5xl mx-auto aspect-[1400/991] rounded-lg overflow-hidden bg-[#F3EFE8] cursor-zoom-in">
          {src ? <img src={src} alt={`${ad} brand board, ${sira + 1}. sayfa`} className="w-full h-full object-contain" />
            : <span className="text-[12px] text-[#6A5E4C]">{hata ? 'Sayfa okunamadı; PDF düğmesini dene.' : 'Okunuyor…'}</span>}
        </button>
      )}
      {sayfalar.length > 1 && (
        <div className="flex gap-1.5 max-w-5xl mx-auto overflow-x-auto [scrollbar-width:none]">
          {sayfalar.map((y, n) => <KucukSayfa key={y} anahtar={anahtar} yol={y} no={n + 1} aktif={n === sira} onSec={() => setSira(n)} />)}
        </div>
      )}
      {!sayfalar.length && (cercevede && !pdf.hata
        ? pdf.src ? <iframe src={pdf.src} title={`${ad} brand board`} className="block w-full h-[75vh] rounded-lg bg-white" /> : <p className={`text-[12px] ${IKINCIL}`}>Okunuyor…</p>
        : !pdf.hata && <p className={`text-[12px] ${IKINCIL}`}>Sayfa sayfa görünüm kitte henüz yok; board PDF düğmesiyle açılır.</p>)}
      {pdf.hata && <p className={`text-[12px] ${YAZI}`}>PDF okunamadı. Bağlantıyı denetleyip yeniden bas.</p>}
      {buyuk && src && createPortal(
        <div className="fixed inset-0 z-[80]"><BuyukGorsel ogeler={[{ adres: src, baslik: `${ad} · ${sira + 1} / ${sayfalar.length}` }]} onKapat={() => setBuyuk(false)} /></div>,
        document.body,
      )}
    </section>
  );
};
