import React, { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AKIS, asamaAdi, ICERIK_TURLERI, TUR_ADI, type Icerik, type IcerikTuru, type Profil } from '../../lib/icerikProfilleri';
import { rafAdi, takvimGunu } from '../../lib/icerikMasasi';
import { onizlemeYollari } from '../../lib/icerikTakvimi';
import { DUGME_ANA, DUGME_SADE, IKINCIL, KUTU, YAZI } from '../anasayfa/stil';
import { ALAN, BOS, Gorsel, IcerikKarti } from './StudyoOrtak';

/** Stüdyo → Üretim masası ve Fikir masası (1 Ocak 2027, Kemal'in onayladığı örnek). Yalnız çizer; yazmayı dışarı bırakır. */

const ILK_FIKIR = 5;
const gorselli = (i: Icerik) => (onizlemeYollari(i).length ? 1 : 0);
/** Kemal'in kendi fikri, sonra resmi olanlar; kendi içinde yeniden eskiye */
const fikirSirasi = (l: Icerik[]) => [...l].sort((a, b) => Number(b.kaynak === 'kemal') - Number(a.kaynak === 'kemal') || gorselli(b) - gorselli(a) || b.tarih.localeCompare(a.tarih));

export const UretimMasasi: React.FC<{ anahtar: string; liste: Icerik[]; bugun: string; onAc: (i: Icerik) => void; onFikirler: () => void; onVideo: () => void; onSosyal: () => void }> = ({ anahtar, liste, bugun, onAc, onFikirler, onVideo, onSosyal }) => {
  const sutunlar = useMemo(() => AKIS.map(a => {
    const l = liste.filter(i => i.asama === a);
    const sirali = a === 'fikir' ? fikirSirasi(l) : a === 'paylasildi' ? [...l].sort((x, y) => takvimGunu(y).localeCompare(takvimGunu(x))) : [...l].sort((x, y) => (takvimGunu(x) || '9').localeCompare(takvimGunu(y) || '9'));
    return { a, n: l.length, l: a === 'fikir' ? sirali.slice(0, ILK_FIKIR) : sirali };
  }), [liste]);
  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4 md:gap-4 items-start">
        {sutunlar.map(({ a, n, l }) => (
          <section key={a} aria-label={asamaAdi(a)} className="min-w-0">
            <h2 className={`px-1 pb-3 text-[17px] font-semibold ${YAZI}`}>{asamaAdi(a)} <span className={`ml-1 text-[14px] font-normal tabular-nums ${IKINCIL}`}>{n}</span></h2>
            <div className="space-y-2.5">
              {l.map(i => <IcerikKarti key={i.id} anahtar={anahtar} i={i} bugun={bugun} onAc={() => onAc(i)} />)}
              {!n && <p className={BOS}>Burada içerik yok.</p>}
              {n > l.length && <button type="button" onClick={onFikirler} className={`min-h-11 px-1.5 text-[14px] cursor-pointer hover:underline ${IKINCIL}`}>{n - l.length} fikir daha</button>}
            </div>
          </section>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onVideo} className={DUGME_SADE}>Çekimler ve diziler</button>
        <button type="button" onClick={onSosyal} className={DUGME_SADE}>Kendi gönderilerin ve seriler</button>
      </div>
    </div>
  );
};

export const FikirMasasi: React.FC<{
  anahtar: string; liste: Icerik[]; profiller: Profil[];
  /** Seçili hesap; boşsa Hepsi, fikrin hesabı yanında seçilir */
  hesap: string;
  mesgul: string | null;
  onAc: (i: Icerik) => void;
  /** Başarılıysa true döner, yazı kutusu boşalır */
  onEkle: (baslik: string, profil: string, tur: IcerikTuru) => Promise<boolean>;
}> = ({ anahtar, liste, profiller, hesap, mesgul, onAc, onEkle }) => {
  const [yazi, setYazi] = useState('');
  const [secili, setSecili] = useState(profiller[0]?.id || '');
  const [tur, setTur] = useState<IcerikTuru>('gonderi');
  const fikirler = useMemo(() => fikirSirasi(liste.filter(i => i.asama === 'fikir')), [liste]);
  const raflar = useMemo(() => {
    const m = new Map<string, Icerik[]>();
    for (const i of liste) if (i.asama === 'beklemede') { const s = rafAdi(i); m.set(s, [...(m.get(s) || []), i]); }
    return [...m];
  }, [liste]);
  const bekleyen = raflar.reduce((n, [, l]) => n + l.length, 0);
  const profilAdi = (id: string) => profiller.find(p => p.id === id)?.ad || id;
  return (
    <div className="space-y-5">
      <form className="space-y-3" onSubmit={e => { e.preventDefault(); if (yazi.trim()) void onEkle(yazi.trim(), hesap || secili, tur).then(t => { if (t) setYazi(''); }); }}>
        <textarea value={yazi} onChange={e => setYazi(e.target.value)} aria-label="Yeni fikir" placeholder="Aklına geleni yaz" className={`${ALAN} block w-full min-h-20 py-3.5 rounded-2xl resize-y`} />
        <div className="flex flex-wrap gap-2">
          {!hesap && <select value={secili} onChange={e => setSecili(e.target.value)} aria-label="Hesap" className={`${ALAN} min-h-11`}>{profiller.map(p => <option key={p.id} value={p.id}>{p.ad}</option>)}</select>}
          <select value={tur} onChange={e => setTur(e.target.value as IcerikTuru)} aria-label="Tür" className={`${ALAN} min-h-11`}>{ICERIK_TURLERI.map(t => <option key={t} value={t}>{TUR_ADI[t]}</option>)}</select>
          <button type="submit" disabled={!yazi.trim() || !!mesgul} className={DUGME_ANA}>{mesgul === 'yeni' ? 'Ekleniyor…' : 'Fikri ekle'}</button>
        </div>
      </form>

      {bekleyen > 0 && (
        <details className={`group ${KUTU} py-0! lg:py-0!`}>
          <summary className={`min-h-15 flex flex-wrap items-center gap-x-3 py-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden ${YAZI}`}>
            <span className="text-[17px] font-semibold">{bekleyen} içerik sırasını bekliyor</span>
            <span className={`text-[14px] ${IKINCIL}`}>Çoğu oyununun çıkmasını bekliyor</span>
            <ChevronDown aria-hidden className="ml-auto w-5 h-5 group-open:rotate-180" />
          </summary>
          {raflar.map(([ad, l]) => (
            <section key={ad} aria-label={ad} className="pb-5">
              <h3 className={`mb-2 text-[15px] font-semibold ${YAZI}`}>{ad}</h3>
              <div className="flex items-start gap-2.5 overflow-x-auto pb-1.5 [scrollbar-width:thin]">
                {l.map(i => (
                  <button key={i.id} type="button" onClick={() => onAc(i)} aria-label={i.baslik} className="shrink-0 w-[104px] text-left cursor-pointer">
                    <Gorsel anahtar={anahtar} i={i} className="w-[104px] h-[130px] rounded-[11px]" />
                    <span className={`mt-1.5 block text-[13px] leading-snug line-clamp-2 ${IKINCIL}`}>{i.baslik.startsWith(ad) ? i.baslik.slice(ad.length).replace(/^\s*[·:]\s*/, '') : i.baslik}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </details>
      )}

      {fikirler.length ? (
        <div className="columns-2 md:columns-3 xl:columns-4 gap-3">
          {fikirler.map(i => (
            <button key={i.id} type="button" onClick={() => onAc(i)} className="mb-3 block w-full break-inside-avoid overflow-hidden rounded-2xl text-left cursor-pointer bg-[#FAF8F5] dark:bg-[#262626] hover:bg-[#E4DCCD] dark:hover:bg-[#303030]">
              {gorselli(i) > 0 && <Gorsel anahtar={anahtar} i={i} className="w-full aspect-[4/5]" />}
              <span className="block px-3.5 pt-3 pb-3.5">
                <span className={`block text-[14px] font-medium leading-snug break-words ${YAZI}`}>{i.baslik}</span>
                <span className={`block mt-1 text-[13px] leading-snug ${IKINCIL}`}>{[TUR_ADI[i.tur] ?? i.tur, !hesap && profilAdi(i.profil)].filter(Boolean).join(', ')}</span>
              </span>
            </button>
          ))}
        </div>
      ) : <p className={BOS}>Bu hesapta fikir yok. İlkini yukarıya yaz.</p>}
    </div>
  );
};
