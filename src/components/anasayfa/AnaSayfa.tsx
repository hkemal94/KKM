import { kararlariOku, type OneriKarari } from '../../lib/ajanOnerileri';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, BarChart3, Bell, Bot, CalendarDays, ChevronDown, Gamepad2, Image as GorselSimgesi, Inbox, Moon, NotebookPen, X } from 'lucide-react';
import type { Item } from '../../types';
import type { Bildirim } from '../../lib/bildirimler';
import { ONAYLAR_TABLODA } from '../../lib/onaylar';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { isleriOku, type IsDosyasi } from '../../lib/isler';
import { istekleriOku, type KemalIstegi } from '../../lib/kemalIstekleri';
import { sendenBekleyenler } from '../../lib/sendenBeklenen';
import { bugunSirada, siradakiTurGunu, VARSAYILAN_TUR_SAATI, zamanlayiciOku, type AjanZamani, type Zamanlayici } from '../../lib/ajanlar';
import { ajanAdi, geceTurunuOku, gorselAdresi, gorselYolu, turGunuYazi, yazilarHazir, type GeceTuruDosyasi, type TurAjani, type TurGorseli } from '../../lib/geceTuru';
import { onemliSonuclar, tekSatirUyari } from '../../lib/sabahTepsisi';
import { durumOzetiniOku, type DurumOzeti } from '../../lib/oyunKimligi';
import { projeOyunlari } from '../../lib/projeOyunlari';
import { OyunLogosu } from '../oyun/DurumOzeti';
import { oyunIkonuBul } from '../oyun/OyunIkonlari';
import { NotDefteri } from './NotDefteri';
import { AracHaklariKutusu } from '../ajans/AracHaklari';
import { SayfaBasi } from '../kabuk/SayfaBasi';
import { SosyalOzeti } from '../urunler/SosyalIstatistik';
import { ETIKET, IKINCIL, KART, YAZI } from './stil';

/**
 * Ana sayfa (12 Kasım, Kemal: "Tepsiyi bir yerde, onayları bir yerde
 * gördüğüm böyle bir ekran istiyorum. Notlarım bir yerde olsun.").
 * Kompakt ve dolu (DK Lite kuralıyla aynı: boş delik yok, ekrana yayılmaz).
 *
 *   Sabah tepsisi      — 8 Aralık (Kemal: "daha kısa olsun"; en çok telefondan):
 *                        ilk bakışta araç hakları tek satır, senden beklenenlerin
 *                        sayısı ve ilk 3'ü, gece turunun en önemli 3 sonucu
 *                        (`lib/sabahTepsisi.ts`, onaya düşenler önce). Kalan sonuçlar,
 *                        boş geçen ajanlar ve görseller "Ayrıntılar"da (varsayılan
 *                        kapalı; görseller yalnız açılınca iner)
 *   Onaylar            — zildeki bekleyenler; Onay bekleyenler'e götürür
 *   Notlarım           — not defteri (Notlar sayfasının aynısı, kısa)
 *   Bu gece            — zamanlayıcıdan sıradaki turun ajanları
 *   Projeler           — oyunların logosu (yoksa kapağı) ve durum özeti,
 *                        ajansta çalışılan işler; 8 Aralık (Kemal: Cards Club ve
 *                        DK Lite yoktu, odak bu ikisi): bütün oyunlar, ikisi en üstte
 *                        (`lib/projeOyunlari.ts`)
 *   Sosyal medya       — Kems Company'nin Instagram ve Threads takipçisi ve son
 *                        gönderisi, hesaptan canlı (6 Aralık); "İçerik'te ayrıntı"
 *
 * Hepsi okunur; kayda ve depoya hiçbir şey yazılmaz.
 */

type Hedef = 'onay' | 'notlar' | 'isler' | 'sendenbeklenen' | 'ajanlar' | 'oyun' | 'profiller';

interface Props {
  items: Item[];
  bildirimler: Bildirim[];
  onGit: (hedef: Hedef) => void;
  /** Tepsideki işe basınca Onay bekleyenler o iş açık gelir (13 Kasım) */
  onIsAc?: (anahtar: string) => void;
  onAddItem: (item: Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & { id?: string }) => Promise<void>;
  onUpdateItem: (item: Item) => Promise<void>;
  onMaddeAc: (item: Item) => void;
}

const Kart: React.FC<{ baslik: string; simge: React.ElementType; git?: () => void; gitAdi?: string; children: React.ReactNode; className?: string }> = ({ baslik, simge: Simge, git, gitAdi, children, className }) => (
  <section className={`${KART} p-3.5 min-w-0 ${className || ''}`}>
    <div className="flex items-center gap-2 mb-2">
      <Simge className="w-4 h-4 text-[#F26B6F] shrink-0" />
      <h2 className={`flex-1 ${ETIKET}`}>{baslik}</h2>
      {git && (
        <button type="button" onClick={git} className={`inline-flex items-center gap-1 text-[11px] font-semibold ${YAZI} hover:text-[#F26B6F] cursor-pointer`}>
          {gitAdi || 'Aç'} <ArrowRight className="w-3 h-3" />
        </button>
      )}
    </div>
    {children}
  </section>
);

/**
 * Gizli depodaki görsel: yüklenince görünür. Kırpılmaz, kendi oranıyla krem
 * zeminde durur (3 Aralık, Kemal: "Pullar neden kare?"; pul dişleri kesilmesin).
 * Küçük yerde önizleme indirilir, büyük hâl yalnız basınca (3 Aralık, `gorselYolu`).
 * Sırası gelene kadar (yazılar okunurken) yerinde krem iskelet kutu durur.
 */
const DepoGorseli: React.FC<{ anahtar: string; dal: string; g: TurGorseli; className: string; boy?: 'kucuk' | 'buyuk' }> = ({ anahtar, dal, g, className, boy = 'kucuk' }) => {
  const [src, setSrc] = useState<string | null>(null);
  const yol = gorselYolu(g, boy === 'buyuk' ? 'buyuk' : 'kucuk');
  useEffect(() => {
    let iptal = false;
    setSrc(null);
    gorselAdresi(anahtar, dal, yol).then(s => { if (!iptal) setSrc(s); }).catch(() => { /* görünmez */ });
    return () => { iptal = true; };
  }, [anahtar, dal, yol]);
  return src
    ? <img src={src} alt={g.baslik || ''} className={`${className} object-contain bg-[#F3EFE8] dark:bg-[#1C1C1C]`} />
    : <span className={`${className} aspect-[5/6] bg-[#F3EFE8] dark:bg-[#1C1C1C] animate-pulse`} />;
};

/** Ajansın görselleri, gün gün (tıklanan gün en üstte) */
const Galeri: React.FC<{ anahtar: string; veri: GeceTuruDosyasi; gun: string; onKapat: () => void }> = ({ anahtar, veri, gun, onKapat }) => {
  const turlar = veri.turlar.filter(t => t.gorseller.length);
  // Basılan görselin büyük hâli (yalnız o zaman iner)
  const [buyuk, setBuyuk] = useState<TurGorseli | null>(null);
  useEffect(() => {
    document.getElementById(`galeri-${gun}`)?.scrollIntoView({ block: 'start' });
  }, [gun]);
  useEffect(() => {
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (buyuk) setBuyuk(null); else onKapat(); } };
    window.addEventListener('keydown', tus);
    return () => window.removeEventListener('keydown', tus);
  }, [buyuk, onKapat]);
  return (
    <div className="fixed inset-0 z-[90] bg-[#F3EFE8] dark:bg-[#1C1C1C] overflow-y-auto">
      {buyuk && (
        <div className="fixed inset-0 z-20 flex flex-col bg-[#F3EFE8] dark:bg-[#1C1C1C]" role="dialog" aria-label={buyuk.baslik || 'Görsel'}>
          <div className="flex items-center gap-2 px-4 py-3 border-b border-[#CFC5B4] dark:border-[#3A3A3A]">
            <span className={`flex-1 min-w-0 truncate text-[13px] font-semibold ${YAZI}`}>{buyuk.baslik || 'Günün görseli'}</span>
            <button type="button" onClick={() => setBuyuk(null)} className={`inline-flex items-center gap-1 min-h-11 px-3 rounded-lg border border-[#CFC5B4] dark:border-[#3A3A3A] text-[12px] font-semibold ${YAZI} cursor-pointer`}>
              <X className="w-3.5 h-3.5" /> Kapat
            </button>
          </div>
          <div className="flex-1 min-h-0 p-3 flex items-center justify-center">
            <DepoGorseli anahtar={anahtar} dal={veri.gorselDali} g={buyuk} boy="buyuk" className="max-w-full max-h-full h-full w-auto rounded-xl block" />
          </div>
        </div>
      )}
      <div className="sticky top-0 z-10 flex items-center gap-2 px-4 py-3 bg-[#F3EFE8]/95 dark:bg-[#1C1C1C]/95 border-b border-[#CFC5B4] dark:border-[#3A3A3A]">
        <GorselSimgesi className="w-4 h-4 text-[#F26B6F]" />
        <span className={`flex-1 text-[14px] font-bold ${YAZI}`}>Gece turunun görselleri</span>
        <button type="button" onClick={onKapat} className={`inline-flex items-center gap-1 min-h-11 px-3 rounded-lg border border-[#CFC5B4] dark:border-[#3A3A3A] text-[12px] font-semibold ${YAZI} cursor-pointer`}>
          <X className="w-3.5 h-3.5" /> Kapat
        </button>
      </div>
      <div className="max-w-5xl mx-auto p-4 space-y-5">
        <p className={`text-[12px] ${IKINCIL}`}>Hepsi yapay zekâ taslağı; sen onaylamadan hiçbir yere gitmez.</p>
        {turlar.map(t => (
          <section key={t.tarih} id={`galeri-${t.tarih}`} className="scroll-mt-16">
            <h3 className={`mb-2 text-[13px] font-bold ${YAZI}`}>{turGunuYazi(t.tarih)}</h3>
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {t.gorseller.map(g => (
                <figure key={g.yol} className="min-w-0">
                  <button type="button" onClick={() => setBuyuk(g)} title="Büyük aç" className="block w-full cursor-zoom-in">
                    <DepoGorseli anahtar={anahtar} dal={veri.gorselDali} g={g} className="w-full h-48 lg:h-60 rounded-xl block border border-[#CFC5B4]/70 dark:border-[#3A3A3A]" />
                  </button>
                  {g.baslik && <figcaption className={`mt-1 text-[12px] ${IKINCIL}`}>{g.baslik}</figcaption>}
                </figure>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};

export const AnaSayfa: React.FC<Props> = ({ items, bildirimler, onGit, onIsAc, onAddItem, onUpdateItem, onMaddeAc }) => {
  const anahtar = anahtariOku();
  const [tur, setTur] = useState<GeceTuruDosyasi | null | undefined>(undefined);
  const [isler, setIsler] = useState<IsDosyasi | null>(null);
  const [istekler, setIstekler] = useState<KemalIstegi[]>([]);
  const [zaman, setZaman] = useState<Zamanlayici | null>(null);
  const [kararlar, setKararlar] = useState<Record<string, OneriKarari>>({});
  const [galeriGunu, setGaleriGunu] = useState<string | null>(null);
  // Tepsinin Ayrıntılar bölümü; varsayılan kapalı, yalnız bu sayfada (kayda yazılmaz)
  const [ayrintiAcik, setAyrintiAcik] = useState(false);
  const galeriKapat = useCallback(() => setGaleriGunu(null), []);

  useEffect(() => {
    if (!anahtar) return;
    let iptal = false;
    const okumalar = [
      geceTurunuOku(anahtar).then(t => { if (!iptal) setTur(t); }),
      isleriOku(anahtar).then(i => { if (!iptal) setIsler(i); }).catch(() => { /* yok */ }),
      // 3 Aralık: Senden beklenenler'de kapatılan işler (istekler dosyasındaki 'kapat' satırları) kutuda görünmez
      istekleriOku(anahtar).then(l => { if (!iptal) setIstekler(l); }).catch(() => { /* okunamazsa süzülmez */ }),
      kararlariOku(anahtar).then(k => { if (!iptal) setKararlar(k); }).catch(() => { /* okunamazsa "Oku ve karar ver" kalır */ }),
      zamanlayiciOku(anahtar).then(z => { if (!iptal) setZaman(z); }).catch(() => { /* okunamazsa kart "—" kalır */ }),
    ];
    // Önce yazılar, sonra resimler (3 Aralık): görseller yazılar okununca (en geç ~3 sn) inmeye başlar
    void Promise.allSettled(okumalar).then(() => yazilarHazir());
    return () => { iptal = true; };
  }, [anahtar]);

  // Oyunlar: künyesinde deposu yazılı olanlar, odaktaki oyunlar en üstte
  const oyunlar = useMemo(() => projeOyunlari(items), [items]);
  const [ozetler, setOzetler] = useState<Record<string, DurumOzeti | null>>({});
  useEffect(() => {
    let iptal = false;
    for (const o of oyunlar) void durumOzetiniOku(o.depo).then(d => { if (!iptal) setOzetler(x => ({ ...x, [o.depo]: d })); });
    return () => { iptal = true; };
  }, [oyunlar]);

  const sonTur = tur?.turlar[0];
  const { one, kalan } = onemliSonuclar(sonTur?.ajanlar || [], kararlar);
  const isYok = sonTur?.ajanlar.filter(a => a.durum === 'is-yok') || [];
  const atlananlar = sonTur?.ajanlar.filter(a => a.durum === 'atlandi') || [];
  const uyari = tekSatirUyari(sonTur?.aracHaklari);
  const gorselSayisi = anahtar ? sonTur?.gorseller.length || 0 : 0;
  const ayrintiSayisi = kalan.length + isYok.length + atlananlar.length + gorselSayisi + (uyari ? 1 : 0);
  const ayrintiOzeti = [
    kalan.length ? `${kalan.length} sonuç daha` : '',
    gorselSayisi ? `${gorselSayisi} görsel` : '',
    isYok.length + atlananlar.length ? `${isYok.length + atlananlar.length} ajan boş` : '',
  ].filter(Boolean).join(' · ');
  // Turun bir sonucu: basınca o iş Onay bekleyenler'de açılır
  const sonucSatiri = (a: TurAjani) => {
    // 13 Kasım, Kemal: cevapladığın iş bir bakışta görünsün
    const k = a.oneri ? kararlar[a.oneri] : undefined;
    const yazi = !k ? null : k.durum === 'duzenle' ? (k.cevaplar ? 'Cevapladın · ajanda' : 'Yorum yazdın · ajanda')
      : k.durum === 'uygula' ? 'Onayladın' : k.durum === 'silindi' ? 'Sildin' : k.durum === 'arsiv' ? 'Arşivledin' : 'Bekletiyorsun';
    return (
      <button type="button" onClick={() => (a.oneri && onIsAc ? onIsAc(`ajan:${a.oneri}`) : onGit('onay'))}
        className={`w-full min-h-11 py-1 text-left text-[14px] leading-snug ${YAZI} hover:text-[#F26B6F] cursor-pointer`}>
        <span className="line-clamp-2"><b>{ajanAdi(a.ajan)}</b>{a.ozet ? ` · ${a.ozet}` : ''}</span>
        {a.oneri && (yazi
          ? <span className="block text-[12px] font-semibold text-[#3C8D5A] dark:text-[#7BC49A]">✓ {yazi}</span>
          : <span className="block text-[12px] font-semibold text-[#D6484C] dark:text-[#F26B6F]">Onayına düştü · oku ve karar ver →</span>)}
      </button>
    );
  };
  const bekleyenler = sendenBekleyenler(isler?.isler || [], istekler);
  const calisilan = (isler?.isler || []).filter(i => i.kimde !== 'Kemal' && i.durum === 'calisiyor');
  const turSaati = zaman?.turSaati || VARSAYILAN_TUR_SAATI;
  const turGunu = siradakiTurGunu(turSaati);
  const turId = `${turGunu.getFullYear()}-${String(turGunu.getMonth() + 1).padStart(2, '0')}-${String(turGunu.getDate()).padStart(2, '0')}`;
  const buGece = zaman ? (Object.entries(zaman.ajanlar) as Array<[string, AjanZamani]>).filter(([ad, z]) => bugunSirada(z, turGunu) || (zaman.ekstra?.[turId] || []).includes(ad)) : [];
  const turKapali = zaman?.turAcik === false || (zaman?.atla || []).includes(turId);
  const toplamOnay = bildirimler.filter(b => b.tur !== 'yedek').reduce((t, b) => t + b.sayi, 0);
  const satir = 'text-[12.5px] leading-snug';
  // Onaylar: telefonda tepsinin hemen altında, masaüstünde sağ sütunun başında
  const onaylar = (cls: string) => (
    <Kart className={cls} baslik={toplamOnay ? `Onaylar · ${toplamOnay}` : 'Onaylar'} simge={Inbox} git={() => onGit('onay')}>
          {bildirimler.length ? (
            <ul className="space-y-1">
              {bildirimler.map(b => (
                <li key={b.tur}>
                  <button type="button" onClick={() => onGit('onay')} className={`w-full flex items-baseline gap-2 text-left ${satir} ${YAZI} hover:text-[#F26B6F] cursor-pointer`}>
                    <b className="w-5 shrink-0 font-mono text-[#D6484C] dark:text-[#F26B6F] tabular-nums">{b.sayi}</b>
                    <span className="min-w-0">{b.baslik}<span className={`block text-[11px] ${IKINCIL} truncate`}>{b.ayrinti}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : ONAYLAR_TABLODA
            ? <button type="button" onClick={() => onGit('isler')} className={`text-left ${satir} ${IKINCIL} underline underline-offset-2 hover:text-[#F26B6F] cursor-pointer`}>Sorular şimdilik Yapılacaklar'da.</button>
            : <p className={`${satir} ${IKINCIL}`}>Onayını bekleyen bir şey yok.</p>}
        </Kart>
  );

  return (
    <div className="space-y-3 animate-in fade-in duration-300">
      <SayfaBasi baslik="Ana sayfa" />
      {!anahtar && (
        <p className={`${KART} p-3 text-[12px] ${IKINCIL}`}>Bu tarayıcıda Ajans bağlantısı yok; tepsi, işler ve zamanlayıcı okunamıyor. Ajanlar ve otomasyonlar → Ajans bağlantısı'ndan bir kez girilir.</p>
      )}
      <div className="grid gap-3 lg:grid-cols-3 items-start">
        <div className="grid gap-3 lg:col-span-2 min-w-0">
        {/* Sabah tepsisi (8 Aralık, kısa): senden beklenenler, en önemli 3 sonuç, tek satır uyarı; gerisi Ayrıntılar'da */}
        <Kart baslik={sonTur ? `Sabah tepsisi · ${turGunuYazi(sonTur.tarih)}` : 'Sabah tepsisi'} simge={Moon} git={() => onGit('onay')} gitAdi="Onaylar">
          <div className="space-y-2.5">
            {uyari && (
              <p title={uyari} className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#F26B6F] bg-[#F26B6F]/10 text-[13px] ${YAZI}`}>
                <AlertTriangle className="w-4 h-4 shrink-0 text-[#F26B6F]" />
                <span className="min-w-0 truncate">{uyari}</span>
              </p>
            )}
            {/* Senden beklenen: sayı ve en fazla 3 satır */}
            <div>
              <button type="button" onClick={() => onGit('sendenbeklenen')} className="w-full min-h-11 flex items-center gap-2 text-left cursor-pointer group">
                <Bell className="w-4 h-4 shrink-0 text-[#F26B6F]" />
                <span className={`flex-1 text-[14px] font-semibold ${YAZI} group-hover:text-[#F26B6F]`}>
                  Senden beklenen{isler ? ` · ${bekleyenler.length}` : ''}
                </span>
                <span className={`inline-flex items-center gap-1 text-[12px] font-semibold ${IKINCIL}`}>Tümü <ArrowRight className="w-3.5 h-3.5" /></span>
              </button>
              {bekleyenler.length ? (
                <ul>
                  {bekleyenler.slice(0, 3).map(i => (
                    <li key={i.id}>
                      <button type="button" onClick={() => onGit('sendenbeklenen')} className={`w-full min-h-11 text-left text-[14px] leading-snug ${YAZI} hover:text-[#F26B6F] cursor-pointer`}><span className="line-clamp-2">· {i.metin}</span></button>
                    </li>
                  ))}
                </ul>
              ) : <p className={`text-[13px] ${IKINCIL}`}>{isler ? 'Senden beklenen bir şey yok.' : '—'}</p>}
            </div>
            {/* Gece turunun en önemli 3 sonucu */}
            <div className="pt-1 border-t border-[#CFC5B4]/60 dark:border-[#3A3A3A]">
              {tur === undefined && anahtar ? <p className={`py-2 text-[13px] ${IKINCIL}`}>Gece turu okunuyor…</p>
                : !sonTur ? <p className={`py-2 text-[13px] ${IKINCIL}`}>Gece turu henüz çalışmadı. İlk tur gece {turSaati}'de; sabah burada olur.</p>
                : one.length ? (
                  <ul>
                    {one.map(a => <li key={a.ajan}>{sonucSatiri(a)}</li>)}
                  </ul>
                ) : <p className={`py-2 text-[13px] ${IKINCIL}`}>Bu gece kimse iş getirmedi.</p>}
            </div>
            {/* Ayrıntılar: varsayılan kapalı; görseller yalnız açılınca iner */}
            {sonTur && ayrintiSayisi > 0 && (
              <div>
                <button type="button" aria-expanded={ayrintiAcik} onClick={() => setAyrintiAcik(a => !a)}
                  className={`w-full min-h-11 flex items-center gap-2 px-3 rounded-lg border border-[#CFC5B4] dark:border-[#3A3A3A] text-[13px] font-semibold ${YAZI} hover:border-[#F26B6F] cursor-pointer`}>
                  <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${ayrintiAcik ? 'rotate-180' : ''}`} />
                  <span className="flex-1 text-left">Ayrıntılar</span>
                  <span className={`text-[12px] font-normal ${IKINCIL}`}>{ayrintiOzeti}</span>
                </button>
                {ayrintiAcik && (
                  <div className="mt-2 space-y-2">
                    {sonTur.aracHaklari && <AracHaklariKutusu yazi={sonTur.aracHaklari} />}
                    {kalan.length > 0 && (
                      <ul>{kalan.map(a => <li key={a.ajan}>{sonucSatiri(a)}</li>)}</ul>
                    )}
                    {isYok.length > 0 && <p className={`text-[13px] ${IKINCIL}`}>İş bulamadı: {isYok.map(a => ajanAdi(a.ajan)).join(' · ')}</p>}
                    {atlananlar.length > 0 && <p className={`text-[13px] ${IKINCIL}`}>Atlandı: {atlananlar.map(a => ajanAdi(a.ajan)).join(' · ')}</p>}
                    {sonTur.gorseller.length > 0 && anahtar && (
                      <div className="flex gap-2 overflow-x-auto pt-1">
                        {sonTur.gorseller.map(g => (
                          <button key={g.yol} type="button" onClick={() => setGaleriGunu(sonTur.tarih)} title={g.baslik || 'Günün görseli'} className="shrink-0 cursor-pointer">
                            <DepoGorseli anahtar={anahtar} dal={tur!.gorselDali} g={g} className="h-20 w-auto max-w-40 rounded-lg block" />
                          </button>
                        ))}
                        <button type="button" onClick={() => setGaleriGunu(sonTur.tarih)} className={`shrink-0 w-20 h-20 rounded-lg border border-dashed border-[#CFC5B4] dark:border-[#3A3A3A] text-[12px] font-semibold ${YAZI} cursor-pointer`}>Galeri</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </Kart>

        {onaylar('lg:hidden')}
        {/* Notlarım */}
        <Kart baslik="Notlarım" simge={NotebookPen} git={() => onGit('notlar')} gitAdi="Hepsi">
          <NotDefteri items={items} onAddItem={onAddItem} onUpdateItem={onUpdateItem} onMaddeAc={onMaddeAc} sade />
        </Kart>

        {/* Projeler */}
        <Kart baslik="Projeler" simge={Gamepad2} git={() => onGit('oyun')} gitAdi="Oyunlar">
          <div className="grid gap-3 sm:grid-cols-2">
            {oyunlar.map(o => {
              const d = ozetler[o.depo];
              return (
                <button key={o.depo} type="button" onClick={() => onGit('oyun')} className="flex gap-2.5 text-left min-w-0 cursor-pointer group">
                  <OyunLogosu depo={o.depo} className="w-12 h-12 rounded-lg shrink-0" />
                  <span className="min-w-0">
                    <span className={`block text-[13px] font-semibold ${YAZI} group-hover:text-[#F26B6F] truncate`}>{oyunIkonuBul(o.depo)?.ad || o.ad}</span>
                    {d?.guncelleme && <span className={`block text-[11px] ${IKINCIL}`}>{d.guncelleme}</span>}
                    {d?.neredeyiz[0] && <span className={`block text-[11.5px] ${YAZI} line-clamp-2`}>{d.neredeyiz[0]}</span>}
                  </span>
                </button>
              );
            })}
            <div className="min-w-0">
              <div className={`flex items-center gap-1.5 text-[11px] font-semibold ${IKINCIL}`}><CalendarDays className="w-3.5 h-3.5" /> Ajansta çalışılan</div>
              <ul className="mt-1 space-y-0.5">
                {calisilan.slice(0, 4).map(i => <li key={i.id} className={`text-[11.5px] ${YAZI} line-clamp-1`}>· {i.metin}</li>)}
                {!calisilan.length && <li className={`text-[11.5px] ${IKINCIL}`}>{isler ? 'Şu an çalışılan iş yok.' : '—'}</li>}
              </ul>
            </div>
          </div>
        </Kart>
        </div>
        <div className="grid gap-3 min-w-0">
          {onaylar('hidden lg:block')}
          {/* Bu gece */}
          <Kart baslik={`Bu gece · ${turSaati}`} simge={Bot} git={() => onGit('ajanlar')} gitAdi="Zamanlayıcı">
            {!zaman ? <p className={`${satir} ${IKINCIL}`}>—</p>
              : turKapali ? <p className={`${satir} ${IKINCIL}`}>{zaman.turAcik === false ? 'Gece turu durduruldu.' : 'Bu gece atlanıyor.'}</p>
              : (
                <ul className="flex flex-wrap gap-1.5">
                  {buGece.map(([ad, z]) => (
                    <li key={ad} className={`px-2 py-1 rounded-full text-[11px] font-semibold ${z.tur === 'kosul' ? `border border-[#CFC5B4] dark:border-[#3A3A3A] ${IKINCIL}` : 'bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8]'}`}>
                      {ajanAdi(ad)}{z.tur === 'kosul' ? ' (iş varsa)' : ''}
                    </li>
                  ))}
                </ul>
              )}
          </Kart>

          {/* Sosyal medya (6 Aralık): yalnız okuma */}
          <Kart baslik="Sosyal medya · Kems Company" simge={BarChart3} git={() => onGit('profiller')} gitAdi="İçerik'te ayrıntı">
            <SosyalOzeti />
          </Kart>
        </div>
      </div>
      {galeriGunu && tur && anahtar && <Galeri anahtar={anahtar} veri={tur} gun={galeriGunu} onKapat={galeriKapat} />}
    </div>
  );
};

export default AnaSayfa;
