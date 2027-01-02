import React, { useEffect, useMemo, useState } from 'react';
import { SayfaBasi } from '../kabuk/SayfaBasi';
import { BolumBasligi, BosSatir, IlerlemeHalkasi, Rozet } from '../kabuk/Parcalar';
import {
  Plus, ChevronLeft, ChevronRight, UserPlus, Trash2, X, Check, Download, Lightbulb, Target, ArrowLeft, ArrowRight, Send, Layers, ArrowDown, Play, MoreHorizontal,
  Archive, Box, Building2, FileText, Flag, IdCard, Image as ImageIcon, Link2, Map as HaritaSimgesi, SlidersHorizontal, Sparkles
} from 'lucide-react';
import type { Item, AreaType } from '../../types';
import {
  ASAMALAR, oyunIsleri, gddBolumleri, GDD_BOLUMLERI, projeAsamasi, BOLUM_ACIKLAMASI,
  ADIM_SIRASI, bolumYapildi, FIKIR_KATEGORILERI,
  oyunFikirleri, oyunlar, oyunAdi, oyunKimligi, ILK_OYUN_ID,
  KUNYE_SATIRLARI, kunyeDegeri
} from './OyunSureci';
import NpcSihirbazi from './NpcSihirbazi';
import { OyunVitrini, OyunGorselVitrini } from './OyunVitrini';
import { OyunBelgeleri, useOyunBelgeleri } from './OyunBelgeleri';
import { AltSayfa, KIREMIT, SatirListesi, type SayfaSatiri } from './OyunParcalari';
import { OyunIkonlari, oyunIkonuBul, KLASOR as IKON_KLASORU } from './OyunIkonlari';
import { GddBolumu } from './GddBolumu';
import { DepoBelgesi } from './DepoBelgesi';
import { DepoErisimNotu } from '../DepoGorsel';
import { OyunAyarlari } from './OyunAyarlari';
import { YayinHazirligiSekmesi, YayinIlerlemesi } from './YayinHazirligi';
import { OyunBaglantilari, useBaglantilar } from './OyunBaglantilari';
import { KartKozmetikleri } from './KartKozmetikleri';
import { kartDeposuBul } from '../../lib/kartKozmetikleri';
import { ayarDosyasiVarMi } from '../../lib/oyunAyarlari';
import { DkLitePaneli } from './DkLitePaneli';
import { dkLiteMi } from '../../lib/dkLiteAyarlari';
import { AjansaGonder } from './AjansaGonder';
import { OyunAssetleri } from './OyunAssetleri';
import { BinaGalerisi } from './BinaGalerisi';
import { yasayanGorseller } from '../../lib/silinenGorseller';
import { EkranGoruntuleri } from './EkranGoruntuleri';
import { OyunKapagi } from './OyunKapagi';
import { OyunBugun } from './OyunBugun';
import { SurecEkrani } from './SurecEkrani';
import { sureciOku, type Surec as SurecDosyasi } from '../../lib/surecDosyasi';
import { useProjeKartlari } from '../ajans/useProjeKartlari';
import { useYapilacakSatirlari } from '../ajans/yapilacaklar/useSatirlar';
import { oyunBolumu, oyundaBekleyenler } from '../../lib/oyundaBekleyenler';
import { yayiniOkuOnbellekli, yayinOkunamadi } from '../../lib/yayinHazirligi';
import { BinaPlanlari } from './BinaPlanlari';
import { PlanGalerisi } from './PlanGalerisi';
import { MinigolfBolumleri } from './MinigolfBolumleri';
import { ORTAK_DEPO, ORTAK_KLASOR } from '../../lib/oyunAssetleri';
import { YOL_HARITASI_YOLLARI, oynaAdresi as oynanacakAdres } from '../../lib/depoBelgesi';
import { ayrilmayaIzinVar } from '../../lib/kaydedilmemis';
import { DIRLIK_MADDESI } from '../../lib/dirlikStadi';
import { DUGME_BOS, DUGME_LAC, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { oyunKimliginiOku } from '../../lib/oyunKimligi';

/**
 * Oyun: fikir ve süreç (1 Ekim). Kemal: "Oyun ekranı 7 ekran ama bir işe
 * yaramıyor, sadece tıklanıyor; nihai bir yere kayıt da belge de
 * oluşturmuyor". 15 Aralık (Kemal, yayın hazırlığı planı 4. adım): 9 sekme
 * (Minigolf'te 11) beşe indi, aynı bilginin kopyaları tek yerde toplandı:
 *
 *   Süreç     — 24 Aralık (Kemal; `SurecEkrani`): yedi faz alt alta. Yalnız deposunda docs/surec.json olan oyunda; Bugün, Yayın
 *               ve Eski süreç'in yerine geçer (hepsinin içeriği fazların içinde). Öbür oyunlarda aşağıdaki sekmeler.
 *   Bugün     — 22 Aralık (Kemal; eski Özet'in yerine, `OyunBugun`): neredeyiz, senden
 *               beklenen, dene; son değişenler, sırada, pullar altta kapalı
 *   Yayın     — Kemal'in bitmemiş payı üstte; ortak 40 madde (`YayinHazirligi`), mağaza rehberi ve
 *               ajansın oyun belgeleri (`OyunBelgeleri`) kapalı
 *   Görseller — son altı ekran görüntüsü (gerisi düğmeyle); kendi sayfalarında assetler, logo ve ilham; oyuna özel olanlar (Minigolf: Bölümler,
 *               Planlar ve çizimler · Imperial: Bina ve kat planları)
 *   Dosyalar  — 22 Aralık (eski Tasarım ve Ayarlar'ın yerine): oyunun ayarları, Cards Club'ın kozmetikleri,
 *               tasarım belgesi ve yol haritası (bölüm bölüm açılır), fikir notları, bağlantılar, künye ve
 *               tanıtım, eski süreç (KKM'deki adımlar ve işler; silinmez). Deposu olmayan oyunda süreç açık
 *
 * "Oyna" Bugün'de; PDF, NPC yarat, Ajansa gönder "…" menüsünde.
 * Her şey Kemal'in kayıtlarına yalnız düğmeyle yazılır (gdd_bolum, oyun_fikir,
 * oyun_is, oyun_tanitim). Oyunun kendisi ayrı depoda; oraya yalnız Oyunun ayarları'nın
 * ve kozmetiklerin "Oyuna gönder" düğmesi PR açar.
 */

type Sekme = 'bugun' | 'yayin' | 'gorsel' | 'dosya';
/** Dosyalar'da kendi sayfasında açılanlar */
type Dosya = 'ayar' | 'kozmetik' | 'belge' | 'yol' | 'fikir' | 'baglanti' | 'kunye' | 'surec';
/** Görseller'de kendi sayfasında açılanlar */
type GorselAlt = 'bolumler' | 'plan' | 'bina' | 'asset' | 'logo';
/** Mağaza rehberi oyunun deposunda (DK Lite: BENIOKU.md, Cards Club: README.md) */
const MAGAZA_REHBERI_YOLLARI = ['docs/magaza/BENIOKU.md', 'docs/magaza/README.md'];

type YeniKayit = Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & { id?: string };

export interface OyunStudyoProps {
  items: Item[];
  onAddItem: (item: YeniKayit) => Promise<void>;
  onUpdateItem: (item: Item) => Promise<void>;
  onSelectArea?: (area: AreaType, itemId?: string) => void;
  onDeleteItem?: (id: string) => Promise<void>;
  /** Başka sayfaya geçiş (Yapılacaklar'daki satır, Ajans bağlantısı) */
  onGit?: (hedef: string, ayrinti?: string) => void;
  /** Aramadan seçilen oyun ya da oyunun kaydı (fikir notu, eski iş, tasarım adımı); açılınca haber verilir */
  acilacak?: string | null;
  onAcildi?: () => void;
}

/** Fikir notu penceresi: başlık, kategori, not */
const FikirNotu: React.FC<{
  kayit?: Item;
  onKaydet: (v: { baslik: string; kategori: string; not: string }) => Promise<void>;
  onSil?: () => Promise<void>;
  onKapat: () => void;
}> = ({ kayit, onKaydet, onSil, onKapat }) => {
  const [baslik, setBaslik] = useState(kayit?.title || '');
  const [kategori, setKategori] = useState<string>(String((kayit?.metadata as any)?.kategori || 'Mekanik'));
  const [not, setNot] = useState(kayit?.notes || '');
  const [yaziliyor, setYaziliyor] = useState(false);
  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!baslik.trim() || yaziliyor) return;
    setYaziliyor(true);
    try { await onKaydet({ baslik: baslik.trim(), kategori, not: not.trim() }); onKapat(); } finally { setYaziliyor(false); }
  };
  const kutu = 'w-full text-[14px] bg-[#F3EFE8] dark:bg-[#1C1C1C] text-[#0E1C4F] dark:text-[#ECECEA] rounded-xl p-3 focus:outline-hidden focus:ring-2 focus:ring-[#F26B6F]/50';
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end lg:items-center justify-center" onClick={onKapat}>
      <form onSubmit={kaydet} onClick={e => e.stopPropagation()} className="w-full lg:max-w-lg rounded-t-2xl lg:rounded-2xl bg-[#FAF8F5] dark:bg-[#262626] p-5 space-y-4 max-h-[88vh] overflow-y-auto">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-[#D6484C] dark:text-[#F26B6F]" />
          <h3 className={`flex-1 text-[16px] font-bold ${YAZI}`}>{kayit ? 'Fikir notu' : 'Yeni fikir notu'}</h3>
          <button type="button" onClick={onKapat} aria-label="Kapat" className={`w-11 h-11 rounded-full flex items-center justify-center ${IKINCIL} cursor-pointer`}><X className="w-5 h-5" /></button>
        </div>
        <input autoFocus value={baslik} onChange={e => setBaslik(e.target.value)} placeholder="Fikir, tek satır…" className={kutu} />
        <div>
          <div className={`mb-2 text-[12px] font-bold uppercase tracking-[0.14em] ${IKINCIL}`}>Kategori</div>
          <div className="flex flex-wrap gap-1.5">
            {FIKIR_KATEGORILERI.map(k => (
              <button key={k} type="button" onClick={() => setKategori(k)} aria-pressed={kategori === k}
                className={`min-h-11 lg:min-h-0 px-3.5 py-1.5 rounded-full text-[13px] font-semibold border cursor-pointer ${kategori === k ? 'bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8] border-transparent' : `border-[#CFC5B4] dark:border-[#3A3A3A] ${YAZI}`}`}>
                {k}
              </button>
            ))}
          </div>
        </div>
        <textarea value={not} onChange={e => setNot(e.target.value)} rows={4} placeholder="Ayrıntı (isteğe bağlı)…" className={kutu} />
        <div className="flex items-center gap-2">
          {onSil && <button type="button" onClick={() => void onSil().then(onKapat)} className={`${DUGME_BOS} text-[#B23A40]`}><Trash2 className="w-3.5 h-3.5" /> Sil</button>}
          <span className="flex-1" />
          <button type="submit" disabled={!baslik.trim() || yaziliyor} className={DUGME_LAC}><Check className="w-3.5 h-3.5" /> Kaydet</button>
        </div>
      </form>
    </div>
  );
};

/**
 * Oyunlar listesindeki satır (15 Aralık "kompakt ve sade"; 22 Aralık, Kemal: Oyunlar planının 2. adımı):
 * ikon, ad, tek cümle, "Senden N iş", yayın çubuğu ve Oyna. Cümle ana sayfadaki Projeler'le aynı kayıttan (`useProjeKartlari`), yayın oyunun deposundan; `senden`
 * oyunun Bugün ekranındaki "Senden beklenen"le aynı sayı (tablo okunamadıysa ya da oyunun bölümü yoksa null).
 * Deposu olmayan oyunda KKM'deki aşama ve adım sayısı. Kayda bir şey yazılmaz.
 */
const OyunKarti: React.FC<{ items: Item[]; oyunId: string; kayit?: Item; durum: ReturnType<ReturnType<typeof useProjeKartlari>>; senden: number | null; onAc: () => void }> = ({ items, oyunId, kayit, durum, senden, onAc }) => {
  const ad = oyunAdi(kayit);
  const depo = String((kayit?.metadata as { depo?: string } | undefined)?.depo || '').trim();
  // Onaylı uygulama ikonu (30 Kasım): depodan ya da addan; yoksa kapak
  const ikon = oyunIkonuBul(depo || undefined, ad);
  // Ad Kemal'in künyede yazdığı; boşsa yalnız ekranda ikonun adı görünür (kayda yazılmaz)
  const gorunenAd = ad || ikon?.ad || '';
  const [adres, setAdres] = useState<string | undefined>(undefined);
  useEffect(() => {
    let iptal = false;
    setAdres(undefined);
    if (depo) void oyunKimliginiOku(depo).then(k => { if (!iptal) setAdres(k.oyunAdresi); });
    return () => { iptal = true; };
  }, [depo]);
  const oynaAdresi = depo ? oynanacakAdres(depo, adres) : null;
  // Deposu olmayan oyun: KKM'deki süreç (aşama, tasarım adımları)
  const asama = depo ? null : projeAsamasi(items, oyunId);
  const dolu = depo ? 0 : ADIM_SIRASI.filter(id => bolumYapildi(gddBolumleri(items, oyunId).find(k => (k.metadata as any)?.bolumId === id))).length;
  const durumYazisi = depo ? durum.kart?.simdi || durum.kart?.siradaki || durum.yerine : (asama ? asama.ad : 'Başlamadı');

  return (
    <li className="min-w-0 flex items-center gap-2 lg:gap-5 pr-3 lg:pr-4 border-b last:border-b-0 border-[#E4DCCD] dark:border-[#3A3A3A] hover:bg-[#F3EFE8]/70 dark:hover:bg-[#2F2F2F]">
      <button type="button" onClick={onAc} className="flex-1 min-w-0 py-3 pl-3 lg:pl-4 flex items-center gap-3 lg:gap-5 text-left cursor-pointer">
        {ikon
          ? <img src={`${IKON_KLASORU}/${ikon.dosya}-kucuk.webp`} alt="" width={192} height={192} loading="lazy" className="w-14 h-14 rounded-xl object-cover shrink-0" />
          : <OyunKapagi depo={depo || undefined} yedek={depo ? undefined : yasayanGorseller(kayit?.images)[0]} className="w-14 h-14 rounded-xl shrink-0" />}
        <span className="flex-1 min-w-0 lg:flex lg:items-center lg:gap-6">
          <span className="block lg:flex-1 min-w-0">
            <span className={`block text-[15px] font-bold leading-tight break-words ${gorunenAd ? YAZI : IKINCIL}`}>{gorunenAd || 'Adsız oyun · adı künyede yazılır'}</span>
            <span className={`block mt-0.5 text-[13px] leading-snug break-words ${IKINCIL}`}>{durumYazisi}{depo && durum.kart?.eski && ` · ${durum.kart.eski}`}</span>
          </span>
          <span className="mt-1.5 lg:mt-0 lg:w-[340px] shrink-0 flex items-center gap-3">
            {senden !== null && <span className={`shrink-0 lg:w-28 text-[12.5px] font-semibold whitespace-nowrap ${senden ? KIREMIT : IKINCIL}`}>{senden ? `Senden ${senden} iş` : 'Senden iş yok'}</span>}
            <span className="flex-1 min-w-0">
              {depo
                ? <YayinIlerlemesi depo={depo} />
                : <span className="flex items-center gap-2 min-w-0">
                    <span className="flex-1 min-w-0 h-2 rounded-full bg-[#E4DCCD] dark:bg-[#3A3A3A] overflow-hidden"><span className="block h-full bg-[#336659]" style={{ width: `${(dolu / ADIM_SIRASI.length) * 100}%` }} /></span>
                    <span className={`text-[12px] tabular-nums shrink-0 whitespace-nowrap ${IKINCIL}`}>{dolu}/{ADIM_SIRASI.length} adım</span>
                  </span>}
            </span>
          </span>
        </span>
      </button>
      {oynaAdresi
        ? <a href={oynaAdresi} target="_blank" rel="noreferrer" title="Oyun yeni sekmede açılır" aria-label={`${gorunenAd || 'Oyunu'} oyna`}
            className={`shrink-0 w-11 lg:w-[92px] min-h-11 lg:min-h-10 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CFC5B4] dark:border-[#3A3A3A] text-[13px] font-semibold ${YAZI} hover:border-[#F26B6F]`}>
            <Play className="w-4 h-4" /><span className="hidden lg:inline">Oyna</span>
          </a>
        : <span className="shrink-0 w-11 lg:w-[92px]" />}
    </li>
  );
};

/** Kayıtta yazan depo; yoksa boş */
const depoOku = (kayit?: Item) => String((kayit?.metadata as { depo?: string } | undefined)?.depo || '').trim();

/** Listenin üstündeki sayılar; okunana kadar "–" */
const Sayaclar: React.FC<{ l: Array<[string, number | null, boolean?]> }> = ({ l }) => (
  <dl className="rounded-t-xl bg-[#262626] border-b-2 border-[#F26B6F] px-4 py-2.5 grid grid-cols-4 lg:flex lg:gap-8">
    {l.map(([ad, n, vurgu]) => (
      <div key={ad} className="min-w-0 flex flex-col-reverse">
        <dt className="text-[12px] leading-tight text-[#C9C9C6]">{ad}</dt>
        <dd className={`text-[19px] font-bold leading-tight tabular-nums ${vurgu && n ? 'text-[#F26B6F]' : 'text-[#ECECEA]'}`}>{n ?? '–'}</dd>
      </div>
    ))}
  </dl>
);

/**
 * Oyunlar listesi (1 Ekim, Kemal: "Oyunlar listesi + künye"). 15 Aralık: kartlar
 * kompakt (`OyunKarti`); "Oyun belgeleri" her oyunun Yayın sekmesine, "Oyun ikonları"
 * Ortak assetler'e taşındı, Ortak assetler kartı tek satıra indi. Yeni oyun yalnız
 * Kemal adını yazıp "Ekle" deyince açılır. 22 Aralık: üstte sayılar, tek liste; "Ortak assetler"in
 * adı "Ortak dosyalar", "Yeni oyun" listenin sonunda.
 */
export const OyunStudyo: React.FC<OyunStudyoProps> = (p) => {
  const { items, onAddItem } = p;
  const liste = useMemo(() => oyunlar(items), [items]);
  const [oyunId, setOyunId] = useState<string | null>(null);
  const [yeniAd, setYeniAd] = useState<string | null>(null);
  const [ortakAcik, setOrtakAcik] = useState(false);
  /** Oyun açılınca Görseller'in ilk alt bölümü (Dirlik Stadı bölümünden minigolfün "Planlar ve çizimler"i) */
  const [ilkGorsel, setIlkGorsel] = useState<GorselAlt | undefined>(undefined);
  const yapilacak = useYapilacakSatirlari();
  const projeDurumu = useProjeKartlari(liste.map(o => depoOku(o.kayit)));
  /** Oyunun Kemal'de duran işi; Bugün ekranıyla aynı işlev. Üstteki "Senden iş" bunların toplamı. */
  const sendenler = useMemo(() => new Map(liste.map(o => {
    const bolum = oyunBolumu(depoOku(o.kayit), oyunAdi(o.kayit) || '');
    return [o.id, yapilacak.satirlar && bolum ? oyundaBekleyenler(yapilacak.satirlar, bolum).length || (yapilacak.eski ? null : 0) : null] as const;
  })), [liste, yapilacak]);
  const depolar = useMemo(() => liste.map(o => depoOku(o.kayit)).filter(Boolean).join('|'), [liste]);
  const [yayinda, setYayinda] = useState<number | null>(null);
  useEffect(() => {
    let iptal = false;
    setYayinda(null);
    void Promise.all(depolar.split('|').filter(Boolean).map(d => yayiniOkuOnbellekli(d))).then(l => {
      if (!iptal) setYayinda(depolar.split('|').filter(Boolean).some(yayinOkunamadi) ? null : l.filter(y => y?.maddeler.find(m => m.id === 'acik-yayin')?.durum === 'yapildi').length);
    });
    return () => { iptal = true; };
  }, [depolar]);
  /** Aramadan gelen kayıt: fikir notu penceresiyle, iş ve adım Dosyalar'daki eski süreçte açılır */
  const [ilkKayit, setIlkKayit] = useState<Item | undefined>(undefined);
  /** Aynı kayıt yeniden istenince oyun o kayıtla baştan açılsın */
  const [acilis, setAcilis] = useState(0);
  useEffect(() => {
    const k = p.acilacak ? items.find(i => i.id === p.acilacak) : undefined;
    const id = k && (k.type === 'oyun_tanitim' ? k.id : oyunKimligi(k));
    if (!k || !liste.some(o => o.id === id)) return;
    setOrtakAcik(false); setIlkGorsel(undefined);
    setIlkKayit(k.type === 'oyun_tanitim' ? undefined : k);
    setAcilis(n => n + 1);
    setOyunId(id!);
    p.onAcildi?.();
  }, [p.acilacak]); // eslint-disable-line react-hooks/exhaustive-deps
  const secili = oyunId ? liste.find(o => o.id === oyunId) : undefined;
  /** Minigolf oyunu (OyunEkrani'ndaki "Planlar ve çizimler" bölümüyle aynı tanıma) */
  const minigolf = liste.find(o => minigolfDeposuBul(o.kayit));
  const dirlikMaddesi = items.some(i => i.id === DIRLIK_MADDESI && !i.archived);

  if (secili) return <OyunEkrani key={`${secili.id}:${ilkKayit ? acilis : ''}`} {...p} oyunId={secili.id} ilkGorsel={ilkGorsel} ilkKayit={ilkKayit} onGeri={() => { if (!ayrilmayaIzinVar()) return; setOyunId(null); setIlkGorsel(undefined); setIlkKayit(undefined); window.scrollTo({ top: 0 }); }} />;

  // Ortak assetler (2 Kasım): birden fazla oyunda ve haritada kullanılanlar
  if (ortakAcik) return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <button type="button" onClick={() => { setOrtakAcik(false); window.scrollTo({ top: 0 }); }} className={DUGME_BOS}><ArrowLeft className="w-3.5 h-3.5" /> Oyunlar</button>
      <SayfaBasi baslik="Ortak dosyalar" />
      <p className={`text-[13px] ${IKINCIL}`}>Birden fazla yerde kullanılanlar: ortak bina kütüphanesi (KKM haritası ve oyunlar aynı modelleri kullanır), oyun ikonları, Kems Company imzası ve logolar, yazı tipi.</p>
      <button type="button" onClick={() => document.getElementById('dirlik-stadi-bolumu')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className={DUGME_BOS}>
        <ArrowDown className="w-3.5 h-3.5" /> Dirlik Stadı bölümü
      </button>
      {/* Oyun ikonları (15 Aralık'a kadar Oyunlar ana sayfasındaydı) */}
      <OyunIkonlari />
      <BinaGalerisi
        onVikideAc={dirlikMaddesi && p.onSelectArea ? () => p.onSelectArea!('duzada', DIRLIK_MADDESI) : undefined}
        onMinigolfPlanlari={minigolf ? () => { setOrtakAcik(false); setIlkGorsel('plan'); setOyunId(minigolf.id); window.scrollTo({ top: 0 }); } : undefined} />
      <BolumBasligi baslik="Ajansın ortak klasörü" />
      <OyunAssetleri depo={ORTAK_DEPO} kok={ORTAK_KLASOR} gizli kaynak="Ortak" ajan="merch-tasarimcisi" bosYazi="Ortak klasörde henüz görsel yok." />
    </div>
  );

  const yeniOyun = async (e: React.FormEvent) => {
    e.preventDefault();
    const ad = (yeniAd || '').trim();
    if (!ad) return;
    // İlk oyunun kaydı hiç açılmamış ve verisi de yoksa yeni oyun o olur
    const ilkBos = liste.length === 1 && !liste[0].kayit
      && !items.some(i => ['oyun_is', 'gdd_bolum', 'oyun_fikir'].includes(i.type) && !i.archived && oyunKimligi(i) === ILK_OYUN_ID);
    const id = ilkBos ? ILK_OYUN_ID : `oyun_tanitim_${Date.now()}`;
    await onAddItem({
      id, title: ad, area: 'oyun', type: 'oyun_tanitim', status: 'Fikir', priority: 'orta',
      tags: ['oyun', 'tanitim'], links: [], notes: '', images: [], isProposal: false, archived: false,
      metadata: { ad }
    });
    setYeniAd(null);
    setOyunId(id);
  };

  return (
    <div className="space-y-3 animate-in fade-in duration-300">
      <SayfaBasi baslik="Oyunlar" />
      <Sayaclar l={[
        ['Oyun', liste.length],
        ['Oynanıyor', liste.filter(o => { const d = depoOku(o.kayit); return d && oynanacakAdres(d); }).length],
        ['Yayında', yayinda],
        ['Senden iş', yapilacak.satirlar ? [...sendenler.values()].reduce<number>((t, n) => t + (n ?? 0), 0) || (yapilacak.eski ? null : 0) : null, true]
      ]} />
      {!yapilacak.satirlar && 'neden' in yapilacak && (
        <div className={`flex flex-wrap items-center gap-2 text-[12.5px] ${IKINCIL}`}>
          <span className="min-w-0">{yapilacak.neden}</span>
          {yapilacak.ajans && p.onGit && <button type="button" onClick={() => p.onGit!('ajans')} className={DUGME_BOS}>Ajans bağlantısı</button>}
        </div>
      )}
      <ul className={`${KART} overflow-hidden`}>
        {liste.map(o => (
          <OyunKarti key={o.id} items={items} oyunId={o.id} kayit={o.kayit} durum={projeDurumu(depoOku(o.kayit))} senden={sendenler.get(o.id) ?? null}
            onAc={() => { setOyunId(o.id); window.scrollTo({ top: 0 }); }} />
        ))}
      </ul>
      <div className="grid gap-2 lg:grid-cols-2">
        {/* Eski adı "Ortak assetler" */}
        <button type="button" onClick={() => { setOrtakAcik(true); window.scrollTo({ top: 0 }); }}
          className={`${KART} min-h-12 px-4 py-2.5 flex items-center gap-3 text-left cursor-pointer hover:border-[#F26B6F]`}>
          <Layers className="w-4 h-4 text-[#F26B6F] shrink-0" />
          <span className={`flex-1 min-w-0 text-[14px] font-semibold ${YAZI}`}>Ortak dosyalar</span>
          <ArrowRight className={`w-4 h-4 shrink-0 ${IKINCIL}`} />
        </button>
        {yeniAd === null ? (
          <button type="button" onClick={() => setYeniAd('')} className={`${KART} min-h-12 px-4 py-2.5 flex items-center gap-3 text-left text-[14px] font-semibold ${IKINCIL} cursor-pointer hover:border-[#F26B6F]`}>
            <Plus className="w-4 h-4 shrink-0" /> Yeni oyun
          </button>
        ) : (
          <form onSubmit={yeniOyun} className={`${KART} min-w-0 p-1.5 flex items-center gap-2`}>
            <input autoFocus value={yeniAd} onChange={e => setYeniAd(e.target.value)} placeholder="Oyunun adı…"
              className="flex-1 min-w-0 text-[16px] lg:text-[14px] bg-[#F3EFE8] dark:bg-[#1C1C1C] text-[#0E1C4F] dark:text-[#ECECEA] rounded-lg p-2 focus:outline-hidden" />
            <button type="submit" disabled={!yeniAd.trim()} className={DUGME_LAC}>Ekle</button>
            <button type="button" onClick={() => setYeniAd(null)} aria-label="Vazgeç" className={`w-11 h-11 lg:w-9 lg:h-9 flex items-center justify-center ${IKINCIL} cursor-pointer`}><X className="w-4 h-4" /></button>
          </form>
        )}
      </div>
    </div>
  );
};

/** Tek oyunun ekranı: künye, süreç, mekanikler */
/** Minigolf oyununun deposu (19 Kasım): deposunda "minigolf" ya da adında "golf" geçen oyun; değilse boş */
const minigolfDeposuBul = (kayit?: Item): string => {
  const depo = String((kayit?.metadata as { depo?: string } | undefined)?.depo || '').trim();
  return /minigolf/i.test(depo) ? depo : (/golf/i.test(oyunAdi(kayit) || '') ? 'hkemal94/minigolf' : '');
};

const OyunEkrani: React.FC<OyunStudyoProps & { oyunId: string; onGeri: () => void; ilkGorsel?: GorselAlt; ilkKayit?: Item }> = ({ items, onAddItem, onUpdateItem, onDeleteItem, onGit, oyunId, onGeri, ilkGorsel, ilkKayit }) => {
  const isler = useMemo(() => oyunIsleri(items, oyunId), [items, oyunId]);
  const suAn = useMemo(() => projeAsamasi(items, oyunId), [items, oyunId]);
  const belgeler = useMemo(() => gddBolumleri(items, oyunId), [items, oyunId]);
  const fikirler = useMemo(() => oyunFikirleri(items, oyunId), [items, oyunId]);
  const oyunKaydi = items.find(i => i.id === oyunId && !i.archived);
  const depo = String((oyunKaydi?.metadata as { depo?: string } | undefined)?.depo || '').trim();
  /**
   * Tek "Oyna" (19 Kasım; 15 Aralık: durum özetindeki "Oyunu aç" bununla birleşti; 22 Aralık: Bugün'de):
   * depodaki oyun adresi varsa o, yoksa depodan türetilen adres; depo boşsa ya da oynanacak
   * sürüm yoksa (22 Aralık: The Imperial Kemskoy) düğme yok.
   */
  const [depodakiAdres, setDepodakiAdres] = useState<string | undefined>(undefined);
  useEffect(() => {
    let iptal = false;
    setDepodakiAdres(undefined);
    if (depo) void oyunKimliginiOku(depo).then(k => { if (!iptal) setDepodakiAdres(k.oyunAdresi); });
    return () => { iptal = true; };
  }, [depo]);
  const oynaAdresi = depo ? oynanacakAdres(depo, depodakiAdres) : null;
  /** Oyunun deposundaki docs/surec.json; undefined: okunuyor, null: yok (Bugün ve Yayın sekmeleri kalır) */
  const [surec, setSurec] = useState<SurecDosyasi | null | undefined>(depo ? undefined : null);
  useEffect(() => {
    let iptal = false;
    setSurec(depo ? undefined : null);
    if (depo) void sureciOku(depo).then(s => { if (!iptal) setSurec(s); });
    return () => { iptal = true; };
  }, [depo]);
  /** Ayarlar sekmesi yalnız deposunda ayar dosyası olan oyunda (22 Aralık, Kemal) */
  const [ayarVar, setAyarVar] = useState(false);
  useEffect(() => {
    let iptal = false;
    setAyarVar(!!depo && dkLiteMi(depo));
    if (depo && !dkLiteMi(depo)) void ayarDosyasiVarMi(depo).then(v => { if (!iptal) setAyarVar(v); });
    return () => { iptal = true; };
  }, [depo]);
  /** The Imperial Kemskoy: deposu ya da adı "imperial" içeriyorsa bina ve kat planları bölümü çıkar */
  const imperial = /imperial/i.test(depo) || /imperial/i.test(oyunAdi(oyunKaydi) || '');
  /** Minigolf (19 Kasım): "Planlar ve çizimler", oyun deposundaki docs/galeri.json'dan */
  const minigolfDeposu = minigolfDeposuBul(oyunKaydi);
  /** Düzada Cards Club (8 Aralık): "Kozmetik ve ödüller", oyun deposundaki src/oyun/kozmetikler.json'dan */
  const kartDeposu = kartDeposuBul(depo, oyunAdi(oyunKaydi) || '');

  const [sekme, setSekme] = useState<Sekme>(ilkGorsel ? 'gorsel' : ilkKayit ? 'dosya' : 'bugun');
  const [gorselAlt, setGorselAlt] = useState<GorselAlt | null>(ilkGorsel ?? null);
  /** Dosyalar'da açık olan; null: liste */
  const [dosya, setDosya] = useState<Dosya | null>(ilkKayit ? (ilkKayit.type === 'oyun_fikir' ? 'fikir' : 'surec') : null);
  const oyunBelgeleri = useOyunBelgeleri();
  const baglantilar = useBaglantilar(depo, oyunKaydi);
  const [dahaAcik, setDahaAcik] = useState(false);

  useEffect(() => {
    if ((!depo || surec) && sekme === 'yayin') setSekme('bugun');
  }, [depo, surec, sekme]);
  const [pdfDurumu, setPdfDurumu] = useState<'' | 'hazirlaniyor' | 'hata'>('');
  const [yeniIs, setYeniIs] = useState<string | null>(null);
  const [yeniBaslik, setYeniBaslik] = useState('');
  const [npcAcik, setNpcAcik] = useState(false);
  /** 21 Ekim: oyunun dosyası Kems Ajans'a */
  const [ajansAcik, setAjansAcik] = useState(false);
  const [belgeYaziliyor, setBelgeYaziliyor] = useState<string | null>(null);
  /** Süreçte elle seçilen adım; yoksa sıradaki boş adım */
  const [seciliAdim, setSeciliAdim] = useState<string | null>(null);
  const [fikirPenceresi, setFikirPenceresi] = useState<Item | 'yeni' | null>(ilkKayit?.type === 'oyun_fikir' ? ilkKayit : null);
  const [katSuz, setKatSuz] = useState('');

  const kayitBul = (id: string) => belgeler.find(k => (k.metadata as any)?.bolumId === id);
  const yapilan = ADIM_SIRASI.filter(id => bolumYapildi(kayitBul(id))).length;
  const siradaki = ADIM_SIRASI.find(id => !bolumYapildi(kayitBul(id))) ?? null;
  const odak = seciliAdim ?? siradaki;

  const isEkle = async (asamaId: string) => {
    const baslik = yeniBaslik.trim();
    if (!baslik) return;
    await onAddItem({
      title: baslik, area: 'oyun', type: 'oyun_is', status: 'Fikir', priority: 'orta',
      tags: ['oyun', 'is'], links: [], notes: '', images: [], isProposal: false, archived: false,
      metadata: { asama: asamaId, oyunId }
    });
    setYeniBaslik(''); setYeniIs(null);
  };

  const tasi = async (is: Item, yon: 1 | -1) => {
    const simdiki = String((is.metadata as any)?.asama || 'konsept');
    const i = ASAMALAR.findIndex(a => a.id === simdiki);
    const hedef = ASAMALAR[Math.min(Math.max(i + yon, 0), ASAMALAR.length - 1)];
    if (hedef.id === simdiki) return;
    await onUpdateItem({ ...is, metadata: { ...((is.metadata || {}) as any), asama: hedef.id }, updatedAt: Date.now() });
  };

  /** Tasarım belgesi bölümünü açar — Kemal'in seçimi ya da yazısıyla */
  const belgeAc = async (bolum: { id: string; ad: string; soru: string }, notlar = '') => {
    if (belgeYaziliyor) return;
    setBelgeYaziliyor(bolum.id);
    try {
      await onAddItem({
        title: bolum.ad, area: 'oyun', type: 'gdd_bolum', status: 'Fikir', priority: 'orta',
        tags: ['oyun', 'gdd'], links: [], notes: notlar, images: [], isProposal: false, archived: false,
        metadata: { bolumId: bolum.id, soru: bolum.soru, oyunId }
      });
    } finally { setBelgeYaziliyor(null); }
  };
  const belgeYaz = async (kayit: Item, metin: string) => { await onUpdateItem({ ...kayit, notes: metin, updatedAt: Date.now() }); };

  const fikirKaydet = async (v: { baslik: string; kategori: string; not: string }) => {
    const eski = fikirPenceresi !== 'yeni' ? fikirPenceresi : null;
    if (eski) {
      await onUpdateItem({ ...eski, title: v.baslik, notes: v.not, metadata: { ...(eski.metadata || {}), kategori: v.kategori }, updatedAt: Date.now() });
    } else {
      await onAddItem({
        title: v.baslik, area: 'oyun', type: 'oyun_fikir', status: 'Fikir', priority: 'orta',
        tags: ['oyun', 'fikir-notu'], links: [], notes: v.not, images: [], isProposal: false, archived: false,
        metadata: { kategori: v.kategori, oyunId }
      });
    }
  };

  // Oyun dosyası PDF olarak (7 Ekim, Kemal: .md telefonda Türkçe harfleri
  // bozuyordu). PDF yazıcısı yalnız tıklanınca yüklenir.
  const belgeIndir = async () => {
    setPdfDurumu('hazirlaniyor');
    try {
      const { oyunPdf } = await import('../../lib/raporPdf');
      await oyunPdf(items, oyunId);
      setPdfDurumu('');
    } catch (e) {
      console.error('Oyun PDF\'i hazırlanamadı:', e);
      setPdfDurumu('hata');
    }
  };

  const bolum = (id: string, gomulu = false) => {
    const b = GDD_BOLUMLERI.find(x => x.id === id)!;
    return <GddBolumu key={id} bolum={b} kayit={kayitBul(id)} onAc={notlar => belgeAc(b, notlar)} onYaz={belgeYaz} gomulu={gomulu} />;
  };

  // ------------------------------------------------------------ sekmeler

  /** Künyenin boş satırı: o adıma gider (Süreç'te kendi fazında; süreci olmayan oyunda Dosyalar'da, deposu olanda Eski süreç açılır) */
  const adimaGit = (bolumId: string) => {
    setSeciliAdim(bolumId);
    if (surec) { setDosya(null); setSekme('bugun'); window.scrollTo({ top: 0 }); return; }
    setDosya(depo ? 'surec' : null);
    setSekme('dosya');
    window.scrollTo({ top: 0 });
  };

  /** Künye: viki künyesi gibi; değerler yalnız Kemal'in seçimlerinden */
  const KunyeKarti = (
    <section className={`${KART} overflow-hidden`}>
      <div className="px-4 py-3 bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8]">
        <div className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#A6B0C9] dark:text-[#ECECEA]">Oyun künyesi</div>
        <div className="text-[18px] font-bold leading-tight">{oyunAdi(oyunKaydi) || 'Adsız oyun'}</div>
      </div>
      <dl className="divide-y divide-[#E4DCCD] dark:divide-[#3A3A3A]">
        {/* Deposu olan oyunda durum depodan (yukarıdaki özet); KKM'deki aşama arşivde */}
        {!depo && (
          <div className="flex gap-3 px-4 py-2">
            <dt className={`w-28 shrink-0 text-[13px] ${IKINCIL}`}>Durum</dt>
            <dd className={`flex-1 text-[14px] font-semibold ${YAZI}`}>{suAn ? `${suAn.ad} (${suAn.terim})` : 'başlamadı'}</dd>
          </div>
        )}
        {/* Deposu olan oyunda boş satırlar tek satırda (telefonda 11 "boş" satır uzuyordu) */}
        {(depo ? KUNYE_SATIRLARI.filter(k => kunyeDegeri(belgeler, k)) : KUNYE_SATIRLARI).map(k => {
          const v = kunyeDegeri(belgeler, k);
          return (
            <div key={k.etiket} className="flex items-center gap-3 px-4 py-1.5 min-h-11">
              <dt className={`w-28 shrink-0 text-[13px] ${IKINCIL}`}>{k.etiket}</dt>
              <dd className="flex-1 min-w-0">
                {v
                  ? <span className={`text-[14px] font-semibold ${YAZI}`}>{v}</span>
                  : <button type="button" onClick={() => adimaGit(k.bolumId)} className={`text-[13px] ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}>boş · seç</button>}
              </dd>
            </div>
          );
        })}
        {depo && (() => {
          const bos = KUNYE_SATIRLARI.filter(k => !kunyeDegeri(belgeler, k));
          if (!bos.length) return null;
          return (
            <div className="flex items-center gap-3 px-4 py-2 min-h-11">
              <dt className={`w-28 shrink-0 text-[13px] ${IKINCIL}`}>Boş · {bos.length}</dt>
              <dd className="flex-1 min-w-0 flex items-center gap-2">
                <span className={`flex-1 min-w-0 text-[13px] leading-snug ${IKINCIL}`}>{bos.map(k => k.etiket).join(', ')}</span>
                <button type="button" onClick={() => adimaGit(bos[0].bolumId)} className={`shrink-0 text-[13px] font-semibold ${YAZI} hover:text-[#F26B6F] cursor-pointer`}>seç</button>
              </dd>
            </div>
          );
        })()}
      </dl>
    </section>
  );

  const dosyaAc = (id: Dosya | null) => { if (!ayrilmayaIzinVar()) return; setDosya(id); window.scrollTo({ top: 0 }); };
  const Bugun = (
    <OyunBugun depo={depo} ad={oyunAdi(oyunKaydi) || ''} oynaAdresi={oynaAdresi} asama={suAn ? `${suAn.ad} (${suAn.terim})` : undefined}
      onGorseller={() => { sekmeSec('gorsel'); }} onKunye={() => { sekmeSec('dosya'); setDosya('kunye'); }} onGit={(h, a) => onGit?.(h, a)} />
  );

  const odakBolum = odak ? GDD_BOLUMLERI.find(x => x.id === odak)! : null;
  const odakSira = odak ? ADIM_SIRASI.indexOf(odak) : -1;
  /** Stüdyo aşaması ve Kemal'in eklediği işler */
  const YapimIsleri = (
    <section className="space-y-2">
      <BolumBasligi baslik="Yapım aşaması ve işler" sayi={isler.length} renk="lacivert" />
      {/* Ne işe yaradığı (7 Ekim, Kemal: "ne iş yapıyor anlayamıyorum"); 15 Aralık: açılır */}
      <details className={`${KART} px-4 py-2.5 text-[13px] leading-relaxed ${IKINCIL}`}>
        <summary className={`cursor-pointer font-semibold ${YAZI}`}>Bu bölüm ne işe yarar? · Şu an: {suAn ? suAn.ad : 'başlamadı'}</summary>
        <div className="mt-1.5 space-y-1.5">
          <p>Oyunun yapılacaklar listesi; işler, oyunun yapımında hangi aşamaya ait olduklarına göre dizilir.</p>
          <p>Aşamanın yanındaki <b className={YAZI}>+</b> ile iş eklersin (ör. "ilk bölümün haritası"). İş ilerleyince oklarla sonraki aşamaya taşırsın; bitince silersin.</p>
          <p>Künyedeki <b className={YAZI}>Durum</b> buradan hesaplanır: ilk iki aşama yukarıdaki tasarım adımlarından, sonrakiler en geride kalan işten. Her aşamanın altındaki satır, o aşamadan çıkmak için neyin bitmiş olması gerektiğini söyler.</p>
        </div>
      </details>
      <div className="space-y-2">
        {ASAMALAR.map((a, i) => {
          const bunlar = isler.filter(x => String((x.metadata as any)?.asama || 'konsept') === a.id);
          const aktif = suAn?.id === a.id;
          return (
            <div key={a.id} className={`${KART} overflow-hidden ${aktif ? 'ring-2 ring-[#F26B6F]/60' : ''}`}>
              <div className="flex items-center gap-3 pl-4 pr-1 py-1.5">
                <span className={`text-[12px] font-bold tabular-nums ${IKINCIL}`}>{String(i + 1).padStart(2, '0')}</span>
                <div className="flex-1 min-w-0">
                  <div className={`text-[14px] font-semibold ${YAZI}`}>{a.ad} <span className={`text-[12px] font-normal ${IKINCIL}`}>{a.terim}</span></div>
                  <div className={`text-[12px] leading-snug ${IKINCIL}`}>{a.cikti}</div>
                </div>
                <span className={`text-[13px] tabular-nums font-bold ${bunlar.length ? 'text-[#D6484C] dark:text-[#F26B6F]' : IKINCIL}`}>{bunlar.length}</span>
                <button type="button" onClick={() => { setYeniIs(a.id); setYeniBaslik(''); }} aria-label={`${a.ad} aşamasına iş ekle`} className={`w-11 h-11 rounded-full flex items-center justify-center ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}><Plus className="w-4 h-4" /></button>
              </div>
              {yeniIs === a.id && (
                <form onSubmit={e => { e.preventDefault(); void isEkle(a.id); }} className="px-4 pb-3 flex items-center gap-2">
                  <input autoFocus value={yeniBaslik} onChange={e => setYeniBaslik(e.target.value)} placeholder="İşin adı"
                    className="flex-1 min-w-0 text-[14px] bg-[#F3EFE8] dark:bg-[#1C1C1C] text-[#0E1C4F] dark:text-[#ECECEA] rounded-lg p-2.5 focus:outline-hidden" />
                  <button type="submit" disabled={!yeniBaslik.trim()} className={DUGME_LAC}>Ekle</button>
                  <button type="button" onClick={() => setYeniIs(null)} aria-label="Vazgeç" className={`w-11 h-11 flex items-center justify-center ${IKINCIL} cursor-pointer`}><X className="w-4 h-4" /></button>
                </form>
              )}
              {bunlar.length > 0 && (
                <ul className="border-t border-[#E4DCCD] dark:border-[#3A3A3A]">
                  {bunlar.map(is => (
                    <li key={is.id} className="flex items-center gap-1 pl-4 pr-1 border-b last:border-b-0 border-[#E4DCCD]/70 dark:border-[#3A3A3A]">
                      <span className={`flex-1 min-w-0 text-[13px] truncate ${YAZI}`}>{is.title}</span>
                      <button type="button" onClick={() => void tasi(is, -1)} aria-label="Bir aşama geri" className={`w-11 h-11 flex items-center justify-center ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}><ChevronLeft className="w-4 h-4" /></button>
                      <button type="button" onClick={() => void tasi(is, 1)} aria-label="Bir aşama ileri" className={`w-11 h-11 flex items-center justify-center ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}><ChevronRight className="w-4 h-4" /></button>
                      {onDeleteItem && <button type="button" onClick={() => void onDeleteItem(is.id)} aria-label="Sil" className={`w-11 h-11 flex items-center justify-center ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}><Trash2 className="w-4 h-4" /></button>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
  /** KKM'deki tasarım adımları (13 adım, bütün tasarım bölümleri tek yerde) ve yapım işleri */
  const Surec = (
    <div className="space-y-4">
      {/* İlerleme ve "Şimdi odaklan" */}
      <section className={`${KART} p-3 flex items-center gap-3`}>
        <IlerlemeHalkasi yuzde={(yapilan / ADIM_SIRASI.length) * 100} boyut={52} />
        <div className="flex-1 min-w-0">
          <div className={`text-[12px] font-bold uppercase tracking-[0.16em] ${IKINCIL}`}>Tasarım adımları</div>
          <div className={`text-[16px] font-bold ${YAZI}`}>{yapilan} / {ADIM_SIRASI.length} adım</div>
          <div className={`text-[13px] ${IKINCIL}`}>{siradaki ? 'Her adımda bir soru; seç ya da yaz, sonraki adım gelir.' : 'Bütün adımlar dolu. İstediğin adımı açıp düzeltebilirsin.'}</div>
        </div>
      </section>

      {odakBolum && (
        <section className="space-y-2">
          <BolumBasligi
            baslik={seciliAdim && seciliAdim !== siradaki ? `Adım ${odakSira + 1} · ${odakBolum.ad}` : `Şimdi odaklan · adım ${odakSira + 1}`}
            renk="dikkat"
            ek={seciliAdim && seciliAdim !== siradaki && siradaki ? <button type="button" onClick={() => setSeciliAdim(null)} className={DUGME_BOS}>Sıradakine dön</button> : undefined}
          />
          <div className="rounded-2xl bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8] p-4 flex gap-3">
            <Target className="w-5 h-5 shrink-0 mt-0.5 text-[#F26B6F]" />
            <div className="min-w-0">
              <div className="text-[15px] font-semibold">{odakBolum.soru}</div>
              <p className="mt-1 text-[13px] leading-relaxed text-[#C9D0E3] dark:text-[#D0CEC9]">{BOLUM_ACIKLAMASI[odakBolum.id]}</p>
            </div>
          </div>
          {bolum(odakBolum.id)}
          <div className="flex justify-between gap-2">
            <button type="button" disabled={odakSira <= 0} onClick={() => setSeciliAdim(ADIM_SIRASI[odakSira - 1])} className={DUGME_BOS}><ChevronLeft className="w-4 h-4" /> Önceki adım</button>
            <button type="button" disabled={odakSira >= ADIM_SIRASI.length - 1} onClick={() => setSeciliAdim(ADIM_SIRASI[odakSira + 1])} className={DUGME_LAC}>Sonraki adım <ChevronRight className="w-4 h-4" /></button>
          </div>
        </section>
      )}

      {/* Bütün adımlar */}
      <section className="space-y-2">
        <BolumBasligi baslik="Bütün adımlar" sayi={`${yapilan}/${ADIM_SIRASI.length}`} renk="bitti" />
        <ol className={`${KART} p-1.5 grid lg:grid-cols-2`}>
          {ADIM_SIRASI.map((id, n) => {
            const b = GDD_BOLUMLERI.find(x => x.id === id)!;
            const tamam = bolumYapildi(kayitBul(id));
            const bu = id === odak;
            return (
              <li key={id}>
                <button type="button" onClick={() => setSeciliAdim(id)}
                  className={`w-full min-h-11 flex items-center gap-3 px-3 py-1.5 rounded-xl text-left cursor-pointer ${bu ? 'bg-[#F3EFE8] dark:bg-[#1C1C1C]' : 'hover:bg-[#F3EFE8]/60 dark:hover:bg-[#1C1C1C]/60'}`}>
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[12px] font-bold ${tamam ? 'bg-[#336659] text-white' : bu ? 'bg-[#F26B6F] text-white' : 'border border-[#BBA591] text-[#6A5E4C] dark:text-[#B8B6B2]'}`}>
                    {tamam ? <Check className="w-4 h-4" /> : n + 1}
                  </span>
                  <span className={`flex-1 min-w-0 text-[14px] font-semibold ${YAZI}`}>{b.ad}</span>
                  {tamam ? <Rozet renk="bitti">dolu</Rozet> : <Rozet renk="bekliyor">boş</Rozet>}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {YapimIsleri}
    </div>
  );

  const gorunenFikir = katSuz ? fikirler.filter(f => (f.metadata as any)?.kategori === katSuz) : fikirler;
  const FikirNotlari = (
    <section className="space-y-3">
      <BolumBasligi
        baslik="Fikir notları"
        sayi={fikirler.length}
        ek={<button type="button" onClick={() => setFikirPenceresi('yeni')} className={DUGME_LAC}><Plus className="w-3.5 h-3.5" /> Fikir notu</button>}
      />
      {fikirler.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] -mx-4 px-4 lg:mx-0 lg:px-0">
          {['', ...FIKIR_KATEGORILERI].map(k => {
            const n = k ? fikirler.filter(f => (f.metadata as any)?.kategori === k).length : fikirler.length;
            if (k && !n) return null;
            return (
              <button key={k || 'hepsi'} type="button" onClick={() => setKatSuz(k)}
                className={`shrink-0 min-h-11 lg:min-h-0 px-3.5 py-1.5 rounded-full text-[13px] font-semibold border cursor-pointer whitespace-nowrap ${katSuz === k ? 'bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8] border-transparent' : `bg-[#FAF8F5] dark:bg-[#262626] border-[#CFC5B4] dark:border-[#3A3A3A] ${IKINCIL}`}`}>
                {k || 'Hepsi'} · {n}
              </button>
            );
          })}
        </div>
      )}
      {fikirler.length === 0 ? (
        <BosSatir yazi="Henüz fikir notu yok" onEkle={() => setFikirPenceresi('yeni')} />
      ) : (
        <div className="grid gap-2 lg:grid-cols-2">
          {gorunenFikir.map(f => (
            <button key={f.id} type="button" onClick={() => setFikirPenceresi(f)} className={`${KART} p-3 text-left cursor-pointer hover:ring-2 hover:ring-[#F26B6F]/40`}>
              <div className="flex items-center gap-2">
                <Rozet renk="bekliyor">{String((f.metadata as any)?.kategori || 'Diğer')}</Rozet>
                <span className={`ml-auto text-[12px] ${IKINCIL}`}>{new Date(f.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</span>
              </div>
              <div className={`mt-1.5 text-[14px] font-semibold ${YAZI}`}>{f.title}</div>
              {f.notes && <div className={`mt-0.5 text-[13px] line-clamp-2 ${IKINCIL}`}>{f.notes}</div>}
            </button>
          ))}
        </div>
      )}
    </section>
  );

  /**
   * Dosyalar (22 Aralık, Kemal: Oyunlar planı 3. adım): ayarlar, belgeler, notlar, künye; her biri kendi sayfasında açılır.
   * Deposu olan oyunda KKM'deki eski tasarım adımları "Eski süreç"te (silinmez, çalışır); deposu olmayanda listenin altında açık.
   */
  const bosKunye = KUNYE_SATIRLARI.filter(k => !kunyeDegeri(belgeler, k)).length;
  const dosyalar: SayfaSatiri<Dosya>[] = [
    ...(depo && ayarVar ? [{ id: 'ayar' as const, ad: 'Oyunun ayarları', alt: dkLiteMi(depo) ? 'Hediyeler, lokasyonlar, mağaza, bölümler' : 'Fiyat, süre ve oranlar', simge: SlidersHorizontal }] : []),
    ...(kartDeposu ? [{ id: 'kozmetik' as const, ad: 'Kozmetik ve ödüller', alt: 'Oyuna koy, çıkar; nasıl açılacağını seç', simge: Sparkles }] : []),
    ...(depo ? [
      { id: 'belge' as const, ad: 'Tasarım belgesi', alt: 'Bölüm bölüm açılır', simge: FileText },
      { id: 'yol' as const, ad: 'Yol haritası', alt: 'Bütün iş geçmişi', simge: HaritaSimgesi }
    ] : []),
    { id: 'fikir', ad: 'Fikir notları', sag: fikirler.length, simge: Lightbulb },
    { id: 'baglanti', ad: 'Bağlantılar', sag: `${baglantilar.dolu}/${baglantilar.satirlar.length}`, simge: Link2 },
    { id: 'kunye', ad: 'Künye ve tanıtım', alt: 'Ad, özet, açıklama, depo', sag: bosKunye ? `${bosKunye} boş` : undefined, simge: IdCard },
    // Süreç ekranı olan oyunda adımlar fazların içinde; burada yalnız Kemal'in eskiden eklediği işler kalır (varsa)
    ...(depo && !surec ? [{ id: 'surec' as const, ad: 'Eski süreç', alt: "KKM'deki adımlar ve işler", sag: `${yapilan}/${ADIM_SIRASI.length}`, simge: Archive }] : []),
    ...(surec && isler.length ? [{ id: 'surec' as const, ad: 'Eski yapım işleri', alt: "KKM'de eklediğin işler", sag: isler.length, simge: Archive }] : [])
  ];
  const acikDosya = dosyalar.find(d => d.id === dosya);
  const dosyaIcerigi: Record<Dosya, () => React.ReactNode> = {
    // DK Lite'ın ayarları kendi panelinde (9 Kasım, Kemal: hediyeler, lokasyonlar, mağaza, bölümler)
    ayar: () => (dkLiteMi(depo) ? <DkLitePaneli depo={depo} /> : <OyunAyarlari depo={depo} />),
    kozmetik: () => <KartKozmetikleri depo={kartDeposu!} />,
    belge: () => <DepoBelgesi key="depo" depo={depo} bolumBolum />,
    yol: () => <DepoBelgesi key="yol" depo={depo} yollar={YOL_HARITASI_YOLLARI} bolumBolum
      bulunamazsa="Bu oyunun deposunda henüz yol haritası yok (docs/yol-haritasi.md). Oyun ajanı yazınca burada görünür." />,
    fikir: () => FikirNotlari,
    baglanti: () => <OyunBaglantilari depo={depo} oyunKaydi={oyunKaydi} onUpdateItem={onUpdateItem} />,
    // Masaüstünde künye sağda dar sütun, tanıtım solda; telefonda künye üstte
    kunye: () => (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] items-start">
        <div className="min-w-0 order-2 lg:order-1"><OyunVitrini key={oyunId} items={items} oyunId={oyunId} onAddItem={onAddItem} onUpdateItem={onUpdateItem} /></div>
        <div className="min-w-0 order-1 lg:order-2">{KunyeKarti}</div>
      </div>
    ),
    surec: () => surec ? YapimIsleri : <>
      <p className={`text-[13px] leading-relaxed ${IKINCIL}`}>Oyunun deposu açılmadan önce KKM'de tutulan adımlar ve işler. Hiçbiri silinmedi, buradan düzenlenebilir; oyunun asıl belgesi ve yol haritası depoda.</p>
      {Surec}
    </>
  };
  const Dosyalar = acikDosya
    ? <AltSayfa baslik={acikDosya.ad} geri="Dosyalar" onGeri={() => dosyaAc(null)}>{dosyaIcerigi[acikDosya.id]()}</AltSayfa>
    : (
      <div className="space-y-5">
        <SatirListesi satirlar={dosyalar} onSec={dosyaAc} />
        {!depo && Surec}
      </div>
    );

  /** Görseller (22 Aralık, 4. adım): son ekran görüntüleri üstte; öbürleri kendi sayfasında, grupları kapalı */
  const gorselSayfalari: SayfaSatiri<GorselAlt>[] = [
    ...(minigolfDeposu ? [
      { id: 'bolumler' as const, ad: 'Bölümler', alt: 'Her deliğin krokisi ve oyundaki hâli; not gönder', simge: Flag },
      { id: 'plan' as const, ad: 'Planlar ve çizimler', simge: HaritaSimgesi }
    ] : []),
    ...(imperial ? [{ id: 'bina' as const, ad: 'Bina ve kat planları', simge: Building2 }] : []),
    ...(depo ? [{ id: 'asset' as const, ad: 'Assetler', alt: 'Oyunun görsel ve model dosyaları; ajana değiştirt', simge: Box }] : []),
    { id: 'logo', ad: depo ? 'Logo ve ilham' : 'İlham ve taslak', simge: ImageIcon }
  ];
  const acikGorsel = gorselSayfalari.find(g => g.id === gorselAlt);
  const gorselIcerigi: Record<GorselAlt, () => React.ReactNode> = {
    // Minigolf bölümleri (9 Aralık): her delik bir kart, kroki ve oyundan görüntü; docs/bolumler.json'dan
    bolumler: () => <MinigolfBolumleri depo={minigolfDeposu} />,
    plan: () => <PlanGalerisi depo={minigolfDeposu} />,
    bina: () => <BinaPlanlari />,
    asset: () => <OyunAssetleri depo={depo} kaynak={oyunAdi(oyunKaydi) || 'Oyun'} ajan="oyun-gelistiricisi"
      bosYazi="Bu oyunun deposunda görsel ya da 3B model dosyası yok; çizimleri kodla yapılıyor olabilir." />,
    logo: () => <OyunGorselVitrini key={oyunId} items={items} oyunId={oyunId} onAddItem={onAddItem} onUpdateItem={onUpdateItem} />
  };
  const gorselAc = (id: GorselAlt | null) => { setGorselAlt(id); window.scrollTo({ top: 0 }); };
  const Gorseller = !depo && gorselSayfalari.length === 1
    ? gorselIcerigi.logo()
    : acikGorsel
      ? <AltSayfa baslik={acikGorsel.ad} geri="Görseller" onGeri={() => gorselAc(null)}>{gorselIcerigi[acikGorsel.id]()}</AltSayfa>
      : (
        <div className="space-y-3">
          {depo && <EkranGoruntuleri depo={depo} />}
          <SatirListesi satirlar={gorselSayfalari} onSec={gorselAc} />
        </div>
      );

  /** Yayın: Kemal'in payı üstte; 40 madde, mağaza rehberi (depoda varsa) ve ajansın oyun belgeleri kapalı */
  const Yayin = depo ? (
    <YayinHazirligiSekmesi depo={depo} oyun={oyunAdi(oyunKaydi) || ''} ekler={[
      { id: 'magaza', ad: 'Mağaza rehberi', icerik: (
        <DepoBelgesi key="magaza" depo={depo} yollar={MAGAZA_REHBERI_YOLLARI} bolumBolum
          bulunamazsa="Bu oyunun deposunda mağaza rehberi yok (docs/magaza/BENIOKU.md ya da README.md). Oyun ajanı yazınca burada görünür." />
      ) },
      ...(oyunBelgeleri.length ? [{ id: 'belgeler', ad: 'Oyun belgeleri', sag: oyunBelgeleri.length, icerik: <OyunBelgeleri belgeler={oyunBelgeleri} /> }] : [])
    ]} />
  ) : null;

  const sekmeler: Array<{ id: Sekme; label: string }> = [
    { id: 'bugun', label: surec ? 'Süreç' : surec === undefined ? '…' : 'Bugün' },
    ...(depo && !surec ? [{ id: 'yayin' as const, label: 'Yayın' }] : []),
    { id: 'gorsel', label: 'Görseller' },
    { id: 'dosya', label: 'Dosyalar' }
  ];
  const ikon = oyunIkonuBul(depo || undefined, oyunAdi(oyunKaydi) || '');
  const sekmeSec = (id: Sekme) => { if (!ayrilmayaIzinVar()) return; setSekme(id); setDosya(null); setGorselAlt(null); window.scrollTo({ top: 0 }); };

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div className="flex items-center gap-2.5 lg:gap-3">
        <button type="button" onClick={onGeri} aria-label="Oyunlar'a dön" title="Oyunlar" className={`${DUGME_BOS} w-11 lg:w-10 lg:min-h-10 !px-0 shrink-0`}><ArrowLeft className="w-4 h-4" /></button>
        {ikon
          ? <img src={`${IKON_KLASORU}/${ikon.dosya}-kucuk.webp`} alt="" width={192} height={192} className="w-12 h-12 rounded-xl object-cover shrink-0" />
          : <OyunKapagi depo={depo || undefined} yedek={depo ? undefined : yasayanGorseller(oyunKaydi?.images)[0]} className="w-12 h-12 rounded-xl shrink-0" />}
        <div className="flex-1 min-w-0">
          <h1 className={`text-[20px] lg:text-[24px] font-bold leading-tight break-words ${YAZI}`}>{oyunAdi(oyunKaydi) || 'Adsız oyun'}</h1>
        </div>
        {/* PDF, NPC ve Ajansa gönder tek menüde (15 Aralık) */}
        <div className="relative shrink-0">
          <button type="button" onClick={() => setDahaAcik(a => !a)} aria-expanded={dahaAcik} aria-haspopup="menu" aria-label="Daha fazla" title="Daha fazla" className={`${DUGME_BOS} w-11 lg:w-10 lg:min-h-10 !px-0`}>
            <MoreHorizontal className="w-4 h-4" />
          </button>
          {dahaAcik && (
            <>
              <button type="button" aria-label="Menüyü kapat" onClick={() => setDahaAcik(false)} className="fixed inset-0 z-30 cursor-default" />
              <div role="menu" className={`${KART} absolute right-0 top-full mt-1 z-40 w-60 p-1.5 shadow-lg`}>
                <button type="button" role="menuitem" onClick={() => { setDahaAcik(false); void belgeIndir(); }} disabled={pdfDurumu === 'hazirlaniyor'} title="Künye, tasarım adımları, fikir notları ve Düzada özeti tek PDF'te"
                  className={`w-full min-h-11 flex items-center gap-2 px-3 rounded-lg text-left text-[14px] ${YAZI} hover:bg-[#F3EFE8] dark:hover:bg-[#1C1C1C] cursor-pointer disabled:opacity-40`}>
                  <Download className="w-4 h-4" /> {pdfDurumu === 'hazirlaniyor' ? 'Hazırlanıyor…' : 'Oyun PDF\'i'}
                </button>
                <button type="button" role="menuitem" onClick={() => { setDahaAcik(false); setNpcAcik(true); }}
                  className={`w-full min-h-11 flex items-center gap-2 px-3 rounded-lg text-left text-[14px] ${YAZI} hover:bg-[#F3EFE8] dark:hover:bg-[#1C1C1C] cursor-pointer`}>
                  <UserPlus className="w-4 h-4" /> NPC yarat
                </button>
                <button type="button" role="menuitem" onClick={() => { setDahaAcik(false); setAjansAcik(true); }} title="Oyunun dosyası ve notun Kems Ajans'a gider"
                  className={`w-full min-h-11 flex items-center gap-2 px-3 rounded-lg text-left text-[14px] ${YAZI} hover:bg-[#F3EFE8] dark:hover:bg-[#1C1C1C] cursor-pointer`}>
                  <Send className="w-4 h-4" /> Ajansa gönder
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      {pdfDurumu === 'hata' && <p className="text-[13px] text-[#B23A40] dark:text-[#F26B6F]">Oyun PDF'i hazırlanamadı; yeniden dene.</p>}
      {ajansAcik && <AjansaGonder items={items} oyunId={oyunId} oyunAdi={oyunAdi(oyunKaydi) || 'Adsız oyun'} onKapat={() => setAjansAcik(false)} />}

      <div role="tablist" aria-label="Oyunun sayfaları" className="flex border-b border-[#E4DCCD] dark:border-[#3A3A3A]">
        {sekmeler.map(x => (
          <button key={x.id} type="button" role="tab" aria-selected={sekme === x.id} onClick={() => sekmeSec(x.id)}
            className={`flex-1 lg:flex-none min-w-0 px-0.5 lg:px-4 min-h-11 lg:min-h-10 flex items-center justify-center text-[13.5px] lg:text-[14px] font-semibold border-b-2 -mb-px cursor-pointer ${sekme === x.id ? `border-[#F26B6F] ${YAZI}` : `border-transparent ${IKINCIL} hover:text-[#F26B6F]`}`}>
            {x.label}
          </button>
        ))}
      </div>

      <DepoErisimNotu depo={depo} />
      {sekme === 'bugun' && surec === undefined && <p className={`text-[14px] ${IKINCIL}`}>Okunuyor…</p>}
      {sekme === 'bugun' && surec === null && Bugun}
      {sekme === 'bugun' && surec && (
        <SurecEkrani surec={surec} items={items} oyunId={oyunId} depo={depo} ad={oyunAdi(oyunKaydi) || ''} oynaAdresi={oynaAdresi}
          kayitBul={kayitBul} adimCiz={id => bolum(id, true)} ilkAdim={seciliAdim} yayin={Yayin}
          onGorseller={() => { sekmeSec('gorsel'); }} onKunye={() => { sekmeSec('dosya'); setDosya('kunye'); }} onGit={(h, a) => onGit?.(h, a)} />
      )}
      {sekme === 'yayin' && Yayin}
      {sekme === 'gorsel' && Gorseller}
      {sekme === 'dosya' && Dosyalar}

      {fikirPenceresi && (
        <FikirNotu
          key={fikirPenceresi === 'yeni' ? 'yeni' : fikirPenceresi.id}
          kayit={fikirPenceresi === 'yeni' ? undefined : fikirPenceresi}
          onKaydet={fikirKaydet}
          onSil={fikirPenceresi !== 'yeni' && onDeleteItem ? () => onDeleteItem(fikirPenceresi.id) : undefined}
          onKapat={() => setFikirPenceresi(null)}
        />
      )}

      {npcAcik && <NpcSihirbazi items={items} onAddItem={onAddItem} onKapat={() => setNpcAcik(false)} />}
    </div>
  );
};
