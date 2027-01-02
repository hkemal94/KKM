import React, { useEffect, useMemo, useState } from 'react';
import { Check, ExternalLink, RefreshCw, X } from 'lucide-react';
import type { Item } from '../../types';
import { bekleyenAdaylar } from '../../lib/adaylar';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { okumaHatasiYazisi } from '../../lib/okumaHatasi';
import {
  ajanAnahtari, kararYaz, kararlariOku, onayKaydinaCevir, onerileriOku, prBirlestir,
  type AjanOnerisi, type OneriKarari
} from '../../lib/ajanOnerileri';
import { disAracAdi, kimdeAdi } from '../../lib/isler';
import { tepsiDosyasi, tepsiyiGonder } from '../../lib/tepsiAjansa';
import {
  AJANSA_YOLLA_NOTU, bugun, gorunum, gunEkle, onayKayitlari, onaylariYaz, oneriAnahtari, tarihYaz,
  type Gorunum, type OnayKaydi
} from '../../lib/onaylar';
import { isAnahtari, kararAnahtari } from '../../lib/onaySayisi';
import { onayVerisiOkundu } from '../../lib/bildirimler';
import { AjanIsiIcerigi, KucukResim } from './AjanIsiIcerigi';
import { useBekleyenIsler } from '../anasayfa/useBekleyenIsler';
import { CakismaKutusu, ISLEM_ADI, useAjansKararlari } from '../anasayfa/AjansKararlariKarti';
import { kitapBolumuOnizleme, maddeTuru, oyunKarariOnizleme, vikiKarariOnizleme, baslikKarariOnizleme } from '../../lib/ajansKararlari';
import { ilhamKarariOnizleme } from '../../lib/ilhamKarari';
import { donemleriOku } from '../../lib/zamanCizgisi';
import { donemOnizleme } from '../../lib/donemKarari';
import { bolumTasiOnizleme, kitapBirlestirOnizleme } from '../../lib/kitapBirlestir';
import { kitapBolumuSilOnizleme } from '../../lib/ajansKararlari';
import { TYPE_LABELS } from '../wiki/wikiSchema';
import { useOneriIslemleri } from '../studyo/OneriTepsisi';
import type { StudyoIslemleri } from '../studyo/StudyoBaglami';
import { DUGME_ANA, DUGME_SADE, IC_KUTU, IKINCIL, KUTU as KART, YAZI, neZaman } from '../anasayfa/stil';
import { ASAMALAR, takipListesi, useAjansta, type TakipSatiri } from '../../lib/ajansta';
import { TakipGovdesi } from './AsamaSeridi';
import { ajansOnbelleginiTemizle } from '../../lib/ajansOkuma';
import { KONU_ADI, ajanOnerisiKonusu, kararKonulari, type OnayKonusu } from '../../lib/onayKonusu';
import { sonDokunus } from '../../lib/anaSayfa';
import {
  BOLUM_ADLARI, bekletiliyorMu, durumDegisikligi, geriAlDegisikligi, gonderiKovasi, haftayaHatirlat, kumeler, satirKimligi, satirYeri, sendenBekliyorMu, tersi, ustlenenAdi, yalnizAdimMi,
  type SatirDegisikligi, type YapilacakSatiri
} from '../../lib/yapilacaklar';
import { tablo, useTablo } from './yapilacaklar/tablo';
import { useYapilacakSatirlari } from './yapilacaklar/useSatirlar';
import { GorselEki } from './yapilacaklar/GorselEki';
import { CevapDugmeleri, NotKutusu } from './onay/CevapAlani';
import { IkiSutun, type Oge } from './onay/IkiSutun';
import { SatirGorseli, TabloAyrintisi, gorseliVarMi, tabloTuru } from './onay/TabloAyrintisi';

/**
 * Onay bekleyenler (1 Ocak 2027, Kemal örneği onayladı): Kemal'in kararını ya da cevabını bekleyen her şey tek listede.
 * Yapılacaklar'da cevabı beklenen satırlar ("Senin listen") ile onaylar (tek seferlik işler, öneri tepsisi, ajanların
 * işleri, ajansın kararları) yan yana; solda liste, sağda açık satır, telefonda önce liste. Cevaplanan satır ajansa gider,
 * sıradaki açılır, altta "Geri al" durur. Ajansın çözeceği çakışma Kemal'i beklemez, Ajansta'dadır.
 *
 * Kim nereye yazar: Yapılacaklar satırı ajansın tablosuna (`tablo.satir`), ajanların işinin kararı `kkm/oneri-kararlari.json`'a,
 * öbürleri `kkm_ayar` kaydına (`lib/onaylar.ts`). Hepsi yalnız Kemal basınca. PR'da Uygula önce sorar, sonra birleştirir.
 * "Artık gerekmiyor" öneri tepsisinde arşivdir (Geçmiş'ten geri alınır ya da kalıcı silinir), öbürlerinde ajansa
 * "istemiyorum" diye gider.
 */
type Sekme = 'senden' | 'ajansta' | 'bekleyen' | 'gecmis';
/** Geçmiş'te görünen kapanmış Yapılacaklar satırı; hepsi Yapılacaklar → Kapandı'da */
const GECMIS_SAYISI = 20;
const SEKMELER: Array<{ id: Sekme; ad: string }> = [
  { id: 'senden', ad: 'Senden beklenen' }, { id: 'ajansta', ad: 'Ajansta' }, { id: 'bekleyen', ad: 'Beklettiğin' }, { id: 'gecmis', ad: 'Geçmiş' }
];
const tabloAnahtari = (s: YapilacakSatiri) => `satir:${s.code}`;
type Kaynak = 'is' | 'oneri' | 'ajan' | 'karar';

interface Satir {
  anahtar: string;
  kaynak: Kaynak;
  /** Ajans dışı aracın adı (Antigravity, Gemini, Pomelli, Flow) */
  rozet?: string;
  baslik: string;
  konu: OnayKonusu;
  /** Sıralama için (ms); tek seferlik işlerde şimdi */
  zaman: number;
  zamanYazi?: string;
  /** Kapalı satırdaki küçük önizleme görseli */
  gorsel?: string;
  govde: React.ReactNode;
  /** Uygula; seçim gerektiren öneride null (seçim gövdede) */
  uygula: { ad: string; calistir: () => Promise<void> } | null;
  /** Yalnız öneri tepsisi: Geçmiş'teki "Kalıcı sil" kaydı siler, geri gelmez */
  kaliciSil?: () => Promise<void>;
  /** "Ajansa yolla" var mı: ajansın yeniden yapabileceği satır */
  yolla?: boolean;
  /**
   * Çakışma · çözüm bekliyor (3 Aralık): ajansın kararlarının hepsi bugün uygulanamıyor. Uygula düğmesi yok,
   * satır Ajansta'da durur, sayıya girmez
   */
  cozumBekliyor?: boolean;
}

interface Props {
  items: Item[];
  studyo: StudyoIslemleri;
  onUpdateItem: (item: Item) => Promise<void>;
  onAddItem: (item: Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & { id?: string }) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onAlanSil?: (id: string, yollar: string[]) => Promise<void>;
  /** Durum → Ajans (GitHub anahtarı orada girilir) */
  onAjans: () => void;
  /** İşler ve takvim → Yapılacaklar; kod verilirse o satır açık */
  onYapilacaklar: (kod?: string) => void;
  /** Ana sayfadaki tepsiden gelinince açık gelecek iş (ör. "ajan:<id>", "satir:<kod>") */
  ilkAcik?: string | null;
  /** İsteğin anı; aynı iş yeniden istenince değişir */
  ilkAni?: number;
}

/** Listedeki aşama adı (Ajanda'da ajanın adı) */
const asamaAdi = (t: TakipSatiri) => (t.durum.asama === 'ajanda' && t.durum.kimde ? kimdeAdi(t.durum.kimde) : ASAMALAR.find(a => a.id === t.durum.asama)?.ad || '');
const hataYazi = (e: unknown) => (e instanceof Error ? e.message : String(e));
/** Bağlantı doğrudan bir görsel mi (önizleme için) */
const GORSEL_ADRESI = /\.(png|jpe?g|webp|gif|avif)(\?.*)?$/i;
const KUTU = `rounded-[13px] ${IC_KUTU} px-4 py-3 text-[14px] leading-relaxed ${YAZI}`;
const SESSIZ = `min-h-11 text-[13px] ${IKINCIL} hover:text-[#0E1C4F] dark:hover:text-white disabled:opacity-40 cursor-pointer`;

export const OnayBekleyenler: React.FC<Props> = ({
  items, studyo, onUpdateItem, onAddItem, onDeleteItem, onAlanSil, onAjans, onYapilacaklar, ilkAcik, ilkAni
}) => {
  const [sekme, setSekme] = useState<Sekme>('senden');
  /** "Yenile": ajansın kararları depodan yeniden okunur */
  const [tur, setTur] = useState(0);
  const [acik, setAcik] = useState<string | null>(ilkAcik ?? null);
  /** İstenen satır hangi sekmedeyse orası açılır (aramadan Beklettiğin, Ajansta ya da Geçmiş de gelir); veriler okunana kadar bekler */
  const [aranan, setAranan] = useState<string | null>(null);
  useEffect(() => { if (ilkAcik) { setAcik(ilkAcik); setSekme('senden'); setAranan(ilkAcik); } }, [ilkAcik, ilkAni]);
  const [silSor, setSilSor] = useState<string | null>(null);
  const [calisan, setCalisan] = useState<string | null>(null);
  const [mesaj, setMesaj] = useState<{ metin: string; geri?: () => void } | null>(null);
  // "Geri al" bir süre durur; hata yazısı kapatılana kadar kalır
  useEffect(() => {
    if (!mesaj?.geri) return;
    const z = setTimeout(() => setMesaj(null), 12_000);
    return () => clearTimeout(z);
  }, [mesaj]);
  const t = useTablo();
  const okunan = useYapilacakSatirlari(tur);

  const anahtar = anahtariOku();
  const isler = useBekleyenIsler({ items, onUpdateItem, onDeleteItem, onAlanSil });
  const oneri = useOneriIslemleri(studyo);
  const kararlar = useAjansKararlari({ items, anahtar: anahtar || '', tur, onUpdateItem, onDeleteItem, onAddItem });
  /** Ajanların işleri ve Kemal'in onlara verdiği kararlar (ajansın deposundan) */
  const [ajan, setAjan] = useState<{ oneriler: AjanOnerisi[]; kararlar: Record<string, OneriKarari>; hata?: string } | null>(null);
  const [ajanOkunuyor, setAjanOkunuyor] = useState(false);
  useEffect(() => {
    if (!anahtar) return;
    let iptal = false;
    setAjanOkunuyor(true);
    Promise.all([onerileriOku(anahtar), kararlariOku(anahtar)])
      .then(([oneriler, kararlar]) => { if (!iptal) setAjan({ oneriler, kararlar }); })
      .catch(e => { if (!iptal) setAjan({ oneriler: [], kararlar: {}, hata: hataYazi(e) }); })
      .finally(() => { if (!iptal) setAjanOkunuyor(false); });
    return () => { iptal = true; };
  }, [anahtar, tur]);
  // Rozet ve zil aynı anda aynı sayıyı göstersin: okunan dosya ve verilen karar onlara da gider
  useEffect(() => { if (ajan && !ajan.hata) onayVerisiOkundu({ oneriler: ajan.oneriler, kararlar: ajan.kararlar }); }, [ajan]);
  const kararDosyasi = kararlar.dosya;
  useEffect(() => {
    if (kararDosyasi === null) onayVerisiOkundu({ karar: null });
    else if (kararDosyasi && typeof kararDosyasi === 'object' && 'islemler' in kararDosyasi) onayVerisiOkundu({ karar: kararDosyasi });
  }, [kararDosyasi]);
  const kayitlar = useMemo(() => {
    const k = onayKayitlari(items);
    for (const [id, karar] of Object.entries(ajan?.kararlar ?? {}) as Array<[string, OneriKarari]>) k[ajanAnahtari(id)] = onayKaydinaCevir(karar);
    return k;
  }, [items, ajan]);
  /** Aşamalar için ajansın iş listesi, istekleri ve son tepsi (yalnız okunur) */
  const ajansta = useAjansta(anahtar, tur);
  const takip = useMemo(() => {
    const v = ajansta.veri;
    return takipListesi(items, {
      istekler: v?.istekler || [], isler: v?.isler || [], tepsiOnaylar: v?.tepsiOnaylar ?? null, kararAnahtari: v?.kararAnahtari ?? null,
      oneriler: ajan?.oneriler || v?.oneriler || [], kararlar: ajan?.kararlar || v?.kararlar || {}
    });
  }, [items, ajansta.veri, ajan]);
  const takipBul = useMemo(() => new Map(takip.map(t => [t.kaynak, t])), [takip]);
  const takipIstekler = takip.filter(t => t.tur === 'istek');
  const adaylar = useMemo(() => bekleyenAdaylar(items), [items]);
  const gun = bugun();

  // ---------------------------------------------------------------- onay bilgisi yazma

  /** Ajan işlerinin kararını ajansın deposuna yazar ve ekranda hemen gösterir */
  const ajanaYaz = async (degisim: Record<string, OneriKarari | null>) => {
    if (!anahtar) throw new Error('bu tarayıcıda GitHub anahtarı yok');
    const kararlar = await kararYaz(anahtar, degisim);
    setAjan(a => (a ? { ...a, kararlar } : a));
  };

  /**
   * Onay bilgilerini yazar: ajan işleri ajansın deposuna, gerisi kkm_ayar'a;
   * silinmiş önerilerin eski bilgisi düşer
   */
  const yaz = async (degisim: Record<string, OnayKaydi | null>) => {
    const ajanDegisim: Record<string, OneriKarari | null> = {};
    const kkmDegisim: Record<string, OnayKaydi | null> = {};
    for (const [k, v] of Object.entries(degisim)) {
      if (k.startsWith('ajan:')) ajanDegisim[k.slice(5)] = v ? { ...v } : null;
      else kkmDegisim[k] = v;
    }
    if (Object.keys(ajanDegisim).length) await ajanaYaz(ajanDegisim);
    if (!Object.keys(kkmDegisim).length) return {};
    const adayVar = new Set(adaylar.map(a => oneriAnahtari(a.id)));
    const r = onaylariYaz(items, kkmDegisim, k => !k.startsWith('oneri:') || adayVar.has(k));
    if (r.guncel) await onUpdateItem(r.guncel);
    else if (r.yeni) await onAddItem(r.yeni);
    return r;
  };

  /** Kaydın hemen yazılmış hâliyle öğeler (ajansa gidecek tepsi için) */
  const yazilmisItems = (r: { guncel?: Item; yeni?: Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'> }): Item[] => {
    if (r.guncel) return items.map(i => (i.id === r.guncel!.id ? r.guncel! : i));
    if (r.yeni) return [...items, { ...r.yeni, id: 'kkm_ayar_yeni', createdAt: Date.now(), updatedAt: Date.now(), userId: '' } as Item];
    return items;
  };

  // ---------------------------------------------------------------- satırlar

  // Kaynakların işleri her açılışta yeniden kurulur; liste küçük olduğu için önbellek yok
  const satirlar: Satir[] = (() => {
    const simdi = Date.now();
    const liste: Satir[] = [];

    for (const is of isler.bekleyen) {
      liste.push({
        anahtar: isAnahtari(is), kaynak: 'is', baslik: is.ad, konu: 'diger', zaman: simdi,
        govde: <p className={`text-[14px] leading-relaxed ${IKINCIL}`}>{isler.raporlar[is.id] ?? is.aciklama}</p>,
        uygula: { ad: 'Yap', calistir: async () => { await isler.calistir(is); } }
      });
    }

    for (const a of adaylar) {
      const oz = oneri.ozet(a);
      liste.push({
        anahtar: oneriAnahtari(a.id), kaynak: 'oneri', baslik: a.title, konu: 'viki',
        zaman: a.createdAt, zamanYazi: neZaman(a.createdAt),
        gorsel: oz.gorsel,
        govde: oneri.govde(a, true),
        uygula: oneri.uygula(a), yolla: true,
        kaliciSil: async () => { await oneri.sil(a); }
      });
    }

    for (const o of ajan?.oneriler || []) {
      const k = ajanAnahtari(o.id);
      const karar = ajan?.kararlar[o.id];
      if (karar?.durum === 'uygula') continue;
      const zaman = Date.parse(o.tarih) || simdi;
      liste.push({
        anahtar: k, kaynak: 'ajan', rozet: disAracAdi(o.ajan) || undefined, baslik: o.baslik, konu: ajanOnerisiKonusu(o), zaman, zamanYazi: neZaman(zaman),
        gorsel: o.baglanti && GORSEL_ADRESI.test(o.baglanti) ? o.baglanti : undefined,
        // "Yapamadım" diyen işte yeniden yap anlamsız: eksik yetenek gelmeden aynı sonuç çıkar
        yolla: o.tur !== 'eksik',
        govde: (
          <>
            <p className={`text-[14px] leading-relaxed ${IKINCIL}`}>
              <b className={YAZI}>{kimdeAdi(o.ajan)}</b>{o.ozet ? ` · ${o.ozet}` : ''}
            </p>
            {/* 13 Kasım: işin metni, görseli ve soruları burada; GitHub'a gitmeden */}
            <AjanIsiIcerigi o={o} anahtar={anahtar || ''} onCevapla={async cevaplar => {
              const not = (o.sorular || []).filter(s => cevaplar[s.id]).map((s, n) => `${n + 1}. ${s.soru} → ${cevaplar[s.id]}`).join('\n');
              await ajanaYaz({ [o.id]: { durum: 'duzenle', zaman: Date.now(), not, cevaplar } });
            }} />
            {o.baglanti && (
              <a href={o.baglanti} target="_blank" rel="noreferrer"
                className={o.tur === 'pr' || o.tur === 'drive' ? DUGME_SADE : `inline-flex items-center gap-1 text-[13px] ${IKINCIL} underline hover:text-[#F26B6F]`}>
                <ExternalLink className="w-3 h-3" /> {o.tur === 'pr' ? 'PR\'ı aç' : o.tur === 'drive' ? 'Belgeyi aç' : 'GitHub\'da aç'}
              </a>
            )}
            {o.tur === 'pr' && <p className={`text-[13px] ${IKINCIL}`}>Uygula bu PR'ı birleştirir (önce sorar).</p>}
            {o.tur === 'eksik' && <p className={`text-[13px] ${IKINCIL}`}>Ajan bunu yapamadı; hazırlığı yaptı. "Gördüm" deyince listeden kalkar, ajanın kartında durmaya devam eder.</p>}
          </>
        ),
        uygula: {
          ad: o.tur === 'pr' ? 'Birleştir' : o.tur === 'eksik' ? 'Gördüm' : 'Onayla',
          calistir: async () => {
            let sonuc: string | undefined;
            if (o.tur === 'pr' && o.baglanti) {
              if (!window.confirm(`"${o.baslik}" PR'ı birleştirilsin mi? Bu geri alınamaz.`)) throw new Error('vazgeçildi');
              sonuc = await prBirlestir(anahtar || '', o.baglanti);
            }
            await ajanaYaz({ [o.id]: { durum: 'uygula', zaman: Date.now(), ...(sonuc ? { sonuc } : {}) } });
          }
        }
      });
    }

    const d = kararlar.dosya;
    const { cakismali } = kararlar;
    if (anahtar && d && typeof d === 'object' && 'islemler' in d && kararlar.hazir && !kararlar.sonuc && cakismali.length && !kararlar.islemler.length) {
      // 3 Aralık: dosyadaki kararların hepsi çakışmalı; Uygula yok, sayılmaz, ajans çözecek
      const k = kararAnahtari(d);
      const zaman = Date.parse(d.olusturuldu) || simdi;
      liste.push({
        anahtar: k, kaynak: 'karar', zaman, zamanYazi: neZaman(zaman), cozumBekliyor: true,
        konu: kararKonulari(cakismali.map(c => c.islem.tur))[0],
        baslik: `Ajansın kararları: ${cakismali.length} çakışma, ajans çözecek`,
        govde: <CakismaKutusu cakismali={cakismali} tek />,
        uygula: null
      });
    }
    if (anahtar && d && typeof d === 'object' && 'islemler' in d && kararlar.islemler.length && !kararlar.sonuc) {
      const k = kararAnahtari(d);
      const zaman = Date.parse(d.olusturuldu) || simdi;
      const { silSayisi, yazSayisi, kitapSayisi, oyunSayisi, donemSayisi, ilhamSayisi } = kararlar;
      liste.push({
        anahtar: k, kaynak: 'karar', zaman, zamanYazi: neZaman(zaman),
        konu: kararKonulari([...kararlar.islemler, ...cakismali.map(c => c.islem)].map(i => i.tur))[0],
        baslik: `Ajansın kararları: ${kararlar.islemler.length} iş`,
        govde: (
          <>
            <p className={`text-[14px] ${IKINCIL}`}>
              {[silSayisi ? `${silSayisi} öneri tepsiden silinecek` : '', yazSayisi ? `${yazSayisi} düzeltme vikiye işlenecek` : '', kitapSayisi ? `${kitapSayisi} bölüm Kitap'a yazılacak` : '', oyunSayisi ? `${oyunSayisi} yazı Oyunlar'a işlenecek` : '', donemSayisi ? `${donemSayisi} dönem zaman çizgisine işlenecek` : '', ilhamSayisi ? `${ilhamSayisi} kayıt İlham ve kaynaklar'a eklenecek` : ''].filter(Boolean).join(', ')}.
              {' '}{cakismali.length
                ? `Uygula bu ${kararlar.islemler.length} kararı işler; çakışmalı ${cakismali.length} karar atlanır. Makbuz ajansın deposuna düşer.`
                : 'Uygula hepsini birden işler; makbuz ajansın deposuna düşer.'}
            </p>
            <ul className={`${KUTU} space-y-1.5 max-h-72 overflow-y-auto`}>
              {kararlar.islemler.map(i => (
                <li key={i.kimlik}>
                  <span className="font-semibold">{ISLEM_ADI[i.tur]}:</span> {i.baslik}
                  {(i.tur === 'alanaYaz' || i.tur === 'takmaAdEkle' || i.tur === 'metneEkle' || i.tur === 'metniDegistir') && <> → <b>{i.deger}</b></>}
                  {i.tur === 'gorselEkle' && <> → <img src={i.deger} alt="" loading="lazy" className="inline-block h-10 max-w-20 object-cover rounded align-middle" /> <b>{i.deger}</b></>}
                  {i.tur === 'alaniDegistir' && <> → <b>{i.alan}: {i.eski ? `${i.eski} → ` : ''}{i.deger}</b></>}
                  {i.tur === 'eskiAlan' && <> → <b>{i.alan}: {i.eski ? `${i.eski} → ` : ''}{i.deger || 'boşaltılır'}</b></>}
                  {(i.tur === 'takmaAdSil' || i.tur === 'metindenSil') && <> → <b className="line-through">{i.tur === 'takmaAdSil' ? i.deger : i.eski}</b></>}
                  {i.tur === 'bagSil' && <> → <b className="line-through">{i.kaynak} · {i.bag} · {i.hedef}{i.ikiYonlu ? ' (iki tarafta)' : ''}</b></>}
                  {i.tur === 'bagKur' && <> → <b>{i.kaynak} · {i.bag} · {i.hedef}{i.ikiYonlu ? ' (iki tarafta)' : ''}</b></>}
                  {i.tur === 'yeniMadde' && <> · <b>{TYPE_LABELS[maddeTuru(i.maddeTur)!] || i.maddeTur}</b>{i.metin ? <> → {i.metin}</> : null}{i.baglar?.length ? <> · bağlar: {i.baglar.map(b => `${b.bag} ${b.hedef}`).join(', ')}</> : null}</>}
                  {i.tur === 'kitapBolumu' && <> → <b>{kitapBolumuOnizleme(items, i)}</b></>}
                  {(i.tur === 'oyunKarti' || i.tur === 'gddBolumu') && <> → <b>{oyunKarariOnizleme(items, i)}</b></>}
                  {i.tur === 'donem' && <> → <b>{donemOnizleme(donemleriOku(items), i)}</b></>}
                  {(i.tur === 'bolumYaz' || i.tur === 'bolumSil' || i.tur === 'gercekYer' || i.tur === 'alaniBosalt') && <> → <b>{vikiKarariOnizleme(items, i)}</b></>}
                  {i.tur === 'baslikDegistir' && <> → <b>{baslikKarariOnizleme(items, i)}</b></>}
                  {i.tur === 'kitapBirlestir' && <> → <b>{kitapBirlestirOnizleme(items, i)}</b></>}
                  {i.tur === 'bolumTasi' && <> → <b>{bolumTasiOnizleme(items, i)}</b></>}
                  {i.tur === 'kitapBolumuSil' && <> → <b>{kitapBolumuSilOnizleme(items, i)}</b></>}
                  {i.tur === 'ilhamEkle' && <> → <b>{ilhamKarariOnizleme(items, i)}</b></>}
                  <span className={`block text-[13px] ${IKINCIL}`}>{i.neden}</span>
                </li>
              ))}
            </ul>
            {cakismali.length > 0 && <CakismaKutusu cakismali={cakismali} />}
          </>
        ),
        uygula: { ad: 'Uygula', calistir: () => kararlar.uygula() }, yolla: true
      });
    }

    return liste.sort((x, y) => y.zaman - x.zaman);
  })();

  const nerede = (s: Satir): Gorunum => gorunum(kayitlar[s.anahtar], gun);
  const listede = satirlar.filter(s => nerede(s) === 'liste' && !s.cozumBekliyor);
  const bekletilen = satirlar.filter(s => nerede(s) === 'bekletilen');
  const gecmis = satirlar.filter(s => nerede(s) === 'arsiv' || nerede(s) === 'gizli');
  // Yeni hâli onaya düşmüş olan eski satır hiçbir yerde görünmez (takip listesinde yok)
  const ajanstaki = satirlar.filter(s => (nerede(s) === 'ajansta' && takipBul.has(s.anahtar)) || (s.cozumBekliyor && nerede(s) === 'liste'));

  // ---------------------------------------------------------------- Yapılacaklar'dan gelenler

  const tabloda = useMemo(() => {
    const l = okunan.satirlar ?? [];
    return {
      senden: l.filter(s => sendenBekliyorMu(s)),
      bekleyen: l.filter(s => bekletiliyorMu(s)),
      // Yalnız Kemal'in gönderdikleri; ajansın bütün işleri Yapılacaklar'da
      ajansta: l.filter(s => s.sent && satirYeri(s) === 'gonder' && gonderiKovasi(s) !== 'park'),
      gecmis: (kumeler(l, 'kapandi', { ara: '', durum: '', faz: '', bolum: '' })[0]?.satirlar ?? []).slice(0, GECMIS_SAYISI)
    };
  }, [okunan.satirlar]);

  // ---------------------------------------------------------------- düğmeler

  const calistir = async (ad: string, is: () => Promise<{ metin: string; geri?: () => void } | void>) => {
    setCalisan(ad);
    setMesaj(null);
    try {
      const m = await is();
      if (m) setMesaj(m);
    } catch (e) {
      setMesaj({ metin: hataYazi(e) === 'vazgeçildi' ? 'Vazgeçildi; hiçbir şey değişmedi.' : `Olmadı: ${hataYazi(e)}. Tekrar basabilirsin.` });
    } finally { setCalisan(null); }
  };

  /** Cevaplanan satırdan sonra açılacak olan; kalmadıysa liste */
  const sonrakiniAc = (anahtar: string) => {
    const i = ogeler.findIndex(o => o.anahtar === anahtar);
    setAcik((ogeler[i + 1] ?? ogeler[i - 1])?.anahtar ?? null);
    setAranan(null);
  };

  const geriAl = (s: Satir) => void calistir(s.anahtar, async () => {
    await yaz({ [s.anahtar]: null });
    setSekme('senden');
    setAcik(s.anahtar);
    return { metin: `"${s.baslik}" listeye döndü.` };
  });

  const uygula = (s: Satir) => void calistir(s.anahtar, async () => {
    if (!s.uygula) return;
    await s.uygula.calistir();
    if (s.kaynak !== 'ajan' && kayitlar[s.anahtar]) await yaz({ [s.anahtar]: null });
    sonrakiniAc(s.anahtar);
    return s.kaynak === 'oneri' ? undefined : { metin: s.kaynak === 'ajan' ? `"${s.baslik}" onaylandı; Kems gereğini yapar.` : `${s.baslik}: yapıldı.` };
  });

  /** Kayda yazılan karar; geri alınabilir */
  const karar = (s: Satir, k: OnayKaydi, metin: string) => void calistir(s.anahtar, async () => {
    await yaz({ [s.anahtar]: k });
    sonrakiniAc(s.anahtar);
    return { metin, geri: () => geriAl(s) };
  });
  const gerekmiyor = (s: Satir) => karar(s, { durum: s.kaynak === 'oneri' ? 'arsiv' : 'silindi', zaman: Date.now() }, `"${s.baslik}" listeden kalktı.`);
  const haftaya = (s: Satir) => {
    const tarih = gunEkle(gun, 7);
    karar(s, { durum: 'bekle', tarih, zaman: Date.now() }, `"${s.baslik}" ${tarihYaz(tarih)} günü yeniden gelecek.`);
  };

  const kaliciSil = (s: Satir) => void calistir(s.anahtar, async () => {
    await s.kaliciSil?.();
    if (kayitlar[s.anahtar]) await yaz({ [s.anahtar]: null });
    setSilSor(null);
    return { metin: `"${s.baslik}" silindi.` };
  });

  /**
   * KKM kaydına yazılan notları tepsiyle ajansa gönderir (ajan işlerinin notu
   * zaten ajansın dosyasında). Dönen yazı mesajın ikinci yarısıdır.
   */
  const tepsiyleGonder = async (r: { guncel?: Item; yeni?: Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'> }): Promise<string> => {
    if (!anahtar) return 'Bu tarayıcıda GitHub anahtarı olmadığı için ajansa gitmedi; Ajans bağlantısı\'nda anahtar girince "Tepsiyi ajansa gönder" ile gider.';
    try {
      await tepsiyiGonder(anahtar, tepsiDosyasi(yazilmisItems(r)));
      setTur(t => t + 1); // aşama için tepsiyi yeniden oku
      return 'Tepsiyle ajansa gitti; ajans bir sonraki çalışmasında ele alır.';
    } catch (e) {
      return `Ama ajansa gönderilemedi (${hataYazi(e)}); Ajans bağlantısı → "Tepsiyi ajansa gönder"le yeniden dene.`;
    }
  };

  /** Not ya da "olduğu gibi yeniden yap": iş ajansa döner, yeni hâli buraya gelir */
  const ajansaVer = (s: Satir, not: string) => void calistir(s.anahtar, async () => {
    const r = await yaz({ [s.anahtar]: { durum: 'duzenle', not, zaman: Date.now() } });
    sonrakiniAc(s.anahtar);
    const gitti = s.kaynak === 'ajan' ? 'Yeni hâli buraya gelecek.' : await tepsiyleGonder(r);
    return { metin: `Notun ajansa yazıldı. ${gitti}`, geri: () => geriAl(s) };
  });

  const tabloIslem = (s: YapilacakSatiri, d: SatirDegisikligi, metin: string) => {
    const kimlik = satirKimligi(s);
    const simdiki = tablo.durum().tablo?.satirlar.find(x => satirKimligi(x) === kimlik) || s;
    const geri = tersi(simdiki, d);
    sonrakiniAc(tabloAnahtari(s));
    tablo.satir(kimlik, d, true);
    setMesaj({ metin, geri: () => { tablo.satir(kimlik, geri, true); setMesaj(null); setSekme('senden'); setAcik(tabloAnahtari(s)); } });
  };

  // ---------------------------------------------------------------- görünüm

  const mesgul = !!calisan;
  const altSatir = (dugmeler: React.ReactNode) => <div className="mt-5 pt-2 flex flex-wrap gap-x-5 border-t border-[#CFC5B4]/60 dark:border-[#3A3A3A]">{dugmeler}</div>;

  const onayOgesi = (s: Satir, yer: Sekme): Oge => {
    const k = kayitlar[s.anahtar];
    const asama = takipBul.get(s.anahtar);
    const alt = [KONU_ADI[s.konu], yer === 'ajansta' ? (asama ? asamaAdi(asama) : 'ajans çözecek') : yer === 'bekleyen' && k?.tarih ? tarihYaz(k.tarih) : yer === 'gecmis' ? 'gerekmedi' : 'onay'].join(', ');
    return {
      anahtar: s.anahtar, baslik: s.baslik, alt, ust: [alt, s.rozet, s.zamanYazi].filter(Boolean).join(', '),
      resim: s.gorsel && <KucukResim adres={s.gorsel} anahtar={anahtar || ''} className="w-14 h-14 shrink-0 rounded-xl object-cover" />,
      ayrinti: () => (
        <>
          <div className="space-y-4">
            {asama && yer === 'ajansta' && <TakipGovdesi s={asama} />}
            <div className="space-y-3">{s.govde}</div>
            {k?.durum === 'duzenle' && !asama && <p className={KUTU}><span className={`block text-[13px] ${IKINCIL}`}>Notun</span>{[...(k.secenekler || []), k.not].filter(Boolean).join(' · ')}</p>}
            {yer === 'senden' && (
              <>
                {s.uygula && <button type="button" disabled={mesgul} onClick={() => uygula(s)} className={`${DUGME_ANA} max-sm:w-full`}>{calisan === s.anahtar ? 'Yapılıyor…' : s.uygula.ad}</button>}
                <NotKutusu sade yer="Ne değişsin, yaz" etiket={`${s.baslik}: notun`} mesgul={mesgul} onGonder={n => ajansaVer(s, n)} />
              </>
            )}
            {yer !== 'senden' && !s.cozumBekliyor && <button type="button" disabled={mesgul} onClick={() => geriAl(s)} className={DUGME_SADE}>Listeye geri al</button>}
          </div>
          {yer === 'senden' && altSatir(
            <>
              <button type="button" disabled={mesgul} onClick={() => haftaya(s)} className={SESSIZ}>Haftaya hatırlat</button>
              {s.yolla && <button type="button" disabled={mesgul} onClick={() => ajansaVer(s, AJANSA_YOLLA_NOTU)} className={SESSIZ}>Yeniden yapılsın</button>}
              <button type="button" disabled={mesgul} onClick={() => gerekmiyor(s)} className={SESSIZ}>Artık gerekmiyor</button>
            </>
          )}
          {yer === 'gecmis' && s.kaliciSil && altSatir(silSor === s.anahtar
            ? <><button type="button" disabled={mesgul} onClick={() => kaliciSil(s)} className={`${SESSIZ} !text-[#D6484C] dark:!text-[#F26B6F] font-semibold`}>Evet, sil; geri gelmez</button><button type="button" onClick={() => setSilSor(null)} className={SESSIZ}>Vazgeç</button></>
            : <button type="button" disabled={mesgul} onClick={() => setSilSor(s.anahtar)} className={SESSIZ}>Kalıcı sil</button>)}
        </>
      )
    };
  };

  const tabloOgesi = (s: YapilacakSatiri, yer: Sekme): Oge => {
    const konu = s.cat !== 'W' && BOLUM_ADLARI[s.cat] || 'Kems Company';
    const alt = `${konu}, ${yer === 'senden' ? tabloTuru(s) : yer === 'bekleyen' ? tarihYaz(s.hatirlat!) : yer === 'ajansta' ? (s.takenBy ? `${ustlenenAdi(s.takenBy)} aldı` : 'sırada') : 'kapandı'}`;
    return {
      anahtar: tabloAnahtari(s), baslik: s.title, alt, ust: `${alt}, ${s.code}`,
      resim: yer === 'senden' && gorseliVarMi(s) && <SatirGorseli s={s} className="w-14 h-14 shrink-0 rounded-xl object-cover" />,
      ayrinti: () => (
        <>
          <TabloAyrintisi s={s}>
            {yer === 'senden' && (
              <>
                {yalnizAdimMi(s) && <button type="button" onClick={() => tabloIslem(s, durumDegisikligi(s, 'bitti', new Date()), 'Yaptın; iş ajansa döndü.')} className={`${DUGME_ANA} max-sm:w-full`}>Yaptım</button>}
                <CevapDugmeleri s={s} onIslem={d => tabloIslem(s, d, 'Cevabın ajansa gitti.')} />
                <div className="yt onay-ek"><GorselEki satir={s} yuklenen={t.gorseller.filter(g => g.kimlik === satirKimligi(s))} /></div>
              </>
            )}
            {yer === 'bekleyen' && <button type="button" onClick={() => tabloIslem(s, { hatirlat: '' }, 'Listene döndü.')} className={DUGME_SADE}>Listeye geri al</button>}
            {yer === 'ajansta' && <button type="button" onClick={() => tabloIslem(s, { ...geriAlDegisikligi(), bucket: 'kemal' }, 'Listene döndü.')} className={DUGME_SADE}>Cevabımı geri al</button>}
            {yer === 'gecmis' && <button type="button" onClick={() => onYapilacaklar(s.code)} className={DUGME_SADE}>Yapılacaklar'da aç</button>}
          </TabloAyrintisi>
          {yer === 'senden' && altSatir(
            <>
              <button type="button" onClick={() => tabloIslem(s, haftayaHatirlat(new Date()), 'Haftaya yeniden gelecek.')} className={SESSIZ}>Haftaya hatırlat</button>
              <button type="button" onClick={() => tabloIslem(s, durumDegisikligi(s, 'sil', new Date()), 'Listeden kalktı.')} className={SESSIZ}>Artık gerekmiyor</button>
            </>
          )}
        </>
      )
    };
  };

  /** En yenisi üstte; yaşı bilinmeyen satır en altta */
  const karistir = (l: Satir[], t: YapilacakSatiri[], yer: Sekme): Oge[] => [
    ...l.map(s => ({ an: s.zaman, o: onayOgesi(s, yer) })), ...t.map(s => ({ an: sonDokunus(s) ?? 0, o: tabloOgesi(s, yer) }))
  ].sort((a, b) => b.an - a.an).map(x => x.o);
  const istekOgesi = (i: TakipSatiri): Oge => ({ anahtar: `takip:${i.kaynak}`, baslik: i.baslik, alt: `İsteğin, ${asamaAdi(i)}`, ayrinti: () => <TakipGovdesi s={i} /> });

  const liste: Record<Sekme, Oge[]> = {
    senden: karistir(listede, tabloda.senden, 'senden'),
    ajansta: [...karistir(ajanstaki, tabloda.ajansta, 'ajansta'), ...takipIstekler.map(istekOgesi)],
    bekleyen: karistir(bekletilen, tabloda.bekleyen, 'bekleyen'),
    gecmis: karistir(gecmis, tabloda.gecmis, 'gecmis')
  };
  const ogeler = liste[sekme];
  const arananYeri = aranan ? SEKMELER.find(x => liste[x.id].some(o => o.anahtar === aranan))?.id : undefined;
  useEffect(() => {
    if (!arananYeri) return;
    setSekme(arananYeri);
    setAcik(aranan);
    setAranan(null);
  }, [arananYeri]); // eslint-disable-line react-hooks/exhaustive-deps

  const d = kararlar.dosya;
  /**
   * Ajansın dosyaları okunamadıysa (3 Aralık, Kemal: liste boş görünüyordu, GitHub okuma sınırı ya da izin):
   * her sekmede listenin üstünde tek satır; boş liste "hepsi tamam" demez
   */
  const ajansHatasi = anahtar ? okumaHatasiYazisi(ajan?.hata || ajansta.hata, d && typeof d === 'object' && 'hata' in d ? d.hata : undefined) : null;
  const tabloHatasi = anahtar && (okunan.eski || (!okunan.satirlar && !okunan.neden?.includes('okunuyor') ? okunan.neden : undefined));
  const okumaHatasi = [ajansHatasi && `Ajansın dosyaları okunamadı: ${ajansHatasi}.`, tabloHatasi].filter(Boolean).join(' ');
  const okunuyor = !!anahtar && (ajanOkunuyor || ajan === null || d === 'yukleniyor' || (!okunan.satirlar && !tabloHatasi));
  const yenile = () => { ajansOnbelleginiTemizle(); setTur(n => n + 1); };
  const bildirim = t.kayit === 'hata' ? { metin: `Cevabın gönderilemedi: ${t.kayitHatasi}. Bu tarayıcıda duruyor.` } : mesaj ?? (oneri.rapor ? { metin: oneri.rapor } : null);
  const mesajiKapat = () => { setMesaj(null); oneri.setRapor(null); };

  return (
    <div className="space-y-4 lg:space-y-5 max-w-[1180px] mx-auto animate-in fade-in duration-300">
      <div className="flex items-end border-b border-[#CFC5B4] dark:border-[#3A3A3A]">
        <div role="tablist" aria-label="Onay bekleyenler" className="flex-1 min-w-0 flex gap-5 lg:gap-7 overflow-x-auto [scrollbar-width:none]">
          {SEKMELER.map(x => (
            <button key={x.id} type="button" role="tab" aria-selected={sekme === x.id} onClick={() => { setSekme(x.id); setAcik(null); setAranan(null); setSilSor(null); }}
              className={`shrink-0 min-h-12 text-[15px] font-medium whitespace-nowrap border-b-[3px] cursor-pointer ${sekme === x.id ? `border-[#F26B6F] ${YAZI}` : `border-transparent ${IKINCIL} hover:text-[#0E1C4F] dark:hover:text-white`}`}>
              {x.ad}{x.id !== 'gecmis' && liste[x.id].length > 0 && <span className={`ml-2 tabular-nums ${IKINCIL}`}>{liste[x.id].length}</span>}
            </button>
          ))}
        </div>
        <button type="button" onClick={yenile} disabled={okunuyor} aria-label="Yenile" title="Yenile" className={`w-11 h-12 shrink-0 grid place-items-center cursor-pointer ${IKINCIL}`}><RefreshCw className={`w-4 h-4 ${okunuyor ? 'animate-spin' : ''}`} /></button>
      </div>

      {/* Telefonda listenin üstünde yer açar (hiçbir düğmeyi örtmez), bilgisayarda listenin altında durur */}
      {bildirim && (
        <div role="status" className="lg:fixed z-30 lg:bottom-6 lg:left-[272px] lg:w-[340px] flex items-center gap-4 pl-4 pr-3 py-1 rounded-[13px] bg-[#0E1C4F] dark:bg-[#ECECEA] text-[#F3EFE8] dark:text-[#1C1C1C] text-[14px] leading-snug shadow-lg">
          <span className="flex-1 min-w-0 py-2 break-words">{bildirim.metin}</span>
          {t.kayit === 'hata' ? <button type="button" onClick={() => void tablo.yaz()} className="shrink-0 min-h-11 font-semibold cursor-pointer">Yeniden dene</button>
            : 'geri' in bildirim && bildirim.geri ? <button type="button" disabled={mesgul} onClick={bildirim.geri} className="shrink-0 min-h-11 font-semibold cursor-pointer">Geri al</button> : null}
          {t.kayit !== 'hata' && <button type="button" onClick={mesajiKapat} aria-label="Kapat" className="shrink-0 w-9 h-11 grid place-items-center cursor-pointer"><X className="w-4 h-4" /></button>}
        </div>
      )}

      {okumaHatasi && (
        <div role="alert" className={`flex flex-wrap items-center gap-x-5 px-4 py-2 rounded-[13px] text-[14px] leading-snug ${IC_KUTU} ${YAZI}`}>
          <span className="flex-1 min-w-0 basis-60 py-1">{okumaHatasi} Liste eksik olabilir.</span>
          <button type="button" disabled={okunuyor} onClick={yenile} className="min-h-11 font-semibold cursor-pointer disabled:opacity-60">{okunuyor ? 'Okunuyor…' : 'Yeniden dene'}</button>
          <button type="button" onClick={onAjans} className="min-h-11 cursor-pointer">Ajans bağlantısı</button>
        </div>
      )}
      {!anahtar && (
        <section className={`${KART} space-y-3`}>
          <p className={`text-[14px] leading-relaxed ${YAZI}`}>Bu tarayıcıda Ajans bağlantısı yok; sorular ve ajanların işleri okunamıyor. Bir kez girilir.</p>
          <button type="button" onClick={onAjans} className={DUGME_SADE}>Ajans bağlantısı</button>
        </section>
      )}
      {/* Ajansın kararları yeni uygulandıysa sonucu */}
      {sekme === 'senden' && kararlar.sonuc && (
        <section className={`${KART} space-y-3`}>
          <p className={`text-[14px] leading-relaxed ${YAZI}`}>
            <Check className="inline w-4 h-4 text-[#2F7A45] dark:text-[#9FD3A9]" /> Ajansın kararları: {kararlar.sonuc.u.uygulanan.length} işlendi
            {kararlar.sonuc.u.atlanan.length ? `, ${kararlar.sonuc.u.atlanan.length} atlandı (${[...new Set(kararlar.sonuc.u.atlanan.map(a => a.neden))].join('; ')})` : ''}.
          </p>
          {kararlar.sonuc.makbuz && <a href={kararlar.sonuc.makbuz} target="_blank" rel="noreferrer" className={`${DUGME_SADE} gap-1.5`}><ExternalLink className="w-4 h-4" /> Makbuz</a>}
          {kararlar.sonuc.makbuzHata && <p className={`text-[14px] ${YAZI}`}>Makbuz yazılamadı ({kararlar.sonuc.makbuzHata}); ajansa "uyguladım" diye haber ver.</p>}
        </section>
      )}

      {ogeler.length ? <IkiSutun key={sekme} ogeler={ogeler} acik={acik} onAc={k => { setAcik(k); setAranan(null); setSilSor(null); }} /> : anahtar && (
        <div className={`${KART} !py-16 text-center`}>
          {okunuyor || okumaHatasi ? <p className={`text-[15px] ${IKINCIL}`}>{okunuyor ? 'Okunuyor…' : 'Gösterilecek satır bulunamadı.'}</p>
            : sekme === 'senden' ? <><h2 className={`text-[22px] font-semibold ${YAZI}`}>Hepsi tamam</h2><p className={`mt-1 text-[15px] ${IKINCIL}`}>Senden beklenen bir şey kalmadı.</p></>
            : <p className={`text-[15px] ${IKINCIL}`}>{sekme === 'ajansta' ? 'Ajansta bekleyen işin yok.' : sekme === 'bekleyen' ? 'Beklettiğin bir şey yok.' : 'Geçmiş boş.'}</p>}
        </div>
      )}
      {sekme === 'senden' && isler.raporSatirlari.map(([id, r]) => <p key={id} className={`px-1 text-[13px] ${IKINCIL}`}>{r}</p>)}
      {sekme === 'gecmis' && anahtar && <button type="button" onClick={() => onYapilacaklar()} className={SESSIZ}>Daha eskisi Yapılacaklar'da</button>}
    </div>
  );
};

export default OnayBekleyenler;
