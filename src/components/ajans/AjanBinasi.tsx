import React from 'react';
import type { AjanBilgisi, Zamanlayici } from '../../lib/ajanlar';
import { gunYaz, siradakiTurGunu, VARSAYILAN_TUR_SAATI } from '../../lib/ajanlar';
import { binaKur, bugunBiten, odadakiIlkIs, odaYazisi, satirlaraBol, type Kat, type Oda } from '../../lib/ajanBinasi';
import type { AjansIsi, IsDosyasi } from '../../lib/isler';
import { saatYazisi, type Izleme } from '../../lib/kimdeNeVar';
import { sendenOku, siradakiler } from '../../lib/yapilacaklar';
import { DUGME_BOS, IKINCIL, YAZI } from '../anasayfa/stil';
import type { SatirOkumasi } from './yapilacaklar/useSatirlar';

/**
 * Ajanların binası (23 Aralık, Kemal'in onayladığı kesit; çatısız): kalın çizgi döşeme ve dış duvar, ince çizgi oda
 * bölmesi. Çalışanın odası lacivert ve büyük. Geniş yerde kat kat odalar ve sağda yazı sütunu; dar yerde (telefon,
 * tablet) çalışanlar tam, ötekiler ad ad. Yazı sütunu yalnız çok geniş yerde sağda, yoksa binanın altında. Ölçü ekranın değil, bölümün genişliğinden. Kurallar `lib/ajanBinasi.ts`'te.
 */
interface Props {
  dosya: IsDosyasi | null | undefined;
  hata?: string;
  izleme: (Izleme & { biten: AjansIsi[] }) | null;
  tablo: SatirOkumasi;
  /** undefined: okunuyor, null: okunamadı */
  ajanlar: AjanBilgisi[] | null | undefined;
  /** Kayıtlı zamanlayıcı (ekrandaki taslak değil) */
  zaman: Zamanlayici | null;
  onAjan: (kod: string) => void;
  onIsler: () => void;
  onBekleyen: () => void;
}

const DUVAR = 'border-[#0E1C4F] dark:border-[#8E8C88]';
const KAGIT = 'bg-[#FAF8F5] dark:bg-[#262626]';
const GECE = 'bg-[#DEE0E8] dark:bg-[#363A48]';
const USTU = 'cursor-pointer hover:underline underline-offset-4 decoration-1 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#F26B6F]';
const calisir = (o: Oda) => o.durum === 'calisiyor';
const geceMi = (o: Oda) => o.durum === 'gece' || o.durum === 'kosul';

/** Çalışan ajanın odası */
const BuyukOda: React.FC<{ o: Oda; kucuk?: boolean; onAjan: (k: string) => void }> = ({ o, kucuk, onAjan }) => (
  <button type="button" onClick={() => onAjan(o.kod)} className={`min-w-0 h-full w-full flex flex-col text-left px-4 py-3 @min-[52rem]:px-5 @min-[52rem]:py-3.5 bg-[#0E1C4F] dark:bg-[#2C3C72] text-white outline-1 -outline-offset-1 outline-[#7F88AA] ${USTU}`}>
    <span className="text-[15px] leading-5 font-semibold">{o.ad}</span>
    <span className={`mt-1 @min-[52rem]:mt-2 text-balance break-words text-[18px] leading-6 ${kucuk ? '' : '@min-[52rem]:text-[22px] @min-[52rem]:leading-[1.875rem]'}`}>{o.is}</span>
    <span className="mt-auto pt-2 flex items-baseline gap-2 text-[13px] leading-[1.125rem] text-[#D3D7E4]">
      <span className="w-2 h-2 shrink-0 bg-[#F26B6F]" aria-hidden />
      <span>Çalışıyor, başlangıç {saatYazisi(o.basladi!)}{o.baskaIs > 0 && `, ${o.baskaIs} iş daha sürüyor`}</span>
    </span>
  </button>
);

/** Öbür ajanların odası */
const KucukOda: React.FC<{ o: Oda; turSaati: string; onAjan: (k: string) => void }> = ({ o, turSaati, onAjan }) => (
  <button type="button" onClick={() => onAjan(o.kod)} className={`min-w-0 h-full w-full flex flex-col text-left px-3.5 py-3 text-[13px] leading-[1.125rem] break-words ${geceMi(o) ? GECE : KAGIT} ${YAZI} ${USTU}`}>
    <span className="text-[14px] leading-[1.1875rem] font-semibold text-balance">{o.ad}</span>
    {o.durum === 'yanitsiz' ? (<>
      <span className="mt-0.5 font-semibold">Yanıt yok, başlangıç {saatYazisi(o.basladi!)}</span>
      <span className={IKINCIL}>{o.is}</span>
    </>) : (<>
      <span className={`mt-0.5 ${geceMi(o) ? '' : IKINCIL}`}>{odaYazisi(o, turSaati)}</span>
      {odadakiIlkIs(o) && <span>{odadakiIlkIs(o)}</span>}
    </>)}
  </button>
);

/** Yan yana odalar, aralarında ince bölme */
const Sira: React.FC<{ l: React.ReactNode[]; ustCizgi?: boolean; className?: string }> = ({ l, ustCizgi, className = '' }) => (
  <div className={`grid min-w-0 ${ustCizgi ? `border-t ${DUVAR}` : ''} ${className}`} style={{ gridTemplateColumns: `repeat(${l.length}, minmax(0, 1fr))` }}>
    {l.map((o, i) => <div key={i} className={`min-w-0 ${i ? `border-l ${DUVAR}` : ''}`}>{o}</div>)}
  </div>
);

/** Geniş yerde bir katın odaları */
const GenisKat: React.FC<{ k: Kat; turSaati: string; onAjan: (k: string) => void }> = ({ k, turSaati, onAjan }) => {
  const c: Oda[] = k.odalar.filter(calisir), b = k.odalar.filter(o => !calisir(o));
  const kucuk = (o: Oda): React.ReactNode => <KucukOda key={o.kod} o={o} turSaati={turSaati} onAjan={onAjan} />;
  // Üç ve daha çok çalışan: onlar üstte yan yana, ötekiler altlarında
  const altAlta = c.length > 2 || (c.length === 2 && b.length > 3) || (c.length === 1 && b.length > 6);
  if (!c.length || altAlta) {
    const ust = satirlaraBol(c, 3), alt = satirlaraBol(b, 5);
    return (<>
      {ust.map((s, i) => <Sira key={`c${i}`} ustCizgi={i > 0} className="min-h-36" l={s.map(o => <BuyukOda key={o.kod} o={o} kucuk onAjan={onAjan} />)} />)}
      {alt.map((s, i) => <Sira key={`b${i}`} ustCizgi={i + ust.length > 0} className={ust.length ? 'min-h-20' : 'min-h-[6.5rem]'} l={s.map(kucuk)} />)}
    </>);
  }
  const yan = satirlaraBol(b, c.length === 1 && b.length > 2 ? 2 : 1);
  return (
    <div className="grid min-h-[10.5rem]" style={{ gridTemplateColumns: !b.length ? `repeat(${c.length}, minmax(0, 1fr))` : c.length === 1 ? 'minmax(0, 1fr) minmax(0, 1fr)' : '36fr 36fr 28fr' }}>
      {c.map(o => <BuyukOda key={o.kod} o={o} kucuk={c.length > 1} onAjan={onAjan} />)}
      {b.length > 0 && <div className="min-w-0 grid auto-rows-fr">{yan.map((s, i) => <Sira key={i} ustCizgi={i > 0} l={s.map(kucuk)} />)}</div>}
    </div>
  );
};

/** Dar yerde bir kat: çalışanlar tam, ötekiler hâllerine göre ad ad */
const DarKat: React.FC<{ k: Kat; onAjan: (k: string) => void }> = ({ k, onAjan }) => {
  const satir = (ad: string, l: Oda[], zemin = '') => l.length > 0 && (
    <div className={`grid grid-cols-[5.25rem_minmax(0,1fr)] px-4 py-1 text-[13px] ${zemin} ${YAZI}`}>
      <span className={`py-1.5 leading-5 ${zemin ? '' : IKINCIL}`}>{ad}</span>
      <span className="flex flex-wrap gap-x-1.5">{l.map((o, i) => (
        <button key={o.kod} type="button" onClick={() => onAjan(o.kod)} className={`min-h-8 py-1.5 leading-5 text-left ${USTU}`}>
          {o.ad}{o.durum === 'yanitsiz' ? `, başlangıç ${saatYazisi(o.basladi!)}` : ''}{i < l.length - 1 ? ',' : ''}
        </button>
      ))}</span>
    </div>
  );
  const c = k.odalar.filter(calisir);
  return (<>
    <h3 className={`px-4 pt-2 pb-0.5 text-[13px] leading-[1.125rem] font-semibold ${YAZI}`}>{k.ad}</h3>
    {c.length > 0 && <div className={`mt-1 grid ${c.length > 1 ? '@min-[36rem]:grid-cols-2 @min-[36rem]:[&>:last-child:nth-child(odd)]:col-span-2' : ''}`}>{c.map(o => <BuyukOda key={o.kod} o={o} kucuk onAjan={onAjan} />)}</div>}
    {satir('Yanıt yok', k.odalar.filter(o => o.durum === 'yanitsiz'))}
    {satir('Bu gece', k.odalar.filter(geceMi), GECE)}
    {satir('Üstlendi', k.odalar.filter(o => o.durum === 'ustlendi'))}
    {satir('Boşta', k.odalar.filter(o => o.durum === 'bosta'))}
    {satir('Okunamadı', k.odalar.filter(o => o.durum === 'okunamadi'))}
  </>);
};

/** Yazı sütununun bölümü; sayı okunamadıysa sıfır değil "okunamadı" */
const Bolum: React.FC<{ ad: string; n: number | null; vurgu?: boolean; bekle?: boolean; children?: React.ReactNode }> = ({ ad, n, vurgu, bekle, children }) => (
  <section className={`min-w-0 border-t ${DUVAR} pt-3 pb-4`}>
    <h3 className={`flex items-baseline justify-between gap-3 text-[15px] leading-[1.375rem] font-semibold ${YAZI}`}>
      {ad}
      <span className={`shrink-0 tabular-nums ${n === null ? `text-[13px] font-normal ${IKINCIL}` : 'text-[22px] leading-7'} ${vurgu ? 'border-b-[3px] border-[#F26B6F]' : ''}`}>{n ?? (bekle ? 'okunuyor' : 'okunamadı')}</span>
    </h3>
    {children}
  </section>
);
/** `darda`: dar yerde görünen satır sayısı */
const Satirlar: React.FC<{ l: Array<{ k: string; metin: string; alt?: string; ac?: () => void }>; darda: number }> = ({ l, darda }) => (
  <ul>{l.map((s, i) => {
    const ic = <><span className={`block text-[14px] leading-[1.1875rem] ${YAZI}`}>{s.metin}</span>{s.alt && <span className={`block text-[13px] leading-[1.125rem] ${IKINCIL}`}>{s.alt}</span>}</>;
    return <li key={s.k} className={`pt-1.5 break-words ${i >= darda ? 'hidden @min-[52rem]:block' : ''}`}>{s.ac ? <button type="button" onClick={s.ac} className={`w-full text-left ${YAZI} ${USTU}`}>{ic}</button> : ic}</li>;
  })}</ul>
);

export const AjanBinasi: React.FC<Props> = ({ dosya, hata, izleme, tablo, ajanlar, zaman, onAjan, onIsler, onBekleyen }) => {
  const okunuyor = ajanlar === undefined || (dosya === undefined && !hata);
  if (okunuyor) return <p className={`py-6 text-[14px] ${IKINCIL}`}>Ajanlar okunuyor…</p>;

  const katlar = binaKur(ajanlar, izleme, zaman);
  const odalar = katlar.flatMap(k => k.odalar);
  const kartli = new Set(['Kems', 'Kol', 'antigravity', ...(ajanlar || []).map(a => a.ad)]);
  // Kartı olmayanın (ajan dosyası yok ya da okunamadı) işleri "Kimde ne var"da
  const ac = (kod: string) => (ajanlar && kartli.has(kod) ? onAjan(kod) : onIsler());

  const turSaati = zaman?.turSaati || VARSAYILAN_TUR_SAATI;
  const tur = !zaman ? 'gece turu okunamadı' : zaman.turAcik === false ? 'gece turu durduruldu'
    : (zaman.atla || []).includes(gunYaz(siradakiTurGunu(turSaati))) ? 'bu geceki tur atlanıyor' : `gece turu ${turSaati}`;
  const guncel = dosya?.guncellendi && Date.parse(dosya.guncellendi) ? `Son güncelleme ${saatYazisi(dosya.guncellendi)}${hata ? ' (yenilenemedi)' : ''}, ` : '';
  const alt = guncel ? `${guncel}${tur}` : tur.charAt(0).toLocaleUpperCase('tr') + tur.slice(1);
  const baslik = !izleme ? (dosya === null ? 'Ajans henüz iş listesi yazmadı' : 'Ajanların işleri okunamadı') : izleme.calisan ? `Şu an ${izleme.calisan} ajan çalışıyor` : 'Şu an çalışan ajan yok';

  const { satirlar: senden, eski: sendenEski } = sendenOku(tablo);
  const tabloBekle = !tablo.satirlar && 'neden' in tablo && tablo.neden.includes('okunuyor');
  const biten = izleme ? bugunBiten(izleme.biten, izleme) : null;
  // Yapılacaklar'daki Sırada, iş listesinde bir ajanın üstlendiği satırlar hariç: onlar o ajanın işinde yazar, iki kez görünmez
  const sirada = tablo.satirlar ? siradakiler(tablo.satirlar).filter(s => !izleme?.isliSatirlar.has(s.code)) : null;
  const ustlenilen = izleme ? odalar.reduce((t, o) => t + o.ustlendi, 0) : null;
  const ustlenenler = odalar.filter(o => o.ilkIs).sort((a, b) => a.oncelik - b.oncelik).slice(0, 5);
  /** Kems'in henüz iş listesine almadığı istek ve notlar; tabloda satırı yok */
  const alinmayan = izleme?.sahipsiz.filter(i => !i.satir).length ?? 0;
  const serit = (ad: string, n: number | null, bekle?: boolean) => (
    <div className="px-2.5 py-2 min-w-0">
      <b className={`block tabular-nums font-semibold ${n === null ? 'text-[13px] leading-7' : 'text-[20px] leading-7'} ${YAZI}`}>{n ?? (bekle ? 'okunuyor' : 'okunamadı')}</b>
      <span className={`block text-[12px] leading-4 ${IKINCIL}`}>{ad}</span>
    </div>
  );

  return (
    <section aria-label="Ajanların binası" className="@container tabular-nums">
      <div className="@min-[52rem]:ml-[6.5rem] mb-3 @min-[52rem]:flex items-baseline gap-5 flex-wrap">
        <h2 className={`text-[23px] leading-[1.875rem] @min-[52rem]:text-[30px] @min-[52rem]:leading-10 font-semibold tracking-tight ${YAZI}`}>{baslik}</h2>
        <p className={`text-[13px] leading-5 @min-[52rem]:text-[14px] ${IKINCIL}`}>{alt}</p>
      </div>

      <div className={`@min-[68rem]:grid grid-cols-[minmax(0,1fr)_16.5rem] ${DUVAR} @min-[68rem]:border-b-[6px]`}>
        {/* Geniş: solda kat adı, sağında odalar */}
        <div className={`hidden @min-[52rem]:flex flex-col border-b-[6px] @min-[68rem]:border-b-0 ${DUVAR}`}>
          {katlar.map(k => (
            <div key={k.kod} className="grow grid grid-cols-[6.5rem_minmax(0,1fr)]">
              <h3 className={`border-t ${DUVAR} pt-3 pr-2 text-[14px] leading-5 font-semibold ${YAZI}`}>{k.ad}<span className={`block text-[13px] font-normal ${IKINCIL}`}>{k.odalar.length} ajan</span></h3>
              <div className={`min-w-0 flex flex-col *:grow border-x-[6px] border-t-[6px] ${DUVAR} ${KAGIT}`}><GenisKat k={k} turSaati={turSaati} onAjan={ac} /></div>
            </div>
          ))}
        </div>
        {/* Dar */}
        <div className={`@min-[52rem]:hidden border-[6px] ${DUVAR} ${KAGIT}`}>
          <div className={`grid grid-cols-3 divide-x ${DUVAR} divide-[#0E1C4F] dark:divide-[#8E8C88]`}>
            <button type="button" onClick={onBekleyen} className={`text-left ${USTU}`}>{serit(`Senden bekleyen${sendenEski ? ' (son bilinen)' : ''}`, senden && senden.length, tabloBekle)}</button>
            {serit('Bugün biten', biten && biten.length)}
            {serit('Sırada', sirada && sirada.length, tabloBekle)}
          </div>
          {katlar.map(k => <div key={k.kod} className={`border-t-[6px] ${DUVAR}`}><DarKat k={k} onAjan={ac} /></div>)}
        </div>

        <aside className="mt-5 grid items-start gap-x-6 @min-[36rem]:grid-cols-2 @min-[68rem]:mt-0 @min-[68rem]:pl-5 @min-[68rem]:flex @min-[68rem]:items-stretch flex-col">
          <div className={`@min-[52rem]:block ${senden?.length ? '' : 'hidden'}`}>
            <Bolum ad={`Senden bekleyen${sendenEski ? ' (son bilinen)' : ''}`} n={senden && senden.length} vurgu={!!senden?.length} bekle={tabloBekle}>
              {senden?.length === 0 && <p className={`text-[13px] ${IKINCIL}`}>Şu an sana düşen açık iş yok</p>}
              {!!senden?.length && <Satirlar darda={4} l={senden.slice(0, 4).map(s => ({ k: s.code, metin: s.title, ac: onBekleyen }))} />}
            </Bolum>
          </div>
          <Bolum ad="Bugün biten" n={biten && biten.length}>
            {biten && <Satirlar darda={4} l={biten.slice(0, 6).map(b => ({ k: b.id, metin: b.metin, alt: [b.kim, b.saat].filter(Boolean).join(', ') }))} />}
          </Bolum>
          <Bolum ad="Sırada" n={sirada && sirada.length} bekle={tabloBekle}>
            <p className={`text-[13px] leading-[1.125rem] ${IKINCIL}`}>{sirada && !sirada.length ? 'Üstlenen bekleyen iş yok' : 'Henüz üstlenen yok'}</p>
            {!!sirada?.length && <Satirlar darda={3} l={sirada.slice(0, 4).map(s => ({ k: s.code, metin: s.title, ac: onIsler }))} />}
            {alinmayan > 0 && <p className={`pt-2 text-[13px] leading-[1.125rem] ${IKINCIL}`}>Kems'in henüz almadığı {alinmayan} istek ayrıca bekliyor.</p>}
          </Bolum>
          <Bolum ad="Ajanların üstlendiği" n={ustlenilen}>
            <Satirlar darda={4} l={ustlenenler.map(o => ({ k: o.kod, metin: o.ilkIs!, alt: `${o.ad}${o.ustlendi > 1 ? `, ${o.ustlendi - 1} iş daha` : ''}`, ac: () => ac(o.kod) }))} />
            {izleme && !tablo.satirlar && !tabloBekle && <p className={`pt-2 text-[13px] leading-[1.125rem] ${IKINCIL}`}>Yapılacaklar okunamadı; sayı yalnız ajansın iş listesinden.</p>}
            <button type="button" onClick={onIsler} className={`${DUGME_BOS} mt-3 !text-[12px]`}>Bütün işler</button>
          </Bolum>
        </aside>
      </div>
    </section>
  );
};

export default AjanBinasi;
