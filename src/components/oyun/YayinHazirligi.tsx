import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, Hand, KeyRound, RefreshCw } from 'lucide-react';
import { BolumBasligi } from '../kabuk/Parcalar';
import { DUGME_BOS, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { DepodaYok } from '../DepoGorsel';
import { depoSayfasi } from '../../lib/depoBelgesi';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { Ayrintilar, CIZGI, KIREMIT, Katla, type Ayrinti } from './OyunParcalari';
import { istekEkle } from '../../lib/kemalIstekleri';
import { cikisSayimi, CIKIS_YOLU, type CikisDurumu } from '../../lib/cikisHazirlik';
import {
  YAYIN_GRUPLARI, YAYIN_TOPLAM, anahtarSayfasi, kanitBaglantisi, kemalinSirasi, yaptimMetni, yayiniOkuOnbellekli, yayinOkunamadi, yayinSayimi,
  type YayinDurumu, type YayinHazirligi, type YayinMaddesi, type YayinSirasi
} from '../../lib/yayinHazirligi';

/**
 * Yayın sekmesi (15 Aralık, Kemal; eski "Çıkışa hazırlık" bununla birleşti):
 * bütün oyunların ortak 30 maddesi (`lib/yayinHazirligi.ts`), durumu oyunun
 * deposundaki `docs/cikis-hazirlik.json`'dan. Her satırda durum, kim, kanıt.
 * 22 Aralık (Kemal, Oyunlar planı 3. adım): üstte sayı ve yalnız Kemal'in bitmemiş payı; 30 maddenin tamamı,
 * mağaza rehberi ve oyun belgeleri altta kapalı.
 * "Yaptım" ajansa istek düşer (`kkm/istekler.json`); kayda ve depoya bir şey
 * yazılmaz, madde ajans dosyayı güncelleyince değişir.
 */

const DURUM: Record<YayinDurumu, { yazi: string; renk: string; zemin: string }> = {
  yapildi: { yazi: 'yapıldı', renk: '#336659', zemin: 'bg-[#336659]/15 text-[#336659] dark:text-[#7FBFAE]' },
  taslak: { yazi: 'taslak', renk: '#C98A1B', zemin: 'bg-[#E0A63A]/20 text-[#8F6210] dark:text-[#E8BE6A]' },
  yapilmadi: { yazi: 'yapılmadı', renk: '#A39C92', zemin: 'bg-[#A39C92]/20 text-[#6B655C] dark:text-[#C9C2B8]' },
  gerekmiyor: { yazi: 'gerekmiyor', renk: '#CFC5B4', zemin: 'border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#6A5E4C] dark:text-[#B8B6B2]' },
  bilinmiyor: { yazi: 'bilinmiyor', renk: '#CFC5B4', zemin: 'border border-dashed border-[#CFC5B4] dark:border-[#3A3A3A] text-[#6A5E4C] dark:text-[#B8B6B2]' }
};
/** Bütün liste'de bitmemiş maddenin yanında yazan sıra */
const SIRA: Record<YayinSirasi, string> = { Kemal: 'sıra sende', Kol: 'sıra Kol\'da', Ajans: 'sıra ajansta', sonra: 'sırası gelmedi' };
const ESKI_DURUM: Record<CikisDurumu, YayinDurumu> = { var: 'yapildi', yarim: 'taslak', yok: 'yapilmadi' };

const DurumRozeti: React.FC<{ durum: YayinDurumu; yazi?: string }> = ({ durum, yazi }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${DURUM[durum].zemin}`}>{yazi ?? DURUM[durum].yazi}</span>
);

/** Yapıldı ve taslak dolu, gerisi boş çubuk */
const YayinCubugu: React.FC<{ yapildi: number; taslak: number; toplam: number }> = ({ yapildi, taslak, toplam }) => (
  <span className="flex h-2 rounded-full overflow-hidden bg-[#E4DCCD] dark:bg-[#3A3A3A]" role="img" aria-label={`${yapildi} yapıldı, ${taslak} taslak, toplam ${toplam}`}>
    <span className="block h-full" style={{ width: `${(yapildi / Math.max(1, toplam)) * 100}%`, background: DURUM.yapildi.renk }} />
    <span className="block h-full" style={{ width: `${(taslak / Math.max(1, toplam)) * 100}%`, background: DURUM.taslak.renk }} />
  </span>
);

/** Aynı oturumda gönderilen "Yaptım"lar (sekme değişse de düğme "gönderildi" kalır) */
const gonderilenler = new Set<string>();

const UZUN_NOT = 90;
/** "Yaptım" yalnız Kemal'in (ya da Kol'un) payı olan maddede: ajansın işini Kemal yapmaz */
const kemalinIsi = (kim: string) => /Kemal|Kol/.test(kim);
/** Kemal'in payı: yalnız sırası şu an Kemal'de olan maddeler (24 Aralık) */
const kemalinPayi = (maddeler: YayinMaddesi[]) => maddeler.filter(kemalinSirasi);
/** İmzalı paket ve kapalı test anahtarı bekler: girilene kadar listenin başında durur */
const anahtarOnde = (l: YayinMaddesi[], depo: string) => [...l].sort((a, b) => Number(!!anahtarSayfasi(depo, b)) - Number(!!anahtarSayfasi(depo, a)));

/** "Yaptım" düğmesi ve hatası; aynı madde iki yerde görünür (Senin payın, Bütün liste), ikisi birlikte değişsin */
function useYaptim(m: YayinMaddesi, depo: string, oyun: string, onGitti: () => void) {
  const anahtar = `${depo}:${m.id}`;
  const gitti = gonderilenler.has(anahtar);
  const [gidiyor, setGidiyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const ghAnahtari = anahtariOku();

  const yaptim = async () => {
    if (!ghAnahtari || gitti || gidiyor) return;
    setGidiyor(true);
    setHata(null);
    try {
      await istekEkle(ghAnahtari, { tur: 'istek', metin: yaptimMetni(oyun, depo, m), ekran: 'Oyunlar', ajan: 'oyun-gelistiricisi' });
      gonderilenler.add(anahtar);
      onGitti();
    } catch (e) {
      setHata(`Gönderilemedi: ${e instanceof Error ? e.message : String(e)}`);
    } finally { setGidiyor(false); }
  };
  const dugme = gitti
    ? <span className={`shrink-0 inline-flex items-center gap-1 text-[12px] font-semibold ${IKINCIL}`} title="Ajansa not düştü; madde ajans dosyayı güncelleyince değişir"><Check className="w-3 h-3" /> not düştü</span>
    : <button type="button" onClick={() => void yaptim()} disabled={!ghAnahtari || gidiyor}
        title={ghAnahtari ? 'Ajansa "bunu yaptım" notu düşer; kayda bir şey yazılmaz' : 'Bu tarayıcıda GitHub anahtarı yok (Ajanlar ve otomasyonlar → Ajans bağlantısı)'}
        className="shrink-0 min-h-10 lg:min-h-8 inline-flex items-center gap-1 px-3 rounded-lg text-[12px] font-semibold border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] hover:border-[#F26B6F] disabled:opacity-40 cursor-pointer">
        <Hand className="w-3 h-3" /> {gidiyor ? '…' : 'Yaptım'}
      </button>;
  return { dugme, hata };
}

/** Yükleme anahtarı maddesinde, yalnız izinli listedeki oyunlarda: Kemal'in anahtarı kendi tarayıcısında oluşturduğu ayrı sayfa */
const AnahtarBaglantisi: React.FC<{ m: YayinMaddesi; depo: string }> = ({ m, depo }) => {
  const adres = anahtarSayfasi(depo, m);
  if (!adres) return null;
  return (
    <a href={adres} target="_blank" rel="noopener noreferrer"
      className="shrink-0 min-h-10 lg:min-h-8 inline-flex items-center gap-1 px-3 rounded-lg text-[12px] font-semibold bg-[#0E1C4F] text-[#F3EFE8] dark:bg-[#2C3C72] hover:opacity-90">
      <KeyRound className="w-3 h-3" /> Anahtarı oluştur
    </a>
  );
};

/** Senin payın: ad ve düğme; ada basınca kim, not ve kanıt */
const PaySatiri: React.FC<{ m: YayinMaddesi; depo: string; oyun: string; onGitti: () => void }> = ({ m, depo, oyun, onGitti }) => {
  const [acik, setAcik] = useState(false);
  const { dugme, hata } = useYaptim(m, depo, oyun, onGitti);
  const baglanti = kanitBaglantisi(depo, m.kanit);
  return (
    <li className={`px-4 py-1.5 border-b last:border-b-0 ${CIZGI}`}>
      <div className="flex items-center gap-2 min-h-10">
        <button type="button" onClick={() => setAcik(a => !a)} aria-expanded={acik} title="Ayrıntı"
          className={`flex-1 min-w-0 min-h-10 text-left text-[14px] font-semibold leading-snug ${YAZI} hover:text-[#F26B6F] cursor-pointer`}>
          {m.ad}{m.durum === 'taslak' && <span className={`font-normal text-[12px] ${IKINCIL}`}> · {m.suruyor ? 'sürüyor' : 'taslak hazır'}</span>}
        </button>
        <span className="shrink-0 flex flex-wrap justify-end gap-1.5 max-w-[60%]"><AnahtarBaglantisi m={m} depo={depo} />{dugme}</span>
      </div>
      {acik && (
        <div className={`pb-1.5 text-[12px] leading-snug break-words [overflow-wrap:anywhere] ${IKINCIL}`}>
          {m.no}. madde · {m.kim}{m.not && ` · ${m.not}`}
          {baglanti && <> · <a href={baglanti} target="_blank" rel="noopener noreferrer" className={`font-semibold underline decoration-dotted ${YAZI}`}>kanıt</a></>}
        </div>
      )}
      {hata && <div className="pb-1 text-[12px] text-[#B23A40] dark:text-[#F26B6F]">{hata}</div>}
    </li>
  );
};

const MaddeSatiri: React.FC<{ m: YayinMaddesi; depo: string; oyun: string; onGitti: () => void }> = ({ m, depo, oyun, onGitti }) => {
  const [acik, setAcik] = useState(false);
  const { dugme, hata } = useYaptim(m, depo, oyun, onGitti);
  const uzun = m.not.length > UZUN_NOT;
  const baglanti = kanitBaglantisi(depo, m.kanit);

  return (
    <li className="py-2 border-t first:border-t-0 border-[#E4DCCD] dark:border-[#3A3A3A]">
      <div className="flex items-start gap-2">
        <span className={`w-5 shrink-0 pt-0.5 text-right text-[12px] tabular-nums ${IKINCIL}`}>{m.no}</span>
        <div className="flex-1 min-w-0">
          <div className={`text-[14px] font-semibold leading-snug ${YAZI}`}>{m.ad}</div>
          <div className={`mt-0.5 text-[12px] leading-snug flex flex-wrap gap-x-2 ${IKINCIL}`}>
            <span>{m.kim}</span>
            {m.sira && m.durum !== 'yapildi' && m.durum !== 'gerekmiyor' && <span className={m.sira === 'Kemal' ? `font-semibold ${KIREMIT}` : 'font-semibold'}>{SIRA[m.sira]}</span>}
            {baglanti
              ? <a href={baglanti} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-[#0E1C4F] dark:text-[#ECECEA] underline decoration-dotted hover:text-[#F26B6F] break-all">kanıt <ExternalLink className="w-3 h-3" /></a>
              : m.kanit ? <span className="break-all">kanıt: {m.kanit}</span>
              : m.kanitIpucu ? <span className="opacity-80">kanıt: {m.kanitIpucu}</span> : null}
            {m.tarih && <span className="tabular-nums">{m.tarih}</span>}
            {m.eskidenCevrildi && <span className="italic">eski listeden</span>}
          </div>
          {m.not && (uzun ? (
            <button type="button" onClick={() => setAcik(a => !a)} aria-expanded={acik}
              className={`mt-0.5 text-left text-[12px] leading-snug break-words [overflow-wrap:anywhere] ${IKINCIL} cursor-pointer hover:text-[#F26B6F]`}>
              {acik ? m.not : `${m.not.slice(0, UZUN_NOT).trimEnd()}…`} <span className="font-semibold">{acik ? 'kısalt' : 'devamı'}</span>
            </button>
          ) : <div className={`mt-0.5 text-[12px] leading-snug break-words [overflow-wrap:anywhere] ${IKINCIL}`}>{m.not}</div>)}
          {hata && <div className="mt-0.5 text-[12px] text-[#B23A40] dark:text-[#F26B6F]">{hata}</div>}
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <DurumRozeti durum={m.durum} yazi={m.suruyor ? 'sürüyor' : undefined} />
          <AnahtarBaglantisi m={m} depo={depo} />
          {m.durum !== 'yapildi' && m.durum !== 'gerekmiyor' && kemalinIsi(m.kim) && dugme}
        </div>
      </div>
    </li>
  );
};

/** Kapalıyken görünen pay sayısı */
const ILK_PAY = 4;
const SeninPayin: React.FC<{ l: YayinMaddesi[]; depo: string; oyun: string; onGitti: () => void }> = ({ l, depo, oyun, onGitti }) => {
  const [hepsi, setHepsi] = useState(false);
  const gorunen = hepsi || l.length <= ILK_PAY + 1 ? l : l.slice(0, ILK_PAY);
  return (
    <section className={`${KART} pt-3 overflow-hidden`}>
      <h2 className={`px-4 pb-1 text-[15px] font-bold ${YAZI}`}>Senin payın · <span className={`tabular-nums ${l.length ? KIREMIT : IKINCIL}`}>{l.length}</span></h2>
      {l.length === 0 && <p className={`px-4 pb-4 text-[13px] ${IKINCIL}`}>Yayın listesinde şu an senden beklenen bir şey yok.</p>}
      <ul>{gorunen.map(m => <PaySatiri key={m.id} m={m} depo={depo} oyun={oyun} onGitti={onGitti} />)}</ul>
      {l.length > ILK_PAY + 1 && (
        <button type="button" onClick={() => setHepsi(h => !h)} aria-expanded={hepsi}
          className={`w-full min-h-11 px-4 text-left text-[13px] font-semibold border-t ${CIZGI} ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}>{hepsi ? 'Daha az' : `${l.length - ILK_PAY} madde daha`}</button>
      )}
    </section>
  );
};

/** 30 maddenin tamamı, grup grup; altında eski liste ve oyunun topladığı veri */
const ButunListe: React.FC<{ veri: YayinHazirligi; depo: string; oyun: string; onGitti: () => void; onYenile: () => void }> = ({ veri, depo, oyun, onGitti, onYenile }) => (
  <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-2">
      <span className={`flex-1 min-w-0 text-[12px] leading-snug ${IKINCIL}`}>{veri.denetim ? `Denetim: ${veri.denetim}. ` : ''}Taslak "yapıldı" sayılmaz. "Yaptım" ajansa not düşer; madde ajans dosyayı güncelleyince değişir.</span>
      <button type="button" onClick={onYenile} className={DUGME_BOS}><RefreshCw className="w-3.5 h-3.5" /> Yenile</button>
      <a href={depoSayfasi(depo, CIKIS_YOLU)} target="_blank" rel="noreferrer" className={DUGME_BOS}><ExternalLink className="w-3.5 h-3.5" /> Depoda aç</a>
    </div>
    {veri.bicim === 'eski' && (
      <p className={`text-[12px] leading-snug ${IKINCIL}`}>Dosya eski biçimde: eşleşen maddeler eski listeden çevrildi, gerisi "bilinmiyor". Ajans dosyayı {YAYIN_TOPLAM} maddeye göre güncelleyince dolar.</p>
    )}
    <div className="grid gap-3 grid-cols-1 lg:grid-cols-2 items-start">
      {YAYIN_GRUPLARI.map(g => {
        const maddeler = veri.maddeler.filter(m => m.grup === g.id);
        const gs = yayinSayimi(maddeler);
        return (
          <section key={g.id} className={`${KART} px-3 sm:px-4 pt-3 pb-1`}>
            <BolumBasligi baslik={g.ad} sayi={`${gs.yapildi}/${gs.toplam}`} renk={gs.yapildi === gs.toplam ? 'bitti' : gs.yapildi + gs.taslak ? 'dikkat' : 'bekliyor'} />
            <ul className="mt-1">{maddeler.map(m => <MaddeSatiri key={m.id} m={m} depo={depo} oyun={oyun} onGitti={onGitti} />)}</ul>
          </section>
        );
      })}
    </div>

    {veri.eski && veri.eski.gruplar.length > 0 && (() => {
      const es = cikisSayimi(veri.eski.gruplar);
      return (
        <Katla baslik="Ayrıntı: oyun içi ve eski liste" sag={`${es.var}/${es.toplam}`}>
          <div className="grid gap-x-6 grid-cols-1 lg:grid-cols-2">
            {veri.eski.gruplar.map(g => (
              <div key={g.id} className="py-1.5">
                <p className={`text-[12px] font-bold ${YAZI}`}>{g.ad}</p>
                <ul>{g.maddeler.map(m => (
                  <li key={m.id} className="flex items-center gap-2 py-0.5">
                    <span className={`flex-1 min-w-0 text-[12px] ${IKINCIL}`}>{m.ad}</span>
                    <DurumRozeti durum={ESKI_DURUM[m.durum]} />
                  </li>
                ))}</ul>
              </div>
            ))}
          </div>
        </Katla>
      );
    })()}

    <Katla baslik="Oyunun topladığı veri" sag={veri.veriler.length}>
      {veri.veriler.length
        ? <ul className="space-y-1.5 list-disc pl-5">{veri.veriler.map((v, i) => <li key={i} className={`text-[12px] leading-snug break-words [overflow-wrap:anywhere] ${IKINCIL}`}>{v}</li>)}</ul>
        : <p className={`text-[12px] ${IKINCIL}`}>Liste boş.</p>}
    </Katla>
  </div>
);

/** `ekler`: mağaza rehberi ve oyun belgeleri; "Bütün liste"nin yanında kapalı durur */
export const YayinHazirligiSekmesi: React.FC<{ depo: string; oyun: string; ekler: Ayrinti[] }> = ({ depo, oyun, ekler }) => {
  const [veri, setVeri] = useState<YayinHazirligi | null | undefined>(undefined);
  const [tur, setTur] = useState(0);
  const [, setGiden] = useState(0);
  const onGitti = () => setGiden(n => n + 1);

  useEffect(() => {
    let iptal = false;
    void yayiniOkuOnbellekli(depo, tur > 0).then(d => { if (!iptal) setVeri(d); });
    return () => { iptal = true; };
  }, [depo, tur]);

  const s = veri ? yayinSayimi(veri.maddeler) : null;
  return (
    <div className="space-y-3">
      {veri === undefined && <p className={`text-[14px] ${IKINCIL}`}>Okunuyor…</p>}
      {veri === null && <p className={`${KART} px-4 py-3 text-[14px] ${IKINCIL}`}><DepodaYok depo={depo}>{yayinOkunamadi(depo) ? 'Yayın listesi okunamadı; biraz sonra yeniden aç.' : `Bu oyunda yayın hazırlığı dosyası henüz yok (${CIKIS_YOLU}). Oyun ajanının PR'ı birleşince burada ${YAYIN_TOPLAM} madde görünür.`}</DepodaYok></p>}
      {veri && s && <>
        <section className={`${KART} p-4 space-y-2.5`}>
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className={`text-[22px] font-bold tabular-nums ${YAZI}`}>{s.yapildi}<span className={`text-[14px] font-semibold ${IKINCIL}`}>/{s.toplam} yapıldı</span></span>
            <span className={`text-[13px] ${IKINCIL}`}>{(['taslak', 'yapilmadi', 'gerekmiyor', 'bilinmiyor'] as const).filter(d => s[d] > 0).map(d => `${s[d]} ${DURUM[d].yazi}`).join(' · ')}</span>
          </div>
          <YayinCubugu yapildi={s.yapildi} taslak={s.taslak} toplam={s.toplam} />
        </section>
        <SeninPayin l={anahtarOnde(kemalinPayi(veri.maddeler), depo)} depo={depo} oyun={oyun} onGitti={onGitti} />
      </>}
      <Ayrintilar liste={[
        ...(veri && s ? [{ id: 'liste', ad: 'Bütün liste', sag: `${s.yapildi}/${s.toplam}`, icerik: <ButunListe veri={veri} depo={depo} oyun={oyun} onGitti={onGitti} onYenile={() => setTur(t => t + 1)} /> }] : []),
        ...ekler
      ]} />
    </div>
  );
};

export default YayinHazirligiSekmesi;

/**
 * Oyunlar listesindeki kartın yayın satırı (15 Aralık, Kemal: Oyunlar ana sayfası sadeleşir):
 * "Yayın x/toplam" ve aynı renklerle ilerleme çubuğu. Dosya yoksa "Yayın listesi yok" yazar.
 */
export const YayinIlerlemesi: React.FC<{ depo: string }> = ({ depo }) => {
  const [veri, setVeri] = useState<YayinHazirligi | null | undefined>(undefined);
  useEffect(() => {
    let iptal = false;
    setVeri(undefined);
    void yayiniOkuOnbellekli(depo).then(d => { if (!iptal) setVeri(d); });
    return () => { iptal = true; };
  }, [depo]);
  if (veri === undefined) return <span className="block h-2 rounded-full bg-[#E4DCCD] dark:bg-[#3A3A3A] animate-pulse" />;
  if (veri === null) return <span className={`block text-[12px] ${IKINCIL}`}>{yayinOkunamadi(depo) ? 'Yayın listesi okunamadı' : 'Yayın listesi yok'}</span>;
  const s = yayinSayimi(veri.maddeler);
  return (
    <span className="flex items-center gap-2 min-w-0"
      title={`Yayın hazırlığı: ${s.yapildi} yapıldı, ${s.taslak} taslak, ${s.yapilmadi} yapılmadı, ${s.gerekmiyor ? `${s.gerekmiyor} gerekmiyor, ` : ''}${s.bilinmiyor} bilinmiyor`}>
      <span className="flex-1 min-w-0"><YayinCubugu yapildi={s.yapildi} taslak={s.taslak} toplam={s.toplam} /></span>
      <span className={`text-[12px] font-semibold tabular-nums shrink-0 whitespace-nowrap ${YAZI}`}>Yayın: {s.yapildi}/{s.toplam}</span>
    </span>
  );
};
