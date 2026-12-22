import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ExternalLink, RefreshCw, Undo2, X } from 'lucide-react';
import type { Item } from '../../../types';
import { anahtariOku } from '../../../lib/oyunAyarlari';
import {
  DURUM_ADLARI, eskiIslerdenSatirlar, FAZLAR, geriAlDegisikligi, KOVA_ADLARI, kumeler, notlariAyir, satirKimligi, sayaclar,
  type GonderiKovasi, type Gorunum, type Kume, type Sayaclar, type YapilacakDurumu, type YapilacakSatiri
} from '../../../lib/yapilacaklar';
import { OKUMA_ARALIGI_MS } from '../../../lib/yapilacaklarDurumu';
import { butunIsler, kkmAyari } from '../../../lib/yolHaritasi';
import { yazilarHazir } from '../../../lib/geceTuru';
import { DUGME_BOS, DUGME_LAC, IKINCIL, KART, YAZI } from '../../anasayfa/stil';
import { BuyukGorsel } from '../../oyun/PlanGalerisi';
import { tablo, useTablo } from './tablo';
import { KolSeridi, useKolModu } from './KolAraclari';
import { YapilacakKarti } from './YapilacakKarti';
import { Bolumler, GenelNotlar, HareketKutusu, YeniSatirFormu } from './YanKutular';
import './yapilacaklar.css';

/**
 * İşler ve takvim → Yapılacaklar (22 Aralık, Kemal: "Bu tabloyu KKM'ye entegre edebilecek miyiz?
 * Edebilirsek yap."). Kemal'in işlerinin tek yeri. Veri ajansın gizli deposunda (`yapilacaklar` dalı);
 * kayda (Firestore) hiçbir şey yazılmaz. Kemal işaretler, not yazar, "Gönder"e basar; Kol ve Kems
 * üstlenip sonucu satırın altına yazar. Düzen eski tablonun birebiri (`yapilacaklar.css`). Kol, Kemal'in tarayıcısından yazarken "Kol olarak yaz"ı açar.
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
    const z = setTimeout(() => onBilgi(null), 6000);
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

/** Bir toplam ve parçaları: "208 = 91 + 35 + …"; işaretler kutunun içinde durur ki alt satıra geçince de okunsun */
const SayacGrubu: React.FC<{ etiket: string; sinif: string; toplam: [string, number]; parcalar: Array<[string, number]> }> = ({ etiket, sinif, toplam, parcalar }) => (
  <div role="group" aria-label={etiket} className={`yt-sayac ${sinif}`}>
    {[toplam, ...parcalar].map(([ad, n], i) => (
      <div key={ad} className={i ? '' : 'yt-toplam'}><b>{i > 0 && <i aria-hidden>{i === 1 ? '=' : '+'}</i>}{n}</b><span>{ad}</span></div>
    ))}
  </div>
);
/** Üst şerit: satırların durumu, sonra gönderdiklerinin yeri. İki grupta da ilk kutu öbürlerinin toplamı. */
const Serit: React.FC<{ sayi: Sayaclar }> = ({ sayi }) => (
  <div className="yt-serit">
    <div className="yt-sayaclar">
      <SayacGrubu etiket="Satırların durumu" sinif="yt-durumlar" toplam={['Satır', sayi.satir]}
        parcalar={(Object.keys(DURUM_ADLARI) as YapilacakDurumu[]).map(d => [DURUM_ADLARI[d], sayi.durum[d]])} />
      <SayacGrubu etiket="Gönderdiklerinin yeri" sinif="yt-gonderi" toplam={['Gönderdim', sayi.gonderdim]}
        parcalar={(Object.keys(KOVA_ADLARI) as GonderiKovasi[]).map(k => [KOVA_ADLARI[k], sayi.kova[k]])} />
    </div>
  </div>
);

/** Başlıktaki sayı sayaçtakiyle aynı; arama ya da bölüm süzgeci açıkken "3 / 12 satır" */
const satirSayisi = (k: Kume) => `${k.toplam !== undefined && k.toplam !== k.satirlar.length ? `${k.satirlar.length} / ${k.toplam}` : k.satirlar.length} satır`;

const Sekmeler: React.FC<{ secili: Gorunum; onSec: (g: Gorunum) => void; bekleyen: number; kapandi: number }> = ({ secili, onSec, bekleyen, kapandi }) => (
  <div role="tablist" aria-label="Tablo görünümü" className="yt-sekmeler">
    {([['liste', 'Liste', null], ['gonder', 'Gönderdiklerim', bekleyen], ['kapandi', 'Kapandı', kapandi]] as Array<[Gorunum, string, number | null]>).map(([g, ad, n]) => (
      <button key={g} type="button" role="tab" aria-selected={secili === g} onClick={() => onSec(g)} className={g === 'kapandi' ? 'yt-mini' : ''}>{ad}{n !== null && <span> ({n})</span>}</button>
    ))}
  </div>
);

export const Yapilacaklar: React.FC<{ items: Item[]; onAjans: () => void }> = ({ items, onAjans }) => {
  const anahtar = anahtariOku();
  const d = useTablo();
  useCanliOkuma(!!anahtar);
  const [kol, setKol] = useKolModu();
  const [gorunum, setGorunum] = useState<Gorunum>('liste');
  const [ara, setAra] = useState('');
  const [durum, setDurum] = useState('');
  const [faz, setFaz] = useState('');
  const [bolum, setBolum] = useState('');
  const [formAcik, setFormAcik] = useState(false);
  const [bilgi, setBilgi] = useState<Bilgi | null>(null);
  const [buyuk, setBuyuk] = useState<{ adres: string; baslik: string } | null>(null);
  const gecAra = useDeferredValue(ara);

  const satirlar = useMemo(() => (d.tablo?.satirlar || []).filter(s => s && typeof s.code === 'string' && typeof s.title === 'string'), [d.tablo]);
  const sayi = useMemo(() => sayaclar(satirlar), [satirlar]);
  const notlar = useMemo(() => notlariAyir(d.tablo?.notlar || []), [d.tablo]);
  const gruplar = useMemo(() => kumeler(satirlar, gorunum, { ara: gecAra, durum, faz, bolum }), [satirlar, gorunum, gecAra, durum, faz, bolum]);
  const eskiler = useMemo(() => (d.tablo ? eskiIslerdenSatirlar(butunIsler(kkmAyari(items)).filter(i => i.kendi && !i.bitti), satirlar) : []), [items, satirlar, d.tablo]);
  const yuklenenler = useMemo(() => new Map(d.gorseller.map(g => [g.kimlik, d.gorseller.filter(x => x.kimlik === g.kimlik)])), [d.gorseller]);

  const tabloVar = !!d.tablo;
  useEffect(() => { if (tabloVar) yazilarHazir(); }, [tabloVar]);
  const gonderildi = useCallback((s: YapilacakSatiri) =>
    setBilgi({ metin: `${s.code} gönderildi`, geriAl: () => tablo.satir(satirKimligi(s), geriAlDegisikligi(), true) }), []);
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

  const suzuldu = ara || bolum || (gorunum === 'liste' && (durum || faz));
  const uyari = !kol && d.uyari;
  const liste = (l: YapilacakSatiri[]) => (
    <ul>
      {l.map(s => <YapilacakKarti key={satirKimligi(s)} satir={s} yuklenen={yuklenenler.get(satirKimligi(s))} kol={kol} onGonderildi={gonderildi} onBuyut={buyut} />)}
    </ul>
  );

  return (
    <div className={`yt ${kol ? 'yt-kol' : ''}`}>
      {kol && <KolSeridi uyari={d.uyari} onKapat={() => setKol(false)} />}
      <Serit sayi={sayi} />

      <div className="yt-govde">
        <div>
          <Sekmeler secili={gorunum} onSec={setGorunum} bekleyen={sayi.bekleyen} kapandi={sayi.kova.kapandi} />
          <div className="yt-ara">
            <input type="search" value={ara} onChange={e => setAra(e.target.value)} placeholder="Ara: kod, başlık, not…" aria-label="Ara" />
            {gorunum === 'liste' && (
              <>
                <select value={durum} onChange={e => setDurum(e.target.value)} aria-label="Durum süzgeci">
                  <option value="">Tüm durumlar</option>
                  {Object.entries(DURUM_ADLARI).map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
                </select>
                <select value={faz} onChange={e => setFaz(e.target.value)} aria-label="Faz süzgeci">
                  <option value="">Tüm fazlar</option>
                  {FAZLAR.map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
                  <option value="-">Fazsız</option>
                </select>
              </>
            )}
          </div>
          {d.okumaHatasi && <p role="status" className="yt-kucuk mb-2">Okunamadı: {d.okumaHatasi}{d.okundu ? ` · ${saat(d.okundu)} hâli` : ' · son bilinen hâl'}</p>}
          {uyari && <p role="alert" className="yt-kucuk mb-2 flex items-start gap-2"><span className="flex-1 min-w-0">{uyari}</span><button type="button" onClick={tablo.uyariyiKapat} aria-label="Uyarıyı kapat" className="w-11 h-11 lg:w-8 lg:h-8 -my-2 shrink-0 flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button></p>}

          {gruplar.length === 0 && (
            <div className="yt-bos">
              {suzuldu ? 'Bu süzgece uyan satır yok.' : gorunum === 'kapandi' ? 'Henüz kapanan gönderi yok.' : gorunum === 'gonder' ? 'Bekleyen gönderin yok.' : 'Listede satır yok.'}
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
          <Bolumler satirlar={satirlar} secili={bolum} onSec={setBolum} />
          <div className="yt-araclar">
            <button type="button" onClick={() => setFormAcik(a => !a)} aria-expanded={formAcik}>Yeni satır ekle</button>
            <button type="button" onClick={() => void tablo.oku(true)} disabled={d.okunuyor}>Yenile</button>
            {!d.okumaHatasi && <span>{d.okundu ? `Güncel · ${saat(d.okundu)}` : 'Güncelleniyor…'}</span>}
            {!kol && <button type="button" onClick={() => { setKol(true); setBilgi(null); }}>Kol olarak yaz</button>}
            {!kol && eskiler.length > 0 && <button type="button" title="Yol haritası'na senin eklediğin bitmemiş işler. Bir kez basılır; oradaki kayıt değişmez." onClick={() => { const l = tablo.satirEkle(eskiler); setBilgi({ metin: `${l.length} iş tabloya alındı` }); }}>Eski yol haritasından {eskiler.length} işi al</button>}
          </div>
          {formAcik && <YeniSatirFormu bolum={bolum} kol={kol} onKapat={() => setFormAcik(false)} onEklendi={s => { setFormAcik(false); setBilgi({ metin: s ? `${s.code} eklendi` : 'Eklendi' }); }} />}
        </aside>
      </div>

      <KayitSeridi bilgi={bilgi} onBilgi={setBilgi} />
      {buyuk && <BuyukGorsel adres={buyuk.adres} baslik={buyuk.baslik} onKapat={() => setBuyuk(null)} />}
    </div>
  );
};

export default Yapilacaklar;
