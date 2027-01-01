import React, { useEffect, useState } from 'react';
import { satirCiktilari } from '../../../lib/satirCiktilari';
import { bekletiliyorMu, enYeniUstte, kemaldeMi, ustlenenAdi, yalnizAdimMi, type YapilacakSatiri } from '../../../lib/yapilacaklar';
import { DUGME_SADE, IC_KUTU, IKINCIL, YAZI } from '../../anasayfa/stil';
import { SatirCiktilari } from '../yapilacaklar/SatirCiktilari';
import { SatirBuyutme, satirGorselleri } from '../yapilacaklar/SatirBuyutme';
import { SoruYazisi } from './CevapAlani';
import '../yapilacaklar/yapilacaklar.css';

/** Satırın ilk görseli; ajansın gizli deposundan iner. Okunamazsa `yedek` görünür */
export const SatirGorseli: React.FC<{ s: YapilacakSatiri; className: string; alt?: string; yedek?: React.ReactNode }> = ({ s, className, alt = '', yedek = null }) => {
  const ilk = satirGorselleri(s)[0];
  const [src, setSrc] = useState<string | null>(null);
  const [hata, setHata] = useState(false);
  // Tablo 30 saniyede bir okunur; aynı görsel yeniden inmesin diye yalnız dosya adına bakılır
  useEffect(() => {
    if (!ilk) return;
    let iptal = false, gecici = '';
    setSrc(null); setHata(false);
    Promise.resolve(ilk.adres()).then(a => {
      if (iptal) return;
      setSrc(typeof a === 'string' ? a : (gecici = URL.createObjectURL(a)));
    }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; if (gecici) URL.revokeObjectURL(gecici); };
  }, [ilk?.ad]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ilk || hata) return <>{yedek}</>;
  return src ? <img src={src} alt={alt} onError={() => setHata(true)} className={className} /> : <span className={`block animate-pulse ${IC_KUTU} ${className}`} aria-hidden />;
};
export const gorseliVarMi = (s: YapilacakSatiri) => satirGorselleri(s).length > 0;

/** Yapılacaklar satırının ayrıntısı: soru, görseller, öbür çıktılar ve konuşma. Cevap düğmeleri `children`da */
export const TabloAyrintisi: React.FC<{ s: YapilacakSatiri; children: React.ReactNode }> = ({ s, children }) => {
  const [buyuk, setBuyuk] = useState<{ ad: string; baslik: string } | null>(null);
  const gorseller = satirGorselleri(s);
  const oburleri = satirCiktilari(s).filter(c => c.tur !== 'gorsel');
  const konusma = enYeniUstte(s.log);
  const cevabi = !kemaldeMi(s) || bekletiliyorMu(s) ? s.comment?.trim() : '';
  return (
    <div className="space-y-5">
      <div className="space-y-2"><SoruYazisi s={s} /></div>
      <div className={gorseller.length ? 'grid gap-5 xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)] items-start' : ''}>
        {gorseller.length > 0 && (
          <div className="min-w-0 space-y-2">
            <button type="button" onClick={() => setBuyuk(gorseller[0])} aria-label={`${s.title}: görseli büyüt`} className="block max-w-full rounded-2xl overflow-hidden cursor-zoom-in max-lg:mx-auto">
              <SatirGorseli s={s} alt={s.title} className="block min-h-24 min-w-24 max-w-full max-h-[280px] xl:max-h-[430px] w-auto object-contain"
                yedek={<span className={`block px-4 py-6 text-[13px] ${IC_KUTU} ${IKINCIL}`}>Görsel okunamadı; dokun, yeniden dene.</span>} />
            </button>
            {gorseller.length > 1 && <button type="button" onClick={() => setBuyuk(gorseller[0])} className={`${DUGME_SADE} max-lg:w-full`}>{gorseller.length} görselin hepsi</button>}
          </div>
        )}
        <div className="min-w-0 space-y-4">
          {cevabi && <p className={`px-4 py-3 rounded-[13px] text-[14px] leading-relaxed whitespace-pre-line break-words ${IC_KUTU} ${YAZI}`}><span className={`block text-[13px] ${IKINCIL}`}>Cevabın</span>{cevabi}</p>}
          {children}
        </div>
      </div>
      {oburleri.length > 0 && <div className="yt onay-ciktilar"><SatirCiktilari satir={{ ...s, medya: oburleri }} onBuyut={() => undefined} /></div>}
      {konusma.length > 0 && (
        <details className={`text-[14px] leading-relaxed ${YAZI}`}>
          <summary className={`min-h-11 flex items-center cursor-pointer text-[13px] ${IKINCIL}`}>Satırda yazılanlar · {konusma.length}</summary>
          <ul className="space-y-2.5">
            {konusma.map(l => <li key={l.i} className="break-words"><b className="font-semibold">{ustlenenAdi(l.who)}</b> {l.text}{l.when && <span className={`block text-[13px] ${IKINCIL}`}>{l.when}</span>}</li>)}
          </ul>
        </details>
      )}
      {buyuk && <SatirBuyutme satirlar={[s]} dosya={buyuk.ad} baslik={buyuk.baslik} onKapat={() => setBuyuk(null)} />}
    </div>
  );
};

/** "soru", "senin yapacağın" */
export const tabloTuru = (s: YapilacakSatiri) => (yalnizAdimMi(s) ? 'senin yapacağın' : 'soru');
