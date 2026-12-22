import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, ExternalLink, RefreshCw } from 'lucide-react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { AntigravityyeGonder } from './AntigravityyeGonder';
import { durumAdi, kimdeAdi, oebekle, prAdresi, prBirlestiMi, type AjansIsi } from '../../lib/isler';
import { DUGME_BOS, IKINCIL, KART, YAZI, neZaman } from '../anasayfa/stil';
import type { Item } from '../../types';
import { takipListesi, useAjansta } from '../../lib/ajansta';
import { TakipGovdesi } from './AsamaSeridi';
import { ajansOnbelleginiTemizle } from '../../lib/ajansOkuma';
import { ajanIzleme, berisiYazisi, saatYazisi, type AjanKarti, type KisiIsi } from '../../lib/kimdeNeVar';
import { SendenBekleyen } from './SendenBekleyen';
import { useIsler } from './useIsler';
import { useYapilacakSatirlari } from './yapilacaklar/useSatirlar';

/**
 * Ajans → İşler ve takvim → Kimde ne var: ajanları tek tek izleme (22 Aralık, Kemal: her ajan şu an ne yapıyor,
 * sırada ne var). Kartta şu anki iş ve başlama saati, sıradaki üç iş, son biten iş; çalışan işi yoksa "Boşta".
 * Kurallar `lib/kimdeNeVar.ts`'te; iş listesi dakikada bir yeniden okunur (`useIsler`). Tahminî süre ya da yüzde yok.
 * Yalnız gösterir, hiçbir yere yazılmaz. Kanıtı birleşmiş PR olan iş kendiliğinden "Biten"dedir.
 */
interface Props {
  /** Düzenle notları ve öneri başlıkları için */
  items: Item[];
  /** Durum → Ajans (GitHub anahtarı orada girilir) */
  onAjans: () => void;
  /** Yapılacaklar'ı o satırla açar */
  onSatir: (kod: string) => void;
  /** Yapılacaklar'ı "Senden bekliyor" grubuyla açar */
  onSende: () => void;
}

/** Bir çalışmada en fazla bu kadar PR'a bakılır (GitHub sınırı) */
const PR_SINIRI = 12;
/** Kartta ilk görünen sıradaki iş */
const ILK_IS = 3;
const CIZGI = 'border-[#E4DCCD] dark:border-[#3A3A3A]';
const KIREMIT = 'text-[#C23B40] dark:text-[#F26B6F]';
const USTU = 'cursor-pointer hover:bg-[#F3EFE8] dark:hover:bg-[#2F2F2F]';

/** Tek iş: şu ankinde başlama saati, sıradakinde öncelik; basınca ayrıntısı */
const Is: React.FC<{ i: KisiIsi; onSatir: (kod: string) => void }> = ({ i, onSatir }) => {
  const [acik, setAcik] = useState(false);
  const is = i.is, satir = i.satir;
  return (
    <li>
      <button type="button" onClick={() => setAcik(a => !a)} aria-expanded={acik} className={`w-full min-h-11 lg:min-h-9 px-4 py-1.5 flex items-center gap-2.5 text-left ${USTU}`}>
        {i.basladi
          ? <span className="w-5 shrink-0 flex justify-center"><span className="w-2 h-2 rounded-full bg-[#F26B6F]" aria-hidden /></span>
          : <b title={i.oncelik ? `Öncelik ${i.oncelik}` : 'Öncelik yazılmadı'} className={`w-5 h-5 shrink-0 rounded text-[12px] leading-5 text-center tabular-nums ${i.oncelik === 1 ? 'bg-[#F26B6F] text-[#1C1C1C]' : i.oncelik ? 'bg-[#E4DCCD] dark:bg-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA]' : IKINCIL}`}>{i.oncelik ?? '–'}</b>}
        <span className={`flex-1 min-w-0 leading-snug break-words ${YAZI} ${i.basladi ? 'text-[14px] font-semibold' : `text-[13px] ${acik ? '' : 'line-clamp-2'}`}`}>
          {i.kisa}
          {i.basladi && <span className={`block text-[12px] font-normal ${IKINCIL}`}>{berisiYazisi(i.basladi)}</span>}
        </span>
        {satir && <span className={`shrink-0 text-[12px] tabular-nums ${IKINCIL}`}>{satir.code}</span>}
      </button>
      {acik && (
        <div className={`pl-[2.875rem] pr-4 pb-3 space-y-2 text-[12px] leading-relaxed break-words ${IKINCIL}`}>
          {i.metin !== i.kisa && <p className={`whitespace-pre-line ${YAZI}`}>{i.metin}</p>}
          {satir?.desc && <p className="whitespace-pre-line">{satir.desc}</p>}
          {satir?.comment && <p className="whitespace-pre-line"><b className={YAZI}>Notun:</b> {satir.comment}</p>}
          {i.takip ? <TakipGovdesi s={i.takip} /> : is?.not && <p className="whitespace-pre-line"><b className={YAZI}>Ajansın notu:</b> {is.not}</p>}
          <p>{[
            is ? durumAdi(is) : '',
            i.oncelikKaynagi || (i.oncelik ? `Öncelik ${i.oncelik}` : 'Öncelik yazılmadı'),
            is?.konu, is?.guncellendi ? `güncellendi ${neZaman(Date.parse(is.guncellendi))}` : ''
          ].filter(Boolean).join(' · ')}</p>
          <div className="flex flex-wrap gap-2">
            {satir && <button type="button" onClick={() => onSatir(satir.code)} className={DUGME_BOS}>Yapılacaklar'da aç <ArrowRight className="w-3.5 h-3.5" /></button>}
            {is?.kanit && /^https?:\/\//.test(is.kanit) && <a href={is.kanit} target="_blank" rel="noreferrer" className={DUGME_BOS}><ExternalLink className="w-3.5 h-3.5" /> Kanıt</a>}
            {/* 9 Aralık: açık işi Antigravity'ye ver (başlık işin metninden) */}
            {is && !i.basladi && <AntigravityyeGonder baslik={is.metin.slice(0, 120)} gorunum="kart" />}
          </div>
        </div>
      )}
    </li>
  );
};

/** Sıradaki işler: ilk üçü, gerisi "+N iş daha" */
const Siradakiler: React.FC<{ l: KisiIsi[]; onSatir: (kod: string) => void }> = ({ l, onSatir }) => {
  const [hepsi, setHepsi] = useState(false);
  return (
    <>
      <ul>{(hepsi ? l : l.slice(0, ILK_IS)).map(i => <Is key={i.anahtar} i={i} onSatir={onSatir} />)}</ul>
      {l.length > ILK_IS && (
        <button type="button" onClick={() => setHepsi(h => !h)} aria-expanded={hepsi} className={`w-full min-h-11 lg:min-h-9 pl-[2.875rem] pr-4 text-left text-[13px] font-semibold ${IKINCIL} ${USTU}`}>{hepsi ? 'Daha az' : `+${l.length - ILK_IS} iş daha`}</button>
      )}
    </>
  );
};

const SonBiten: React.FC<{ k: AjanKarti }> = ({ k }) => (k.sonBiten ? (
  <p title={k.sonBiten.metin} className={`text-[12px] leading-snug line-clamp-2 ${IKINCIL}`}>
    Son biten{k.sonBiten.zaman ? ` · ${saatYazisi(k.sonBiten.zaman)}` : ''}: <span className={YAZI}>{k.sonBiten.kisa}</span>
  </p>
) : null);

const Kart: React.FC<{ k: AjanKarti; onSatir: (kod: string) => void }> = ({ k, onSatir }) => (
  <article aria-label={k.ad} className={`${KART} overflow-hidden min-w-0`}>
    <div className="px-4 pt-3 pb-1 flex items-baseline gap-2">
      <h3 className={`flex-1 min-w-0 text-[15px] font-bold leading-snug ${YAZI}`}>{k.ad}</h3>
      <span className={`shrink-0 text-[12px] font-semibold ${k.suan.length ? KIREMIT : IKINCIL}`}>{k.suan.length ? 'Çalışıyor' : 'Boşta'}</span>
    </div>
    {k.suan.length > 0 && <ul aria-label="Şu an">{k.suan.map(i => <Is key={i.anahtar} i={i} onSatir={onSatir} />)}</ul>}
    {k.sirada.length > 0 && (
      <div className={k.suan.length ? `mt-1 pt-2 border-t ${CIZGI}` : ''}>
        <p className={`px-4 text-[12px] font-semibold ${IKINCIL}`}>Sırada</p>
        <Siradakiler l={k.sirada} onSatir={onSatir} />
      </div>
    )}
    {k.sonBiten ? <div className={`mt-1 px-4 py-2 border-t ${CIZGI}`}><SonBiten k={k} /></div> : <div className="pb-2" />}
  </article>
);

/** Kapalı başlayan kutu */
const Kutu: React.FC<{ baslik: string; children: React.ReactNode }> = ({ baslik, children }) => {
  const [acik, setAcik] = useState(false);
  return (
    <section className={`${KART} overflow-hidden`}>
      <button type="button" onClick={() => setAcik(a => !a)} aria-expanded={acik} className={`w-full min-h-11 px-4 flex items-center gap-3 text-left text-[13px] font-semibold ${IKINCIL} ${USTU}`}>
        <span className="flex-1">{baslik}</span><ChevronDown className={`w-4 h-4 ${acik ? 'rotate-180' : ''}`} />
      </button>
      {acik && children}
    </section>
  );
};

export const KimdeNeVar: React.FC<Props> = ({ items, onAjans, onSatir, onSende }) => {
  const anahtar = anahtariOku();
  const [tur, setTur] = useState(0);
  const [birlesen, setBirlesen] = useState<Set<string>>(new Set());
  const { dosya, hata, sayac } = useIsler(anahtar, tur);

  // Kanıt PR'larına yalnız açılışta ve Yenile'de bakılır (GitHub sınırı)
  const okundu = !!dosya;
  useEffect(() => {
    if (!anahtar || !dosya) return;
    let iptal = false;
    const bakilacak = dosya.isler.filter(i => i.durum !== 'bitti' && prAdresi(i.kanit)).slice(0, PR_SINIRI);
    void Promise.all(bakilacak.map(async i => [i.id, await prBirlestiMi(anahtar, i.kanit!)] as const))
      .then(l => { if (!iptal) setBirlesen(new Set(l.filter(([, b]) => b === true).map(([id]) => id))); });
    return () => { iptal = true; };
  }, [anahtar, okundu, tur]); // eslint-disable-line react-hooks/exhaustive-deps

  const ajansta = useAjansta(anahtar, tur);
  const tablo = useYapilacakSatirlari(sayac > 1 ? sayac : tur);
  const veri = useMemo(() => {
    if (!dosya) return null;
    const o = oebekle(dosya.isler, birlesen);
    return { biten: o.biten, ...ajanIzleme(o.ajansta, o.biten, tablo.satirlar || [], ajansta.veri ? takipListesi(items, ajansta.veri) : []) };
  }, [dosya, birlesen, ajansta.veri, items, tablo.satirlar]);

  if (!anahtar) {
    return (
      <section className={`${KART} p-4 space-y-2`}>
        <p className={`text-[13px] font-semibold ${YAZI}`}>Kimde ne var</p>
        <p className={`text-[12px] ${IKINCIL}`}>Bu tarayıcıda GitHub anahtarı yok; ajansın iş listesi okunamıyor. Anahtar Ajanlar ve otomasyonlar → Ajans bağlantısı'nda bir kez girilir.</p>
        <button type="button" onClick={onAjans} className={DUGME_BOS}>Ajans bağlantısı</button>
      </section>
    );
  }

  /** Biten işler (yalnız iş listesinden) */
  const bitenler = (l: AjansIsi[]) => (
    <ul>{l.map(i => (
      <li key={i.id} className={`px-4 py-2 border-t ${CIZGI} text-[13px] leading-snug break-words ${YAZI}`}>
        {i.metin}
        <span className={`block text-[12px] ${IKINCIL}`}>
          {[i.kimde === 'Kemal' ? 'Kemal' : kimdeAdi(i.kimde), birlesen.has(i.id) ? 'kanıt PR birleşti' : '', i.guncellendi ? neZaman(Date.parse(i.guncellendi)) : ''].filter(Boolean).join(' · ')}
          {i.kanit && /^https?:\/\//.test(i.kanit) && <> · <a href={i.kanit} target="_blank" rel="noreferrer" className={`font-semibold underline decoration-dotted ${YAZI}`}>kanıt</a></>}
        </span>
        {i.not && <span className={`block text-[12px] whitespace-pre-line ${IKINCIL}`}>{i.not}</span>}
      </li>
    ))}</ul>
  );

  const isli = veri?.ajanlar.filter(k => k.suan.length || k.sirada.length) || [];
  const bosta = veri?.ajanlar.filter(k => !k.suan.length && !k.sirada.length) || [];
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <h2 className={`text-[17px] font-bold leading-snug ${YAZI}`}>
            {!veri ? 'Ajanlar' : veri.calisan ? <>Şu an <span className={`tabular-nums ${KIREMIT}`}>{veri.calisan}</span> ajan çalışıyor</> : 'Şu an çalışan ajan yok'}
          </h2>
          {dosya?.guncellendi && !!Date.parse(dosya.guncellendi) && (
            <p className={`text-[12px] leading-snug ${IKINCIL}`}>Son güncelleme {saatYazisi(dosya.guncellendi)}{hata ? ' · yenilenemedi' : ''}</p>
          )}
        </div>
        <button type="button" onClick={() => { ajansOnbelleginiTemizle(); setTur(t => t + 1); }} className={`${DUGME_BOS} shrink-0 min-h-11 lg:min-h-9`}><RefreshCw className="w-3.5 h-3.5" /> Yenile</button>
      </div>
      <div className={`${KART} px-4`}><SendenBekleyen onAc={onSende} /></div>
      {dosya === undefined && !hata && <p className={`${KART} p-4 text-[13px] ${IKINCIL}`}>Okunuyor…</p>}
      {dosya === null && <p className={`${KART} p-4 text-[13px] ${IKINCIL}`}>Ajans henüz iş listesi yazmadı.</p>}
      {!dosya && hata && (
        <p className={`${KART} p-4 text-[13px] ${YAZI}`}>Okunamadı ({hata}). <button type="button" onClick={onAjans} className="underline cursor-pointer">Ajans bağlantısı</button></p>
      )}
      {!tablo.satirlar && 'neden' in tablo && veri && <p className={`text-[12px] ${IKINCIL}`}>{tablo.neden} Aşağıda yalnız ajansın iş listesi var.</p>}
      {veri && (<>
        <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3 items-start">
          {isli.map(k => <Kart key={k.kim} k={k} onSatir={onSatir} />)}
        </div>
        {isli.some(k => k.sirada.length) && <p className={`px-1 text-[12px] ${IKINCIL}`}>Sıradaki sayılar öncelik: 1 acil, 2 sırada, 3 sonra; – yazılmamış.</p>}
        {bosta.length > 0 && (
          <Kutu baslik={`Boşta, sırada işi yok · ${bosta.length}`}>
            <ul>{bosta.map(k => (
              <li key={k.kim} className={`px-4 py-2 border-t ${CIZGI}`}>
                <p className={`text-[13px] font-semibold ${YAZI}`}>{k.ad}</p>
                {k.sonBiten ? <SonBiten k={k} /> : <p className={`text-[12px] ${IKINCIL}`}>Biten iş kaydı yok.</p>}
              </li>
            ))}</ul>
          </Kutu>
        )}
        {veri.sahipsiz.length > 0 && (
          <Kutu baslik={`Henüz üstlenilmedi · ${veri.sahipsiz.length}`}><ul>{veri.sahipsiz.map(i => <Is key={i.anahtar} i={i} onSatir={onSatir} />)}</ul></Kutu>
        )}
        {veri.biten.length > 0 && <Kutu baslik={`Biten işler · ${veri.biten.length}`}>{bitenler(veri.biten)}</Kutu>}
      </>)}
    </div>
  );
};

export default KimdeNeVar;
