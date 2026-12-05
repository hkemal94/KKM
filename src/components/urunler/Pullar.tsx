import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Inbox, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { YakinlasanGorsel, type YakinlasanGorselTutamagi } from './YakinlasanGorsel';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { gorselAdresi } from '../../lib/geceTuru';
import { SayfaBasi } from '../kabuk/SayfaBasi';
import {
  AY_ADLARI, PUL_DURUMLARI, adayAdi, buyukPulMu, pulAdi, pulKaydet, pulOzeti, pullariOku, pulSerisi, turBuyukPulu, turPullari,
  type PulKaydi, type PullarDosyasi, type PulOyunu, type PulTasarimDurumu, type SeriYili,
} from '../../lib/pullar';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Ürünler → Pullar (15 Kasım, Kemal). Bütün oyunların pul koleksiyonu tek
 * sayfada, oyun oyun (30 Kasım, Kemal: "ortak pul koleksiyonu"; 16 Kasım
 * kararı): her oyunun bölümünde yıl, her yılda dört çeyrek (Canva masasındaki
 * "Pul tasarımları" gibi); kayıtta olmayan pul "tasarlanmadı" görünür. Düzen: her çeyrek bir satırda üç aylık pul ve
 * yanında büyük 4. pul, altında çeyrek ve yıl. Pula dokununca ayrıntı
 * paneli açılır: durum, küçük resim, ayın görevi, Canva bağlantısı. Kemal
 * durumu ve Canva bağlantısını değiştirip "Kaydet"e basınca KKM ajansın
 * `kkm/pullar.json`'una yazar (`lib/pullar.ts`). KKM kayıtlarına hiçbir şey
 * yazılmaz. Pul çizimi kart oyunundaki pulun dilinde (tırtıklı kenar, ince
 * çerçeve; büyük pulda çift çerçeve ve köşe süsü), burada yeniden yazıldı.
 * Paneldeki "Büyüt" ya da küçük resim pulu büyük görünümde açar (24 Kasım,
 * Kemal): yakınlaştırma, aynı çeyreğin öbür pullarına geçiş; yalnız gösterir.
 * Tur düzenindeki oyun (5 Aralık, minigolf: "Her tur kendi pullarını versin")
 * takvim yerine tur tur görünür: her turun üç pulu ve büyük 4. pulu; onaylama
 * ve Canva aynı panelden. Seriye bağlanmamış taslaklar (`adaylar`) bölümün
 * altında katlı durur; yalnız gösterilir.
 */

const hata = (e: unknown) => (e instanceof Error ? e.message : String(e));
const cip = (on: boolean) => `min-h-9 px-3 rounded-full text-[12px] font-semibold border cursor-pointer inline-flex items-center gap-1.5 ${on ? 'bg-[#0E1C4F] dark:bg-[#2C3C72] border-transparent text-[#F3EFE8]' : `border-[#CFC5B4] dark:border-[#2C3C72] ${YAZI} hover:border-[#F26B6F]`}`;

/** Durumun rengi: tasarlanmadı soluk, taslak kiremit, onaylı krem */
const DURUM_RENGI: Record<PulTasarimDurumu, string> = { tasarlanmadi: '#6B7699', taslak: '#F26B6F', onayli: '#F3EFE8' };
const DURUM_ETIKETI: Record<PulTasarimDurumu, string> = {
  tasarlanmadi: 'border border-[#CFC5B4] dark:border-[#2C3C72] text-[#6A5E4C] dark:text-[#A6B0C9]',
  taslak: 'bg-[#F26B6F]/15 text-[#B8474B] dark:text-[#F7A3A6]',
  onayli: 'bg-[#0E1C4F] dark:bg-[#2C3C72] text-[#F3EFE8]',
};
const durumAdi = (d: PulTasarimDurumu) => PUL_DURUMLARI.find(x => x.id === d)?.ad || d;
/** Taslak ya da onaylı pul gelecek bir ayda da soluk çizilmez (19 Kasım: onaylı 2027 pulları silik görünmesin) */
const tasarli = (p?: PulKaydi) => !!p && p.durum !== 'tasarlanmadi';

/**
 * Ajansın taslak görselleri ana dala girmez, bu dalda durur (gece turuyla aynı dal).
 * Pulun resmi önce burada, yoksa ana dalda aranır (17 Kasım, Kemal: "KKM o daldan da okusun").
 */
const PUL_GORSEL_DALLARI = ['gece-turu-gorseller', 'main'];

/** Pulun küçük resmi: tam adres olduğu gibi; ajansın deposundaki yol anahtarla indirilir */
function useResim(anahtar: string | null, gorsel?: string): string | null {
  const [adres, setAdres] = useState<string | null>(null);
  useEffect(() => {
    setAdres(null);
    if (!gorsel) return;
    if (/^https?:\/\//.test(gorsel)) { setAdres(gorsel); return; }
    if (!anahtar) return;
    let iptal = false;
    const yol = gorsel.replace(/^\/+/, '');
    PUL_GORSEL_DALLARI.reduce<Promise<string>>(
      (onceki, dal) => onceki.catch(() => gorselAdresi(anahtar, dal, yol)),
      Promise.reject(new Error('dal yok')),
    ).then(a => { if (!iptal) setAdres(a); }).catch(() => undefined);
    return () => { iptal = true; };
  }, [anahtar, gorsel]);
  return adres;
}

// Ölçüler pul biriminde; ekrandaki boyutu sınıf verir
const OLCU = { kucuk: { en: 50, boy: 60, pay: 6.5 }, buyuk: { en: 66, boy: 80, pay: 7 } };

function tirtiklar(en: number, boy: number, r = 2.1, aralik = 6.2) {
  const d: Array<[number, number]> = [];
  const yatay = Math.max(2, Math.round(en / aralik)), dikey = Math.max(2, Math.round(boy / aralik));
  for (let i = 0; i < yatay; i++) { const x = ((i + 0.5) * en) / yatay; d.push([x, 0], [x, boy]); }
  for (let i = 0; i < dikey; i++) { const y = ((i + 0.5) * boy) / dikey; d.push([0, y], [en, y]); }
  return d.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill="#000" />);
}

/** Kodla çizilen pul: tırtıklı kenar, ince çerçeve; resim varsa içinde */
const PulCizimi: React.FC<{ durum: PulTasarimDurumu; buyuk?: boolean; resim?: string | null; soluk?: boolean; className?: string }> = ({ durum, buyuk, resim, soluk, className = '' }) => {
  const id = useId().replace(/:/g, '');
  const o = buyuk ? OLCU.buyuk : OLCU.kucuk;
  const ic = { x: o.pay, y: o.pay, w: o.en - 2 * o.pay, h: o.boy - 2 * o.pay };
  const tasarli = durum !== 'tasarlanmadi';
  const zemin = tasarli ? '#F3EFE8' : '#4A5478';
  const cizgi = tasarli ? '#0E1C4F' : '#7983A6';
  const sus = 3.2;
  return (
    <svg viewBox={`0 0 ${o.en} ${o.boy}`} className={`${className} ${soluk ? 'opacity-45' : ''}`} aria-hidden="true">
      <defs>
        <mask id={`t-${id}`}>
          <rect width={o.en} height={o.boy} fill="#fff" />
          {tirtiklar(o.en, o.boy)}
        </mask>
      </defs>
      <rect width={o.en} height={o.boy} fill={zemin} mask={`url(#t-${id})`} />
      {resim && <image href={resim} x={ic.x} y={ic.y} width={ic.w} height={ic.h} preserveAspectRatio="xMidYMid slice" />}
      <rect x={ic.x} y={ic.y} width={ic.w} height={ic.h} fill="none" stroke={cizgi} strokeWidth={0.8} />
      {buyuk && (
        <>
          <rect x={ic.x + sus} y={ic.y + sus} width={ic.w - 2 * sus} height={ic.h - 2 * sus} fill="none" stroke={cizgi} strokeWidth={0.6} />
          {[[ic.x, ic.y], [ic.x + ic.w, ic.y], [ic.x, ic.y + ic.h], [ic.x + ic.w, ic.y + ic.h]].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y - 2.2} L${x + 2.2} ${y} L${x} ${y + 2.2} L${x - 2.2} ${y} Z`} fill={cizgi} />
          ))}
        </>
      )}
    </svg>
  );
};

/** Seri içindeki pul düğmesi: çizim + köşede durumun rengi */
const PulDugmesi: React.FC<{
  anahtar: string | null; ad: string; kayit?: PulKaydi; buyuk?: boolean; soluk?: boolean; secili: boolean; onSec: () => void;
}> = ({ anahtar, ad, kayit, buyuk, soluk, secili, onSec }) => {
  const durum = kayit?.durum || 'tasarlanmadi';
  const resim = useResim(anahtar, kayit?.gorsel);
  return (
    <button type="button" onClick={onSec} title={`${ad} · ${durumAdi(durum)}`}
      aria-label={`${ad}, ${durumAdi(durum)}`}
      className={`relative shrink-0 rounded-md cursor-pointer outline-offset-2 ${secili ? 'outline-2 outline-[#F26B6F] outline' : 'hover:outline hover:outline-1 hover:outline-[#F3EFE8]/40'}`}>
      <PulCizimi durum={durum} buyuk={buyuk} resim={resim} soluk={soluk}
        className={buyuk ? 'block w-[64px] h-[78px] sm:w-[76px] sm:h-[92px]' : 'block w-[46px] h-[55px] sm:w-[56px] sm:h-[67px]'} />
      {durum !== 'tasarlanmadi' && (
        <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full ring-2 ring-[#0E1C4F]" style={{ background: DURUM_RENGI[durum] }} />
      )}
    </button>
  );
};

/** Seçili pul: hangi oyunun hangi pulu (bütün oyunlar tek sayfada, 30 Kasım); `aday`: seriye bağlanmamış taslak */
interface Secim { oyunId: string; pul: string; aday?: boolean }

export default function Pullar({ onAjans, onOnay }: { onAjans: () => void; onOnay: () => void }) {
  const anahtar = anahtariOku();
  const [veri, setVeri] = useState<PullarDosyasi | null | undefined>(undefined);
  const [okumaHatasi, setOkumaHatasi] = useState<string | null>(null);
  const [secili, setSecili] = useState<Secim | null>(null);
  const [buyukPul, setBuyukPul] = useState<Secim | null>(null);

  useEffect(() => {
    if (!anahtar) return;
    let iptal = false;
    pullariOku(anahtar).then(d => { if (!iptal) setVeri(d); }).catch(e => { if (!iptal) setOkumaHatasi(hata(e)); });
    return () => { iptal = true; };
  }, [anahtar]);

  // Ay düzenindeki her oyunun yılları ve çeyrekleri (saf hesap, kayda dokunmaz)
  const seriler = useMemo(() => {
    const s: Record<string, SeriYili[]> = {};
    for (const o of veri?.oyunlar || []) if (o.duzen === 'ay') s[o.id] = pulSerisi(o.baslangic, new Date(), veri?.pullar[o.id]);
    return s;
  }, [veri]);

  const seciliOyun = secili ? veri?.oyunlar.find(o => o.id === secili.oyunId) || null : null;
  const buyukOyun = buyukPul ? veri?.oyunlar.find(o => o.id === buyukPul.oyunId) || null : null;

  let govde: React.ReactNode;
  if (!anahtar) {
    govde = (
      <section className={`${KART} p-4 text-[13px] ${YAZI}`}>
        Pullar ajansın deposundan okunur; bu tarayıcıda Ajans bağlantısı yok.{' '}
        <button type="button" onClick={onAjans} className="underline cursor-pointer">Ajans bağlantısı</button>
      </section>
    );
  } else if (okumaHatasi) {
    govde = <p className={`${KART} p-4 text-[13px] ${YAZI}`}>Pul kaydı okunamadı: {okumaHatasi}. Bir şey yazılmadı; sayfayı yenileyip yeniden dene.</p>;
  } else if (veri === undefined) {
    govde = <p className={`text-[13px] ${IKINCIL}`}>Pul kaydı okunuyor…</p>;
  } else if (veri === null || veri.oyunlar.length === 0) {
    govde = <p className={`${KART} p-4 text-[13px] ${YAZI}`}>Pul kaydı henüz yok. Ajans <code className="text-[12px]">kkm/pullar.json</code> dosyasını açınca pullar burada görünür.</p>;
  } else {
    govde = (
      <div className="space-y-3">
        <UstSerit veri={veri} />
        {veri.oyunlar.map(o => (
          <OyunBolumu key={o.id} anahtar={anahtar} oyun={o} kayitlar={veri.pullar[o.id] || {}} seri={seriler[o.id] || []}
            adaylar={veri.adaylar[o.id] || {}}
            secili={secili?.oyunId === o.id ? secili.pul : null} onSec={pul => setSecili({ oyunId: o.id, pul })} onOnay={onOnay}
            onAday={pul => setBuyukPul({ oyunId: o.id, pul, aday: true })} />
        ))}

        {secili && seciliOyun && (
          <PulPaneli key={`${secili.oyunId}:${secili.pul}`} anahtar={anahtar} oyun={seciliOyun} pulAnahtari={secili.pul}
            kayit={veri.pullar[seciliOyun.id]?.[secili.pul]}
            onKapat={() => setSecili(null)} onOnay={onOnay} onBuyut={() => setBuyukPul(secili)}
            onKaydedildi={(durum, canva) => setVeri(v => {
              if (!v) return v;
              const oyunPullari = { ...(v.pullar[secili.oyunId] || {}) };
              const eski = oyunPullari[secili.pul];
              const yeni: PulKaydi = { ...(eski || {}), durum };
              if (canva) yeni.canva = canva; else delete yeni.canva;
              if (durum === 'tasarlanmadi' && !yeni.canva && !yeni.gorsel && !yeni.gorev && !yeni.not) delete oyunPullari[secili.pul];
              else oyunPullari[secili.pul] = yeni;
              return { ...v, guncellendi: new Date().toISOString(), pullar: { ...v.pullar, [secili.oyunId]: oyunPullari } };
            })} />
        )}

        {buyukPul && buyukOyun && (buyukPul.aday ? (
          <PulBuyukGorunum anahtar={anahtar} oyun={buyukOyun} kayitlar={veri.adaylar[buyukOyun.id] || {}} adlandir={adayAdi}
            siradakiler={Object.keys(veri.adaylar[buyukOyun.id] || {}).filter(k => !!veri.adaylar[buyukOyun.id]?.[k]?.gorsel)}
            ilk={buyukPul.pul} onKapat={() => setBuyukPul(null)} />
        ) : (
          <PulBuyukGorunum anahtar={anahtar} oyun={buyukOyun} kayitlar={veri.pullar[buyukOyun.id] || {}} adlandir={k => pulAdi(k, buyukOyun)}
            siradakiler={seriPullari(buyukOyun, seriler[buyukOyun.id] || [], buyukPul.pul).filter(k => !!veri.pullar[buyukOyun.id]?.[k]?.gorsel)}
            ilk={buyukPul.pul} onKapat={() => setBuyukPul(null)} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3 animate-in fade-in duration-300">
      <SayfaBasi baslik="Pullar" />
      {govde}
    </div>
  );
}

const bolumKimligi = (oyunId: string) => `pul-oyun-${oyunId}`;

/** Üstte: oyunlara atlama düğmeleri (sayı = tasarlanan pul) ve renklerin anlamı */
const UstSerit: React.FC<{ veri: PullarDosyasi }> = ({ veri }) => (
  <div className={`${KART} p-2.5 space-y-2`}>
    <nav className="flex flex-wrap gap-1.5" aria-label="Oyuna git">
      {veri.oyunlar.map(o => (
        <button key={o.id} type="button" className={cip(false)}
          onClick={() => document.getElementById(bolumKimligi(o.id))?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
          {o.ad}
          <span className="font-normal tabular-nums opacity-80">{pulOzeti(veri.pullar[o.id]).tasarlandi}</span>
        </button>
      ))}
    </nav>
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] ${IKINCIL}`}>
      {PUL_DURUMLARI.map(d => (
        <span key={d.id} className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full ring-1 ring-[#CFC5B4]" style={{ background: d.id === 'tasarlanmadi' ? '#4A5478' : DURUM_RENGI[d.id] }} />{d.ad}
        </span>
      ))}
      <span>· Takvimli oyunda yılın dört çeyreği (üç aylık pul ve büyük 4. pul); turlu oyunda her turun üç pulu ve büyük 4. pulu. Pula dokun: ayrıntı.</span>
    </div>
  </div>
);

/** Bir oyunun bölümü: başlık, koşul, özet; altında yıllar ve dört çeyrek */
const OyunBolumu: React.FC<{
  anahtar: string; oyun: PulOyunu; kayitlar: Record<string, PulKaydi>; seri: SeriYili[]; adaylar: Record<string, PulKaydi>;
  secili: string | null; onSec: (pul: string) => void; onOnay: () => void; onAday: (pul: string) => void;
}> = ({ anahtar, oyun, kayitlar, seri, adaylar, secili, onSec, onOnay, onAday }) => {
  const s = pulOzeti(kayitlar);
  const sayi = (n: number, ad: string, renk: string) => (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#F3EFE8]/10 px-2 py-0.5 text-[11px] text-[#F3EFE8]/85">
      <span className="w-2 h-2 rounded-full" style={{ background: renk }} /><b className="tabular-nums">{n}</b> {ad}
    </span>
  );
  return (
    <section id={bolumKimligi(oyun.id)} aria-label={`${oyun.ad} pulları`}
      className="scroll-mt-16 rounded-2xl bg-[#0E1C4F] dark:bg-[#0B132B] dark:border dark:border-[#2C3C72] px-3 py-3 sm:px-5 sm:py-4 space-y-2.5">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-[15px] font-bold text-[#F3EFE8]">{oyun.ad}</h2>
        <span className="text-[11.5px] text-[#F3EFE8]/60">{oyun.duzen === 'tur' ? 'Turun pulu' : 'Ayın pulu'}: {oyun.kosul || '[Kemal]'}</span>
        <div className="w-full sm:w-auto sm:ml-auto flex flex-wrap items-center gap-1.5">
          {s.tasarlandi === 0 ? (
            <span className="text-[11px] text-[#F3EFE8]/60">Henüz tasarlanan pul yok</span>
          ) : (
            <>
              {sayi(s.onayli, 'onaylı', DURUM_RENGI.onayli)}
              {sayi(s.bekliyor, 'taslak', DURUM_RENGI.taslak)}
              {s.bekliyor > 0 && (
                <button type="button" onClick={onOnay} className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F3EFE8]/70 hover:text-[#F26B6F] cursor-pointer">
                  <Inbox className="w-3.5 h-3.5" /> Onay bekleyenler
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {oyun.duzen === 'tur' && (oyun.turlar.length === 0
        ? <p className="text-[12px] text-[#F3EFE8]/60">Tur listesi kayıtta yok.</p>
        : (
          <div className="grid gap-x-6 gap-y-3 lg:grid-cols-2 2xl:grid-cols-4">
            {oyun.turlar.map(t => {
              const liste = [...turPullari(t.id), turBuyukPulu(t.id)];
              const tasarlanan = liste.filter(k => tasarli(kayitlar[k])).length;
              return (
                <figure key={t.id} className="flex flex-col items-center">
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    {turPullari(t.id).map(k => (
                      <PulDugmesi key={k} anahtar={anahtar} ad={pulAdi(k, oyun)} kayit={kayitlar[k]}
                        secili={secili === k} onSec={() => onSec(k)} />
                    ))}
                    <span className="w-1" />
                    <PulDugmesi anahtar={anahtar} ad={pulAdi(turBuyukPulu(t.id), oyun)} kayit={kayitlar[turBuyukPulu(t.id)]} buyuk
                      secili={secili === turBuyukPulu(t.id)} onSec={() => onSec(turBuyukPulu(t.id))} />
                  </div>
                  <figcaption className="mt-1 text-[12px] text-[#F3EFE8]/75 text-center">
                    {t.ad}
                    <span className="text-[#F3EFE8]/50"> · {tasarlanan === 0 ? 'tasarlanmadı' : `${tasarlanan}/4 tasarlandı`}</span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        ))}

      {Object.keys(adaylar).length > 0 && (
        <details className="rounded-xl bg-[#F3EFE8]/5 px-2.5 py-2">
          <summary className="cursor-pointer text-[12px] font-semibold text-[#F3EFE8]/75">
            Seriye bağlanmamış taslaklar · {Object.keys(adaylar).length}
            <span className="font-normal text-[#F3EFE8]/50"> (yalnız gösterilir; bir seriye ajans bağlar)</span>
          </summary>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            {Object.entries(adaylar).map(([k, p]: [string, PulKaydi]) => (
              <PulDugmesi key={k} anahtar={anahtar} ad={adayAdi(k)} kayit={p} buyuk={buyukPulMu(k)} secili={false}
                onSec={() => { if (p.gorsel) onAday(k); }} />
            ))}
          </div>
        </details>
      )}

      {oyun.duzen === 'ay' && [...seri].reverse().map(y => (
        <div key={y.yil}>
          <h3 className="text-[12px] font-bold tracking-wide text-[#F3EFE8]/55 mb-1.5">{y.yil}</h3>
          <div className="grid gap-x-6 gap-y-3 lg:grid-cols-2 2xl:grid-cols-4">
            {y.ceyrekler.map(c => {
              const tasarlanan = [...c.aylar.map(a => a.anahtar), c.anahtar].filter(k => tasarli(kayitlar[k])).length;
              return (
                <figure key={c.anahtar} className="flex flex-col items-center">
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    {c.aylar.map(a => (
                      <PulDugmesi key={a.anahtar} anahtar={anahtar} ad={pulAdi(a.anahtar)} kayit={kayitlar[a.anahtar]}
                        soluk={(a.once || a.gelecek) && !tasarli(kayitlar[a.anahtar])} secili={secili === a.anahtar} onSec={() => onSec(a.anahtar)} />
                    ))}
                    <span className="w-1" />
                    <PulDugmesi anahtar={anahtar} ad={pulAdi(c.anahtar)} kayit={kayitlar[c.anahtar]} buyuk
                      soluk={(c.once || c.gelecek) && !tasarli(kayitlar[c.anahtar])} secili={secili === c.anahtar} onSec={() => onSec(c.anahtar)} />
                  </div>
                  <figcaption className="mt-1 text-[12px] text-[#F3EFE8]/75">
                    {AY_ADLARI[c.ceyrek * 3 - 3]}–{AY_ADLARI[c.ceyrek * 3 - 1]} {c.yil}
                    <span className="text-[#F3EFE8]/50"> · {tasarlanan === 0 ? 'tasarlanmadı' : `${tasarlanan}/4 tasarlandı`}</span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
};

/** Pula dokununca açılan ayrıntı paneli: telefonda alttan, masada sağ altta */
const PulPaneli: React.FC<{
  anahtar: string; oyun: PulOyunu; pulAnahtari: string; kayit?: PulKaydi;
  onKapat: () => void; onOnay: () => void; onBuyut: () => void; onKaydedildi: (durum: PulTasarimDurumu, canva: string) => void;
}> = ({ anahtar, oyun, pulAnahtari, kayit, onKapat, onOnay, onBuyut, onKaydedildi }) => {
  const ilkDurum = kayit?.durum || 'tasarlanmadi';
  const [durum, setDurum] = useState<PulTasarimDurumu>(ilkDurum);
  const [canva, setCanva] = useState(kayit?.canva || '');
  const [mesgul, setMesgul] = useState(false);
  const [mesaj, setMesaj] = useState<string | null>(null);
  const resim = useResim(anahtar, kayit?.gorsel);
  const buyuk = buyukPulMu(pulAnahtari);
  const ad = pulAdi(pulAnahtari, oyun);
  const tur = oyun.duzen === 'tur';
  const canvaTemiz = canva.trim();
  const canvaGecersiz = !!canvaTemiz && !/^https?:\/\//.test(canvaTemiz);
  const degisti = durum !== ilkDurum || canvaTemiz !== (kayit?.canva || '');
  const gorev = kayit?.gorev || (buyuk ? null : oyun.kosul) || null;

  const kaydet = async () => {
    setMesgul(true); setMesaj(null);
    try {
      await pulKaydet(anahtar, oyun, pulAnahtari, { durum, canva: canvaTemiz });
      onKaydedildi(durum, canvaTemiz);
      setMesaj('Kaydedildi.');
    } catch (e) {
      setMesaj(`Yazılamadı: ${hata(e)}`);
    } finally {
      setMesgul(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-[#0E1C4F]/30 lg:bg-transparent" onClick={onKapat} />
      <section role="dialog" aria-label={ad}
        className={`${KART} fixed z-50 inset-x-2 bottom-2 lg:inset-x-auto lg:right-6 lg:bottom-6 lg:w-[380px] p-3.5 space-y-3 shadow-xl max-h-[85vh] overflow-y-auto`}>
        <div className="flex items-start gap-3">
          {kayit?.gorsel ? (
            <button type="button" onClick={onBuyut} aria-label="Pulu büyüt" title="Büyüt"
              className="rounded-lg bg-[#0E1C4F] dark:bg-[#0B132B] p-2 shrink-0 cursor-zoom-in hover:outline hover:outline-1 hover:outline-[#F26B6F]">
              <PulCizimi durum={durum} buyuk={buyuk} resim={resim} className={buyuk ? 'block w-[66px] h-[80px]' : 'block w-[56px] h-[67px]'} />
            </button>
          ) : (
            <div className="rounded-lg bg-[#0E1C4F] dark:bg-[#0B132B] p-2 shrink-0">
              <PulCizimi durum={durum} buyuk={buyuk} resim={resim} className={buyuk ? 'block w-[66px] h-[80px]' : 'block w-[56px] h-[67px]'} />
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <div className={ETIKET}>{oyun.ad}</div>
            <div className={`text-[15px] font-bold leading-snug ${YAZI}`}>{ad}</div>
            <span className={`inline-block px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${DURUM_ETIKETI[ilkDurum]}`}>{durumAdi(ilkDurum)}</span>
            {ilkDurum === 'taslak' && (
              <button type="button" onClick={onOnay} className={`flex items-center gap-1 text-[11px] font-semibold ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}>
                <Inbox className="w-3.5 h-3.5" /> Onay bekleyenler'de
              </button>
            )}
            {!kayit?.gorsel && <p className={`text-[11px] ${IKINCIL}`}>{kayit ? 'Küçük resim yok.' : 'Kayıtta yok: bu pul henüz tasarlanmadı.'}</p>}
            {kayit?.not && <p className={`text-[11px] leading-snug ${IKINCIL}`}>{kayit.not}</p>}
          </div>
          <button type="button" onClick={onKapat} aria-label="Kapat" className={`p-1.5 rounded-lg ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}><X className="w-4 h-4" /></button>
        </div>

        <div>
          <div className={ETIKET}>{buyuk || tur ? 'Kazanma koşulu' : kayit?.gorev ? 'Ayın görevi' : 'Kazanma koşulu'}</div>
          <p className={`text-[13px] leading-snug ${YAZI}`}>
            {buyuk ? (kayit?.gorev || (tur ? 'Turun üç pulu toplanınca' : 'Çeyreğin üç aylık pulu toplanınca')) : (gorev || '[Kemal]')}
          </p>
        </div>

        <div>
          <div className={`${ETIKET} mb-1`}>Durum</div>
          <div className="grid grid-cols-3 gap-1.5">
            {PUL_DURUMLARI.map(d => (
              <button key={d.id} type="button" onClick={() => setDurum(d.id)} aria-pressed={durum === d.id}
                className={`min-h-10 lg:min-h-8 rounded-lg text-[12px] font-semibold border cursor-pointer inline-flex items-center justify-center gap-1.5 ${durum === d.id ? 'bg-[#0E1C4F] dark:bg-[#2C3C72] border-transparent text-[#F3EFE8]' : `border-[#CFC5B4] dark:border-[#2C3C72] ${YAZI} hover:border-[#F26B6F]`}`}>
                <span className="w-2 h-2 rounded-full ring-1 ring-[#CFC5B4]" style={{ background: DURUM_RENGI[d.id] }} />{d.ad}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={`${ETIKET} mb-1 block`} htmlFor="pul-canva">Canva bağlantısı</label>
          <div className="flex gap-1.5">
            <input id="pul-canva" type="url" value={canva} onChange={e => setCanva(e.target.value)} placeholder="https://www.canva.com/…"
              className={`flex-1 min-w-0 min-h-10 lg:min-h-8 rounded-lg border border-[#CFC5B4] dark:border-[#2C3C72] bg-white dark:bg-[#0B132B] px-2.5 text-[12px] ${YAZI} focus:outline-none focus:border-[#F26B6F]`} />
            {canvaTemiz && !canvaGecersiz && (
              <a href={canvaTemiz} target="_blank" rel="noreferrer" className={DUGME_BOS} aria-label="Canva'da aç"><ExternalLink className="w-3.5 h-3.5" /></a>
            )}
          </div>
          {canvaGecersiz && <p className="mt-1 text-[11px] text-[#B8474B] dark:text-[#F7A3A6]">Bağlantı https:// ile başlamalı.</p>}
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => void kaydet()} disabled={mesgul || !degisti || canvaGecersiz} className={DUGME_LAC}>
            {mesgul ? 'Kaydediliyor…' : 'Kaydet'}
          </button>
          {kayit?.gorsel && (
            <button type="button" onClick={onBuyut} className={DUGME_BOS}><Maximize2 className="w-3.5 h-3.5" /> Büyüt</button>
          )}
          <button type="button" onClick={onKapat} className={DUGME_BOS}>Kapat</button>
          {mesaj && <span className={`text-[11px] ${mesaj.startsWith('Yazılamadı') ? 'text-[#B8474B] dark:text-[#F7A3A6]' : IKINCIL}`}>{mesaj}</span>}
        </div>
      </section>
    </>
  );
};

/** Bir pulun serisindeki pullar sırayla: üç pul (aylık ya da turun), sonra büyük pul */
function seriPullari(oyun: PulOyunu, seri: SeriYili[], pulAnahtari: string): string[] {
  if (oyun.duzen === 'tur') {
    for (const t of oyun.turlar) {
      const liste = [...turPullari(t.id), turBuyukPulu(t.id)];
      if (liste.includes(pulAnahtari)) return liste;
    }
    return [pulAnahtari];
  }
  for (const y of seri) for (const c of y.ceyrekler) {
    const liste = [...c.aylar.map(a => a.anahtar), c.anahtar];
    if (liste.includes(pulAnahtari)) return liste;
  }
  return [pulAnahtari];
}

/**
 * Pulun büyük görünümü (24 Kasım, Kemal): ekranı kaplar, pulun resmi kendi
 * dosyasından tam boyutuyla gelir. Yakınlaştırma tekerlek, çift tıklama, iki
 * parmak ya da +/−; ←/→, ekrandaki oklar ve telefonda yana kaydırma aynı
 * çeyreğin resmi olan öbür pullarına geçer. X, Esc ya da boşluğa tıklama kapatır.
 * Hiçbir şey yazmaz.
 */
const PulBuyukGorunum: React.FC<{
  anahtar: string; oyun: PulOyunu; kayitlar: Record<string, PulKaydi>; siradakiler: string[]; ilk: string; onKapat: () => void;
  adlandir: (pul: string) => string;
}> = ({ anahtar, oyun, kayitlar, siradakiler, ilk, onKapat, adlandir }) => {
  const liste = siradakiler.includes(ilk) ? siradakiler : [ilk];
  const [sira, setSira] = useState(() => Math.max(0, liste.indexOf(ilk)));
  const [olcek, setOlcek] = useState(1);
  const gorsel = useRef<YakinlasanGorselTutamagi>(null);
  const pul = liste[sira] || ilk;
  const kayit = kayitlar[pul];
  const durum = kayit?.durum || 'tasarlanmadi';
  const resim = useResim(anahtar, kayit?.gorsel);
  const coklu = liste.length > 1;
  const gec = (yon: 1 | -1) => { if (coklu) setSira(i => (i + yon + liste.length) % liste.length); };
  const gecRef = useRef(gec);
  gecRef.current = gec;
  const kapatRef = useRef(onKapat);
  kapatRef.current = onKapat;

  useEffect(() => {
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); kapatRef.current(); }
      else if (e.key === 'ArrowRight') gecRef.current(1);
      else if (e.key === 'ArrowLeft') gecRef.current(-1);
      else if (e.key === '+' || e.key === '=') gorsel.current?.yakinlastir(1.4);
      else if (e.key === '-') gorsel.current?.yakinlastir(1 / 1.4);
      else if (e.key === '0') gorsel.current?.sifirla();
    };
    window.addEventListener('keydown', tus);
    return () => window.removeEventListener('keydown', tus);
  }, []);

  const yuvarlak = 'w-11 h-11 shrink-0 inline-flex items-center justify-center rounded-full bg-[#F3EFE8]/10 text-[#F3EFE8] hover:bg-[#F26B6F] hover:text-[#0E1C4F] disabled:opacity-30 cursor-pointer';
  const ok = (yon: 1 | -1) => (
    <button type="button" onClick={() => gec(yon)} disabled={!coklu} aria-label={yon === 1 ? 'Sonraki pul' : 'Önceki pul'} className={yuvarlak}>
      {yon === 1 ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
    </button>
  );

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#0E1C4F]/95 dark:bg-[#0B132B]/95 backdrop-blur-md text-[#F3EFE8]"
      role="dialog" aria-modal="true" aria-label={`${adlandir(pul)} büyük görünüm`}>
      {/* Üst satır: oyun, pul, durum, sıra; yakınlaştırma ve kapat */}
      <div className="flex items-center gap-2 px-3 sm:px-5 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#F3EFE8]/60">{oyun.ad}</span>
          <span className="text-[14px] font-semibold truncate">{adlandir(pul)}</span>
          <span className={`inline-block px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${durum === 'onayli' ? 'bg-[#F3EFE8] text-[#0E1C4F]' : durum === 'taslak' ? 'bg-[#F26B6F] text-[#0E1C4F]' : 'border border-[#F3EFE8]/40 text-[#F3EFE8]/80'}`}>{durumAdi(durum)}</span>
          {coklu && <span className="text-[11px] tabular-nums text-[#F3EFE8]/60">{sira + 1} / {liste.length}</span>}
        </div>
        <button type="button" onClick={() => gorsel.current?.yakinlastir(1 / 1.4)} disabled={olcek <= 1} aria-label="Uzaklaştır" className={yuvarlak}><ZoomOut className="w-5 h-5" /></button>
        <button type="button" onClick={() => gorsel.current?.yakinlastir(1.4)} disabled={olcek >= 6} aria-label="Yakınlaştır" className={yuvarlak}><ZoomIn className="w-5 h-5" /></button>
        <button type="button" onClick={onKapat} aria-label="Kapat" className={yuvarlak}><X className="w-5 h-5" /></button>
      </div>

      {/* Orta: yanlarda oklar (masada), ortada pul */}
      <div className="flex-1 min-h-0 flex items-center gap-2 px-2 sm:px-4">
        {coklu && <span className="hidden sm:inline-flex">{ok(-1)}</span>}
        {resim ? (
          <YakinlasanGorsel ref={gorsel} adres={resim} alt={adlandir(pul)} onKaydir={gec} onBosTik={onKapat} onOlcek={setOlcek}
            className="flex-1 h-full min-w-0" />
        ) : (
          <div className="flex-1 h-full flex items-center justify-center text-[13px] text-[#F3EFE8]/70" onClick={onKapat}>Resim yükleniyor…</div>
        )}
        {coklu && <span className="hidden sm:inline-flex">{ok(1)}</span>}
      </div>

      {/* Alt satır: telefonda oklar; ipucu */}
      <div className="flex items-center justify-center gap-3 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {coklu && <span className="sm:hidden">{ok(-1)}</span>}
        <span className="text-[11px] text-[#F3EFE8]/55 text-center">
          <span className="hidden sm:inline">Tekerlek ya da çift tıklama: yakınlaştır{coklu ? ' · ← →: serinin öbür pulları' : ''} · Esc: kapat</span>
          <span className="sm:hidden">İki parmak ya da çift dokunuş: yakınlaştır{coklu ? ' · yana kaydır: öbür pul' : ''}</span>
        </span>
        {coklu && <span className="sm:hidden">{ok(1)}</span>}
      </div>
    </div>
  );
};
