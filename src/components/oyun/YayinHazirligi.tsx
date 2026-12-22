import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronRight, ExternalLink, Hand, RefreshCw } from 'lucide-react';
import { BolumBasligi } from '../kabuk/Parcalar';
import { DUGME_BOS, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { depoSayfasi } from '../../lib/depoBelgesi';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { istekEkle } from '../../lib/kemalIstekleri';
import { cikisSayimi, CIKIS_YOLU, type CikisDurumu } from '../../lib/cikisHazirlik';
import {
  YAYIN_GRUPLARI, YAYIN_TOPLAM, kanitBaglantisi, yaptimMetni, yayiniOkuOnbellekli, yayinSayimi,
  type YayinDurumu, type YayinHazirligi, type YayinMaddesi
} from '../../lib/yayinHazirligi';

/**
 * Yayın sekmesi (15 Aralık, Kemal; eski "Çıkışa hazırlık" bununla birleşti):
 * bütün oyunların ortak 25 maddesi (`lib/yayinHazirligi.ts`), durumu oyunun
 * deposundaki `docs/cikis-hazirlik.json`'dan. Her satırda durum, kim, kanıt.
 * "Yaptım" ajansa istek düşer (`kkm/istekler.json`); kayda ve depoya bir şey
 * yazılmaz, madde ajans dosyayı güncelleyince değişir.
 */

const DURUM: Record<YayinDurumu, { yazi: string; renk: string; zemin: string }> = {
  yapildi: { yazi: 'yapıldı', renk: '#336659', zemin: 'bg-[#336659]/15 text-[#336659] dark:text-[#7FBFAE]' },
  taslak: { yazi: 'taslak', renk: '#C98A1B', zemin: 'bg-[#E0A63A]/20 text-[#8F6210] dark:text-[#E8BE6A]' },
  yapilmadi: { yazi: 'yapılmadı', renk: '#A39C92', zemin: 'bg-[#A39C92]/20 text-[#6B655C] dark:text-[#C9C2B8]' },
  bilinmiyor: { yazi: 'bilinmiyor', renk: '#CFC5B4', zemin: 'border border-dashed border-[#CFC5B4] dark:border-[#3A3A3A] text-[#6A5E4C] dark:text-[#B8B6B2]' }
};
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
const MaddeSatiri: React.FC<{ m: YayinMaddesi; depo: string; oyun: string }> = ({ m, depo, oyun }) => {
  const [acik, setAcik] = useState(false);
  const anahtar = `${depo}:${m.id}`;
  const [gitti, setGitti] = useState(gonderilenler.has(anahtar));
  const [gidiyor, setGidiyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const ghAnahtari = anahtariOku();
  const uzun = m.not.length > UZUN_NOT;
  const baglanti = kanitBaglantisi(depo, m.kanit);

  const yaptim = async () => {
    if (!ghAnahtari || gitti || gidiyor) return;
    setGidiyor(true);
    setHata(null);
    try {
      await istekEkle(ghAnahtari, { tur: 'istek', metin: yaptimMetni(oyun, depo, m), ekran: 'Oyunlar', ajan: 'oyun-gelistiricisi' });
      gonderilenler.add(anahtar);
      setGitti(true);
    } catch (e) {
      setHata(`Gönderilemedi: ${e instanceof Error ? e.message : String(e)}`);
    } finally { setGidiyor(false); }
  };

  return (
    <li className="py-2 border-t first:border-t-0 border-[#E4DCCD] dark:border-[#3A3A3A]">
      <div className="flex items-start gap-2">
        <span className={`w-5 shrink-0 pt-0.5 text-right text-[12px] tabular-nums ${IKINCIL}`}>{m.no}</span>
        <div className="flex-1 min-w-0">
          <div className={`text-[14px] font-semibold leading-snug ${YAZI}`}>{m.ad}</div>
          <div className={`mt-0.5 text-[12px] leading-snug flex flex-wrap gap-x-2 ${IKINCIL}`}>
            <span>{m.kim}</span>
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
          <DurumRozeti durum={m.durum} />
          {m.durum !== 'yapildi' && kemalinIsi(m.kim) && (gitti
            ? <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${IKINCIL}`} title="Ajansa not düştü; madde ajans dosyayı güncelleyince değişir"><Check className="w-3 h-3" /> not düştü</span>
            : <button type="button" onClick={() => void yaptim()} disabled={!ghAnahtari || gidiyor}
                title={ghAnahtari ? 'Ajansa "bunu yaptım" notu düşer; kayda bir şey yazılmaz' : 'Bu tarayıcıda GitHub anahtarı yok (Ajanlar ve otomasyonlar → Ajans bağlantısı)'}
                className="min-h-8 lg:min-h-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold border border-[#CFC5B4] dark:border-[#3A3A3A] text-[#0E1C4F] dark:text-[#ECECEA] hover:border-[#F26B6F] disabled:opacity-40 cursor-pointer">
                <Hand className="w-3 h-3" /> {gidiyor ? '…' : 'Yaptım'}
              </button>)}
        </div>
      </div>
    </li>
  );
};

/** Açılır kapanır alt bölüm (oyun içi ayrıntı, oyunun topladığı veri) */
const Acilir: React.FC<{ baslik: string; sayi: React.ReactNode; children: React.ReactNode }> = ({ baslik, sayi, children }) => {
  const [acik, setAcik] = useState(false);
  return (
    <section className={`${KART} px-4 py-3`}>
      <button type="button" onClick={() => setAcik(a => !a)} aria-expanded={acik} className="w-full flex items-center gap-1.5 text-left cursor-pointer">
        {acik ? <ChevronDown className={`w-4 h-4 ${IKINCIL}`} /> : <ChevronRight className={`w-4 h-4 ${IKINCIL}`} />}
        <BolumBasligi baslik={baslik} sayi={sayi} renk="lacivert" className="flex-1" />
      </button>
      {acik && <div className="mt-2">{children}</div>}
    </section>
  );
};

/** Hazır veriyle ekran (deneme ve oyun sayfası aynı parçayı kullanır) */
export const YayinListesi: React.FC<{ veri: YayinHazirligi; depo: string; oyun: string }> = ({ veri, depo, oyun }) => {
  const s = yayinSayimi(veri.maddeler);
  return (
    <>
      <div className={`${KART} p-4 space-y-2.5`}>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5">
          <span className={`text-[22px] font-bold tabular-nums ${YAZI}`}>{s.yapildi}<span className={`text-[14px] font-semibold ${IKINCIL}`}>/{s.toplam} yapıldı</span></span>
          <span className="flex flex-wrap gap-1.5">
            {(['taslak', 'yapilmadi', 'bilinmiyor'] as const).filter(d => s[d] > 0).map(d => (
              <DurumRozeti key={d} durum={d} yazi={`${s[d]} ${DURUM[d].yazi}`} />
            ))}
          </span>
        </div>
        <YayinCubugu yapildi={s.yapildi} taslak={s.taslak} toplam={s.toplam} />
        {veri.bicim === 'eski' && (
          <p className={`text-[12px] leading-snug ${IKINCIL}`}>Dosya eski biçimde: eşleşen maddeler eski listeden çevrildi, gerisi "bilinmiyor". Ajans dosyayı 25 maddeye göre güncelleyince dolar.</p>
        )}
        <p className={`text-[12px] leading-snug ${IKINCIL}`}>Taslak "yapıldı" sayılmaz. Senin payın olan maddede "Yaptım" ajansa not düşer; madde ajans dosyayı güncelleyince değişir.</p>
      </div>

      <div className="grid gap-3 grid-cols-1 lg:grid-cols-2 items-start">
        {YAYIN_GRUPLARI.map(g => {
          const maddeler = veri.maddeler.filter(m => m.grup === g.id);
          const gs = yayinSayimi(maddeler);
          return (
            <section key={g.id} className={`${KART} px-3 sm:px-4 pt-3 pb-1`}>
              <BolumBasligi baslik={g.ad} sayi={`${gs.yapildi}/${gs.toplam}`} renk={gs.yapildi === gs.toplam ? 'bitti' : gs.yapildi + gs.taslak ? 'dikkat' : 'bekliyor'} />
              <ul className="mt-1">{maddeler.map(m => <MaddeSatiri key={m.id} m={m} depo={depo} oyun={oyun} />)}</ul>
            </section>
          );
        })}
      </div>

      {veri.eski && veri.eski.gruplar.length > 0 && (() => {
        const es = cikisSayimi(veri.eski.gruplar);
        return (
          <Acilir baslik="Ayrıntı: oyun içi ve eski liste" sayi={`${es.var}/${es.toplam}`}>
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
          </Acilir>
        );
      })()}

      <Acilir baslik="Oyunun topladığı veri" sayi={veri.veriler.length}>
        {veri.veriler.length
          ? <ul className="space-y-1.5 list-disc pl-5">{veri.veriler.map((v, i) => <li key={i} className={`text-[12px] leading-snug break-words [overflow-wrap:anywhere] ${IKINCIL}`}>{v}</li>)}</ul>
          : <p className={`text-[12px] ${IKINCIL}`}>Liste boş.</p>}
      </Acilir>
    </>
  );
};

export const YayinHazirligiSekmesi: React.FC<{ depo: string; oyun: string }> = ({ depo, oyun }) => {
  const [veri, setVeri] = useState<YayinHazirligi | null | undefined>(undefined);
  const [tur, setTur] = useState(0);

  useEffect(() => {
    let iptal = false;
    setVeri(undefined);
    void yayiniOkuOnbellekli(depo, tur > 0).then(d => { if (!iptal) setVeri(d); });
    return () => { iptal = true; };
  }, [depo, tur]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`text-[12px] ${IKINCIL} min-w-0 break-all`}>
          Depodan: <span className={`font-semibold ${YAZI}`}>{depo}</span> · {CIKIS_YOLU}{veri?.denetim ? ` · denetim ${veri.denetim}` : ''}
        </span>
        <span className="flex-1" />
        <button type="button" onClick={() => setTur(t => t + 1)} className={DUGME_BOS}><RefreshCw className="w-3.5 h-3.5" /> Yenile</button>
        <a href={depoSayfasi(depo, CIKIS_YOLU)} target="_blank" rel="noreferrer" className={DUGME_BOS}><ExternalLink className="w-3.5 h-3.5" /> Depoda aç</a>
      </div>
      {veri === undefined && <p className={`text-[14px] ${IKINCIL}`}>Okunuyor…</p>}
      {veri === null && <p className={`${KART} px-4 py-3 text-[14px] ${IKINCIL}`}>Bu oyunda yayın hazırlığı dosyası henüz yok ({CIKIS_YOLU}). Oyun ajanının PR'ı birleşince burada {YAYIN_TOPLAM} madde görünür.</p>}
      {veri && <YayinListesi veri={veri} depo={depo} oyun={oyun} />}
    </div>
  );
};

export default YayinHazirligiSekmesi;

/**
 * Oyunlar listesindeki kartın yayın satırı (15 Aralık, Kemal: Oyunlar ana sayfası sadeleşir):
 * "Yayın x/25" ve aynı renklerle ilerleme çubuğu. Dosya yoksa "Yayın listesi yok" yazar.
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
  if (veri === null) return <span className={`block text-[12px] ${IKINCIL}`}>Yayın listesi yok</span>;
  const s = yayinSayimi(veri.maddeler);
  return (
    <span className="flex items-center gap-2 min-w-0"
      title={`Yayın hazırlığı: ${s.yapildi} yapıldı, ${s.taslak} taslak, ${s.yapilmadi} yapılmadı, ${s.bilinmiyor} bilinmiyor`}>
      <span className="flex-1 min-w-0"><YayinCubugu yapildi={s.yapildi} taslak={s.taslak} toplam={s.toplam} /></span>
      <span className={`text-[12px] font-semibold tabular-nums shrink-0 whitespace-nowrap ${YAZI}`}>Yayın: {s.yapildi}/{s.toplam}</span>
    </span>
  );
};
