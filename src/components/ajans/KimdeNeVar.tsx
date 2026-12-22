import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, ExternalLink, RefreshCw } from 'lucide-react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { AntigravityyeGonder } from './AntigravityyeGonder';
import { DURUM_ADI, isleriOku, kimdeAdi, oebekle, prAdresi, prBirlestiMi, type AjansIsi, type IsDosyasi } from '../../lib/isler';
import { DUGME_BOS, IKINCIL, KART, YAZI, neZaman } from '../anasayfa/stil';
import type { Item } from '../../types';
import { takipListesi, useAjansta } from '../../lib/ajansta';
import { TakipGovdesi } from './AsamaSeridi';
import { ajansOnbelleginiTemizle } from '../../lib/ajansOkuma';
import { kapatilanIsIdleri } from '../../lib/sendenBeklenen';
import { kimdeNeVar, type Kisi, type KisiIsi } from '../../lib/kimdeNeVar';
import { useYapilacakSatirlari } from './yapilacaklar/useSatirlar';

/**
 * Ajans → İşler ve takvim → Kimde ne var (2 Kasım, yol haritası 3. adım).
 *
 * 22 Aralık (Kemal: "ajansta olanları ajan ajan listelenecek ve önceliklerine göre listelenecek bir hale getirir
 * misin … solda kimde ne var yazıyor ya orada görürüm"): Yapılacaklar tablosunda ajansta duran satırlar ile ajansın iş
 * listesi (`lib/isler.ts`) tek listede (`lib/kimdeNeVar.ts`). Her ajan bir satır: adı, kaç işi olduğu, çalıştığı iş;
 * basınca işleri açılır. Ajan Kolu ve Kemal'den beklenenler ayrı grupta. İstekler ve Düzenle notları işin içinde
 * aşamasıyla (`lib/ajansta.ts`). Yalnız gösterir: öncelik buradan değişmez, hiçbir yere yazılmaz. Kanıtı birleşmiş PR
 * olan iş kendiliğinden "Biten"dedir; bekletilenler kendi kutusunda, sayıya girmez.
 */
interface Props {
  /** Düzenle notları ve öneri başlıkları için */
  items: Item[];
  /** Durum → Ajans (GitHub anahtarı orada girilir) */
  onAjans: () => void;
  /** Yapılacaklar'ı o satırla açar */
  onSatir: (kod: string) => void;
  /** Senden beklenenler sekmesi (işler orada kapatılır) */
  onSende: () => void;
}

/** Bir çalışmada en fazla bu kadar PR'a bakılır (GitHub sınırı) */
const PR_SINIRI = 12;
/** Açılan kişide ilk görünen iş sayısı */
const ILK_IS = 10;
const CIZGI = 'border-[#E4DCCD] dark:border-[#3A3A3A]';
const KIREMIT = 'text-[#C23B40] dark:text-[#F26B6F]';
const USTU = 'cursor-pointer hover:bg-[#F3EFE8] dark:hover:bg-[#2F2F2F]';

/** İşin başındaki küçük işaret: çalışılıyor ya da öncelik numarası */
const Isaret: React.FC<{ i: KisiIsi }> = ({ i }) => (
  <span className="shrink-0 w-9 flex flex-wrap items-center gap-1" title={[i.calisiyor ? 'Çalışılıyor' : '', i.oncelik ? `Öncelik ${i.oncelik}` : 'Öncelik yazılmadı'].filter(Boolean).join(' · ')}>
    {i.calisiyor && <span className="w-2 h-2 rounded-full bg-[#F26B6F]" aria-label="Çalışılıyor" />}
    {i.oncelik && <b className={`min-w-5 h-5 px-1 rounded text-[12px] leading-5 text-center tabular-nums ${i.oncelik === 1 ? 'bg-[#F26B6F] text-[#1C1C1C]' : 'bg-[#E4DCCD] dark:bg-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA]'}`}>{i.oncelik}</b>}
  </span>
);

const IsSatiri: React.FC<{ i: KisiIsi; onSatir: (kod: string) => void }> = ({ i, onSatir }) => {
  const [acik, setAcik] = useState(false);
  const is = i.is, satir = i.satir;
  return (
    <li className={`border-t ${CIZGI}`}>
      <button type="button" onClick={() => setAcik(a => !a)} aria-expanded={acik} className={`w-full min-h-11 lg:min-h-9 px-4 py-1.5 flex items-center gap-2 text-left ${USTU}`}>
        <Isaret i={i} />
        <span className={`flex-1 min-w-0 text-[13px] leading-snug break-words ${acik ? '' : 'line-clamp-2'} ${YAZI}`}>{i.kisa}</span>
        {satir && <span className={`shrink-0 text-[12px] tabular-nums ${IKINCIL}`}>{satir.code}</span>}
      </button>
      {acik && (
        <div className={`pl-[3.75rem] pr-4 pb-3 space-y-2 text-[12px] leading-relaxed break-words ${IKINCIL}`}>
          {i.metin !== i.kisa && <p className={`whitespace-pre-line ${YAZI}`}>{i.metin}</p>}
          {satir?.desc && <p className="whitespace-pre-line">{satir.desc}</p>}
          {satir?.comment && <p className="whitespace-pre-line"><b className={YAZI}>Notun:</b> {satir.comment}</p>}
          {i.takip ? <TakipGovdesi s={i.takip} /> : is?.not && <p className="whitespace-pre-line"><b className={YAZI}>Ajansın notu:</b> {is.not}</p>}
          <p>{[
            is ? DURUM_ADI[is.durum] : '',
            i.oncelikKaynagi || (i.oncelik ? `Öncelik ${i.oncelik}` : 'Öncelik yazılmadı'),
            is?.konu, is?.guncellendi ? `güncellendi ${neZaman(Date.parse(is.guncellendi))}` : ''
          ].filter(Boolean).join(' · ')}</p>
          <div className="flex flex-wrap gap-2">
            {satir && <button type="button" onClick={() => onSatir(satir.code)} className={DUGME_BOS}>Yapılacaklar'da aç <ArrowRight className="w-3.5 h-3.5" /></button>}
            {is?.kanit && /^https?:\/\//.test(is.kanit) && <a href={is.kanit} target="_blank" rel="noreferrer" className={DUGME_BOS}><ExternalLink className="w-3.5 h-3.5" /> Kanıt</a>}
            {/* 9 Aralık: açık işi Antigravity'ye ver (başlık işin metninden) */}
            {is && <AntigravityyeGonder baslik={is.metin.slice(0, 120)} gorunum="kart" />}
          </div>
        </div>
      )}
    </li>
  );
};

/** Kişinin açılan listesi: önce çalışılan, sonra öncelik 1, 2, 3 ve önceliksiz */
const KisiIsleri: React.FC<{ k: Kisi; onSatir: (kod: string) => void }> = ({ k, onSatir }) => {
  const [hepsi, setHepsi] = useState(false);
  const l = hepsi || k.isler.length <= ILK_IS + 2 ? k.isler : k.isler.slice(0, ILK_IS);
  return (
    <>
      <ul>{l.map(i => <IsSatiri key={i.anahtar} i={i} onSatir={onSatir} />)}</ul>
      {k.isler.length > ILK_IS + 2 && (
        <button type="button" onClick={() => setHepsi(h => !h)} aria-expanded={hepsi} className={`w-full min-h-11 px-4 text-left text-[13px] font-semibold border-t ${CIZGI} ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}>{hepsi ? 'Daha az' : `${k.isler.length - ILK_IS} iş daha`}</button>
      )}
    </>
  );
};

export const KimdeNeVar: React.FC<Props> = ({ items, onAjans, onSatir, onSende }) => {
  const anahtar = anahtariOku();
  const [tur, setTur] = useState(0);
  const [dosya, setDosya] = useState<IsDosyasi | null | 'yukleniyor' | { hata: string }>('yukleniyor');
  const [birlesen, setBirlesen] = useState<Set<string>>(new Set());
  /** Açık kişiler ve kutular; hepsi kapalı başlar */
  const [acik, setAcik] = useState<Set<string>>(new Set());
  const degis = (id: string) => setAcik(a => { const y = new Set(a); if (y.has(id)) y.delete(id); else y.add(id); return y; });

  useEffect(() => {
    if (!anahtar) return;
    let iptal = false;
    setDosya('yukleniyor');
    isleriOku(anahtar)
      .then(async d => {
        if (iptal) return;
        setDosya(d);
        if (!d) return;
        const bakilacak = d.isler.filter(i => i.durum !== 'bitti' && prAdresi(i.kanit)).slice(0, PR_SINIRI);
        const sonuc = await Promise.all(bakilacak.map(async i => [i.id, await prBirlestiMi(anahtar, i.kanit!)] as const));
        if (!iptal) setBirlesen(new Set(sonuc.filter(([, b]) => b === true).map(([id]) => id)));
      })
      .catch(e => { if (!iptal) setDosya({ hata: e instanceof Error ? e.message : String(e) }); });
    return () => { iptal = true; };
  }, [anahtar, tur]);

  const ajansta = useAjansta(anahtar, tur);
  const tablo = useYapilacakSatirlari(tur);
  const veri = useMemo(() => {
    if (!(dosya && typeof dosya === 'object' && 'isler' in dosya)) return null;
    // 3 Aralık: Senden beklenenler'de kapatılan (Kems'in henüz kapatmadığı) işler görünmez
    const kapatilan = kapatilanIsIdleri(ajansta.veri?.istekler || []);
    const o = oebekle(dosya.isler.filter(i => !kapatilan.has(i.id)), birlesen);
    const takip = ajansta.veri ? takipListesi(items, ajansta.veri) : [];
    return { ...o, liste: kimdeNeVar([...o.sende, ...o.ajansta], tablo.satirlar || [], takip) };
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

  const kisiSatiri = (k: Kisi, ek?: React.ReactNode) => {
    const buAcik = acik.has(k.kim), ilk = k.isler[0];
    return (
      <li key={k.kim} className={`border-b last:border-b-0 ${CIZGI}`}>
        <button type="button" onClick={() => degis(k.kim)} aria-expanded={buAcik} className={`w-full min-h-[52px] px-4 py-1.5 grid grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[210px_minmax(0,1fr)_auto] items-center gap-x-3 text-left ${USTU}`}>
          <span className={`min-w-0 text-[14px] font-semibold leading-snug ${YAZI}`}>{k.ad} <span className={`text-[13px] tabular-nums ${IKINCIL}`}>· {k.isler.length}</span></span>
          <span className={`col-start-1 row-start-2 lg:col-start-2 lg:row-start-1 min-w-0 truncate text-[12.5px] leading-snug ${IKINCIL}`}>
            {ilk.calisiyor ? <b className={`font-semibold ${KIREMIT}`}>Çalışıyor:</b> : 'İlk sırada:'} {ilk.kisa}
          </span>
          <ChevronDown className={`col-start-2 row-start-1 row-span-2 lg:col-start-3 lg:row-span-1 w-4 h-4 ${buAcik ? 'rotate-180' : ''} ${IKINCIL}`} />
        </button>
        {buAcik && <div className="bg-[#F3EFE8]/50 dark:bg-[#1C1C1C]/50">{ek}<KisiIsleri k={k} onSatir={onSatir} /></div>}
      </li>
    );
  };
  /** Tek kişilik grupta başlık yok; kişinin adı yeter */
  const grup = (baslik: string, kisiler: Array<Kisi | undefined>, ek?: React.ReactNode) => {
    const l = kisiler.filter((k): k is Kisi => !!k);
    return l.length > 0 && (
      <section aria-label={baslik}>
        {l.length > 1 && <h2 className={`px-1 pb-1.5 text-[13px] font-bold ${YAZI}`}>{baslik} <span className={`font-semibold tabular-nums ${IKINCIL}`}>· {l.reduce((n, k) => n + k.isler.length, 0)}</span></h2>}
        <ul className={`${KART} overflow-hidden`}>{l.map(k => kisiSatiri(k, ek))}</ul>
      </section>
    );
  };

  /** Bekletilen ve biten işler (yalnız iş listesinden) */
  const duzListe = (l: AjansIsi[]) => (
    <ul>{l.map(i => (
      <li key={i.id} className={`px-4 py-2 border-t ${CIZGI} text-[13px] leading-snug break-words ${YAZI}`}>
        {i.metin}
        <span className={`block text-[12px] ${IKINCIL}`}>
          {[i.kimde === 'Kemal' ? 'Sende' : kimdeAdi(i.kimde), birlesen.has(i.id) ? 'kanıt PR birleşti' : '', i.guncellendi ? neZaman(Date.parse(i.guncellendi)) : ''].filter(Boolean).join(' · ')}
          {i.kanit && /^https?:\/\//.test(i.kanit) && <> · <a href={i.kanit} target="_blank" rel="noreferrer" className={`font-semibold underline decoration-dotted ${YAZI}`}>kanıt</a></>}
        </span>
        {i.not && <span className={`block text-[12px] whitespace-pre-line ${IKINCIL}`}>{i.not}</span>}
      </li>
    ))}</ul>
  );
  const kutu = (id: string, baslik: string, l: AjansIsi[]) => l.length > 0 && (
    <section className={`${KART} overflow-hidden`}>
      <button type="button" onClick={() => degis(id)} aria-expanded={acik.has(id)} className={`w-full min-h-11 px-4 flex items-center gap-3 text-left text-[13px] font-semibold ${IKINCIL} ${USTU}`}>
        <span className="flex-1">{baslik}</span><ChevronDown className={`w-4 h-4 ${acik.has(id) ? 'rotate-180' : ''}`} />
      </button>
      {acik.has(id) && duzListe(l)}
    </section>
  );

  const l = veri?.liste;
  return (
    <div className="space-y-3 lg:space-y-4">
      <div className="flex items-center gap-3">
        <p className={`flex-1 min-w-0 text-[12px] leading-snug ${IKINCIL}`}>
          <span className="inline-block w-2 h-2 rounded-full bg-[#F26B6F]" aria-hidden /> çalışılıyor · Öncelik: 1 acil, 2 sırada, 3 sonra (tabloda faz)
        </p>
        <button type="button" onClick={() => { ajansOnbelleginiTemizle(); setTur(t => t + 1); }} className={`${DUGME_BOS} shrink-0`}><RefreshCw className="w-3.5 h-3.5" /> Yenile</button>
      </div>
      {dosya === 'yukleniyor' && <p className={`${KART} p-4 text-[12px] ${IKINCIL}`}>Okunuyor…</p>}
      {dosya === null && <p className={`${KART} p-4 text-[12px] ${IKINCIL}`}>Ajans henüz iş listesi yazmadı.</p>}
      {dosya && typeof dosya === 'object' && 'hata' in dosya && (
        <p className={`${KART} p-4 text-[12px] ${YAZI}`}>Okunamadı ({dosya.hata}). <button type="button" onClick={onAjans} className="underline cursor-pointer">Ajans bağlantısı</button></p>
      )}
      {!tablo.satirlar && 'neden' in tablo && veri && <p className={`text-[12px] ${IKINCIL}`}>{tablo.neden} Aşağıda yalnız ajansın iş listesi var.</p>}
      {veri && l && (<>
        {l.ajanlar.length ? grup('Ajanlarda', l.ajanlar) : <p className={`${KART} p-4 text-[12px] ${IKINCIL}`}>Ajanlarda açık iş yok.</p>}
        {grup("Ajan Kolu'nda", [l.kol])}
        {grup('Sırada', [l.sahipsiz])}
        {grup('Sende', [l.sende], <button type="button" onClick={onSende} className={`w-full min-h-11 lg:min-h-9 px-4 text-left text-[12px] ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}>Bitirdiğini Senden beklenenler'de kapatırsın →</button>)}
        {kutu('bekletilen', `Bekletilen · ${veri.bekletilen.length} · sayıya girmez`, veri.bekletilen)}
        {kutu('biten', `Biten işler · ${veri.biten.length}`, veri.biten)}
      </>)}
    </div>
  );
};

export default KimdeNeVar;
