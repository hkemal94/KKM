import React, { useRef, useState } from 'react';
import { Check, ChevronDown, Send } from 'lucide-react';
import type { Item } from '../../types';
import { ASAMALAR, FAZ_ADIMLARI, FAZ_CUMLESI, GDD_BOLUMLERI, adimDurumu, type Asama } from './OyunSureci';
import { fazDurumu, type FazDurumu, type FazIsleri, type Surec } from '../../lib/surecDosyasi';
import { ayrilmayaIzinVar } from '../../lib/kaydedilmemis';
import { istekEkle } from '../../lib/kemalIstekleri';
import { anahtariOku } from '../../lib/oyunAyarlari';
import type { DenemeGirisi } from '../../lib/oyunDenemesi';
import { useProjeKartlari } from '../ajans/useProjeKartlari';
import { SonGuncelleme } from '../anasayfa/ProjeKartlari';
import { DUGME_BOS, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { Dene, SendenBeklenen, useOyunIsleri } from './OyunBugun';
import { AjansaGonder } from './AjansaGonder';
import { CIZGI, KIREMIT } from './OyunParcalari';

/**
 * Oyunu açınca gelen "Süreç" (24 Aralık, Kemal: "fikirden yayına tümünü görebileceğim bir yapı, faz faz ilerlemeli").
 * Deposunda `docs/surec.json` olan oyunda Bugün ve Yayın sekmelerinin yerine geçer.
 *
 * - Üstte: tek cümle durum, senden beklenen, oynanacak sürüm varsa Dene.
 * - Altında yedi faz; bulunulan faz açık gelir, aynı anda biri açıktır. İçinde Ne bitti, Sırada ne var, Sende ne var.
 * - Tasarım adımları (tıklamalı seçimler) kendi fazında açılır; Yayın fazının içinde bugünkü yayın listesi durur.
 * Yalnız gösterir: kayıt yalnız Kemal bir seçime bastığında, KKM'deki eskisiyle aynı kayda yazılır.
 */

const DURUM_YAZISI: Record<FazDurumu, string> = { bitti: 'bitti', simdi: 'buradayız', sonra: 'sırası gelmedi' };
const YUVARLAK = 'w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[12px] font-bold';
const HOVER = 'hover:bg-[#F3EFE8] dark:hover:bg-[#2F2F2F] cursor-pointer';
const KUCUK_BASLIK = `text-[13px] font-bold ${YAZI}`;

const BOLUMLER: Array<[keyof FazIsleri, string]> = [['bitti', 'Ne bitti'], ['sirada', 'Sırada ne var'], ['sende', 'Sende ne var']];
/** `sakin`: sırası gelmemiş fazda Kemal'in işi vurgulanmaz, şimdi yapılmayacak */
const Isler: React.FC<{ isler: FazIsleri; sakin: boolean }> = ({ isler, sakin }) => {
  const dolu = BOLUMLER.filter(([id]) => isler[id].length);
  if (!dolu.length) return null;
  return (
    <div className={`grid gap-x-8 gap-y-3.5 ${['', '', 'lg:grid-cols-2', 'lg:grid-cols-3'][dolu.length]}`}>
      {dolu.map(([id, ad]) => (
        <div key={id} className="min-w-0">
          <h4 className={KUCUK_BASLIK}>{ad}</h4>
          <ul className="mt-1 space-y-1">
            {isler[id].map((x, i) => (
              <li key={i} className={`flex gap-2 text-[13.5px] leading-snug ${YAZI}`}>
                <span className="w-3.5 h-[1.375em] shrink-0 flex items-center justify-center">
                  {id === 'bitti'
                    ? <Check className="w-3.5 h-3.5 text-[#336659] dark:text-[#7FBFAE]" />
                    : <span className={`w-1.5 h-1.5 rounded-full ${id === 'sende' && !sakin ? 'bg-[#F26B6F]' : 'bg-[#BBA591] dark:bg-[#9E9C98]'}`} />}
                </span>
                <span className="min-w-0 break-words">{x}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};

/** Fazın tasarım adımları: hangisi dolu, hangisi boş; basılan adımın seçenekleri altında açılır */
const Adimlar: React.FC<{
  adimlar: string[]; sakin: boolean; kayitBul: (id: string) => Item | undefined; acik: string | null; onAc: (id: string | null) => void; ciz: (id: string) => React.ReactNode;
}> = ({ adimlar, sakin, kayitBul, acik, onAc, ciz }) => {
  const durumlar = adimlar.map(id => ({ id, ad: GDD_BOLUMLERI.find(b => b.id === id)!.ad, ...adimDurumu(kayitBul(id), id) }));
  return (
    <div>
      <h4 className={KUCUK_BASLIK}>Senin seçimlerin <span className={`font-normal tabular-nums ${IKINCIL}`}>· {durumlar.filter(d => d.dolu).length}/{durumlar.length} dolu</span></h4>
      <ul className={`mt-1.5 rounded-xl border overflow-hidden ${CIZGI}`}>
        {durumlar.map(d => (
          <li key={d.id} className={`border-b last:border-b-0 ${CIZGI}`}>
            <button type="button" onClick={() => onAc(acik === d.id ? null : d.id)} aria-expanded={acik === d.id} className={`w-full min-h-12 px-3 py-1.5 flex items-center gap-2.5 text-left ${HOVER}`}>
              <span className="flex-1 min-w-0 lg:flex lg:items-baseline lg:gap-4">
                <span className={`block lg:w-44 shrink-0 text-[14px] font-semibold leading-snug ${YAZI}`}>{d.ad}</span>
                {d.ozet && <span className={`block min-w-0 truncate text-[12.5px] leading-snug ${IKINCIL}`}>{d.ozet}</span>}
              </span>
              {d.dolu
                ? <Check aria-label="dolu" className="w-4 h-4 shrink-0 text-[#336659] dark:text-[#7FBFAE]" />
                : <span className={`shrink-0 text-[12px] font-semibold ${d.bosluk && !sakin ? KIREMIT : IKINCIL}`}>{d.yazi}</span>}
              <ChevronDown className={`w-4 h-4 shrink-0 ${acik === d.id ? 'rotate-180' : ''} ${IKINCIL}`} />
            </button>
            {acik === d.id && <div className={`px-3 pt-2 pb-3 border-t ${CIZGI} bg-[#F3EFE8]/60 dark:bg-[#1C1C1C]/60`}>{ciz(d.id)}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
};

/** Sırası gelmemiş faz: Kemal öne almak isterse ajansa istek düşer; faz kendiliğinden açılmaz */
const OneAl: React.FC<{ oyun: string; faz: Asama; onceki: string; suAn: string }> = ({ oyun, faz, onceki, suAn }) => {
  const [durum, setDurum] = useState<'' | 'gidiyor' | 'gitti' | { hata: string }>('');
  const anahtar = anahtariOku();
  const iste = async () => {
    setDurum('gidiyor');
    try {
      await istekEkle(anahtar, { tur: 'istek', metin: `${oyun}: "${faz.ad}" fazı öne alınsın mı? Şu an ${suAn} fazındayız. Ne kadarı şimdi yapılabilir, ne bekler; Kemal'e kısaca yazılsın.`, ekran: 'Oyunlar', ajan: 'oyun-tasarimcisi' });
      setDurum('gitti');
    } catch (e) { setDurum({ hata: e instanceof Error ? e.message : String(e) }); }
  };
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <p className={`flex-1 min-w-[12rem] text-[12.5px] leading-snug ${IKINCIL}`}>
        {durum === 'gitti' ? 'İsteğin ajansa düştü; neyin öne alınabileceği sana yazılacak.'
          : typeof durum === 'object' ? `Gönderilemedi: ${durum.hata}`
          : `${onceki} bitince başlar; şimdi bir şey yapman gerekmiyor.`}
      </p>
      {durum !== 'gitti' && (
        <button type="button" disabled={!anahtar || durum === 'gidiyor'} onClick={() => void iste()} className={DUGME_BOS}
          title={anahtar ? 'Ajansa istek düşer; faz kendiliğinden açılmaz' : 'Bu tarayıcıda GitHub anahtarı yok (Ajanlar ve otomasyonlar → Ajans bağlantısı)'}>
          {durum === 'gidiyor' ? 'Gönderiliyor…' : 'Öne almak istiyorum'}
        </button>
      )}
    </div>
  );
};

export const SurecEkrani: React.FC<{
  surec: Surec; items: Item[]; oyunId: string; depo: string; ad: string; oynaAdresi: string | null;
  kayitBul: (bolumId: string) => Item | undefined;
  /** Adımın seçenekleri (`GddBolumu`) */
  adimCiz: (bolumId: string) => React.ReactNode;
  /** Künyeden gelinen adım: fazı ve adımı açık gelir */
  ilkAdim: string | null;
  /** Yayın fazının içi: yayın listesi */
  yayin: React.ReactNode;
  onGorseller: () => void; onKunye: () => void; onGit: (hedef: string, ayrinti?: string) => void;
}> = ({ surec, items, oyunId, depo, ad, oynaAdresi, kayitBul, adimCiz, ilkAdim, yayin, onGorseller, onKunye, onGit }) => {
  const [acikFaz, setAcikFaz] = useState<string | null>(() => ASAMALAR.find(a => ilkAdim && FAZ_ADIMLARI[a.id]?.includes(ilkAdim))?.id ?? surec.faz);
  const [acikAdim, setAcikAdim] = useState<string | null>(ilkAdim);
  const [gonderAcik, setGonderAcik] = useState(false);
  const [oynanan, setOynanan] = useState<DenemeGirisi | null>(null);
  const icinde = !!oynanan && window.matchMedia('(min-width: 1024px)').matches;
  const isler = useOyunIsleri(depo, ad);
  const { kart, yerine } = useProjeKartlari([depo])(depo);
  const liste = useRef<HTMLOListElement>(null);
  const suAn = ASAMALAR.find(a => a.id === surec.faz)!;

  const fazaBas = (id: string) => {
    if (acikFaz && !ayrilmayaIzinVar()) return;
    setAcikFaz(a => (a === id ? null : id));
    setAcikAdim(null);
    setGonderAcik(false);
    // Üstteki uzun faz kapanınca basılan satır ekranın dışında kalmasın
    requestAnimationFrame(() => {
      const satir = liste.current?.querySelector(`[data-faz="${id}"]`);
      if (satir && satir.getBoundingClientRect().top < 0) satir.scrollIntoView();
    });
  };
  const adimaBas = (id: string | null) => { if (!acikAdim || ayrilmayaIzinVar()) setAcikAdim(id); };

  const bekleyenYok = isler.satirlar?.length === 0;
  return (
    <div className="space-y-3">
      <section className={`${KART} px-4 py-3 space-y-1`}>
        <p className={`text-[15px] lg:text-[16px] font-semibold leading-snug break-words ${kart ? YAZI : IKINCIL}`}>{kart?.simdi || yerine}</p>
        <p className={`text-[12.5px] leading-snug ${IKINCIL}`}>{kart && <SonGuncelleme k={kart} />}{bekleyenYok && `${kart ? ' · ' : ''}şu an senden beklenen iş yok`}</p>
      </section>
      {!bekleyenYok && <SendenBeklenen isler={isler} onSatir={kod => onGit('isler', kod)} onTablo={() => onGit('isler')} onAjans={() => onGit('ajans')} />}
      {oynaAdresi && <Dene depo={depo} ad={ad} oynaAdresi={oynaAdresi} onGorseller={onGorseller} onKunye={onKunye} oynanan={oynanan} icinde={icinde} onOyna={setOynanan} />}

      <section className={`${KART} overflow-hidden`}>
      <ol ref={liste}>
        {ASAMALAR.map((a, i) => {
          const durum = fazDurumu(surec, a.id);
          const acik = acikFaz === a.id;
          const adimlar = FAZ_ADIMLARI[a.id];
          const fazIsleri = surec.fazlar[a.id];
          const bos = !adimlar && a.id !== 'yayin' && !BOLUMLER.some(([id]) => fazIsleri[id].length);
          return (
            <li key={a.id} data-faz={a.id} className={`scroll-mt-20 border-b last:border-b-0 ${CIZGI}`}>
              <button type="button" onClick={() => fazaBas(a.id)} aria-expanded={acik} aria-current={durum === 'simdi' ? 'step' : undefined}
                className={`w-full min-h-[52px] px-4 py-2 flex items-center gap-3 text-left ${HOVER}`}>
                <span className={`${YUVARLAK} ${durum === 'bitti' ? 'bg-[#336659] text-white' : durum === 'simdi' ? 'bg-[#F26B6F] text-[#0E1C4F] dark:text-[#1C1C1C]' : `border ${CIZGI} ${IKINCIL}`}`}>
                  {durum === 'bitti' ? <Check className="w-4 h-4" /> : i + 1}
                </span>
                <span className="flex-1 min-w-0 lg:flex lg:items-baseline lg:gap-4">
                  <span className={`block lg:w-40 shrink-0 text-[15px] leading-snug ${durum === 'simdi' ? 'font-bold' : 'font-semibold'} ${YAZI}`}>{a.ad}</span>
                  <span className={`hidden lg:block text-[12.5px] leading-snug ${IKINCIL}`}>{FAZ_CUMLESI[a.id]}</span>
                </span>
                <span className={`shrink-0 text-[12px] ${durum === 'simdi' ? `font-bold ${KIREMIT}` : IKINCIL}`}>{DURUM_YAZISI[durum]}</span>
                <ChevronDown className={`w-4 h-4 shrink-0 ${acik ? 'rotate-180' : ''} ${IKINCIL}`} />
              </button>
              {acik && (
                <div className="px-4 lg:pl-14 pt-1 pb-4 space-y-4">
                  <p className={`lg:hidden ${durum === 'sonra' ? '!mb-1.5' : '!mb-3'} text-[13px] leading-snug ${IKINCIL}`}>{FAZ_CUMLESI[a.id]}</p>
                  {durum === 'sonra' && <OneAl oyun={ad} faz={a} onceki={ASAMALAR[i - 1].ad} suAn={suAn.ad} />}
                  <Isler isler={fazIsleri} sakin={durum === 'sonra'} />
                  {bos && durum !== 'sonra' && <p className={`text-[13px] ${IKINCIL}`}>Bu fazın işleri henüz yazılmadı.</p>}
                  {adimlar && <>
                    <Adimlar adimlar={adimlar} sakin={durum === 'sonra'} kayitBul={kayitBul} acik={acikAdim} onAc={adimaBas} ciz={adimCiz} />
                    {gonderAcik
                      ? <AjansaGonder items={items} oyunId={oyunId} oyunAdi={ad || 'Adsız oyun'} ilkNot={`${a.ad} fazındaki seçimlerime baktım.`} onKapat={() => setGonderAcik(false)} />
                      : (
                        <div className="!mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
                          <p className={`flex-1 min-w-[12rem] text-[12.5px] leading-snug ${IKINCIL}`}>Seçimlerin burada kaydolur; oyuna kendiliğinden geçmez.</p>
                          <button type="button" onClick={() => setGonderAcik(true)} className={`${DUGME_BOS} w-full sm:w-auto`}><Send className="w-3.5 h-3.5" /> Baktım, ajansa gönder</button>
                        </div>
                      )}
                  </>}
                  {a.id === 'yayin' && <div className="-mx-2 lg:mx-0 p-2 lg:p-3 rounded-xl bg-[#F3EFE8] dark:bg-[#1C1C1C]">{yayin}</div>}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      </section>
    </div>
  );
};

export default SurecEkrani;
