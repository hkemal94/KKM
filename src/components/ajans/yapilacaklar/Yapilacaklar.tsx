import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, RefreshCw, Undo2, X } from 'lucide-react';
import { anahtariOku } from '../../../lib/oyunAyarlari';
import {
  DURUM_ADLARI, FAZLAR, gonderiKovasi, kemaldeMi, KOVA_ADLARI, kumeler, notlariAyir, satirKimligi, satirYeri, sayaclar, tersi,
  YER_ADLARI, yerleriAl, yerleriTut, type GonderiKovasi, type Gorunum, type Kume, type SatirDegisikligi, type Sayaclar, type YapilacakSatiri, type Yerler
} from '../../../lib/yapilacaklar';
import { OKUMA_ARALIGI_MS } from '../../../lib/yapilacaklarDurumu';
import { yazilarHazir } from '../../../lib/geceTuru';
import { DUGME_BOS, DUGME_LAC, IKINCIL, KART, YAZI } from '../../anasayfa/stil';
import { tablo, useTablo } from './tablo';
import { KolSeridi, useKolModu } from './KolAraclari';
import { SatirBuyutme } from './SatirBuyutme';
import { YapilacakKarti } from './YapilacakKarti';
import { Bolumler, GenelNotlar, HareketKutusu, YeniSatirFormu } from './YanKutular';
import './yapilacaklar.css';

/**
 * İşler ve takvim → Yapılacaklar (22 Aralık, Kemal: "Bu tabloyu KKM'ye entegre edebilecek miyiz?
 * Edebilirsek yap."). Kemal'in işlerinin tek yeri. Veri ajansın gizli deposunda (`yapilacaklar` dalı);
 * kayda (Firestore) hiçbir şey yazılmaz. Kemal işaretler, not yazar, "Gönder"e basar; Kol ve Kems
 * üstlenip sonucu satırın altına yazar. Kemal'den beklenen satırlar Onay bekleyenler'de (1 Ocak 2027); burada ajansın üstündekiler, bitenler ve Kemal'in göndermedikleri. "Kol olarak yaz" açıkken Kol hepsini burada görür. Düzen eski tablonun birebiri (`yapilacaklar.css`). Kol, Kemal'in tarayıcısından yazarken "Kol olarak yaz"ı açar.
 */
const ESKI_TABLO = 'https://claude.ai/artifact/9oR8vLEh4N8Rd2gdWqCZq7';
const saat = (ms: number) => new Date(ms).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

/** Sayfa açık ve görünürken 30 sn'de bir okur; gizlenince durur ve bekleyeni yazar */
function useCanliOkuma(acik: boolean) {
  useEffect(() => {
    if (!acik) return;
    let z: ReturnType<typeof setInterval> | null = null;
    const dur = () => { if (z) clearInterval(z); z = null; };
    const basla = () => { dur(); void tablo.tik(); z = setInterval(() => void tablo.tik(), OKUMA_ARALIGI_MS); };
    const gorunurluk = () => { if (document.visibilityState === 'visible') basla(); else { dur(); void tablo.yaz(); } };
    const cevrimici = () => { if (document.visibilityState === 'visible') basla(); };
    // Resim tarayıcıda saklanmaz: yüklenmeden kapatılırsa sorulur (yazılar taslakta durur)
    const cikis = (e: BeforeUnloadEvent) => { if (tablo.durum().gorseller.length) e.preventDefault(); };
    gorunurluk();
    void tablo.yaz(); // önceki açılıştan kalan taslak
    document.addEventListener('visibilitychange', gorunurluk);
    window.addEventListener('online', cevrimici);
    window.addEventListener('beforeunload', cikis);
    return () => {
      dur();
      document.removeEventListener('visibilitychange', gorunurluk);
      window.removeEventListener('online', cevrimici);
      window.removeEventListener('beforeunload', cikis);
    };
  }, [acik]);
}

/** Alttaki küçük şerit: kaydediliyor / kaydedildi / kaydedilemedi; gönderince Geri al */
const KayitSeridi: React.FC<{ bilgi: Bilgi | null; onBilgi: (b: Bilgi | null) => void }> = ({ bilgi, onBilgi }) => {
  const d = useTablo();
  const [bittiGorunsun, setBittiGorunsun] = useState(false);
  useEffect(() => {
    setBittiGorunsun(d.kayit === 'kaydedildi');
    if (d.kayit !== 'kaydedildi') return;
    const z = setTimeout(() => setBittiGorunsun(false), 2500);
    return () => clearTimeout(z);
  }, [d.kayit, d.okundu]);
  useEffect(() => {
    if (!bilgi) return;
    const z = setTimeout(() => onBilgi(null), bilgi.geriAl ? 8000 : 6000);
    return () => clearTimeout(z);
  }, [bilgi, onBilgi]);
  const hata = d.kayit === 'hata';
  const kayit = d.kayit === 'kaydediliyor' || d.kayit === 'bekliyor' ? 'Kaydediliyor…' : bittiGorunsun ? 'Kaydedildi' : '';
  if (!hata && !kayit && !bilgi) return null;
  const DUGME = 'shrink-0 min-h-11 lg:min-h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-[12px] font-semibold bg-[#F3EFE8] text-[#0E1C4F] dark:text-[#1C1C1C] hover:opacity-90 cursor-pointer';
  return (
    <div role="status" className="fixed z-30 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6 left-1/2 -translate-x-1/2 w-max max-w-[calc(100vw-1.5rem)] lg:max-w-[560px] flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8] text-[12px] leading-snug shadow-lg">
      <span className="min-w-0 break-words">
        {hata ? <><b>Kaydedilemedi:</b> {d.kayitHatasi}. Değişikliğin bu tarayıcıda duruyor.</> : bilgi ? <><b>{bilgi.metin}</b>{kayit ? ` · ${kayit}` : ''}</> : kayit}
      </span>
      {hata && <button type="button" onClick={() => void tablo.yaz()} className={DUGME}><RefreshCw className="w-3.5 h-3.5" /> Yeniden dene</button>}
      {!hata && bilgi?.geriAl && <button type="button" onClick={() => { bilgi.geriAl!(); onBilgi(null); }} className={DUGME}><Undo2 className="w-3.5 h-3.5" /> Geri al</button>}
    </div>
  );
};
interface Bilgi { metin: string; geriAl?: () => void }

type SeritGrubu = 'liste' | GonderiKovasi | 'kapandi';
const GRUP_ADLARI: Record<SeritGrubu, string> = { liste: YER_ADLARI.liste, ...KOVA_ADLARI, kapandi: YER_ADLARI.kapandi };
/** Üst şerit: her satır tek grupta. Sayıya basınca grup açılır, açık gruba yeniden basınca süzgeç kalkar. */
const Serit: React.FC<{ sayi: Sayaclar; acik: SeritGrubu | ''; kol: boolean; /** Onay bekleyenler'i açar */ onOnay: () => void; onSec: (g: SeritGrubu) => void; onKimde?: () => void }> = ({ sayi, acik, kol, onSec, onOnay, onKimde }) => {
  const n: Record<SeritGrubu, number> = { liste: sayi.yer.liste - sayi.taslak - sayi.bekletilen, ...sayi.kova, kapandi: sayi.yer.kapandi };
  return (
    <div className="yt-serit" role="group" aria-label="Satırların yeri">
      {(Object.keys(GRUP_ADLARI) as SeritGrubu[]).map(g => (
        <button key={g} type="button" aria-pressed={g === 'liste' && !kol ? undefined : acik === g} onClick={() => (g === 'liste' && !kol ? onOnay() : onSec(g))}>{GRUP_ADLARI[g]} <b>{n[g]}</b>{g === 'liste' && sayi.bekletilen > 0 && ` (${sayi.bekletilen} beklettin)`}{g === 'liste' && sayi.taslak > 0 && ` (${sayi.taslak} göndermedin)`}</button>
      ))}
      <span>Toplam <b>{sayi.toplam}</b></span>
      {onKimde && <button type="button" onClick={onKimde} className="yt-kimde">Kimde ne var →</button>}
    </div>
  );
};

/** Başlıktaki sayı şerittekiyle aynı; süzgeç açıkken "3 / 12 satır" */
const satirSayisi = (k: Kume) => `${k.toplam !== undefined && k.toplam !== k.satirlar.length ? `${k.satirlar.length} / ${k.toplam}` : k.satirlar.length} satır`;

const Sekmeler: React.FC<{ secili: Gorunum; onSec: (g: Gorunum) => void; sayi: Sayaclar; kol: boolean }> = ({ secili, onSec, sayi, kol }) => (
  <div role="tablist" aria-label="Tablo görünümü" className="yt-sekmeler">
    {(Object.keys(YER_ADLARI) as Gorunum[]).filter(g => g !== 'liste' || kol || sayi.taslak > 0).map(g => (
      <button key={g} type="button" role="tab" aria-selected={secili === g} onClick={() => onSec(g)} className={g === 'kapandi' ? 'yt-mini' : ''}>{g === 'liste' && !kol ? 'Göndermediklerin' : YER_ADLARI[g]}<span> ({g === 'liste' && !kol ? sayi.taslak : sayi.yer[g]})</span></button>
    ))}
  </div>
);

/** Not kutusundan çıkınca satırların yerine oturması için beklenen süre: aynı satırdaki düğmeye basmaya yeter */
const YER_BEKLEMESI_MS = 1500;
/**
 * Kemal bir satırın notunu yazarken hiçbir satır arkadan gelen güncellemeyle yer değiştirmez; yazdığı kaydedilene
 * kadar kendi satırı da durur. Kendi basışı (`birak`) satırı hemen taşır.
 */
function useYerTutma(gercek: YapilacakSatiri[], bekleyenler: string[], onKaydi: (s: YapilacakSatiri) => void) {
  const [tutulan, setTutulan] = useState<Yerler>(() => new Map());
  const [yazilan, setYazilan] = useState<string | null>(null);
  const son = useRef<string | null>(null);
  const satirlar = useMemo(() => yerleriTut(gercek, tutulan), [gercek, tutulan]);
  useEffect(() => {
    if (yazilan || !tutulan.size) return;
    const z = setTimeout(() => {
      const kalan: Yerler = new Map([...tutulan].filter(([k]) => bekleyenler.includes(k)));
      if (kalan.size === tutulan.size) return;
      const s = son.current && !kalan.has(son.current) ? gercek.find(x => satirKimligi(x) === son.current) : undefined;
      const eski = s && tutulan.get(satirKimligi(s));
      if (s && eski && satirYeri(s) !== satirYeri({ ...s, ...eski })) onKaydi(s);
      setTutulan(kalan);
    }, YER_BEKLEMESI_MS);
    return () => clearTimeout(z);
  }, [yazilan, tutulan, bekleyenler, gercek, onKaydi]);
  return {
    satirlar,
    odak: (e: React.FocusEvent) => {
      const kod = (e.target as HTMLElement).matches('.yt-satir .yt-yazi') && (e.target as HTMLElement).closest<HTMLElement>('.yt-satir')?.dataset.kod;
      const s = kod && satirlar.find(x => x.code === kod);
      if (!s) return;
      son.current = satirKimligi(s);
      setYazilan(son.current);
      setTutulan(yerleriAl(satirlar));
    },
    odakBitti: () => setYazilan(null),
    birak: useCallback((kimlik?: string) => {
      if (!kimlik) setYazilan(null);
      setTutulan(t => { if (!kimlik) return new Map(); const y = new Map(t); y.delete(kimlik); return y; });
    }, [])
  };
}
const YERE = { liste: 'listene döndü', gonder: "Ajansın işleri'ne geçti", kapandi: "Kapandı'ya geçti" };

export const Yapilacaklar: React.FC<{
  onAjans: () => void;
  /** Bu kodla açılır: satırın sekmesi seçili, aramada kodu yazılı (oyunun "Senden beklenen"inden, 22 Aralık) */
  satir?: string | null; onSatirAcildi?: () => void;
  /** Onay bekleyenler → Senden beklenen */
  onOnay: () => void;
  /** Kimde ne var: işler ajan ajan */
  onKimde?: () => void;
}> = ({ onAjans, satir, onSatirAcildi, onOnay, onKimde }) => {
  const anahtar = anahtariOku();
  const d = useTablo();
  useCanliOkuma(!!anahtar);
  const [kol, setKol] = useKolModu();
  const [ilk] = useState(() => (satir ? d.tablo?.satirlar.find(s => s.code === satir) : undefined));
  const [secilen, setGorunum] = useState<Gorunum>(ilk ? satirYeri(ilk) : 'gonder');
  const [ara, setAra] = useState(ilk?.code || '');
  const [durum, setDurum] = useState('');
  const [faz, setFaz] = useState('');
  const [bolum, setBolum] = useState('');
  const [kova, setKova] = useState<GonderiKovasi | ''>(ilk ? gonderiKovasi(ilk) || '' : '');
  const [formAcik, setFormAcik] = useState(false);
  const [bilgi, setBilgi] = useState<Bilgi | null>(null);
  const [buyuk, setBuyuk] = useState<{ adres: string; baslik: string } | null>(null);
  const gecAra = useDeferredValue(ara);

  const gercek = useMemo(() => (d.tablo?.satirlar || []).filter(s => s && typeof s.code === 'string' && typeof s.title === 'string'), [d.tablo]);
  const kaydi = useCallback((s: YapilacakSatiri) => setBilgi({ metin: `${s.code} bu arada ${YERE[satirYeri(s)]}` }), []);
  const { satirlar, odak, odakBitti, birak } = useYerTutma(gercek, d.bekleyenSatirlar, kaydi);
  const sayi = useMemo(() => sayaclar(satirlar), [satirlar]);
  // Kemal'de "liste" yalnız göndermedikleri; kalmayınca sekme de yok
  const gorunum: Gorunum = secilen === 'liste' && !kol && !sayi.taslak ? 'gonder' : secilen;
  const notlar = useMemo(() => notlariAyir(d.tablo?.notlar || []), [d.tablo]);
  const gruplar = useMemo(() => kumeler(satirlar, gorunum, { ara: gecAra, durum, faz, bolum, kova }).filter(k => kol || gorunum !== 'liste' || k.anahtar === 'taslak'), [satirlar, gorunum, gecAra, durum, faz, bolum, kova, kol]);
  /** Açık sekmedeki (ve seçili gruptaki) satırlar: Bölümler ve fazlar bunları sayar */
  const yerdeki = useMemo(() => satirlar.filter(s => satirYeri(s) === gorunum && (kol || gorunum !== 'liste' || !kemaldeMi(s)) && (!kova || gonderiKovasi(s) === kova)), [satirlar, gorunum, kova, kol]);
  const yuklenenler = useMemo(() => new Map(d.gorseller.map(g => [g.kimlik, d.gorseller.filter(x => x.kimlik === g.kimlik)])), [d.gorseller]);

  const tabloVar = !!d.tablo;
  useEffect(() => { if (tabloVar) yazilarHazir(); }, [tabloVar]);
  const islem = useCallback((s: YapilacakSatiri, d: SatirDegisikligi) => {
    const kimlik = satirKimligi(s);
    const simdiki = tablo.durum().tablo?.satirlar.find(x => satirKimligi(x) === kimlik) || s; // yeri tutulan satır eski hâliyle görünür
    const yer = satirYeri({ ...simdiki, ...d }), hemen = 'sent' in d;
    birak(kimlik);
    tablo.satir(kimlik, d, hemen);
    if (d.sent || yer !== satirYeri(s)) setBilgi({ metin: `${s.code} ${d.sent ? 'gönderildi' : YERE[yer]}`, geriAl: () => tablo.satir(kimlik, tersi(simdiki, d), hemen) });
  }, [birak]);
  const sekmeSec = (g: Gorunum, d: { durum?: string; kova?: GonderiKovasi } = {}) => { birak(); setGorunum(g); setDurum(d.durum || ''); setKova(d.kova || ''); };
  const sekmeler = useRef<HTMLDivElement>(null);
  // Telefonda satır not kutusunun altında kalır; oraya kayılır
  // Sayfa açıkken de başka satır istenebilir (tek arama)
  useEffect(() => {
    if (!satir) return;
    const s = tablo.durum().tablo?.satirlar.find(x => x.code === satir);
    if (s) {
      sekmeSec(satirYeri(s), { kova: gonderiKovasi(s) || undefined });
      setAra(s.code); setFaz(''); setBolum('');
      requestAnimationFrame(() => sekmeler.current?.scrollIntoView());
    }
    onSatirAcildi?.();
  }, [satir]); // eslint-disable-line react-hooks/exhaustive-deps
  const acikGrup = gorunum === 'gonder' ? kova : gorunum;
  const grupSec = (g: SeritGrubu) => {
    if (g === 'liste' || g === 'kapandi') sekmeSec(g === acikGrup ? 'gonder' : g);
    else sekmeSec('gonder', { kova: g === acikGrup ? undefined : g });
    setAra(''); setBolum(''); // şeritteki sayı kadar satır gelsin
    // Telefonda liste not kutusunun ve bölümlerin altında; basınca görünsün
    requestAnimationFrame(() => { if ((sekmeler.current?.getBoundingClientRect().top || 0) > window.innerHeight / 2) sekmeler.current?.scrollIntoView(); });
  };
  const buyut = useCallback((adres: string, baslik: string) => setBuyuk({ adres, baslik }), []);

  if (!anahtar) {
    return (
      <section className={`${KART} p-4 space-y-2`}>
        <p className={`text-[13px] font-semibold ${YAZI}`}>Yapılacaklar</p>
        <p className={`text-[12px] ${IKINCIL}`}>Bu tarayıcıda GitHub anahtarı yok; tablo okunamıyor. Anahtar Ajanlar ve otomasyonlar → Ajans bağlantısı'nda bir kez girilir.</p>
        <button type="button" onClick={onAjans} className={DUGME_BOS}>Ajans bağlantısı</button>
      </section>
    );
  }

  const yenile = <button type="button" onClick={() => void tablo.oku(true)} disabled={d.okunuyor} className={`${DUGME_BOS} shrink-0 lg:min-h-9`}><RefreshCw className={`w-3.5 h-3.5 ${d.okunuyor ? 'animate-spin' : ''}`} /> Yenile</button>;

  if (!d.tablo) {
    return (
      <section className={`${KART} p-4 space-y-2`}>
        {d.yok ? (
          <>
            <p className={`text-[14px] font-semibold ${YAZI}`}>Tablo henüz taşınmadı</p>
            <p className={`text-[12px] ${IKINCIL}`}>Kems satırları buraya taşıyınca tablo kendiliğinden görünür. O zamana kadar bugünkü tabloyu kullan.</p>
            <div className="flex flex-wrap gap-1.5">
              <a href={ESKI_TABLO} target="_blank" rel="noreferrer" className={DUGME_LAC}><ExternalLink className="w-3.5 h-3.5" /> Bugünkü tabloyu aç</a>{yenile}
            </div>
          </>
        ) : d.okumaHatasi ? (
          <>
            <p className={`text-[13px] ${YAZI}`}>Tablo okunamadı: {d.okumaHatasi}.</p>
            <div className="flex flex-wrap gap-1.5">{yenile}<button type="button" onClick={onAjans} className={DUGME_BOS}>Ajans bağlantısı</button></div>
          </>
        ) : <p className={`text-[13px] ${IKINCIL}`}>Tablo yükleniyor…</p>}
      </section>
    );
  }

  const suzuldu = ara || bolum || durum || (gorunum === 'liste' && faz);
  const uyari = !kol && d.uyari;
  /** Liste'de aranan durum Kapandı'daysa yol gösterilir */
  const kapandida = gorunum === 'liste' && durum && !gruplar.length ? kumeler(satirlar, 'kapandi', { ara: gecAra, durum, faz: '', bolum })[0]?.satirlar.length || 0 : 0;
  const liste = (l: YapilacakSatiri[]) => (
    <ul>
      {l.map(s => <YapilacakKarti key={satirKimligi(s)} satir={s} yuklenen={yuklenenler.get(satirKimligi(s))} kol={kol} onIslem={islem} onBuyut={buyut} />)}
    </ul>
  );

  return (
    <div className={`yt ${kol ? 'yt-kol' : ''}`}>
      {kol && <KolSeridi uyari={d.uyari} onKapat={() => setKol(false)} />}
      <Serit sayi={sayi} acik={acikGrup} kol={kol} onSec={grupSec} onOnay={onOnay} onKimde={onKimde} />

      <div className="yt-govde">
        <div onFocus={odak} onBlur={odakBitti}>
          <div ref={sekmeler} className="yt-sekmeyeri"><Sekmeler secili={gorunum} onSec={g => sekmeSec(g)} sayi={sayi} kol={kol} /></div>
          <div className="yt-ara">
            <input type="search" value={ara} onChange={e => setAra(e.target.value)} placeholder="Ara: kod, başlık, not…" aria-label="Ara" />
            {gorunum !== 'gonder' && (
              <select value={durum} onChange={e => setDurum(e.target.value)} aria-label="Durum süzgeci">
                <option value="">Tüm durumlar</option>
                {Object.entries(DURUM_ADLARI).map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
              </select>
            )}
            {gorunum === 'liste' && (
              <select value={faz} onChange={e => setFaz(e.target.value)} aria-label="Faz süzgeci">
                <option value="">Tüm fazlar</option>
                {FAZLAR.map(([k, ad]) => <option key={k} value={k}>{ad} ({yerdeki.filter(s => s.phase === k).length})</option>)}
                <option value="-">Fazsız ({yerdeki.filter(s => !s.phase).length})</option>
              </select>
            )}
          </div>
          {d.okumaHatasi && <p role="status" className="yt-kucuk mb-2">Okunamadı: {d.okumaHatasi}{d.okundu ? ` · ${saat(d.okundu)} hâli` : ' · son bilinen hâl'}</p>}
          {uyari && <p role="alert" className="yt-kucuk mb-2 flex items-start gap-2"><span className="flex-1 min-w-0">{uyari}</span><button type="button" onClick={tablo.uyariyiKapat} aria-label="Uyarıyı kapat" className="w-11 h-11 lg:w-8 lg:h-8 -my-2 shrink-0 flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button></p>}

          {gruplar.length === 0 && (
            <div className="yt-bos">
              {kapandida > 0 ? <button type="button" onClick={() => sekmeSec('kapandi', { durum })} className="yt-dugme">Kapandı'da {kapandida} satır</button>
                : suzuldu ? 'Bu süzgece uyan satır yok.' : 'Burada satır yok.'}
            </div>
          )}
          {gruplar.map(k => (
            <section key={k.anahtar} aria-label={k.baslik} className="yt-kume">
              <h2>{k.baslik} <small>{satirSayisi(k)}</small></h2>
              {k.aciklama && <p className="yt-aciklama">{k.aciklama}</p>}
              {k.alt ? k.alt.map(x => (
                <React.Fragment key={x.anahtar}><h3>{x.baslik} <small>{satirSayisi(x)}</small></h3>{liste(x.satirlar)}</React.Fragment>
              )) : liste(k.satirlar)}
            </section>
          ))}
        </div>

        <aside className="yt-yan">
          <GenelNotlar notlar={notlar.okunmayan} kol={kol} />
          <HareketKutusu satirlar={satirlar} okunan={notlar.okunan} />
          <Bolumler satirlar={yerdeki} secili={bolum} onSec={setBolum} />
          <div className="yt-araclar">
            <button type="button" onClick={() => setFormAcik(a => !a)} aria-expanded={formAcik}>Yeni satır ekle</button>
            <button type="button" onClick={() => void tablo.oku(true)} disabled={d.okunuyor}>Yenile</button>
            {!d.okumaHatasi && <span>{d.okundu ? `Güncel · ${saat(d.okundu)}` : 'Güncelleniyor…'}</span>}
            {!kol && <button type="button" onClick={() => { setKol(true); setBilgi(null); }}>Kol olarak yaz</button>}
          </div>
          {formAcik && <YeniSatirFormu bolum={bolum} kol={kol} onKapat={() => setFormAcik(false)} onEklendi={s => { setFormAcik(false); setBilgi({ metin: s ? `${s.code} eklendi` : 'Eklendi' }); }} />}
        </aside>
      </div>

      <KayitSeridi bilgi={bilgi} onBilgi={setBilgi} />
      {buyuk && <SatirBuyutme satirlar={satirlar} dosya={buyuk.adres} baslik={buyuk.baslik} onKapat={() => setBuyuk(null)} />}
    </div>
  );
};

export default Yapilacaklar;
