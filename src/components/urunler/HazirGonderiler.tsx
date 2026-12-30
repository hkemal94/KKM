import React, { useMemo } from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { ASAMALAR, asamaAdi, varsayilanAsama, type Asama } from '../../lib/icerikAsamalari';
import { PLATFORM_ADI, TUR_ADI, type Icerik, type IcerikDosyasi, type Profil } from '../../lib/icerikProfilleri';
import { DIGER_GRUP, icerikGruplari } from '../../lib/icerikGruplari';
import { gunYazisi, paylasimGunu, planGunu } from '../../lib/icerikSonGonderi';
import { gosterilecekBaglanti } from '../../lib/gonderiGorseli';
import { onizlemeYollari } from '../../lib/icerikTakvimi';
import { nereyeGidecek } from '../../lib/nereyeGidecek';
import { onizlemeYokGoster } from '../../lib/icerikOnizleme';
import { DUGME_BOS, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { OnizlemeSeridi } from './IcerikOnizleme';
import { GonderiYazisiKutusu } from './GonderiYazisiKutusu';
import { NereyeGidecek } from './NereyeGidecek';

/**
 * İçerik → Paylaşıma hazır (24 Aralık'ta Profiller'in üstündeydi, 28 Aralık'ta Kemal'in isteğiyle kendi sekmesi;
 * 24 Aralık, Kemal: "Görselleri ve postları KKM İçerik sayfasında neden
 * göremiyorum da ta GitHub'a gidiyorum?"): bütün profillerin gönderileri görseli ve yazısıyla. Açılışta
 * "Paylaşıma hazır"; aynı yerden öbür aşamalara ve oyuna, profile göre bakılır. Yalnız okuma: aşamayı
 * değiştirmek için "Panoda aç" (profil panosundaki düğmeler). Paylaşmaz, takvim üretmez.
 */
const ILK = 24;
const cip = (on: boolean) => `shrink-0 min-h-11 px-3 rounded-full text-[12px] font-semibold whitespace-nowrap border cursor-pointer ${on ? 'bg-[#0E1C4F] dark:bg-[#525252] border-transparent text-[#F3EFE8]' : `border-[#CFC5B4] dark:border-[#3A3A3A] ${YAZI}`}`;
const SIRA = 'flex gap-1.5 overflow-x-auto [scrollbar-width:none]';
const BASLIK: Record<Asama, string> = { fikir: 'Fikirler', beklemede: 'Beklemede', taslak: 'Taslaklar', hazir: 'Paylaşıma hazır', paylasildi: 'Paylaşıldı' };

/** Planlanan günü olanlar öne, yakından uzağa; öbürleri dosyadaki sırayla */
const gunSirasi = (l: Icerik[]) => [...l].sort((a, b) => (planGunu(a) || '9').localeCompare(planGunu(b) || '9'));

const GonderiKarti: React.FC<{ anahtar: string; i: Icerik; konu: string; kisa: string; profiller: Profil[]; onAc: (sira: number) => void; onPano: () => void }> = ({ anahtar, i, konu, kisa, profiller, onAc, onPano }) => {
  const yollar = onizlemeYollari(i);
  const baglanti = gosterilecekBaglanti(i);
  const profilAdi = profiller.find(p => p.id === i.profil)?.ad || '';
  /** Listesi olan kartta kanallar tür satırında tekrar yazılmaz */
  const listeli = i.asama !== 'paylasildi' && !!nereyeGidecek(i, profiller);
  const gun = i.asama === 'paylasildi' ? gunYazisi(paylasimGunu(i)) : planGunu(i) && gunYazisi(planGunu(i));
  return (
    <li id={gonderiYeri(i.id)} className={`${KART} scroll-mt-20 overflow-hidden min-w-0 flex flex-col`}>
      <OnizlemeSeridi anahtar={anahtar} icerik={i} onAc={onAc} />
      <div className="flex-1 flex flex-col gap-2.5 p-3.5">
        <div className="space-y-1">
          <p className={`text-[12px] ${IKINCIL}`}>{[konu, profilAdi].filter(Boolean).join(' · ')}</p>
          <h3 className={`text-[15px] font-bold leading-snug break-words ${YAZI}`}>{kisa}</h3>
          <p className={`text-[12px] ${IKINCIL}`}>{[TUR_ADI[i.tur] ?? i.tur, yollar.length > 1 && `${yollar.length} sayfa`, !listeli && i.kanallar.map(k => PLATFORM_ADI[k] ?? k).join(', ')].filter(Boolean).join(' · ')}</p>
          <p className={`text-[12px] ${IKINCIL}`}><b className={`font-semibold ${YAZI}`}>{asamaAdi(i.asama)}</b> · {gun || 'Gün seçilmedi'}</p>
        </div>
        {onizlemeYokGoster(i.asama, yollar.length) && <p className={`text-[12px] ${IKINCIL}`}>Görseli henüz eklenmedi.</p>}
        {i.ozet ? <GonderiYazisiKutusu ozet={i.ozet} kisalt /> : <p className={`text-[12px] ${IKINCIL}`}>Yazısı yok.</p>}
        <NereyeGidecek icerik={i} profiller={profiller} />
        <div className="mt-auto flex flex-wrap gap-1.5">
          {baglanti && <a href={baglanti} target="_blank" rel="noreferrer" className={DUGME_BOS}>Taslağı aç <ExternalLink className="w-3 h-3" /></a>}
          <button type="button" onClick={onPano} className={DUGME_BOS} title="Aşamayı değiştirmek için profil panosunda aç">Panoda aç <ArrowRight className="w-3 h-3" /></button>
        </div>
      </div>
    </li>
  );
};

/** Sekmenin seçimleri; profile girip dönünce kaybolmasın diye dışarıda durur */
export interface RafSecimi { asama: Asama; /** 'hepsi' ya da "profil:<kimlik>" / "konu:<ad>" */ suz: string; hepsi: boolean }
export const rafBaslangici = (veri: IcerikDosyasi): RafSecimi => ({ asama: varsayilanAsama(veri.icerikler), suz: 'hepsi', hepsi: false });
/** Bu içeriğin kartını gösteren seçim (Takvim'den gelince) */
export const rafSecimi = (veri: IcerikDosyasi, i: Icerik): RafSecimi => ({
  asama: i.asama, suz: 'hepsi', hepsi: gunSirasi(veri.icerikler.filter(x => x.asama === i.asama)).findIndex(x => x.id === i.id) >= ILK,
});
export const gonderiYeri = (id: string) => `gonderi-${id}`;

export const HazirGonderiler: React.FC<{
  anahtar: string;
  veri: IcerikDosyasi;
  secim: RafSecimi;
  onSecim: (s: RafSecimi) => void;
  onAc: (i: Icerik, sira: number) => void;
  onPano: (i: Icerik) => void;
}> = ({ anahtar, veri, secim, onSecim, onAc, onPano }) => {
  const { asama, suz, hepsi } = secim;
  const { liste, profiller, konular } = useMemo(() => {
    const l = gunSirasi(veri.icerikler.filter(i => i.asama === asama));
    const gruplar = icerikGruplari(l);
    const konusu = new Map(gruplar.flatMap(g => g.satirlar.map(s => [s.i.id, { konu: g.ad === DIGER_GRUP ? '' : g.ad, kisa: s.kisa }] as const)));
    const p = veri.profiller.map(x => ({ id: x.id, ad: x.ad, n: l.filter(i => i.profil === x.id).length })).filter(x => x.n > 0);
    return {
      liste: l.map(i => ({ i, ...konusu.get(i.id)! })),
      profiller: p.length > 1 ? p : [],
      konular: gruplar.length > 1 ? gruplar.map(g => ({ ad: g.ad, n: g.satirlar.length })) : [],
    };
  }, [veri, asama]);
  const suzulmus = liste.filter(s => suz === 'hepsi' || suz === `profil:${s.i.profil}` || suz === `konu:${s.konu || DIGER_GRUP}`);
  const gorunen = hepsi ? suzulmus : suzulmus.slice(0, ILK);
  const sec = (s: string) => onSecim({ asama, suz: s, hepsi: false });

  return (
    <section aria-label="Gönderiler" className="space-y-2.5">
      <h2 className={`text-[18px] font-bold ${YAZI}`}>{BASLIK[asama]} <span className="tabular-nums">· {liste.length}</span></h2>
      <div className={SIRA} role="group" aria-label="Aşama">
        {ASAMALAR.map(a => (
          <button key={a.id} type="button" aria-pressed={asama === a.id} onClick={() => onSecim({ asama: a.id, suz: 'hepsi', hepsi: false })} className={cip(asama === a.id)}>
            {a.ad} <span className="tabular-nums font-normal">{veri.icerikler.filter(i => i.asama === a.id).length}</span>
          </button>
        ))}
      </div>
      {(profiller.length > 0 || konular.length > 0) && (
        <div className={SIRA} role="group" aria-label="Oyun ve profil">
          {[{ s: 'hepsi', ad: 'Hepsi', n: liste.length }, ...profiller.map(p => ({ s: `profil:${p.id}`, ad: p.ad, n: p.n })), ...konular.map(k => ({ s: `konu:${k.ad}`, ad: k.ad, n: k.n }))].map(c => (
            <button key={c.s} type="button" aria-pressed={suz === c.s} onClick={() => sec(c.s)} className={cip(suz === c.s)}>{c.ad} <span className="tabular-nums font-normal">{c.n}</span></button>
          ))}
        </div>
      )}
      {gorunen.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {gorunen.map(({ i, konu, kisa }) => (
            <GonderiKarti key={i.id} anahtar={anahtar} i={i} konu={konu} kisa={kisa} profiller={veri.profiller}
              onAc={sira => onAc(i, sira)} onPano={() => onPano(i)} />
          ))}
        </ul>
      ) : <p className={`${KART} p-3.5 text-[13px] ${IKINCIL}`}>{asama === 'hazir' ? 'Paylaşıma hazır gönderi yok.' : 'Bu aşamada içerik yok.'}</p>}
      {suzulmus.length > ILK && <button type="button" onClick={() => onSecim({ ...secim, hepsi: !hepsi })} aria-expanded={hepsi} className={DUGME_BOS}>{hepsi ? 'Daha az' : `${suzulmus.length - ILK} içerik daha`}</button>}
    </section>
  );
};
