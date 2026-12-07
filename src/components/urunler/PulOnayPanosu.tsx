import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, RotateCcw } from 'lucide-react';
import { PulCizimi, useResim } from './pulOrtak';
import { kucukResim, pulAdi, type PulKaydi, type PullarDosyasi } from '../../lib/pullar';
import {
  YENIDEN_AJANI, kararUygulaKayit, onayAni, onayPanosu, onaylananlar, onaylananlarMetni, panoSayaci,
  pulKararlariniYaz, yenidenBekleyenler, yenidenIstekMetni, type PanoPulu, type PulKarari, type PulKarariTuru,
} from '../../lib/pulOnayPanosu';
import { istekEkle } from '../../lib/kemalIstekleri';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Pullar → Onay panosu (7 Aralık, Kemal; Ajan Kolu: "taslak pulları hızlı
 * onaylasın"). Yalnız taslak pullar ızgarada; kartta büyük önizleme, oyun,
 * ay ya da tur, büyük pul mu. "Onayla" ve "Yeniden yap" tek tıkla kartı
 * ızgaradan düşürür; kararlar birkaç saniye biriktirilip ajansın
 * `kkm/pullar.json`'una tek yazmada gider (`lib/pulOnayPanosu.ts`). Yazma
 * düşerse kartlar geri gelir, uyarı çıkar. "Yeniden yap" ayrıca İllüstratör'e
 * istek düşürür (`kkm/istekler.json`). Kayıt yalnız düğmeyle değişir.
 */

/** Art arda basışlar bu kadar beklenip tek yazmada gider (yazma kotası kuralı) */
const BEKLEME_MS = 3000;
/** Bu kadar karar birikince beklemeden yazılır */
const EN_COK_BIRIKEN = 12;

interface Biriken { karar: PulKarari; eski: PulKaydi }
const hata = (e: unknown) => (e instanceof Error ? e.message : String(e));
const kimlik = (k: Pick<PulKarari, 'oyunId' | 'anahtar'>) => `${k.oyunId}:${k.anahtar}`;

type VeriDegistir = React.Dispatch<React.SetStateAction<PullarDosyasi | null | undefined>>;

/** Ekrandaki kaydı değiştirir (dosyaya yazmaz) */
function kaydiKoy(setVeri: VeriDegistir, oyunId: string, anahtar: string, kayit: PulKaydi) {
  setVeri(v => {
    if (!v) return v;
    return { ...v, pullar: { ...v.pullar, [oyunId]: { ...(v.pullar[oyunId] || {}), [anahtar]: kayit } } };
  });
}

export default function PulOnayPanosu({ anahtar, veri, setVeri, onBuyut }: {
  anahtar: string; veri: PullarDosyasi; setVeri: VeriDegistir; onBuyut: (oyunId: string, pul: string) => void;
}) {
  const [oturumdaOnay, setOturumdaOnay] = useState(0);
  const [bekleyenSayisi, setBekleyenSayisi] = useState(0);
  const [yaziliyor, setYaziliyor] = useState(false);
  const [uyari, setUyari] = useState<string | null>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [kopyalandi, setKopyalandi] = useState(false);
  const biriken = useRef<Biriken[]>([]);
  const zamanlayici = useRef<ReturnType<typeof setTimeout> | null>(null);

  const kartlar = useMemo(() => onayPanosu(veri), [veri]);
  const sayac = useMemo(() => panoSayaci(veri), [veri]);
  const yenidenler = useMemo(() => yenidenBekleyenler(veri), [veri]);
  const onaylilar = useMemo(() => onaylananlar(veri), [veri]);
  const duzMetin = useMemo(() => onaylananlarMetni(onaylilar), [onaylilar]);

  /** Biriken kararları tek yazmada gönderir; düşerse kartları geri getirir */
  const yaz = async () => {
    if (zamanlayici.current) { clearTimeout(zamanlayici.current); zamanlayici.current = null; }
    const liste = biriken.current;
    if (liste.length === 0) return;
    biriken.current = [];
    setBekleyenSayisi(0);
    setYaziliyor(true);
    const geriAl = (l: Biriken[]) => {
      for (const b of l) kaydiKoy(setVeri, b.karar.oyunId, b.karar.anahtar, b.eski);
      const onay = l.filter(b => b.karar.karar === 'onay').length;
      if (onay) setOturumdaOnay(n => Math.max(0, n - onay));
    };
    try {
      const { uygulanan, atlanan } = await pulKararlariniYaz(anahtar, liste.map(b => b.karar));
      const notlar: string[] = [];
      if (atlanan.length) {
        const atla = new Set(atlanan.map(kimlik));
        geriAl(liste.filter(b => atla.has(kimlik(b.karar))));
        notlar.push(`${atlanan.length} pul bu arada başka yerden değişmiş, yazılmadı; sayfayı yenile.`);
      }
      // Yeniden yap: her pul için İllüstratör'e bir istek
      const yenidenListesi = uygulanan.filter(k => k.karar === 'yeniden');
      let istekHatasi = 0;
      for (const k of yenidenListesi) {
        const oyun = veri.oyunlar.find(o => o.id === k.oyunId);
        if (!oyun) continue;
        try {
          await istekEkle(anahtar, { tur: 'istek', metin: yenidenIstekMetni(oyun, k.anahtar), ekran: 'Pullar', ajan: YENIDEN_AJANI });
        } catch {
          istekHatasi++;
        }
      }
      if (istekHatasi) notlar.push(`${istekHatasi} pulun "yeniden yap" isteği ajansa gitmedi (pul kayıtta yeniden istendi diye duruyor); Kems'e yaz.`);
      if (notlar.length) setUyari(notlar.join(' '));
      else setBilgi(`Yazıldı: ${uygulanan.length} pul.`);
    } catch (e) {
      geriAl(liste);
      setUyari(`Yazılamadı: ${hata(e)}. Kartlar geri geldi; yeniden dene.`);
    } finally {
      setYaziliyor(false);
    }
  };
  const yazRef = useRef(yaz);
  yazRef.current = yaz;

  // Sayfadan çıkınca biriken kararlar beklemeden yazılır; sekme kapanırken uyarı
  useEffect(() => {
    const kapanis = (e: BeforeUnloadEvent) => { if (biriken.current.length) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', kapanis);
    return () => {
      window.removeEventListener('beforeunload', kapanis);
      if (biriken.current.length) void yazRef.current();
    };
  }, []);

  const karar = (p: PanoPulu, tur: PulKarariTuru) => {
    setUyari(null); setBilgi(null);
    biriken.current = [...biriken.current.filter(b => kimlik(b.karar) !== kimlik({ oyunId: p.oyun.id, anahtar: p.anahtar })),
      { karar: { oyunId: p.oyun.id, anahtar: p.anahtar, karar: tur }, eski: p.kayit }];
    setBekleyenSayisi(biriken.current.length);
    kaydiKoy(setVeri, p.oyun.id, p.anahtar, kararUygulaKayit(p.kayit, tur));
    if (tur === 'onay') setOturumdaOnay(n => n + 1);
    if (zamanlayici.current) clearTimeout(zamanlayici.current);
    if (biriken.current.length >= EN_COK_BIRIKEN) void yaz();
    else zamanlayici.current = setTimeout(() => { void yazRef.current(); }, BEKLEME_MS);
  };

  const kopyala = async () => {
    try {
      await navigator.clipboard.writeText(duzMetin);
      setKopyalandi(true);
      setTimeout(() => setKopyalandi(false), 2000);
    } catch {
      setUyari('Kopyalanamadı; metni seçip elle kopyala.');
    }
  };

  const sayi = (n: number, ad: string) => (
    <span className="inline-flex items-baseline gap-1"><b className={`text-[15px] tabular-nums ${YAZI}`}>{n}</b><span className={IKINCIL}>{ad}</span></span>
  );

  return (
    <div className="space-y-3">
      {/* Sayaç ve yazma durumu */}
      <section className={`${KART} p-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px]`} aria-label="Onay panosu sayacı">
        {sayi(sayac.kalan, 'kalan taslak')}
        {sayi(oturumdaOnay, 'bu oturumda onaylanan')}
        {sayi(sayac.bugunOnaylanan, 'bugün onaylanan')}
        {sayi(sayac.yeniden, 'yeniden istenen')}
        <span className="w-full sm:w-auto sm:ml-auto flex items-center gap-2" aria-live="polite">
          {yaziliyor ? <span className={IKINCIL}>Yazılıyor…</span>
            : bekleyenSayisi > 0 ? (
              <>
                <span className={IKINCIL}>{bekleyenSayisi} karar birkaç saniye içinde yazılacak</span>
                <button type="button" onClick={() => void yaz()} className={DUGME_BOS}>Şimdi yaz</button>
              </>
            ) : bilgi ? <span className={IKINCIL}>{bilgi}</span> : null}
        </span>
        {uyari && <p role="alert" className="w-full text-[12px] text-[#B8474B] dark:text-[#F7A3A6]">{uyari}</p>}
      </section>

      {/* Taslak pullar */}
      {kartlar.length === 0 ? (
        <p className={`${KART} p-4 text-[13px] ${YAZI}`}>Onay bekleyen taslak pul yok.</p>
      ) : (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          {kartlar.map(p => (
            <PanoKarti key={kimlik({ oyunId: p.oyun.id, anahtar: p.anahtar })} anahtar={anahtar} p={p}
              onOnayla={() => karar(p, 'onay')} onYeniden={() => karar(p, 'yeniden')} onBuyut={() => onBuyut(p.oyun.id, p.anahtar)} />
          ))}
        </div>
      )}

      {yenidenler.length > 0 && (
        <details className={`${KART} px-3 py-2`}>
          <summary className={`cursor-pointer text-[12px] font-semibold ${YAZI}`}>
            Yeniden istenenler · {yenidenler.length}
            <span className={`font-normal ${IKINCIL}`}> (ajansın yeni taslağını bekliyor)</span>
          </summary>
          <ul className={`mt-1.5 space-y-0.5 text-[12px] ${IKINCIL}`}>
            {yenidenler.map(p => (
              <li key={kimlik({ oyunId: p.oyun.id, anahtar: p.anahtar })}>
                {p.oyun.ad} · {pulAdi(p.anahtar, p.oyun)}{p.kayit.yenidenTarihi ? ` · ${onayAni(p.kayit.yenidenTarihi)}` : ''}
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* Onaylananlar: Ajan Kolu Canva altyazılarını buna bakarak günceller */}
      <section className={`${KART} p-3 space-y-2`} aria-label="Onaylananlar">
        <div className="flex items-center gap-2">
          <h2 className={`text-[13px] font-bold ${YAZI}`}>Onaylananlar <span className={`font-normal tabular-nums ${IKINCIL}`}>{onaylilar.length}</span></h2>
          {onaylilar.length > 0 && (
            <button type="button" onClick={() => void kopyala()} className={`${DUGME_BOS} ml-auto`}>
              {kopyalandi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} {kopyalandi ? 'Kopyalandı' : 'Düz metni kopyala'}
            </button>
          )}
        </div>
        {onaylilar.length === 0 ? (
          <p className={`text-[12px] ${IKINCIL}`}>Onay anı kayıtlı pul yok. Buradan ya da pul panelinden onaylanan pullar en yeni üstte burada görünür.</p>
        ) : (
          <>
            <ul className="max-h-64 overflow-y-auto divide-y divide-[#CFC5B4]/60 dark:divide-[#2C3C72] text-[12px]">
              {onaylilar.map(p => (
                <li key={kimlik({ oyunId: p.oyun.id, anahtar: p.anahtar })} className="py-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className={`font-semibold ${YAZI}`}>{p.oyun.ad}</span>
                  <span className={YAZI}>{pulAdi(p.anahtar, p.oyun)}</span>
                  <span className={`tabular-nums ${IKINCIL}`}>{onayAni(p.kayit.onayTarihi || '')}</span>
                  {p.kayit.canva && (
                    <a href={p.kayit.canva} target="_blank" rel="noreferrer" className={`ml-auto inline-flex items-center gap-1 font-semibold ${IKINCIL} hover:text-[#F26B6F]`}>
                      Canva <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
            <label className={`${ETIKET} block`} htmlFor="pul-onaylananlar-metin">Düz metin</label>
            <textarea id="pul-onaylananlar-metin" readOnly value={duzMetin} rows={Math.min(8, onaylilar.length + 1)}
              onFocus={e => e.currentTarget.select()}
              className={`w-full rounded-lg border border-[#CFC5B4] dark:border-[#2C3C72] bg-white dark:bg-[#0B132B] px-2.5 py-2 font-mono text-[11px] leading-relaxed ${YAZI} focus:outline-none focus:border-[#F26B6F]`} />
          </>
        )}
      </section>
    </div>
  );
}

/** Panodaki tek kart: büyük önizleme, oyun, ay ya da tur, iki düğme */
const PanoKarti: React.FC<{ anahtar: string; p: PanoPulu; onOnayla: () => void; onYeniden: () => void; onBuyut: () => void }> = ({ anahtar, p, onOnayla, onYeniden, onBuyut }) => {
  const resim = useResim(anahtar, kucukResim(p.kayit));
  const cizim = <PulCizimi durum="taslak" buyuk={p.buyuk} resim={resim} className="block w-full h-auto max-h-56 mx-auto" />;
  return (
    <article className={`${KART} p-2 flex flex-col gap-2`} aria-label={`${p.oyun.ad}, ${pulAdi(p.anahtar, p.oyun)}`}>
      {p.kayit.gorsel ? (
        <button type="button" onClick={onBuyut} title="Büyüt" aria-label="Pulu büyüt"
          className="rounded-xl bg-[#0E1C4F] dark:bg-[#0B132B] p-3 cursor-zoom-in hover:outline hover:outline-1 hover:outline-[#F26B6F]">
          {cizim}
        </button>
      ) : (
        <div className="rounded-xl bg-[#0E1C4F] dark:bg-[#0B132B] p-3">{cizim}</div>
      )}
      <div className="min-w-0 px-0.5 space-y-0.5">
        <div className={`${ETIKET} truncate`}>{p.oyun.ad}</div>
        <div className={`text-[14px] font-bold leading-snug ${YAZI}`}>{p.baslik}</div>
        <div className="flex flex-wrap gap-1">
          {p.tur && <span className={`text-[10.5px] ${IKINCIL}`}>{p.tur.sira}. tur · {p.tur.pulSirasi ? `${p.tur.pulSirasi}. pul` : 'büyük pul'}</span>}
          {!p.tur && <span className={`text-[10.5px] ${IKINCIL}`}>{p.buyuk ? 'Çeyreğin büyük pulu' : 'Aylık pul'}</span>}
          {p.buyuk && <span className="px-1.5 rounded-full text-[10px] font-semibold bg-[#F26B6F]/15 text-[#B8474B] dark:text-[#F7A3A6]">Büyük</span>}
        </div>
        {!p.kayit.gorsel && <p className={`text-[11px] ${IKINCIL}`}>Küçük resim yok.</p>}
        {p.kayit.not && <p className={`text-[11px] leading-snug line-clamp-2 ${IKINCIL}`} title={p.kayit.not}>{p.kayit.not}</p>}
        {p.kayit.canva && (
          <a href={p.kayit.canva} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-1 text-[11px] font-semibold ${IKINCIL} hover:text-[#F26B6F]`}>
            Canva <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
      <div className="mt-auto grid grid-cols-2 gap-1.5">
        <button type="button" onClick={onOnayla} className={DUGME_LAC}><Check className="w-3.5 h-3.5" /> Onayla</button>
        <button type="button" onClick={onYeniden} className={DUGME_BOS}><RotateCcw className="w-3.5 h-3.5" /> Yeniden yap</button>
      </div>
    </article>
  );
};
