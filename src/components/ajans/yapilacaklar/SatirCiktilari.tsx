import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, FileText, Image as Resim, Music, Play, RotateCw, X } from 'lucide-react';
import { anahtariOku } from '../../../lib/oyunAyarlari';
import { ciktiyiIndir, ciktiyiUnut, satirCiktilari, yaziMi, type CiktiTuru, type SatirCiktisi } from '../../../lib/satirCiktilari';
import type { YapilacakSatiri } from '../../../lib/yapilacaklar';
import { Metin } from '../AjanIsiIcerigi';

const SIMGE: Record<CiktiTuru, typeof Play> = { video: Play, ses: Music, gorsel: Resim, belge: FileText };
const TUR_ADI: Record<CiktiTuru, string> = { video: 'video', ses: 'ses', gorsel: 'görsel', belge: 'belge' };
const adi = (c: SatirCiktisi) => c.baslik?.trim() || c.ad;

/** Sayfada aynı anda tek ses: biri başlayınca önceki durur */
let calan: HTMLMediaElement | null = null;
const basladi = (e: React.SyntheticEvent<HTMLMediaElement>) => {
  if (calan && calan !== e.currentTarget) calan.pause();
  calan = e.currentTarget;
};

type Hal = { tur: 'iniyor'; yuzde: number | null } | { tur: 'hata'; metin: string } | { tur: 'hazir'; adres: string; yazi?: string };

/** Açılan çıktı: iner, satırın içinde oynar ya da görünür. Kapanınca geçici adresi bırakılır. */
const AcikCikti: React.FC<{ cikti: SatirCiktisi; onKapat: () => void; onBuyut: (adres: string) => void }> = ({ cikti, onKapat, onBuyut }) => {
  const [hal, setHal] = useState<Hal>({ tur: 'iniyor', yuzde: null });
  const [deneme, setDeneme] = useState(0);
  const guncel = useRef({ cikti, onBuyut });
  guncel.current = { cikti, onBuyut };
  // Yalnız dosya değişince: tablo 30 sn'de bir okununca oynayan video baştan başlamasın
  useEffect(() => {
    const kesici = new AbortController();
    const c = guncel.current.cikti;
    let adres = '';
    setHal({ tur: 'iniyor', yuzde: null });
    void (async () => {
      try {
        const b = await ciktiyiIndir(anahtariOku(), c, yuzde => {
          if (!kesici.signal.aborted) setHal(h => (h.tur === 'iniyor' && h.yuzde === yuzde ? h : { tur: 'iniyor', yuzde }));
        }, kesici.signal);
        const yazi = c.tur === 'belge' && yaziMi(c.ad) ? await b.text() : undefined;
        if (kesici.signal.aborted) return;
        adres = URL.createObjectURL(b);
        setHal({ tur: 'hazir', adres, yazi });
        if (c.tur === 'gorsel') guncel.current.onBuyut(adres);
      } catch (e) {
        if (!kesici.signal.aborted) setHal({ tur: 'hata', metin: `İnmedi: ${e instanceof Error ? e.message : String(e)}` });
      }
    })();
    return () => { kesici.abort(); if (adres) URL.revokeObjectURL(adres); };
  }, [cikti.ad, cikti.tur, deneme]);
  const acilmadi = () => { ciktiyiUnut(cikti.ad); setHal({ tur: 'hata', metin: 'Bu dosya tarayıcıda açılamadı' }); };

  const ad = adi(cikti);
  const icerik = () => {
    if (hal.tur === 'iniyor') return <p role="status" className="yt-kucuk">İniyor…{hal.yuzde !== null && ` %${hal.yuzde}`}</p>;
    if (hal.tur === 'hata') return (
      <p role="alert" className="yt-kucuk">{hal.metin}. <button type="button" onClick={() => setDeneme(n => n + 1)} className="yt-dugme"><RotateCw className="inline w-3 h-3" /> Yeniden dene</button></p>
    );
    // Dosya zaten inmiş: `metadata` ağdan bir şey indirmez, videonun boyu baştan bilinir
    if (cikti.tur === 'video') return <video src={hal.adres} controls playsInline preload="metadata" onPlay={basladi} onError={acilmadi} aria-label={ad} />;
    if (cikti.tur === 'ses') return <audio src={hal.adres} controls preload="metadata" onPlay={basladi} onError={acilmadi} aria-label={ad} />;
    if (cikti.tur === 'gorsel') return <button type="button" onClick={() => onBuyut(hal.adres)} aria-label={`${ad}, büyüt`} className="yt-resim"><img src={hal.adres} alt={ad} onError={acilmadi} /></button>;
    if (hal.yazi !== undefined) return <div className="yt-belge" tabIndex={0} role="region" aria-label={ad}><Metin md={hal.yazi} /></div>;
    const pdf = /\.pdf$/i.test(cikti.ad);
    return <a href={hal.adres} target="_blank" rel="noreferrer" download={pdf ? undefined : cikti.ad} className="yt-dugme yt-ac"><ExternalLink className="w-3.5 h-3.5" /> {pdf ? 'Aç' : 'İndir'}</a>;
  };
  return (
    <div className="yt-acik">
      <div className="yt-acikbas"><b>{ad}</b><button type="button" onClick={onKapat} aria-label={`${ad}: kapat`}><X className="w-4 h-4" /></button></div>
      {icerik()}
    </div>
  );
};

/** Satırın "Çıktılar" şeridi: dokunmadan hiçbir dosya inmez; satırda aynı anda bir çıktı açık durur */
export const SatirCiktilari: React.FC<{ satir: YapilacakSatiri; onBuyut: (adres: string, baslik: string) => void }> = ({ satir, onBuyut }) => {
  const [acikAd, setAcikAd] = useState<string | null>(null);
  const ciktilar = satirCiktilari(satir);
  if (!ciktilar.length) return null;
  const acik = ciktilar.find(c => c.ad === acikAd);
  return (
    <div className="yt-ciktilar" role="group" aria-label={`${satir.code} çıktıları`}>
      <div className="yt-ciktiserit">
        <span>Çıktılar</span>
        {ciktilar.map(c => {
          const Simge = SIMGE[c.tur];
          return (
            <button key={c.ad} type="button" aria-expanded={c === acik} aria-label={`${adi(c)} (${TUR_ADI[c.tur]})`} onClick={() => setAcikAd(c === acik ? null : c.ad)} className="yt-dugme yt-cikti">
              <Simge className="w-3.5 h-3.5 shrink-0" /> <span>{adi(c)}</span>
            </button>
          );
        })}
      </div>
      {acik && <AcikCikti key={acik.ad} cikti={acik} onKapat={() => setAcikAd(null)} onBuyut={a => onBuyut(a, `${satir.code} · ${adi(acik)}`)} />}
    </div>
  );
};
