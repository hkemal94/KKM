import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, CalendarRange, ChevronDown, ExternalLink, Pause, Play, Plus, Trash2, X } from 'lucide-react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import {
  akisKomsulari, ASAMALAR, asamaAdi, asamaDegistir, beklemeyeAlinabilir, icerikDegistir, ICERIK_TURLERI, icerikOku, PLATFORM_ADI, TUR_ADI, varsayilanAsama, yeniIcerikKimligi,
  type Asama, type Icerik, type IcerikDosyasi, type IcerikTuru, type Platform, type Profil
} from '../../lib/icerikProfilleri';
import { ajanAdi, yazilarHazir } from '../../lib/geceTuru';
import { gunYazisi, paylasimGunu, planGunu, profilSonGonderi } from '../../lib/icerikSonGonderi';
import { ajaninSiradakiTuru, turGecesiYazisi, zamanlayiciOku } from '../../lib/ajanlar';
import { HAFTALIK_HEDEF, HAFTALIK_PROFIL, haftaTaslakSayisi } from '../../lib/icerikHaftalik';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import type { Olcum, SayiDosyasi } from '../../lib/profilSayilari';
import { olcumKaydet, profilSayilariOku } from '../../lib/profilSayilariDeposu';
import { ProfilSayilariKutusu, type SayiDurumu } from './ProfilSayilariKutusu';
import { useYoutube } from './youtubeSayisi';
import { onizlemeYollari } from '../../lib/icerikTakvimi';
import { onizlemeYokGoster } from '../../lib/icerikOnizleme';
import { icerikGruplari, type IcerikGrubu } from '../../lib/icerikGruplari';
import { KucukOnizleme, OnizlemeBuyuk, OnizlemeSeridi } from './IcerikOnizleme';
import { IcerikTakvimi } from './IcerikTakvimi';
import { gonderiYeri, HazirGonderiler, rafBaslangici, rafSecimi, type RafSecimi } from './HazirGonderiler';
import { GonderiYazisiKutusu } from './GonderiYazisiKutusu';
import { NereyeGidecek } from './NereyeGidecek';
import { gorunenKanallar, nereyeGidecek } from '../../lib/nereyeGidecek';
import { gosterilecekBaglanti } from '../../lib/gonderiGorseli';
import { gonderiYazisiCoz } from '../../lib/gonderiYazisi';

/**
 * İçerik → Profiller (12 Kasım, Kemal). Önce profil kartları (Kems Company,
 * Eylül Altunkaya); profile basınca kanalları ve Fikir · Taslak · Hazır ·
 * Paylaşıldı panosu, türe ve kanala göre süzülür. Veri `lib/icerikProfilleri.ts`.
 * 2 Aralık: Beklemede sütunu; fikir "Beklemeye al", bekleyen "Sıraya al".
 * 3 Aralık: profil kartında son gönderi (`lib/icerikSonGonderi.ts`).
 * 3 Aralık: kanal başına takipçi ve erişim, Kemal elle girer
 * (`lib/profilSayilari.ts`, dosyası ajansın `kkm/profil-sayilari.json`'u).
 * 3 Aralık (not 21, 5. adım): Kems Company kartında "Bu hafta: n/3 taslak"
 * (`lib/icerikHaftalik.ts`) ve Zamanlayıcı'ya "Günleri seç" bağlantısı.
 * 6 Aralık (Kemal): Kems Company kartında Instagram ve Threads, 25 Aralık'tan beri Düzada Games
 * kartında kendi Instagram'ı; hesaptan canlı, yalnız okuma (`SosyalIstatistik.tsx`); kayda yazılmaz.
 * 6 Aralık (Kemal: "Görmüyorum ki bunları"; "Diğer haftaları bilmiyorum"):
 * kartta taslağın önizleme resmi (dokununca büyür, çok sayfalıda kaydırılır;
 * `IcerikOnizleme.tsx`) ve profilde Pano · Takvim; Takvim hafta hafta
 * (`IcerikTakvimi.tsx`). Haftalık sayaç `hafta` alanına bakar.
 * 22 Aralık (sadeleştirme, Kemal: "gayet iyi"): fikirler konusuna göre gruplu (`lib/icerikGruplari.ts`), tek satır;
 * özet, ajan adı ve düğmeler yalnız açık fikirde. Tür ve kanal "Süz"de; açılacak kanallar altta.
 * 8 Aralık (Kemal): büyük görünümde kartın tam bilgisi ve "Taslağı aç";
 * taslağı beklenen kartta resim yoksa küçük "Önizleme yok".
 * 24 Aralık (Kemal): paylaşıma hazır gönderiler görseli ve yazısıyla (`HazirGonderiler.tsx`); 28 Aralık'tan beri kendi
 * sekmesinde (`hazir`). İki sekme aynı okunan dosyayı kullanır; "Panoda aç" Profiller'e geçer, geri oku karta döner.
 * Resmi KKM'de olan gönderide GitHub bağlantısı yok; telefonda pano hazır varsa Hazır'da açılır.
 * 26 Aralık (Kemal): kartta "Nereye gidecek" (`NereyeGidecek.tsx`, tablo `lib/icerikEsleme.ts`); türlere karusel, duyuru, reklam.
 */

const cip = (on: boolean) => `min-h-9 px-2.5 rounded-full text-[11px] font-semibold border cursor-pointer ${on ? 'bg-[#0E1C4F] dark:bg-[#525252] border-transparent text-[#F3EFE8]' : `border-[#CFC5B4] dark:border-[#3A3A3A] ${YAZI}`}`;
const CIZGI = 'border-[#E4DCCD] dark:border-[#3A3A3A]';
const USTU = 'cursor-pointer hover:bg-[#F3EFE8] dark:hover:bg-[#2F2F2F]';
/** Açılan grupta ilk görünen fikir sayısı */
const ILK = 8;
const hata = (e: unknown) => (e instanceof Error ? e.message : String(e));

const KanalCipi: React.FC<{ k: Profil['kanallar'][number] }> = ({ k }) => {
  const ic = <>{PLATFORM_ADI[k.platform]} {k.acik ? <span className="font-normal opacity-80">{k.hesap}</span> : <span className="font-normal">· açılacak</span>}</>;
  const sinif = `inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold border ${k.acik ? `border-[#CFC5B4] dark:border-[#3A3A3A] ${YAZI}` : `border-dashed border-[#CFC5B4] dark:border-[#3A3A3A] ${IKINCIL}`}`;
  return k.adres && k.acik
    ? <a href={k.adres} target="_blank" rel="noreferrer" className={`${sinif} hover:border-[#F26B6F]`}>{ic}<ExternalLink className="w-3 h-3" /></a>
    : <span className={sinif}>{ic}</span>;
};

/** Kartın altında son gönderi; paylaşılan yoksa sıradaki (3 Aralık, not 21, 3. adım) */
const SonGonderi: React.FC<{ icerikler: Icerik[]; profilId: string; profiller: Profil[] }> = ({ icerikler, profilId, profiller }) => {
  const { son, siradaki } = profilSonGonderi<Icerik>(icerikler, profilId);
  const yazi = gonderiYazisiCoz(son?.ozet);
  const bilgi = (i: Icerik, gun: string) => [TUR_ADI[i.tur] ?? i.tur, gorunenKanallar(i, profiller).map(k => PLATFORM_ADI[k]).join(', '), gunYazisi(gun), asamaAdi(i.asama)].filter(Boolean).join(' · ');
  return (
    <span className="block border-t border-[#CFC5B4]/60 dark:border-[#3A3A3A] pt-2 space-y-0.5">
      <span className={`block ${ETIKET}`}>Son gönderi</span>
      {son ? (
        <>
          <span className={`block text-[13px] font-semibold leading-snug truncate ${YAZI}`}>{son.baslik}</span>
          {son.ozet && <span className={`block text-[12px] leading-snug line-clamp-2 ${YAZI}`}>{yazi.tr || yazi.duz}</span>}
          <span className={`block text-[11px] ${IKINCIL}`}>{bilgi(son, paylasimGunu(son))}</span>
        </>
      ) : (
        <>
          <span className={`block text-[12px] ${IKINCIL}`}>Henüz paylaşılan gönderi yok.</span>
          {siradaki && <span className={`block text-[11px] line-clamp-2 ${IKINCIL}`}>Sırada: <b className={`font-semibold ${YAZI}`}>{siradaki.baslik}</b> · {bilgi(siradaki, planGunu(siradaki))}</span>}
        </>
      )}
    </span>
  );
};

/** Haftada 3 taslak gönderi (yalnız Kems Company); günleri Kemal Zamanlayıcı'dan seçer */
const HaftalikTaslak: React.FC<{ icerikler: Icerik[]; onZamanlayici?: () => void; onTakvim?: () => void }> = ({ icerikler, onZamanlayici, onTakvim }) => {
  const n = haftaTaslakSayisi(icerikler, HAFTALIK_PROFIL);
  return (
    <div className="flex items-center gap-2 rounded-lg bg-[#F3EFE8] dark:bg-[#1C1C1C] px-2.5 py-1.5"
      title="Bu hafta (Pazartesi–Pazar) ajansın açtığı taslak gönderiler; hedef haftada 3">
      <span className={`flex-1 min-w-0 text-[12px] ${YAZI}`}>Bu hafta: <b className="tabular-nums">{Math.min(n, 99)}/{HAFTALIK_HEDEF}</b> taslak</span>
      {onTakvim && (
        <button type="button" onClick={onTakvim} className={`inline-flex items-center gap-1 min-h-8 text-[11px] font-semibold underline cursor-pointer ${YAZI}`}>
          <CalendarRange className="w-3.5 h-3.5" /> Takvim
        </button>
      )}
      {onZamanlayici && (
        <button type="button" onClick={onZamanlayici} className={`inline-flex items-center gap-1 min-h-8 text-[11px] font-semibold underline cursor-pointer ${YAZI}`}>
          <CalendarDays className="w-3.5 h-3.5" /> Günleri seç
        </button>
      )}
    </div>
  );
};

const EYLUL = 'eylul-altunkaya';
const GRUP_ADI = `px-1 text-[13px] font-semibold ${IKINCIL}`;

/** Profil kartları; yalnız çizer, seçimi ve sayıların yazılmasını dışarı bırakır */
export const ProfilKartlari: React.FC<{
  veri: IcerikDosyasi; onSec: (id: string) => void;
  sayilar?: SayiDosyasi | null; sayiDurumu?: SayiDurumu;
  onSayiKaydet?: (profil: Profil, kanal: Platform, o: Olcum) => Promise<string | null>;
  onZamanlayici?: () => void;
  /** profili Takvim görünümünde açar */
  onTakvim?: (id: string) => void;
}> = ({ veri, onSec, sayilar, sayiDurumu = 'hazir', onSayiKaydet, onZamanlayici, onTakvim }) => {
  const youtube = useYoutube();
  const sirket = veri.profiller.filter(p => p.id !== EYLUL), eylul = veri.profiller.filter(p => p.id === EYLUL);
  const kart = (p: Profil) => {
      const ic = veri.icerikler.filter(i => i.profil === p.id);
      return (
        <div key={p.id} className={`${KART} p-4 min-w-0 space-y-2.5 hover:ring-2 hover:ring-[#F26B6F]/40`}>
        <button type="button" onClick={() => onSec(p.id)} className="block w-full min-w-0 text-left space-y-2.5 cursor-pointer">
          <span className="flex items-center gap-2">
            <span className={`flex-1 text-[16px] font-bold ${YAZI}`}>{p.ad}</span>
            <ArrowRight className={`w-4 h-4 ${IKINCIL}`} />
          </span>
          {/* Kutu yazısı kadar geniş (23 Aralık): "Beklemede", "Paylaşıldı" telefonda da tam okunur */}
          <span className="flex gap-1">
            {ASAMALAR.map(a => (
              <span key={a.id} className="rounded-lg bg-[#F3EFE8] dark:bg-[#1C1C1C] flex-auto px-1 py-1.5 text-center">
                <b className={`block text-[15px] tabular-nums ${YAZI}`}>{ic.filter(i => i.asama === a.id).length}</b>
                <span className={`block text-[10.5px] whitespace-nowrap ${IKINCIL}`}>{a.ad}</span>
              </span>
            ))}
          </span>
          <SonGonderi icerikler={veri.icerikler} profilId={p.id} profiller={veri.profiller} />
        </button>
        {p.id === HAFTALIK_PROFIL && <HaftalikTaslak icerikler={veri.icerikler} onZamanlayici={onZamanlayici} onTakvim={onTakvim ? () => onTakvim(p.id) : undefined} />}
        <ProfilSayilariKutusu profil={p} olcumler={sayilar?.profiller[p.id]} durum={sayiDurumu} youtube={youtube}
          onKaydet={onSayiKaydet ? (k, o) => onSayiKaydet(p, k, o) : undefined} />
        </div>
      );
  };
  // Solda ilk şirket hesabı, sağda öbürleri ve altında Eylül (28 Aralık, Kemal); telefonda aynı sırayla tek sütun
  return (
    <div className="space-y-2">
      <h2 className={GRUP_ADI}>Şirket hesapları</h2>
      <div className="grid gap-3 sm:grid-cols-2 items-start">
        {sirket.slice(0, 1).map(kart)}
        <div className="min-w-0 space-y-3">
          {sirket.slice(1).map(kart)}
          {eylul.length > 0 && <h2 className={`${GRUP_ADI} pt-2`}>Eylül'ün kanalları</h2>}
          {eylul.map(kart)}
        </div>
      </div>
    </div>
  );
};

/** Bir konunun fikirleri; ilk grup açık, öbürleri kapalı başlar. Tek grupsa başlık yok */
const Grup: React.FC<{ g: IcerikGrubu<Icerik>; tek: boolean; ilk: boolean; /** Panoya gelinen fikir: grubu açık başlar */ gelinen: string | null; satir: (i: Icerik, kisa: string) => React.ReactNode }> = ({ g, tek, ilk, gelinen, satir }) => {
  const [yeri] = useState(() => g.satirlar.findIndex(s => s.i.id === gelinen));
  const [acik, setAcik] = useState(ilk || yeri >= 0);
  const [hepsi, setHepsi] = useState(yeri >= ILK);
  const gorunur = tek || acik;
  return (
    <section aria-label={g.ad} className={`border-t first:border-t-0 ${CIZGI}`}>
      {!tek && (
        <button type="button" onClick={() => setAcik(a => !a)} aria-expanded={acik} className={`w-full min-h-12 px-3.5 flex items-center gap-2 text-left ${USTU}`}>
          <h3 className={`min-w-0 text-[14px] font-bold leading-snug ${YAZI}`}>{g.ad}</h3>
          <span className={`text-[13px] tabular-nums ${IKINCIL}`}>{g.satirlar.length}</span>
          <ChevronDown className={`ml-auto w-4 h-4 shrink-0 ${acik ? 'rotate-180' : ''} ${IKINCIL}`} />
        </button>
      )}
      {gorunur && <ul>{(hepsi ? g.satirlar : g.satirlar.slice(0, ILK)).map(s => satir(s.i, s.kisa))}</ul>}
      {gorunur && g.satirlar.length > ILK && (
        <button type="button" onClick={() => setHepsi(h => !h)} aria-expanded={hepsi} className={`w-full min-h-11 px-3.5 text-left text-[13px] font-semibold border-t ${CIZGI} ${IKINCIL} ${USTU}`}>{hepsi ? 'Daha az' : `${g.satirlar.length - ILK} fikir daha`}</button>
      )}
    </section>
  );
};

export const IcerikProfiller: React.FC<{
  /** Paylaşıma hazır sekmesi mi, Profiller mi */
  hazir: boolean;
  onHazir: () => void;
  onProfiller: () => void;
  onAjans: () => void;
  onZamanlayici?: () => void;
  /** Paylaşıma hazır'da kartına gidilecek içerik (Takvim'den); açılınca `onIstekAcildi` */
  istek?: string | null;
  onIstekAcildi?: () => void;
}> = ({ hazir, onHazir, onProfiller, onAjans, onZamanlayici, istek, onIstekAcildi }) => {
  const anahtar = anahtariOku();
  const [veri, setVeri] = useState<IcerikDosyasi | null>(null);
  const [profilId, setProfilId] = useState<string | null>(null);
  const [tur, setTur] = useState<IcerikTuru | 'hepsi'>('hepsi');
  const [kanal, setKanal] = useState<Platform | 'hepsi'>('hepsi');
  const [telefonAsama, setTelefonAsama] = useState<Asama>('fikir');
  const [mesgul, setMesgul] = useState<string | null>(null);
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [silinecek, setSilinecek] = useState<string | null>(null);
  const [okumaHatasi, setOkumaHatasi] = useState<string | null>(null);
  const [yeni, setYeni] = useState<{ baslik: string; tur: IcerikTuru; kanallar: Platform[] } | null>(null);
  const [sayilar, setSayilar] = useState<SayiDosyasi | null>(null);
  const [sayiDurumu, setSayiDurumu] = useState<SayiDurumu>('okunuyor');
  const [gorunum, setGorunum] = useState<'pano' | 'takvim'>('pano');
  const [suzAcik, setSuzAcik] = useState(false);
  /** Özeti ve düğmeleri görünen fikir */
  const [acikFikir, setAcikFikir] = useState<string | null>(null);
  /** Paylaşıma hazır'daki karttan "Panoda aç" ile gelinen fikir */
  const gelinen = useRef<string | null>(null);
  const profilYeri = useRef<HTMLDivElement>(null);
  const panoBasi = useRef<HTMLDivElement>(null);
  /** "Panoda aç"la çıkılan kart: geri oku Paylaşıma hazır'a, o karta döner; boşsa profil kartlarına */
  const donulecek = useRef<string | null>(null);
  const [raf, setRaf] = useState<RafSecimi | null>(null);
  /** büyük görünümde açık önizleme */
  const [buyuk, setBuyuk] = useState<{ icerik: Icerik; sira: number } | null>(null);

  useEffect(() => {
    if (!anahtar) return;
    let iptal = false;
    // Yazılar okununca önizleme resimleri inmeye başlar (gece turu görselleriyle aynı kuyruk)
    icerikOku(anahtar).then(d => { if (!iptal) setVeri(d); }).catch(e => { if (!iptal) setOkumaHatasi(hata(e)); }).finally(yazilarHazir);
    // Sayılar ayrı okunur; okunamazsa yalnız o kutu uyarır, yazma kapanır
    profilSayilariOku(anahtar).then(d => { if (!iptal) { setSayilar(d); setSayiDurumu('hazir'); } }).catch(() => { if (!iptal) setSayiDurumu('hata'); });
    return () => { iptal = true; };
  }, [anahtar]);

  // Uzun listeden profile girince sayfanın başı, dönünce bırakılan yer görünsün
  const oncekiProfil = useRef<string | null>(null);
  useEffect(() => {
    if (hazir) {
      const kart = donulecek.current && document.getElementById(gonderiYeri(donulecek.current));
      // Tarayıcının geri tuşu kendi kaydırmasını yapar; kart ondan sonra ekrana gelir
      if (kart) requestAnimationFrame(() => kart.scrollIntoView({ block: 'start' }));
      donulecek.current = oncekiProfil.current = null;
      setProfilId(null);
      return;
    }
    if (profilId && !gelinen.current) panoBasi.current?.scrollIntoView({ block: 'start' });
    if (!profilId && oncekiProfil.current) profilYeri.current?.scrollIntoView({ block: 'start' });
    if (profilId) gelinen.current = null;
    oncekiProfil.current = profilId;
  }, [profilId, hazir]);

  // Takvim'den gelince: içeriğin aşaması seçilir, kartı ekrana gelir (30 Aralık)
  const gidilecek = useRef<string | null>(null);
  useEffect(() => {
    if (!istek || !veri || !hazir) return;
    const i = veri.icerikler.find(x => x.id === istek);
    if (i) { gidilecek.current = i.id; setRaf(rafSecimi(veri, i)); }
    onIstekAcildi?.();
  }, [istek, veri, hazir]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!gidilecek.current) return;
    document.getElementById(gonderiYeri(gidilecek.current))?.scrollIntoView({ block: 'start' });
    gidilecek.current = null;
  }, [raf]);

  /** Yalnız "Kaydet"e basınca; hata yazısı döner, başarıda null */
  const sayiKaydet = async (p: Profil, k: Platform, o: Olcum): Promise<string | null> => {
    if (!anahtar) return 'Ajans bağlantısı yok';
    try {
      setSayilar(await olcumKaydet(anahtar, p.id, k, o, `KKM profil sayıları: ${p.ad} · ${PLATFORM_ADI[k]} (${o.tarih})`));
      return null;
    } catch (e) { return hata(e); }
  };

  const profil = veri?.profiller.find(p => p.id === profilId) || null;
  const liste = useMemo(() => (veri?.icerikler || []).filter(i => i.profil === profilId
    && (tur === 'hepsi' || i.tur === tur) && (kanal === 'hepsi' || gorunenKanallar(i, veri?.profiller || []).includes(kanal))), [veri, profilId, tur, kanal]);

  /** Taslağa alınınca: hangi ajan, hangi gece (13 Kasım, Kemal) */
  const taslakMesaji = async (i: Icerik): Promise<string> => {
    const ajan = i.tur === 'video' || i.tur === 'short' ? 'video-yapimcisi' : 'sosyal-medya-yapimcisi';
    const bas = `"${i.baslik}" taslağa alındı.`;
    try {
      const z = await zamanlayiciOku(anahtar!);
      const tur = ajaninSiradakiTuru(z, ajan);
      if (tur === 'kapali') return `${bas} ${ajanAdi(ajan)}'nın yakında çalışacağı bir gece yok; istek kuyrukta bekler. Ajanlar ve otomasyonlar → Zamanlayıcı'dan "Bu gece de" diyebilirsin.`;
      return `${bas} ${ajanAdi(ajan)} ${turGecesiYazisi(tur, z.turSaati)} taslağını hazırlar; sonuç Onay bekleyenler'e gelir.`;
    } catch {
      return `${bas} ${ajanAdi(ajan)} sırası gelince taslağını hazırlar (zamanlayıcı okunamadı).`;
    }
  };

  const calistir = async (ad: string, f: () => Promise<IcerikDosyasi>, tamam?: string | (() => Promise<string>)) => {
    if (!anahtar) return;
    setMesgul(ad); setMesaj(null);
    try { setVeri(await f()); if (tamam) setMesaj(typeof tamam === 'string' ? tamam : await tamam()); } catch (e) { setMesaj(`Yazılamadı: ${hata(e)}`); } finally { setMesgul(null); }
  };

  if (!anahtar) {
    return (
      <section className={`${KART} p-4 text-[13px] ${YAZI}`}>
        İçerikler ajansın deposundan okunur; bu tarayıcıda Ajans bağlantısı yok.{' '}
        <button type="button" onClick={onAjans} className="underline cursor-pointer">Ajans bağlantısı</button>
      </section>
    );
  }
  if (okumaHatasi) return <p className={`${KART} p-4 text-[13px] ${YAZI}`}>İçerikler okunamadı: {okumaHatasi}. Bir şey yazılmadı; sayfayı yenileyip yeniden dene.</p>;
  if (!veri) return <p className={`text-[13px] ${IKINCIL}`}>İçerikler okunuyor…</p>;

  // ---------------------------------------------------------------- Paylaşıma hazır ve profil kartları
  const profilAc = (id: string, g: 'pano' | 'takvim', fikir?: Icerik) => {
    gelinen.current = donulecek.current = fikir?.id || null;
    setProfilId(id); setTur('hepsi'); setKanal('hepsi'); setGorunum(g); setSuzAcik(false); setAcikFikir(fikir?.id || null); setSilinecek(null);
    setTelefonAsama(fikir?.asama || varsayilanAsama(veri.icerikler.filter(i => i.profil === id)));
  };
  const buyukGorunum = buyuk && <OnizlemeBuyuk anahtar={anahtar} yollar={onizlemeYollari(buyuk.icerik)} baslik={buyuk.icerik.baslik} icerik={buyuk.icerik} kanallar={gorunenKanallar(buyuk.icerik, veri.profiller)} ilk={buyuk.sira} onKapat={() => setBuyuk(null)} />;
  if (hazir) return (
    <>
      {buyukGorunum}
      <HazirGonderiler anahtar={anahtar} veri={veri} secim={raf || rafBaslangici(veri)} onSecim={setRaf} onAc={(i, sira) => setBuyuk({ icerik: i, sira })} onPano={i => { profilAc(i.profil, 'pano', i); onProfiller(); }} />
    </>
  );
  if (!profil) return (
    <div ref={profilYeri} className="scroll-mt-20">
      <ProfilKartlari veri={veri} onSec={id => profilAc(id, 'pano')} onTakvim={id => profilAc(id, 'takvim')}
        sayilar={sayilar} sayiDurumu={sayiDurumu} onSayiKaydet={sayiKaydet} onZamanlayici={onZamanlayici} />
    </div>
  );

  // ---------------------------------------------------------------- profil sayfası
  const platformlar = profil.kanallar.map(k => k.platform);
  /** Yeni fikirde kanallar eşleme tablosundan seçili gelir; Kemal eklemeden önce değiştirebilir */
  const turKanallari = (t: IcerikTuru): Platform[] => {
    const k = gorunenKanallar({ profil: profil.id, tur: t, kanallar: [], asama: 'fikir' }, veri.profiller);
    return k.length ? k : platformlar.slice(0, 1);
  };
  const acikKanallar = profil.kanallar.filter(k => k.acik), acilacaklar = profil.kanallar.filter(k => !k.acik);
  const suzYazisi = [tur === 'hepsi' ? '' : TUR_ADI[tur], kanal === 'hepsi' ? '' : PLATFORM_ADI[kanal]].filter(Boolean).join(' · ');
  /** "Panoda aç"la gelince satır bir kez ekrana gelir */
  const geldi = (el: HTMLLIElement | null) => { el?.scrollIntoView({ block: 'start' }); };
  /** Tek satır fikir; basınca özeti, getireni ve düğmeleri */
  const satir = (i: Icerik, kisa: string) => {
    const { onceki, sonraki } = akisKomsulari(i.asama);
    const yollar = onizlemeYollari(i);
    const acik = acikFikir === i.id;
    const baglanti = gosterilecekBaglanti(i);
    const listeli = acik && i.asama !== 'paylasildi' && !!nereyeGidecek(i, veri.profiller);
    const bilgi = [TUR_ADI[i.tur] ?? i.tur, !listeli && gorunenKanallar(i, veri.profiller).map(k => PLATFORM_ADI[k]).join(', ')].filter(Boolean).join(' · ');
    return (
      <li key={i.id} ref={gelinen.current === i.id ? geldi : undefined} className={`scroll-mt-20 border-t ${CIZGI} ${acik ? 'bg-[#F3EFE8]/60 dark:bg-[#1C1C1C]/50' : ''}`}>
        <div className="flex items-center">
          {!acik && yollar.length > 0 && <span className="pl-3 py-1.5 shrink-0"><KucukOnizleme boy="w-11 h-11" anahtar={anahtar} yollar={yollar} baslik={i.baslik} onAc={() => setBuyuk({ icerik: i, sira: 0 })} /></span>}
          <button type="button" onClick={() => { setSilinecek(null); setAcikFikir(acik ? null : i.id); }} aria-expanded={acik} className={`flex-1 min-w-0 min-h-12 px-3.5 py-1.5 text-left ${USTU}`}>
            <span className={`block text-[13px] font-semibold leading-snug break-words ${acik ? '' : 'line-clamp-2'} ${YAZI}`}>{acik ? i.baslik : kisa}</span>
            {bilgi && <span className={`block text-[12px] leading-snug ${IKINCIL}`}>{bilgi}</span>}
          </button>
        </div>
        {acik && <div className="px-3.5 pb-3 space-y-2">
        <OnizlemeSeridi className="max-w-[260px] rounded-lg" anahtar={anahtar} icerik={i} onAc={sira => setBuyuk({ icerik: i, sira })} />
        {onizlemeYokGoster(i.asama, yollar.length) && <div className={`text-[12px] ${IKINCIL}`}>Önizleme yok</div>}
        {i.ozet && <GonderiYazisiKutusu ozet={i.ozet} />}
        <NereyeGidecek icerik={i} profiller={veri.profiller} />
        {i.kaynak && <p className={`text-[12px] ${IKINCIL}`}>{i.kaynak === 'kemal' ? 'Senin fikrin' : `Getiren: ${ajanAdi(i.kaynak)}`}</p>}
        <div className="flex flex-wrap gap-1.5">
          {baglanti && <a href={baglanti} target="_blank" rel="noreferrer" className={DUGME_BOS}>Taslağı aç <ExternalLink className="w-3 h-3" /></a>}
          {onceki && <button type="button" disabled={!!mesgul} onClick={() => void calistir(i.id, () => asamaDegistir(anahtar, i, onceki, profil.ad))} className={DUGME_BOS} title="Önceki aşamaya al"><ArrowLeft className="w-3 h-3" /> {asamaAdi(onceki)}</button>}
          {sonraki && (
            <button type="button" disabled={!!mesgul} onClick={() => void calistir(i.id, () => asamaDegistir(anahtar, i, sonraki, profil.ad),
              i.asama === 'fikir' ? () => taslakMesaji(i) : undefined)} className={DUGME_LAC}>
              {mesgul === i.id ? '…' : <>{sonraki === 'taslak' ? 'Taslağa al' : asamaAdi(sonraki)} <ArrowRight className="w-3 h-3" /></>}
            </button>
          )}
          {beklemeyeAlinabilir(i.asama) && <button type="button" disabled={!!mesgul} onClick={() => void calistir(i.id, () => asamaDegistir(anahtar, i, 'beklemede', profil.ad))} className={DUGME_BOS} title="Beklemeye al"><Pause className="w-3 h-3" /> Beklet</button>}
          {i.asama === 'beklemede' && <button type="button" disabled={!!mesgul} onClick={() => void calistir(i.id, () => asamaDegistir(anahtar, i, 'fikir', profil.ad))} className={DUGME_LAC}>{mesgul === i.id ? '…' : <><Play className="w-3 h-3" /> Sıraya al</>}</button>}
          {silinecek === i.id ? (
            <>
              <button type="button" disabled={!!mesgul} onClick={() => void calistir(i.id, () => icerikDegistir(anahtar, `KKM içerik: "${i.baslik}" silindi`, d => ({ ...d, icerikler: d.icerikler.filter(x => x.id !== i.id) })))} className={`${DUGME_BOS} text-[#D6484C]`}>Sil</button>
              <button type="button" onClick={() => setSilinecek(null)} className={DUGME_BOS}>Vazgeç</button>
            </>
          ) : <button type="button" onClick={() => setSilinecek(i.id)} className={DUGME_BOS}><Trash2 className="w-3 h-3" /> Sil</button>}
        </div>
        </div>}
      </li>
    );
  };

  const asamaSayisi = (a: Asama) => liste.filter(i => i.asama === a).length;

  return (
    <>
    {buyukGorunum}
    <div ref={panoBasi} className="scroll-mt-20 space-y-3">
      <section className={`${KART} p-3.5 space-y-2.5`}>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => (donulecek.current ? onHazir() : setProfilId(null))} className={DUGME_BOS} aria-label={donulecek.current ? 'Paylaşıma hazır listesine dön' : 'Profillere dön'}><ArrowLeft className="w-3.5 h-3.5" /></button>
          <span className={`flex-1 text-[17px] font-bold ${YAZI}`}>{profil.ad}</span>
          <button type="button" onClick={() => setYeni({ baslik: '', tur: 'video', kanallar: turKanallari('video') })} className={DUGME_LAC}><Plus className="w-3.5 h-3.5" /> Fikir</button>
        </div>
        {acikKanallar.length > 0 && <div className="flex flex-wrap gap-1.5">{acikKanallar.map(k => <KanalCipi key={k.platform} k={k} />)}</div>}
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setGorunum('pano')} aria-pressed={gorunum === 'pano'} className={cip(gorunum === 'pano')}>Pano</button>
          <button type="button" onClick={() => setGorunum('takvim')} aria-pressed={gorunum === 'takvim'} className={`${cip(gorunum === 'takvim')} inline-flex items-center gap-1`}><CalendarRange className="w-3.5 h-3.5" /> Takvim</button>
          <button type="button" onClick={() => setSuzAcik(a => !a)} aria-expanded={suzAcik} className={`${cip(!!suzYazisi)} ml-auto inline-flex items-center gap-1`}>Süz{suzYazisi ? `: ${suzYazisi}` : ''} <ChevronDown className={`w-3.5 h-3.5 ${suzAcik ? 'rotate-180' : ''}`} /></button>
        </div>
        {suzAcik && (<>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={ETIKET}>Tür</span>
          {(['hepsi', ...ICERIK_TURLERI] as const).map(t => (
            <button key={t} type="button" onClick={() => setTur(t)} aria-pressed={tur === t} className={cip(tur === t)}>{t === 'hepsi' ? 'Hepsi' : TUR_ADI[t]}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={ETIKET}>Kanal</span>
          {(['hepsi', ...platformlar] as const).map(k => (
            <button key={k} type="button" onClick={() => setKanal(k)} aria-pressed={kanal === k} className={cip(kanal === k)}>{k === 'hepsi' ? 'Hepsi' : PLATFORM_ADI[k]}</button>
          ))}
        </div>
        </>)}
      </section>

      {yeni && (
        <form className={`${KART} p-3 space-y-2`} onSubmit={e => {
          e.preventDefault();
          if (!yeni.baslik.trim() || !yeni.kanallar.length) return;
          const ic: Icerik = { id: yeniIcerikKimligi(), profil: profil.id, tur: yeni.tur, kanallar: yeni.kanallar, baslik: yeni.baslik.trim(), asama: 'fikir', kaynak: 'kemal', tarih: new Date().toISOString() };
          void calistir('yeni', () => icerikDegistir(anahtar, `KKM içerik: yeni fikir "${ic.baslik}"`, d => ({ ...d, icerikler: [...d.icerikler, ic] })), 'Fikir eklendi.').then(() => setYeni(null));
        }}>
          <div className="flex items-center gap-2">
            <input autoFocus value={yeni.baslik} onChange={e => setYeni({ ...yeni, baslik: e.target.value })} placeholder="Fikrin kısaca…"
              className={`flex-1 min-w-0 min-h-11 px-3 rounded-lg text-[13px] bg-[#F3EFE8] dark:bg-[#1C1C1C] ${YAZI} focus:outline-hidden`} />
            <button type="button" onClick={() => setYeni(null)} aria-label="Vazgeç" className={`w-11 h-11 flex items-center justify-center ${IKINCIL} cursor-pointer`}><X className="w-4 h-4" /></button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ICERIK_TURLERI.map(t => <button key={t} type="button" onClick={() => setYeni({ ...yeni, tur: t, kanallar: turKanallari(t) })} aria-pressed={yeni.tur === t} className={cip(yeni.tur === t)}>{TUR_ADI[t]}</button>)}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[...new Set([...platformlar, ...turKanallari(yeni.tur)])].map(k => {
              const on = yeni.kanallar.includes(k);
              return <button key={k} type="button" onClick={() => setYeni({ ...yeni, kanallar: on ? yeni.kanallar.filter(x => x !== k) : [...yeni.kanallar, k] })} aria-pressed={on} className={cip(on)}>{PLATFORM_ADI[k]}</button>;
            })}
          </div>
          <button type="submit" disabled={!yeni.baslik.trim() || !yeni.kanallar.length || !!mesgul} className={DUGME_LAC}>{mesgul === 'yeni' ? 'Ekleniyor…' : 'Fikirlere ekle'}</button>
        </form>
      )}

      {mesaj && <p className={`px-3 py-2 rounded-lg bg-[#F3EFE8] dark:bg-[#2F2F2F] text-[12px] ${YAZI}`}>{mesaj} <button type="button" onClick={() => setMesaj(null)} className="underline cursor-pointer">tamam</button></p>}

      {gorunum === 'takvim' ? (
        <IcerikTakvimi anahtar={anahtar} liste={liste} hepsi={veri.icerikler} profiller={veri.profiller} profilId={profil.id}
          onAc={(i, sira) => setBuyuk({ icerik: i, sira })} />
      ) : (<>
      {/* Telefonda aşama sekmeleri, masaüstünde beş sütun */}
      <div className="flex gap-1.5 overflow-x-auto lg:hidden">
        {ASAMALAR.map(a => (
          <button key={a.id} type="button" onClick={() => setTelefonAsama(a.id)} aria-pressed={telefonAsama === a.id} className={`${cip(telefonAsama === a.id)} shrink-0 min-h-11 whitespace-nowrap`}>
            {a.ad}{asamaSayisi(a.id) ? ` · ${asamaSayisi(a.id)}` : ''}
          </button>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-5 items-start">
        {ASAMALAR.map(a => {
          const l = liste.filter(i => i.asama === a.id);
          const gruplar = icerikGruplari(l);
          return (
            <section key={a.id} className={`${KART} overflow-hidden min-w-0 ${telefonAsama === a.id ? '' : 'hidden lg:block'}`}>
              <div className={`hidden lg:flex items-center gap-2 px-3.5 py-2.5 ${ETIKET}`}><span className="flex-1">{a.ad}</span><span className="tabular-nums">{l.length}</span></div>
              {l.length ? gruplar.map((g, n) => <Grup key={`${profil.id}:${g.ad}`} g={g} tek={gruplar.length === 1} ilk={n === 0} gelinen={gelinen.current} satir={satir} />)
                : <p className={`px-3.5 py-3 text-[13px] ${IKINCIL}`}>{a.id === 'fikir' ? 'Henüz fikir yok. Ajan getirince ya da "+ Fikir" ile eklenince burada.' : a.id === 'beklemede' ? 'Bekletilen fikir yok.' : 'Boş.'}</p>}
            </section>
          );
        })}
      </div>
      </>)}
      {acilacaklar.length > 0 && <p className={`px-1 text-[12px] ${IKINCIL}`}>Açılacak kanallar: {acilacaklar.map(k => PLATFORM_ADI[k.platform]).join(', ')}</p>}
    </div>
    </>
  );
};

export default IcerikProfiller;
