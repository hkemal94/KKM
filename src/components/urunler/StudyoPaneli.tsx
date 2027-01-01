import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { AKIS, asamaAdi, TUR_ADI, type Asama, type Icerik, type Profil } from '../../lib/icerikProfilleri';
import { ajanAdi } from '../../lib/geceTuru';
import { guneKonabilir, gununOzelleri, gunuGecti, takvimGunu } from '../../lib/icerikMasasi';
import { onizlemeYokGoster } from '../../lib/icerikOnizleme';
import { onizlemeYollari } from '../../lib/icerikTakvimi';
import { gosterilecekBaglanti } from '../../lib/gonderiGorseli';
import { kisaTarih, type OzelGun } from '../../lib/ozelGunler';
import { DUGME_ANA, DUGME_SADE, IC_KUTU, IKINCIL, YAZI } from '../anasayfa/stil';
import { OnizlemeSeridi } from './IcerikOnizleme';
import { GonderiYazisiKutusu } from './GonderiYazisiKutusu';
import { NereyeGidecek } from './NereyeGidecek';
import { ALAN, BOS, IcerikKarti, KIRMIZI } from './StudyoOrtak';

/**
 * Stüdyo'nun yan paneli (telefonda alttan açılır): içeriğin ayrıntısı ya da boş güne içerik seçme. Yazmayı dışarı bırakır.
 * Telefonun geri hareketi paneli kapatır: açılınca geçmişe işaretli bir adım eklenir (`IcerikOnizleme.tsx` ile aynı yol).
 */
const ISARET = 'studyoPaneli';
const isaretli = (d: unknown) => !!d && typeof d === 'object' && (d as Record<string, unknown>)[ISARET] === true;

export const YanPanel: React.FC<{ baslik: string; /** Büyük görünüm üstteyken Esc onundur */ ustuAcik?: boolean; onKapat: () => void; children: React.ReactNode }> = ({ baslik, ustuAcik, onKapat, children }) => {
  const kapatRef = useRef(onKapat), ustRef = useRef(!!ustuAcik), dugme = useRef<HTMLButtonElement>(null);
  kapatRef.current = onKapat; ustRef.current = !!ustuAcik;
  const kapat = () => { if (isaretli(history.state)) history.back(); else kapatRef.current(); };
  useEffect(() => {
    if (!isaretli(history.state)) history.pushState({ ...(history.state as object | null), [ISARET]: true }, '', location.pathname + location.search);
    const geri = (e: PopStateEvent) => { if (!isaretli(e.state)) kapatRef.current(); };
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape' && !ustRef.current) kapat(); };
    const onceki = document.activeElement as HTMLElement | null, kaydirma = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dugme.current?.focus({ preventScroll: true });
    window.addEventListener('popstate', geri); window.addEventListener('keydown', tus);
    return () => { window.removeEventListener('popstate', geri); window.removeEventListener('keydown', tus); document.body.style.overflow = kaydirma; onceki?.focus?.({ preventScroll: true }); };
  }, []);
  return (
    <div className="m-0! fixed inset-0 z-50 bg-black/60" onClick={e => { if (e.target === e.currentTarget) kapat(); }}>
      <div role="dialog" aria-modal="true" aria-label={baslik} className="absolute inset-x-0 bottom-0 max-h-[92dvh] rounded-t-3xl md:inset-y-0 md:left-auto md:w-[440px] md:max-h-none md:rounded-none overflow-y-auto bg-[#FAF8F5] dark:bg-[#262626] px-[18px] md:px-6 pt-[18px] md:pt-6 pb-[calc(24px+env(safe-area-inset-bottom))] space-y-4">
        <div className="flex items-start gap-3">
          <h2 className={`flex-1 min-w-0 pt-2 text-[19px] font-semibold leading-snug break-words ${YAZI}`}>{baslik}</h2>
          <button ref={dugme} type="button" onClick={kapat} aria-label="Kapat" className={`w-11 h-11 shrink-0 grid place-items-center rounded-[13px] cursor-pointer ${IC_KUTU} ${YAZI}`}><X className="w-5 h-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
};

const Satir: React.FC<{ ad: string; children: React.ReactNode }> = ({ ad, children }) => (
  <div className="flex items-center justify-between gap-4 min-h-11 py-2 border-b border-[#CFC5B4]/60 dark:border-[#3A3A3A] text-[14px]"><span className={IKINCIL}>{ad}</span><span className={`text-right ${YAZI}`}>{children}</span></div>
);

export const IcerikAyrintisi: React.FC<{
  anahtar: string; i: Icerik; profiller: Profil[]; bugun: string;
  mesgul: string | null;
  /** Son işin sonucu; panelin içinde okunur */
  mesaj: string | null;
  onBuyut: (sira: number) => void;
  onAsama: (a: Asama) => void;
  onGun: (gun: string) => void;
  onSil: () => void;
  /** Başarılıysa true döner, not kutusu boşalır */
  onNot: (not: string) => Promise<boolean>;
}> = ({ anahtar, i, profiller, bugun, mesgul, mesaj, onBuyut, onAsama, onGun, onSil, onNot }) => {
  const [gun, setGun] = useState<string | null>(null);
  const [not, setNot] = useState('');
  const [silinsin, setSilinsin] = useState(false);
  const baglanti = gosterilecekBaglanti(i), yollar = onizlemeYollari(i), gunu = takvimGunu(i);
  return (
    <>
      <OnizlemeSeridi className="max-w-[300px] mx-auto rounded-2xl" anahtar={anahtar} icerik={i} onAc={onBuyut} />
      {onizlemeYokGoster(i.asama, yollar.length) && <p className={`text-[14px] ${IKINCIL}`}>Görseli henüz eklenmedi.</p>}
      {i.asama === 'beklemede' ? (
        <button type="button" disabled={!!mesgul} onClick={() => onAsama('fikir')} className={DUGME_ANA}>{mesgul === i.id ? 'Yazılıyor…' : 'Fikirlere al'}</button>
      ) : (
        <div role="group" aria-label="Aşama" className="grid grid-cols-4 gap-1">
          {AKIS.map(a => (
            <button key={a} type="button" disabled={!!mesgul} aria-pressed={a === i.asama} onClick={() => { if (a !== i.asama) onAsama(a); }}
              className={`min-h-11 rounded-[11px] text-[13px] font-medium cursor-pointer disabled:opacity-50 ${a === i.asama ? 'bg-[#D6484C] text-white' : `${IC_KUTU} ${IKINCIL} hover:text-[#0E1C4F] dark:hover:text-white`}`}>{asamaAdi(a)}</button>
          ))}
        </div>
      )}
      <p role="status" className={mesaj ? `rounded-[13px] px-4 py-3 text-[14px] leading-relaxed ${IC_KUTU} ${YAZI}` : 'sr-only'}>{mesaj}</p>

      <div>
        <Satir ad="Hesap">{profiller.find(p => p.id === i.profil)?.ad || i.profil}</Satir>
        <Satir ad="Tür">{TUR_ADI[i.tur] ?? i.tur}</Satir>
        {i.asama !== 'beklemede' && (
          <Satir ad="Gün">
            {gun === null ? (
              <span className="flex items-center gap-3">
                <span className={gunuGecti(i, bugun) ? KIRMIZI : ''}>{gunu ? `${kisaTarih(gunu)}${gunuGecti(i, bugun) ? ', günü geçti' : ''}` : 'Seçilmedi'}</span>
                {i.asama !== 'paylasildi' && <button type="button" onClick={() => setGun(i.gun && i.gun >= bugun ? i.gun : '')} className="min-h-11 font-semibold underline cursor-pointer">{gunu ? 'Değiştir' : 'Gün seç'}</button>}
              </span>
            ) : <input type="date" autoFocus min={bugun} value={gun} onChange={e => setGun(e.target.value)} aria-label="Yeni gün" className={`${ALAN} min-h-11`} />}
          </Satir>
        )}
      </div>
      {gun !== null && (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!!mesgul || gun < bugun || gun === i.gun} onClick={() => { onGun(gun); setGun(null); }} className={DUGME_ANA}>Bu güne al</button>
          {i.gun && <button type="button" disabled={!!mesgul} onClick={() => { onGun(''); setGun(null); }} className={DUGME_SADE}>Takvimden kaldır</button>}
          <button type="button" onClick={() => setGun(null)} className={DUGME_SADE}>Vazgeç</button>
        </div>
      )}

      {i.ozet && <GonderiYazisiKutusu ozet={i.ozet} kisalt />}
      <NereyeGidecek icerik={i} profiller={profiller} />

      <form className="space-y-2" onSubmit={e => { e.preventDefault(); if (not.trim()) void onNot(not.trim()).then(t => { if (t) setNot(''); }); }}>
        <textarea value={not} onChange={e => setNot(e.target.value)} aria-label="Düzeltme notun" placeholder="Düzeltme notun" className={`${ALAN} block w-full min-h-20 py-3 resize-y`} />
        <button type="submit" disabled={!not.trim() || !!mesgul} className={DUGME_SADE}>{mesgul === 'not' ? 'Gönderiliyor…' : 'Notu ajansa gönder'}</button>
      </form>

      <div className="flex flex-wrap gap-2 pt-1">
        {baglanti && <a href={baglanti} target="_blank" rel="noreferrer" className={`${DUGME_SADE} gap-1.5`}>Taslağı aç <ExternalLink className="w-4 h-4" aria-hidden /></a>}
        {i.asama === 'fikir' && <button type="button" disabled={!!mesgul} onClick={() => onAsama('beklemede')} className={DUGME_SADE}>Beklet</button>}
        {silinsin ? (<>
          <button type="button" disabled={!!mesgul} onClick={onSil} className={DUGME_ANA}>Evet, sil</button>
          <button type="button" onClick={() => setSilinsin(false)} className={DUGME_SADE}>Vazgeç</button>
        </>) : <button type="button" disabled={!!mesgul} onClick={() => setSilinsin(true)} className={DUGME_SADE}>Sil</button>}
      </div>
      {i.kaynak && <p className={`text-[13px] ${IKINCIL}`}>{i.kaynak === 'kemal' ? 'Senin fikrin' : `Getiren: ${ajanAdi(i.kaynak)}`}</p>}
    </>
  );
};

/** Güne dokununca: o gündekiler, sonra güne uygun olanlar, sonra öbürleri; istenirse o gün için yeni fikir */
export const GunSecimi: React.FC<{
  anahtar: string; gun: string; liste: Icerik[]; ozel: OzelGun[]; bugun: string; mesgul: string | null; mesaj: string | null;
  onAc: (i: Icerik) => void;
  onKoy: (i: Icerik) => void;
  /** Seçili hesap; boşsa Hepsi, fikrin hesabı yanında seçilir */
  hesap: string;
  profiller: Profil[];
  /** Başarılıysa true döner, yazı kutusu boşalır */
  onFikir: (baslik: string, profil: string) => Promise<boolean>;
}> = ({ anahtar, hesap, profiller, gun, liste, ozel, bugun, mesgul, mesaj, onAc, onKoy, onFikir }) => {
  const [yazi, setYazi] = useState('');
  const [secili, setSecili] = useState(profiller[0]?.id || '');
  const [hepsi, setHepsi] = useState(false);
  const ozeller = gununOzelleri(ozel, gun), gundekiler = liste.filter(i => takvimGunu(i) === gun);
  const { uygun, oteki } = guneKonabilir(liste, ozeller, bugun);
  const grup = (ad: string, l: Icerik[], f: (i: Icerik) => void) => l.length > 0 && (
    <section aria-label={ad} className="space-y-2">
      <h3 className={`text-[14px] font-semibold ${YAZI}`}>{ad}</h3>
      {l.map(i => <IcerikKarti key={i.id} anahtar={anahtar} i={i} bugun={bugun} asamali duz onAc={() => { if (!mesgul) f(i); }} />)}
    </section>
  );
  return (
    <>
      {ozeller.length > 0 && <p className={`text-[15px] font-medium ${YAZI}`}>{ozeller.map(o => o.ad).join(', ')}</p>}
      {mesaj && <p role="status" className={`rounded-[13px] px-4 py-3 text-[14px] ${IC_KUTU} ${YAZI}`}>{mesaj}</p>}
      {grup('Bu günde', gundekiler, onAc)}
      {grup('Bu güne uygun', uygun, onKoy)}
      {ozeller.length > 0 && !uygun.length && !gundekiler.length && <p className={BOS}>Bu gün için yazılmış fikir yok. Aşağıya bir tane yazabilirsin.</p>}
      <form className="space-y-2" onSubmit={e => { e.preventDefault(); if (yazi.trim()) void onFikir(yazi.trim(), hesap || secili).then(t => { if (t) setYazi(''); }); }}>
        <textarea value={yazi} onChange={e => setYazi(e.target.value)} aria-label="Bu gün için yeni fikir" placeholder="Bu gün için yeni fikir" className={`${ALAN} block w-full min-h-16 py-3 resize-y`} />
        <div className="flex flex-wrap gap-2">
          {!hesap && <select value={secili} onChange={e => setSecili(e.target.value)} aria-label="Hesap" className={`${ALAN} min-h-11`}>{profiller.map(p => <option key={p.id} value={p.id}>{p.ad}</option>)}</select>}
          <button type="submit" disabled={!yazi.trim() || !!mesgul} className={DUGME_SADE}>{mesgul === 'yeni' ? 'Ekleniyor…' : 'Fikri bu güne ekle'}</button>
        </div>
      </form>
      {grup(uygun.length || gundekiler.length ? 'Öbür içerikler' : 'Günü seçilmemiş içerikler', hepsi ? oteki : oteki.slice(0, 8), onKoy)}
      {oteki.length > 8 && <button type="button" onClick={() => setHepsi(h => !h)} aria-expanded={hepsi} className={`min-h-11 text-[14px] cursor-pointer hover:underline ${IKINCIL}`}>{hepsi ? 'Daha az' : `${oteki.length - 8} içerik daha`}</button>}
    </>
  );
};
