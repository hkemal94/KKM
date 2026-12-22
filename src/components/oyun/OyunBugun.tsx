import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, ExternalLink, Play } from 'lucide-react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { durumOzetiniOkuOnbellekli, kisaDurum, type DurumOzeti } from '../../lib/oyunKimligi';
import { ekranGoruntuleriniOku, tarihYazisi, type EkranGoruntusu } from '../../lib/ekranGoruntuleri';
import { denemeGirisleri, yatayOyunMu, type DenemeGirisi } from '../../lib/oyunDenemesi';
import { ayrilmayaIzinVar } from '../../lib/kaydedilmemis';
import { oyunBolumu, oyundaBekleyenler } from '../../lib/oyundaBekleyenler';
import { pulDurumu, pullariOku, pulOyunuKimligi } from '../../lib/pullar';
import { playDurumu, yayiniOkuOnbellekli, type YayinHazirligi } from '../../lib/yayinHazirligi';
import type { YapilacakSatiri } from '../../lib/yapilacaklar';
import { tablo, useTablo } from '../ajans/yapilacaklar/tablo';
import { DUGME_BOS, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { OyunDenemesi } from './OyunDenemesi';
import { YayinIlerlemesi } from './YayinHazirligi';

/**
 * Oyunu açınca gelen "Bugün" ekranı (22 Aralık, Kemal: "Öneriler cidden çok iyi bunlarla ilerleyebiliriz";
 * eski "Özet" sekmesinin yerine). Üç şey: neredeyiz, senden beklenen, dene; gerisi altta kapalı.
 *
 * - Neredeyiz: oyunun deposundaki yol haritasının başındaki "Kısaca" ve "Sırada" satırları; yoksa eski özetin ilk maddesi.
 * - Senden beklenen: Yapılacaklar tablosunda bu oyunun Kemal'de duran satırları (`lib/oyundaBekleyenler.ts`).
 * - Dene: oyun KKM'nin içinde açılır (`OyunDenemesi`; basılmadan yüklenmez), "Yeni sekmede aç" durur.
 * Yalnız okur; kayda, tabloya ve depoya bir şey yazılmaz.
 */

const CIZGI = 'border-[#E4DCCD] dark:border-[#3A3A3A]';
export const KIREMIT = 'text-[#C23B40] dark:text-[#F26B6F]';
const BASLIK = `text-[15px] font-bold ${YAZI}`;
/** Kapalıyken görünen iş sayısı */
const ILK_IS = 3;

export type OyunIsleri = { satirlar: YapilacakSatiri[] } | { satirlar: null; neden: string; ajans?: boolean };
/** Yapılacaklar'ın bütün satırları; tablo bir kez okunur (değişmediyse inmez) */
export function useYapilacakSatirlari(): OyunIsleri {
  const d = useTablo();
  const anahtar = anahtariOku();
  useEffect(() => { if (anahtar) void tablo.oku(); }, [anahtar]);
  const satirlar = d.tablo?.satirlar;
  return useMemo((): OyunIsleri => {
    if (!anahtar) return { satirlar: null, ajans: true, neden: 'Bu tarayıcıda GitHub anahtarı yok; Yapılacaklar okunamıyor.' };
    if (satirlar) return { satirlar: satirlar.filter(s => s && typeof s.code === 'string' && typeof s.title === 'string') };
    if (d.okumaHatasi) return { satirlar: null, neden: `Yapılacaklar okunamadı: ${d.okumaHatasi}.` };
    return { satirlar: null, neden: d.yok ? 'Yapılacaklar tablosu bulunamadı.' : 'Yapılacaklar okunuyor…' };
  }, [anahtar, satirlar, d.okumaHatasi, d.yok]);
}
/** Oyunun Kemal'de duran satırları */
function useOyunIsleri(depo: string, ad: string): OyunIsleri {
  const t = useYapilacakSatirlari();
  return useMemo((): OyunIsleri => {
    if (!t.satirlar) return t;
    const bolum = oyunBolumu(depo, ad);
    return bolum ? { satirlar: oyundaBekleyenler(t.satirlar, bolum) } : { satirlar: null, neden: "Yapılacaklar'da bu oyunun bölümü yok." };
  }, [t, depo, ad]);
}

const Neredeyiz: React.FC<{ depo: string; ozet: DurumOzeti | null | undefined; asama?: string }> = ({ depo, ozet, asama }) => {
  const cumle = depo ? kisaDurum(ozet, 140) : asama || 'Başlamadı';
  const sirada = ozet?.sirada || ozet?.siradaki[0];
  return (
    <section className={`${KART} p-4 space-y-2.5`}>
      <h2 className={BASLIK}>Neredeyiz</h2>
      {depo && ozet === undefined
        ? <p className={`text-[13px] ${IKINCIL}`}>Oyunun deposundan okunuyor…</p>
        : <p className={`text-[16px] lg:text-[18px] font-semibold leading-snug break-words ${YAZI}`}>{cumle || 'Yol haritası okunamadı.'}</p>}
      {sirada && <p className={`text-[13px] leading-snug break-words ${IKINCIL}`}>Sırada: {sirada}</p>}
      {depo && <YayinIlerlemesi depo={depo} />}
    </section>
  );
};

const SendenBeklenen: React.FC<{ isler: OyunIsleri; onSatir: (kod: string) => void; onTablo: () => void; onAjans: () => void }> = ({ isler, onSatir, onTablo, onAjans }) => {
  const [hepsi, setHepsi] = useState(false);
  const l = isler.satirlar;
  const gorunen = l ? (hepsi || l.length <= ILK_IS + 1 ? l : l.slice(0, ILK_IS)) : [];
  return (
    <section className={`${KART} pt-1.5 overflow-hidden lg:flex-1`}>
      <div className="px-4 flex items-center gap-2">
        <h2 className={`flex-1 ${BASLIK}`}>Senden beklenen{l && <> · <span className={`tabular-nums ${l.length ? KIREMIT : IKINCIL}`}>{l.length}</span></>}</h2>
        <button type="button" onClick={onTablo} className={`min-h-11 lg:min-h-9 inline-flex items-center gap-1 text-[12px] ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}>Yapılacaklar <ArrowRight className="w-3.5 h-3.5" /></button>
      </div>
      {!l && (
        <div className="px-4 pb-4 space-y-2">
          <p className={`text-[13px] ${IKINCIL}`}>{'neden' in isler ? isler.neden : ''}</p>
          {'ajans' in isler && isler.ajans && <button type="button" onClick={onAjans} className={DUGME_BOS}>Ajans bağlantısı</button>}
        </div>
      )}
      {l?.length === 0 && <p className={`px-4 pb-4 text-[13px] ${IKINCIL}`}>Bu oyunda senden beklenen iş yok.</p>}
      {gorunen.length > 0 && (
        <ul>
          {gorunen.map(s => (
            <li key={s.code} className={`border-b last:border-b-0 ${CIZGI}`}>
              <button type="button" onClick={() => onSatir(s.code)} title="Yapılacaklar'da aç"
                className="w-full min-h-12 px-4 py-2 flex items-center gap-3 text-left cursor-pointer hover:bg-[#F3EFE8] dark:hover:bg-[#2F2F2F]">
                <b className={`shrink-0 text-[12px] tabular-nums ${KIREMIT}`}>{s.code}</b>
                <span className={`flex-1 min-w-0 text-[14px] font-semibold leading-snug break-words ${YAZI}`}>{s.title}</span>
                <ChevronRight className={`w-4 h-4 shrink-0 ${IKINCIL}`} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {l && l.length > ILK_IS + 1 && (
        <button type="button" onClick={() => setHepsi(h => !h)} aria-expanded={hepsi}
          className={`w-full min-h-11 px-4 text-left text-[13px] font-semibold border-t ${CIZGI} ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}>{hepsi ? 'Daha az' : `${l.length - ILK_IS} iş daha`}</button>
      )}
    </section>
  );
};

/** Oyundan en yeni dört kare; yalnız masaüstünde (telefonda Görseller'de) */
const Kareler: React.FC<{ depo: string; onGorseller: () => void }> = ({ depo, onGorseller }) => {
  const [kareler, setKareler] = useState<EkranGoruntusu[]>([]);
  useEffect(() => {
    let iptal = false;
    setKareler([]);
    void ekranGoruntuleriniOku(depo).then(l => {
      if (iptal) return;
      const tam = l.filter(g => g.tur === 'telefon' && !/kesit|yakın/i.test(g.cihaz)).sort((a, b) => b.tarih.localeCompare(a.tarih));
      // Dik ve yatay kareler karışmasın: en yenisinin yönü
      setKareler(tam.filter(g => /yatay/i.test(g.cihaz) === /yatay/i.test(tam[0].cihaz)).slice(0, 4));
    });
    return () => { iptal = true; };
  }, [depo]);
  if (!kareler.length) return null;
  const yatay = /yatay/i.test(kareler[0].cihaz);
  return (
    <div className="hidden lg:block space-y-2">
      <button type="button" onClick={onGorseller} aria-label="Ekran görüntülerini aç" className={`w-full grid gap-2 ${yatay ? 'grid-cols-2' : 'grid-cols-4'} cursor-pointer`}>
        {kareler.map(g => <img key={g.dosya} src={g.adres} alt={g.baslik} title={g.baslik} loading="lazy" className={`w-full ${yatay ? 'aspect-[844/390]' : 'aspect-[390/844]'} object-cover rounded-lg border ${CIZGI}`} />)}
      </button>
      {kareler[0].tarih && <p className={`text-[12px] ${IKINCIL}`}>Ekran görüntüleri: {tarihYazisi(kareler[0].tarih)}</p>}
    </div>
  );
};

const VURGULU = 'w-full min-h-11 inline-flex items-center justify-center gap-1.5 px-4 rounded-lg text-[14px] font-semibold bg-[#F26B6F] text-[#0E1C4F] dark:text-[#1C1C1C] hover:brightness-95 cursor-pointer';

const Dene: React.FC<{ depo: string; ad: string; oynaAdresi: string | null; onGorseller: () => void; oynanan: DenemeGirisi | null; icinde: boolean; onOyna: (g: DenemeGirisi | null) => void }> = ({ depo, ad, oynaAdresi, onGorseller, oynanan, icinde, onOyna }) => {
  const [yayin, setYayin] = useState<YayinHazirligi | null>(null);
  useEffect(() => {
    let iptal = false;
    setYayin(null);
    if (depo) void yayiniOkuOnbellekli(depo).then(y => { if (!iptal) setYayin(y); });
    return () => { iptal = true; };
  }, [depo]);
  const play = yayin ? playDurumu(yayin.maddeler) : '';
  const girisler = denemeGirisleri(depo, oynaAdresi);
  return (
    <section className={`${KART} p-4 flex flex-col gap-3 ${!icinde ? '' : yatayOyunMu(depo) ? 'lg:order-first lg:col-span-2' : 'lg:row-span-2'}`}>
      <h2 className={BASLIK}>Dene</h2>
      {oynanan && <OyunDenemesi key={oynanan.adres} giris={oynanan} baslik={girisler.length > 1 ? oynanan.ad : ad || oynanan.ad} yatay={yatayOyunMu(depo)} onKapat={() => onOyna(null)} />}
      {!icinde && <>
        {girisler.length === 1 && <button type="button" onClick={() => onOyna(girisler[0])} className={VURGULU}><Play className="w-4 h-4" /> {girisler[0].ad}</button>}
        {girisler.length > 1 && (
          <div>
            <p className={`mb-1.5 text-[12.5px] ${IKINCIL}`}>Burada oyna</p>
            <ul className={`rounded-lg border overflow-hidden ${CIZGI}`}>
              {girisler.map(g => (
                <li key={g.adres} className={`border-b last:border-b-0 ${CIZGI}`}>
                  <button type="button" onClick={() => onOyna(g)} className="w-full min-h-[52px] px-3 py-1.5 flex items-center gap-3 text-left cursor-pointer hover:bg-[#F3EFE8] dark:hover:bg-[#2F2F2F]">
                    <span className="w-8 h-8 shrink-0 rounded-lg bg-[#F26B6F] text-[#0E1C4F] dark:text-[#1C1C1C] inline-flex items-center justify-center"><Play className="w-4 h-4" /></span>
                    <span className="flex-1 min-w-0">
                      <span className={`block text-[14px] font-semibold leading-snug ${YAZI}`}>{g.ad}</span>
                      {g.alt && <span className={`block text-[12px] leading-snug ${IKINCIL}`}>{g.alt}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {oynaAdresi
          ? <a href={oynaAdresi} target="_blank" rel="noreferrer" className={`${DUGME_BOS} lg:min-h-9`}><ExternalLink className="w-3.5 h-3.5" /> Yeni sekmede aç</a>
          : <p className={`text-[13px] ${IKINCIL}`}>{depo ? 'Oynanacak sürüm henüz yok.' : 'Oyunun deposu yazılınca Oyna düğmesi burada çıkar.'}</p>}
        {girisler.length > 0 && <p className={`text-[12px] leading-snug ${IKINCIL}`}>Burada oynanan oyunun ilerlemesi ayrı tutulur; yeni sekmedekiyle ortak değildir.</p>}
        {play && <p className={`text-[12.5px] ${IKINCIL}`}>{play}</p>}
        {depo && oynaAdresi && <Kareler depo={depo} onGorseller={onGorseller} />}
      </>}
    </section>
  );
};

interface Ayrinti { id: string; ad: string; sag?: string; icerik: React.ReactNode }
/** Altta kapalı duran satırlar; aynı anda biri açık. Masaüstünde yan yana, açılan içerik sıranın altında tam ende. */
const Ayrintilar: React.FC<{ liste: Ayrinti[]; ilk?: string }> = ({ liste, ilk }) => {
  const [acik, setAcik] = useState<string | null>(ilk ?? null);
  // İçindeki formda kaydedilmemiş yazı varsa kapanmadan sorulur
  const degis = (id: string) => { if (!acik || ayrilmayaIzinVar()) setAcik(a => (a === id ? null : id)); };
  const son = liste.length % 3;
  return (
    <section className={`${KART} overflow-hidden grid ${son === 1 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'} lg:[grid-auto-flow:row_dense]`}>
      {liste.map((a, i) => (
        <React.Fragment key={a.id}>
          <button type="button" onClick={() => degis(a.id)} aria-expanded={acik === a.id}
            className={`min-h-[52px] px-4 py-2 flex items-center gap-3 text-left border-b ${CIZGI} ${son === 2 && i === liste.length - 1 ? 'lg:col-span-2' : ''} hover:bg-[#F3EFE8] dark:hover:bg-[#2F2F2F] cursor-pointer`}>
            <span className={`flex-1 min-w-0 text-[14px] font-semibold leading-snug ${YAZI}`}>{a.ad}</span>
            {a.sag && <span className={`shrink-0 text-[12px] tabular-nums ${IKINCIL}`}>{a.sag}</span>}
            <ChevronDown className={`w-4 h-4 shrink-0 ${acik === a.id ? 'rotate-180' : ''} ${IKINCIL}`} />
          </button>
          {acik === a.id && <div className={`min-w-0 p-3 lg:p-4 border-b ${CIZGI} lg:col-span-full bg-[#F3EFE8]/60 dark:bg-[#1C1C1C]/60`}>{a.icerik}</div>}
        </React.Fragment>
      ))}
    </section>
  );
};

const Maddeler: React.FC<{ l: string[] }> = ({ l }) => (
  <ul className="space-y-1.5">{l.map((m, i) => <li key={i} className={`text-[13px] leading-snug break-words ${YAZI}`}>· {m}</li>)}</ul>
);

export const OyunBugun: React.FC<{
  depo: string; ad: string; oynaAdresi: string | null; asama?: string;
  /** Eski Özet'ten gelenler (künye, tanıtım, bağlantılar, yol haritası); kapalı gelir */
  ekler: Ayrinti[];
  onGorseller: () => void;
  onGit: (hedef: string, ayrinti?: string) => void;
}> = ({ depo, ad, oynaAdresi, asama, ekler, onGorseller, onGit }) => {
  const [ozet, setOzet] = useState<DurumOzeti | null | undefined>(undefined);
  const [pullar, setPullar] = useState<string[]>([]);
  const [oynanan, setOynanan] = useState<DenemeGirisi | null>(null);
  /** Bilgisayarda oyun kartın içinde: dik oyunda sağ sütun boyunca, yatayda üstte tam ende; telefonda kendi penceresinde */
  const icinde = !!oynanan && window.matchMedia('(min-width: 1024px)').matches;
  const dikOyun = icinde && !yatayOyunMu(depo);
  const isler = useOyunIsleri(depo, ad);
  useEffect(() => {
    let iptal = false;
    setOzet(undefined);
    setPullar([]);
    if (!depo) return;
    void durumOzetiniOkuOnbellekli(depo).then(o => { if (!iptal) setOzet(o); });
    const anahtar = anahtariOku();
    const pulOyunu = pulOyunuKimligi(depo);
    if (anahtar && pulOyunu) void pullariOku(anahtar).then(d => { if (!iptal && d) setPullar(pulDurumu(d, pulOyunu)); }).catch(() => { /* okunamazsa satır görünmez */ });
    return () => { iptal = true; };
  }, [depo]);

  const sayili = (id: string, baslik: string, l: string[]): Ayrinti[] => (l.length ? [{ id, ad: baslik, sag: String(l.length), icerik: <Maddeler l={l} /> }] : []);
  const ayrintilar: Ayrinti[] = [
    ...sayili('degisen', 'Son değişenler', ozet?.neredeyiz || []),
    ...sayili('sirada', 'Sırada', ozet?.siradaki || []),
    ...(pullar.length ? [{ id: 'pullar', ad: 'Pullar', sag: pullar[0].length <= 24 ? pullar[0] : undefined, icerik: <Maddeler l={pullar} /> }] : []),
    ...ekler
  ];

  return (
    <div className={`grid gap-3 lg:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] ${dikOyun ? 'lg:grid-rows-[auto_1fr]' : ''}`}>
      <div className="min-w-0 flex flex-col gap-3 lg:gap-4">
        <Neredeyiz depo={depo} ozet={ozet} asama={asama} />
        <SendenBeklenen isler={isler} onSatir={kod => onGit('isler', kod)} onTablo={() => onGit('isler')} onAjans={() => onGit('ajans')} />
      </div>
      <Dene depo={depo} ad={ad} oynaAdresi={oynaAdresi} onGorseller={onGorseller} oynanan={oynanan} icinde={icinde} onOyna={setOynanan} />
      <div className={`min-w-0 ${dikOyun ? '' : 'lg:col-span-2'}`}><Ayrintilar liste={ayrintilar} ilk={depo ? undefined : ekler[0]?.id} /></div>
    </div>
  );
};

export default OyunBugun;
