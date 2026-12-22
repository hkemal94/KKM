import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Plus, RefreshCw, Undo2, X } from 'lucide-react';
import type { Item } from '../../../types';
import { anahtariOku } from '../../../lib/oyunAyarlari';
import {
  BOLUM_ADLARI, DURUM_ADLARI, eskiIslerdenSatirlar, FAZLAR, geriAlDegisikligi, gonderiDurumlari, kumeler, notlariAyir, satirKimligi, sayilar, type Gorunum, type YapilacakSatiri
} from '../../../lib/yapilacaklar';
import { OKUMA_ARALIGI_MS } from '../../../lib/yapilacaklarDurumu';
import { butunIsler, kkmAyari } from '../../../lib/yolHaritasi';
import { yazilarHazir } from '../../../lib/geceTuru';
import { DUGME_BOS, DUGME_LAC, IKINCIL, KART, YAZI } from '../../anasayfa/stil';
import { BuyukGorsel } from '../../oyun/PlanGalerisi';
import { tablo, useTablo } from './tablo';
import { KolSeridi, useKolModu } from './KolAraclari';
import { YapilacakKarti } from './YapilacakKarti';
import { GenelNotlar, SonHareketler, YeniSatirFormu } from './YanKutular';
import { ALAN, SECIM } from './stil';

/**
 * İşler ve takvim → Yapılacaklar (22 Aralık, Kemal: "Bu tabloyu KKM'ye entegre edebilecek miyiz?
 * Edebilirsek yap."). Kemal'in işlerinin tek yeri. Veri ajansın gizli deposunda (`yapilacaklar` dalı);
 * kayda (Firestore) hiçbir şey yazılmaz. Kemal işaretler, not yazar, "Gönder"e basar; Kol ve Kems
 * üstlenip sonucu satırın altına yazar. Kol, Kemal'in tarayıcısından yazarken "Kol olarak yaz"ı açar.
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

const Sekmeler: React.FC<{ secili: Gorunum; onSec: (g: Gorunum) => void; bekleyen: number; kapandi: number }> = ({ secili, onSec, bekleyen, kapandi }) => (
  <div role="tablist" aria-label="Tablo görünümü" className="flex border-b border-[#CFC5B4] dark:border-[#3A3A3A]">
    {([['liste', 'Liste', 0], ['gonder', 'Gönderdiklerim', bekleyen], ['kapandi', 'Kapandı', kapandi]] as Array<[Gorunum, string, number]>).map(([g, ad, n]) => (
      <button key={g} type="button" role="tab" aria-selected={secili === g} onClick={() => onSec(g)}
        className={`min-h-11 px-2.5 sm:px-3.5 text-[13px] font-semibold border-b-2 -mb-px cursor-pointer ${secili === g ? `border-[#F26B6F] ${YAZI}` : `border-transparent ${IKINCIL}`}`}>
        {ad}{n > 0 && <span className="font-normal tabular-nums"> ({n})</span>}
      </button>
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
  /** Yan kutular yalnız geniş ekranda açık gelir */
  const [genis] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1280px)').matches);
  const gecAra = useDeferredValue(ara);

  const satirlar = useMemo(() => (d.tablo?.satirlar || []).filter(s => s && typeof s.code === 'string' && typeof s.title === 'string'), [d.tablo]);
  const sayi = useMemo(() => sayilar(satirlar), [satirlar]);
  const gonderi = useMemo(() => gonderiDurumlari(satirlar), [satirlar]);
  const notlar = useMemo(() => notlariAyir(d.tablo?.notlar || []), [d.tablo]);
  const gruplar = useMemo(() => kumeler(satirlar, gorunum, { ara: gecAra, durum, faz, bolum }), [satirlar, gorunum, gecAra, durum, faz, bolum]);
  const bolumler = useMemo(() => [...new Set(satirlar.map(s => s.cat))].sort().map(k => [k, satirlar.filter(s => s.cat === k).length] as const), [satirlar]);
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

  return (
    <div className="space-y-3">
      {kol && <KolSeridi uyari={d.uyari} onKapat={() => setKol(false)} />}
      <section className={`${KART} px-4 py-3 space-y-2.5`}>
        <dl className="grid grid-cols-3 sm:grid-cols-6 gap-x-3 gap-y-2">
          {([['Satır', sayi.satir], ['Açık', sayi.acik], ['Yapılacak', sayi.yap], ['Sürüyor', sayi.suruyor], ['Bitti', sayi.bitti], ['Silinsin', sayi.sil]] as Array<[string, number]>).map(([ad, n]) => (
            <div key={ad} className="flex flex-col-reverse min-w-0"><dt className={`text-[12px] ${IKINCIL}`}>{ad}</dt><dd className={`text-[19px] leading-tight font-bold tabular-nums ${YAZI}`}>{n}</dd></div>
          ))}
        </dl>
        <dl aria-label="Gönderdiklerinin durumu" className="grid grid-cols-4 sm:grid-cols-6 gap-x-3 gap-y-1.5 pt-2.5 border-t border-[#CFC5B4]/70 dark:border-[#3A3A3A]">
          {([['Gönderdim', gonderi.gonderdim], ['Sırada', gonderi.sirada], ['Üstlenildi', gonderi.ustlenildi], ['Senden bekliyor', gonderi.sendenBekliyor], ['Kapandı', gonderi.kapandi]] as Array<[string, number]>).map(([ad, n], i) => (
            <div key={ad} className={`flex min-w-0 ${i ? 'flex-col-reverse justify-end' : 'col-span-4 sm:col-span-1 items-baseline gap-1.5 sm:flex-col-reverse sm:justify-end sm:items-stretch sm:gap-0'}`}><dt className={`text-[12px] leading-tight sm:leading-normal ${IKINCIL}`}>{ad}</dt><dd className={`text-[19px] leading-tight font-bold tabular-nums ${YAZI}`}>{n}</dd></div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setFormAcik(a => !a)} aria-expanded={formAcik} className={`${DUGME_BOS} lg:min-h-9`}><Plus className="w-3.5 h-3.5" /> Yeni satır ekle</button>
          {yenile}
          <span className={`text-[12px] ${IKINCIL}`}>{d.okumaHatasi ? `Okunamadı: ${d.okumaHatasi}${d.okundu ? ` · ${saat(d.okundu)} hâli` : ' · son bilinen hâl'}` : d.okundu ? `Güncel · ${saat(d.okundu)}` : 'Güncelleniyor…'}</span>
          {!kol && <button type="button" onClick={() => { setKol(true); setBilgi(null); }} className={`ml-auto min-h-11 lg:min-h-9 px-1 text-[12px] underline underline-offset-2 cursor-pointer ${IKINCIL}`}>Kol olarak yaz</button>}
        </div>
        {!kol && eskiler.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-[#CFC5B4]/70 dark:border-[#3A3A3A]">
            <button type="button" onClick={() => { const l = tablo.satirEkle(eskiler); setBilgi({ metin: `${l.length} iş tabloya alındı` }); }} className={`${DUGME_LAC} lg:min-h-9`}>Eski yol haritasından {eskiler.length} işi al</button>
            <span className={`text-[12px] ${IKINCIL}`}>Yol haritası'na senin eklediğin bitmemiş işler. Bir kez basılır; oradaki kayıt değişmez.</span>
          </div>
        )}
        {!kol && d.uyari && <p className={`flex items-start gap-2 text-[12px] break-words ${YAZI}`}><span className="flex-1 min-w-0">{d.uyari}</span><button type="button" onClick={tablo.uyariyiKapat} aria-label="Uyarıyı kapat" className="w-11 h-11 lg:w-8 lg:h-8 -my-2 shrink-0 flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button></p>}
      </section>

      {formAcik && <YeniSatirFormu bolum={bolum} kol={kol} onKapat={() => setFormAcik(false)} onEklendi={s => { setFormAcik(false); setBilgi({ metin: s ? `${s.code} eklendi` : 'Eklendi' }); }} />}

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_270px] items-start">
        <aside className="grid gap-3 grid-cols-2 xl:grid-cols-1 items-start xl:order-2 min-w-0">
          <SonHareketler satirlar={satirlar} okunan={notlar.okunan} acik={genis} />
          <GenelNotlar notlar={notlar.okunmayan} acik={genis} kol={kol} />
        </aside>

        <section className={`${KART} px-4 pt-1 pb-2 min-w-0`}>
          <Sekmeler secili={gorunum} onSec={setGorunum} bekleyen={sayi.bekleyen} kapandi={sayi.kapandi} />
          <div className="mt-2.5 grid grid-cols-2 lg:grid-cols-4 gap-1.5">
            <input type="search" value={ara} onChange={e => setAra(e.target.value)} placeholder="Ara: kod, başlık, not…" aria-label="Ara" className={`${ALAN} col-span-2 ${gorunum === 'liste' ? 'lg:col-span-1' : 'lg:col-span-3'}`} />
            <select value={bolum} onChange={e => setBolum(e.target.value)} aria-label="Bölüm süzgeci" className={`${SECIM} col-span-2 lg:col-span-1`}>
              <option value="">Tüm bölümler ({satirlar.length})</option>
              {bolumler.map(([k, n]) => <option key={k} value={k}>{k} · {BOLUM_ADLARI[k] || k} ({n})</option>)}
            </select>
            {gorunum === 'liste' && (
              <>
                <select value={durum} onChange={e => setDurum(e.target.value)} aria-label="Durum süzgeci" className={SECIM}>
                  <option value="">Tüm durumlar</option>
                  {Object.entries(DURUM_ADLARI).map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
                </select>
                <select value={faz} onChange={e => setFaz(e.target.value)} aria-label="Faz süzgeci" className={SECIM}>
                  <option value="">Tüm fazlar</option>
                  {FAZLAR.map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
                  <option value="-">Fazsız</option>
                </select>
              </>
            )}
          </div>

          {gruplar.length === 0 && (
            <p className={`py-8 text-center text-[13px] ${IKINCIL}`}>
              {ara || bolum || (gorunum === 'liste' && (durum || faz)) ? 'Bu süzgece uyan satır yok.' : gorunum === 'kapandi' ? 'Henüz kapanan gönderi yok.' : gorunum === 'gonder' ? 'Bekleyen gönderin yok.' : 'Listede satır yok.'}
            </p>
          )}
          {gruplar.map(k => (
            <section key={k.anahtar} aria-label={k.baslik} className="mt-4 first-of-type:mt-3.5">
              <h2 className={`text-[15px] font-bold ${YAZI}`}>{k.baslik} <span className={`text-[12px] font-medium ${IKINCIL}`}>{k.satirlar.length} satır</span></h2>
              {k.aciklama && <p className={`text-[12px] ${IKINCIL}`}>{k.aciklama}</p>}
              <ul>
                {k.satirlar.map(s => <YapilacakKarti key={satirKimligi(s)} satir={s} yuklenen={yuklenenler.get(satirKimligi(s))} kol={kol} onGonderildi={gonderildi} onBuyut={buyut} />)}
              </ul>
            </section>
          ))}
        </section>
      </div>

      <KayitSeridi bilgi={bilgi} onBilgi={setBilgi} />
      {buyuk && <BuyukGorsel adres={buyuk.adres} baslik={buyuk.baslik} onKapat={() => setBuyuk(null)} />}
    </div>
  );
};

export default Yapilacaklar;
