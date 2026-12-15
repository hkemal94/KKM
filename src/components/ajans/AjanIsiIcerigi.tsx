import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ExternalLink, FileText, PenLine, Send, X } from 'lucide-react';
import { AJANS_DEPOSU } from '../../lib/ajansDeposu';
import { isMedyalari, soruMedyalari, type IsMedyasi } from '../../lib/ajanIsiMedyasi';
import { BuyukGorsel } from '../oyun/PlanGalerisi';
import { markdownuAyir, satirIci, type Blok } from '../../lib/depoBelgesi';
import type { AjanOnerisi, AjanSorusu } from '../../lib/ajanOnerileri';
import { DUGME_LAC, IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * Ajanın işi KKM'nin içinde (13 Kasım, Kemal: "ben neden tepsimde ilgili
 * yazıları okuyup kararları veremiyorum, her çıktıya GitHub'dan mı
 * uzanacağım?").
 *
 *   Metin   — satırdaki `metin`; yoksa bağlantı ajansın deposundaki bir
 *             .md dosyasıysa anahtarla okunur ve burada gösterilir
 *   Görsel  — bağlantı ajansın deposundaki bir görselse burada görünür. 13 Aralık (Kemal:
 *             "o şeyi sorunun üzerinde göstermen gerekir"): bağlantıdaki ve metinde geçen
 *             bütün resim ve videolar (`lib/ajanIsiMedyasi.ts`) soruların hemen üstünde; birden
 *             çoksa yan yana kayan şerit, kaç tane olduğu yazar. Telefondaki soru ekranında da
 *             soruların üstünde. Resme dokununca büyür; video satırda oynar. 14 Aralık: PDF ve
 *             Google belgesi de orada: geniş ekranda küçük önizleme, her ekranda "Aç" düğmesi.
 *             15 Aralık (Kemal): sorunun kendi `gorseller`ı varsa o resimler tam o sorunun üstünde
 *             (aynı şerit; tek resim geniş); genel şeritte tekrar görünmez.
 *   Sorular — satırdaki `sorular`: her soru seçenek düğmeleriyle; istersen
 *             kendi cevabın. Telefonda bir soru bir ekran (9 Aralık). "Cevapları gönder" kararı ajansa yazar
 *             (`oneri-kararlari.json`, durum "duzenle" + `cevaplar`)
 *
 * Yalnız okur; tek yazma Kemal "Cevapları gönder"e basınca.
 */

const BLOB = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/([^/]+)\/(.+)$/;

/** Ajansın deposundaki dosya: anahtarla ham hâli (metin ya da görsel adresi) */
async function depodanOku(anahtar: string, baglanti: string, gorsel: boolean, tip?: string): Promise<string> {
  const m = baglanti.match(BLOB);
  if (!m || m[1].toLowerCase() !== AJANS_DEPOSU.toLowerCase()) throw new Error('ajansın deposunda değil');
  const r = await fetch(`https://api.github.com/repos/${AJANS_DEPOSU}/contents/${m[3]}?ref=${encodeURIComponent(m[2])}`, {
    headers: { Accept: 'application/vnd.github.raw', Authorization: `Bearer ${anahtar}`, 'X-GitHub-Api-Version': '2022-11-28' },
    cache: 'no-store',
  });
  if (!r.ok) throw new Error(`okunamadı (${r.status})`);
  if (!gorsel) return r.text();
  const b = await r.blob();
  // PDF ham hâliyle "dosya" diye gelir; türü yazılmazsa tarayıcı göstermez, indirir
  return URL.createObjectURL(tip ? new Blob([b], { type: tip }) : b);
}

/** PDF'in tarayıcıda gösterilecek adresi: ajansınki anahtarla, öbürü (ham adres) doğrudan okunur; bir kez */
const pdfler = new Map<string, Promise<string>>();
function pdfAdresi(anahtar: string, adres: string): Promise<string> {
  let istek = pdfler.get(adres);
  if (!istek) {
    istek = BLOB.test(adres)
      ? depodanOku(anahtar, adres, true, 'application/pdf')
      : fetch(adres).then(r => { if (!r.ok) throw new Error(`okunamadı (${r.status})`); return r.blob(); })
        .then(b => URL.createObjectURL(new Blob([b], { type: 'application/pdf' })));
    pdfler.set(adres, istek);
    istek.catch(() => pdfler.delete(adres));
  }
  return istek;
}

/** Geniş ekran mı (önizleme yalnız orada; telefonda PDF çerçevede çoğu zaman görünmez) */
const genisEkran = () => typeof window !== 'undefined' && !!window.matchMedia?.('(min-width: 640px)').matches;

/**
 * PDF ya da Google belgesi (14 Aralık): soruların üstünde kart; geniş ekranda küçük önizleme,
 * her ekranda "Aç". Telefonda PDF yalnız "Aç"a basınca okunur (yeni sekmede açılır). Yalnız okur.
 */
const BelgeKarti: React.FC<{ m: IsMedyasi; anahtar: string; kucuk?: boolean }> = ({ m, anahtar, kucuk }) => {
  const google = !!m.onizleme;
  const [genis] = useState(genisEkran);
  const [src, setSrc] = useState<string | null>(m.onizleme || null);
  const [hata, setHata] = useState(false);
  const [okunuyor, setOkunuyor] = useState(false);
  const adres = m.adaylar[0];
  const anahtarGerek = BLOB.test(adres) && !anahtar;
  useEffect(() => {
    if (google || !genis || anahtarGerek) return;
    let iptal = false;
    pdfAdresi(anahtar, adres).then(u => { if (!iptal) setSrc(u); }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [google, genis, anahtar, adres, anahtarGerek]);

  const ac = async () => {
    if (google || anahtarGerek || hata) { window.open(m.ac || adres, '_blank', 'noopener'); return; }
    if (src) { window.open(src, '_blank'); return; }
    // açılır pencere engeline takılmasın diye sekme hemen açılır, belge okununca içine yüklenir
    const sekme = window.open('', '_blank');
    setOkunuyor(true);
    try {
      const u = await pdfAdresi(anahtar, adres);
      setSrc(u);
      if (sekme) sekme.location.href = u; else window.open(u, '_blank');
    } catch {
      setHata(true);
      if (sekme) sekme.location.href = m.ac || adres;
    } finally { setOkunuyor(false); }
  };

  return (
    <div className="rounded-xl border border-[#CFC5B4] dark:border-[#2C3C72] bg-[#F3EFE8] dark:bg-[#0B132B] overflow-hidden max-w-md">
      {genis && src && !hata && (
        <iframe src={src} title={m.ad} loading="lazy" className={`block w-full ${kucuk ? 'h-[26vh]' : 'h-72'} bg-white border-b border-[#CFC5B4] dark:border-[#2C3C72]`} />
      )}
      <div className="flex items-center gap-2 px-3 py-2 min-w-0">
        <FileText className="w-4 h-4 shrink-0 text-[#F26B6F]" />
        <span className={`flex-1 min-w-0 truncate text-[12px] font-semibold ${YAZI}`} title={m.ad}>{m.ad}</span>
        <button type="button" onClick={() => void ac()} disabled={okunuyor}
          className="shrink-0 inline-flex items-center gap-1 min-h-9 px-3 rounded-xl text-[12px] font-semibold bg-[#0E1C4F] text-[#F3EFE8] dark:bg-[#2C3C72] cursor-pointer disabled:opacity-60">
          <ExternalLink className="w-3.5 h-3.5" /> {okunuyor ? 'Açılıyor…' : 'Aç'}
        </button>
      </div>
      {hata && <p className={`px-3 pb-2 text-[11px] ${IKINCIL}`}>Önizleme açılamadı; "Aç" GitHub sayfasına götürür.</p>}
    </div>
  );
};

/** Küçük resimlerin adresleri bir kez okunur (14 Kasım, Kemal: "Bu küçük resimler hiç görünmüyor") */
const kucukResimler = new Map<string, Promise<string>>();

/** Ajansın deposundaki resim / video: anahtarla bir kez okunur, adresi paylaşılır; başka adres olduğu gibi */
function medyaAdresi(anahtar: string, adres: string): Promise<string> {
  if (!BLOB.test(adres)) return Promise.resolve(adres);
  let istek = kucukResimler.get(adres);
  if (!istek) { istek = depodanOku(anahtar, adres, true); kucukResimler.set(adres, istek); istek.catch(() => kucukResimler.delete(adres)); }
  return istek;
}

/**
 * Onay bekleyenler satırındaki küçük resim. Ajansın deposu gizli olduğu için
 * GitHub sayfa adresi doğrudan resim olarak açılmaz; anahtarla okunur. Başka
 * adresler olduğu gibi gösterilir; okunamazsa hiç çizilmez (kırık resim yok).
 */
export const KucukResim: React.FC<{ adres: string; anahtar: string; className?: string }> = ({ adres, anahtar, className }) => {
  const ajansin = BLOB.test(adres);
  const [src, setSrc] = useState<string | null>(ajansin ? null : adres);
  const [hata, setHata] = useState(false);
  useEffect(() => {
    if (!ajansin) { setSrc(adres); setHata(false); return; }
    if (!anahtar) { setSrc(null); return; }
    let iptal = false;
    medyaAdresi(anahtar, adres).then(u => { if (!iptal) { setSrc(u); setHata(false); } }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [adres, anahtar, ajansin]);
  if (!src || hata) return null;
  return <img src={src} alt="" loading="lazy" onError={() => setHata(true)} className={className} />;
};

/** Tek resim ya da video: adayları sırayla dener (ilk açılan görünür); hiçbiri açılmazsa `onBozuk` */
const MedyaOgesi: React.FC<{ m: IsMedyasi; anahtar: string; tek: boolean; no?: number; kucuk?: boolean; onBuyut: (src: string) => void; onBozuk: () => void }> = ({ m, anahtar, tek, no, kucuk, onBuyut, onBozuk }) => {
  const [sira, setSira] = useState(0);
  const [src, setSrc] = useState<string | null>(null);
  const bozukRef = useRef(onBozuk);
  bozukRef.current = onBozuk;
  useEffect(() => { setSira(0); }, [m]);
  useEffect(() => {
    setSrc(null);
    if (sira >= m.adaylar.length) { bozukRef.current(); return; }
    const aday = m.adaylar[sira];
    if (BLOB.test(aday) && !anahtar) return;
    let iptal = false;
    medyaAdresi(anahtar, aday).then(u => { if (!iptal) setSrc(u); }).catch(() => { if (!iptal) setSira(n => n + 1); });
    return () => { iptal = true; };
  }, [m, sira, anahtar]);
  const sonraki = () => setSira(n => n + 1);
  // boyut: tek görsel geniş; şeritte aynı yükseklikte yan yana (telefonda bir sonrakinin ucu görünür)
  const boy = `w-full max-w-md ${kucuk ? 'max-h-[30vh]' : 'max-h-[55vh]'} object-contain`;
  const cerceve = 'rounded-xl border border-[#CFC5B4] dark:border-[#2C3C72] bg-[#F3EFE8] dark:bg-[#0B132B]';
  if (!src) return (
    <span aria-label="Yükleniyor" className={`${tek ? `block w-full max-w-md ${kucuk ? 'h-[20vh]' : 'aspect-video'}` : `${kucuk ? 'h-[26vh]' : 'h-44 sm:h-56'} w-40 shrink-0 snap-start`} ${cerceve} animate-pulse`} />
  );
  // şeritte köşede sıra numarası: soru "2. görsel" derse hangisi olduğu görünsün
  const numara = no ? <span className="absolute top-1.5 left-1.5 min-w-6 h-6 px-1.5 rounded-full bg-[#0E1C4F]/85 text-[#F3EFE8] text-[11px] font-semibold tabular-nums flex items-center justify-center pointer-events-none">{no}</span> : null;
  if (m.tur === 'video') return (
    <span className={`relative ${tek ? 'block w-full max-w-md' : 'shrink-0 snap-start max-w-[80%]'}`}>
      <video src={src} controls playsInline preload="metadata" onError={sonraki} aria-label={m.ad} className={`${tek ? boy : `${kucuk ? 'h-[26vh]' : 'h-44 sm:h-56'} w-auto max-w-full`} ${cerceve} bg-black`} />
      {numara}
    </span>
  );
  return (
    <button type="button" onClick={() => onBuyut(src)} aria-label={`${m.ad}: büyüt`} className={`relative ${tek ? 'block w-full max-w-md' : 'shrink-0 snap-start max-w-[80%]'} cursor-zoom-in`}>
      <img src={src} alt={m.ad} onError={sonraki} className={`${tek ? boy : `${kucuk ? 'h-[26vh]' : 'h-44 sm:h-56'} w-auto max-w-full object-cover`} ${cerceve}`} />
      {numara}
    </button>
  );
};

/**
 * İşin resimleri ve videoları (13 Aralık): soruların hemen üstünde. Bir taneyse geniş; birden
 * çoksa yatay kayan şerit ve üstünde kaç tane olduğu ("3 resim · yana kaydır"). Resme dokununca
 * büyük açılır (Planlar ve çizimler'deki büyütme). Açılmayan dosya sessizce düşer. Yalnız okur.
 */
export const MedyaSeridi: React.FC<{ medyalar: IsMedyasi[]; anahtar: string; baslik: string; kucuk?: boolean }> = ({ medyalar, anahtar, baslik, kucuk }) => {
  const [bozuk, setBozuk] = useState<Set<string>>(() => new Set());
  const [buyuk, setBuyuk] = useState<string | null>(null);
  const belgeler = medyalar.filter(m => m.tur === 'belge');
  const gorunen = medyalar.filter(m => m.tur !== 'belge' && !bozuk.has(m.adaylar[0]));
  if (!gorunen.length && !belgeler.length) return null;
  const tek = gorunen.length === 1;
  const resim = gorunen.filter(m => m.tur === 'resim').length;
  const video = gorunen.length - resim;
  const sayi = [resim ? `${resim} resim` : '', video ? `${video} video` : ''].filter(Boolean).join(' · ');
  return (
    <div className="space-y-1 min-w-0">
      {gorunen.length > 1 && <p className={`text-[11px] ${IKINCIL}`}>{sayi} · yana kaydır</p>}
      {gorunen.length > 0 && <div className={tek ? '' : 'flex gap-2 overflow-x-auto overscroll-x-contain snap-x snap-mandatory pb-1 [scrollbar-width:thin]'}>
        {gorunen.map((m, n) => (
          <MedyaOgesi key={m.adaylar[0]} m={m} anahtar={anahtar} tek={tek} no={tek ? undefined : n + 1} kucuk={kucuk} onBuyut={setBuyuk}
            onBozuk={() => setBozuk(b => new Set(b).add(m.adaylar[0]))} />
        ))}
      </div>}
      {belgeler.map(m => <BelgeKarti key={m.adaylar[0]} m={m} anahtar={anahtar} kucuk={kucuk} />)}
      {buyuk && createPortal(
        <div className="fixed inset-0 z-[80]"><BuyukGorsel adres={buyuk} baslik={baslik} onKapat={() => setBuyuk(null)} /></div>,
        document.body
      )}
    </div>
  );
};

const Satir: React.FC<{ metin: string }> = ({ metin }) => (
  <>
    {satirIci(metin).map((p, n) => {
      if (p.tur === 'kalin') return <strong key={n} className="font-semibold">{p.metin}</strong>;
      if (p.tur === 'egik') return <em key={n}>{p.metin}</em>;
      if (p.tur === 'cizili') return <s key={n} className="opacity-60">{p.metin}</s>;
      if (p.tur === 'kod') return <code key={n} className="px-1 rounded bg-[#E4DCCD] dark:bg-[#0B132B] text-[0.92em]">{p.metin}</code>;
      if (p.tur === 'baglanti') return /^https?:\/\//.test(p.adres)
        ? <a key={n} href={p.adres} target="_blank" rel="noreferrer" className="underline decoration-[#F26B6F] underline-offset-2">{p.metin}</a>
        : <span key={n}>{p.metin}</span>;
      return <React.Fragment key={n}>{p.metin}</React.Fragment>;
    })}
  </>
);

/** Markdown'ı KKM içinde okunur gösterir (Oyun belgeleri de kullanır) */
export const Metin: React.FC<{ md: string }> = ({ md }) => {
  const bloklar = useMemo<Blok[]>(() => markdownuAyir(md), [md]);
  return (
    <div className={`text-[13px] leading-relaxed ${YAZI} space-y-2 min-w-0`}>
      {bloklar.map((b, n) => {
        switch (b.tur) {
          case 'baslik': return <div key={n} className={b.seviye <= 1 ? 'text-[15px] font-bold' : b.seviye === 2 ? 'pt-2 text-[14px] font-bold' : 'pt-1 font-semibold'}><Satir metin={b.metin} /></div>;
          case 'paragraf': return <p key={n} className="whitespace-pre-line"><Satir metin={b.metin} /></p>;
          case 'liste': {
            const L = b.sirali ? 'ol' : 'ul';
            return <L key={n} className={`${b.sirali ? 'list-decimal' : 'list-disc'} pl-5 space-y-1 marker:text-[#F26B6F]`}>{b.ogeler.map((o, k) => <li key={k}><Satir metin={o} /></li>)}</L>;
          }
          case 'tablo': return (
            <div key={n} className="overflow-x-auto">
              <table className="w-full text-[12px] border-collapse">
                {!b.baslik.every(h => !h) && <thead><tr>{b.baslik.map((h, k) => <th key={k} className={`text-left px-2 py-1 font-semibold ${IKINCIL} border-b border-[#CFC5B4] dark:border-[#2C3C72]`}><Satir metin={h} /></th>)}</tr></thead>}
                <tbody>{b.satirlar.map((s, k) => <tr key={k} className="border-b border-[#E4DCCD] dark:border-[#2C3C72] last:border-0">{s.map((h, j) => <td key={j} className="align-top px-2 py-1"><Satir metin={h} /></td>)}</tr>)}</tbody>
              </table>
            </div>
          );
          case 'gorsel': return null;
          case 'cizgi': return <hr key={n} className="border-[#E4DCCD] dark:border-[#2C3C72]" />;
        }
      })}
    </div>
  );
};

const cip = (on: boolean) => `text-left min-h-9 px-3 py-1.5 rounded-xl text-[12px] border cursor-pointer ${on ? 'bg-[#0E1C4F] dark:bg-[#2C3C72] border-transparent text-[#F3EFE8]' : `border-[#CFC5B4] dark:border-[#2C3C72] ${YAZI} hover:border-[#F26B6F]`}`;

/**
 * Sorular. Masaüstünde hepsi alt alta (bugünkü liste). Telefonda (9 Aralık, Kemal) "Soruları cevapla"
 * tam ekran bir soru ekranı açar: bir soru, bir ekran; şık seçince sıradakine kendiliğinden geçer, yana
 * kaydırılır, Geri ile dönülür, sonuncuda "Cevapları gönder". Önerilen şıklar iki görünümde de seçili gelir.
 * Seçimler iki görünümde ortaktır; kayda tek yazma yine Kemal "Cevapları gönder"e basınca.
 */
const Sorular: React.FC<{ sorular: AjanSorusu[]; baslik?: string; medya?: React.ReactNode; soruMedyasi?: Record<string, IsMedyasi[]>; anahtar?: string; onGonder: (cevaplar: Record<string, string>) => Promise<void> }> = ({ sorular, baslik, medya, soruMedyasi, anahtar, onGonder }) => {
  /** Sorunun kendi resimleri (15 Aralık): sorunun hemen üstünde; yoksa hiçbir şey */
  const soruGorseli = (s: AjanSorusu, kucuk?: boolean) => {
    const l = soruMedyasi?.[s.id];
    return l?.length ? <MedyaSeridi medyalar={l} anahtar={anahtar || ''} baslik={baslik || s.soru} kucuk={kucuk} /> : null;
  };
  const onerilenler = (s: AjanSorusu) => (Array.isArray(s.onerilen) ? s.onerilen : typeof s.onerilen === 'number' ? [s.onerilen] : [])
    .filter(k => typeof k === 'number' && s.adaylar[k] !== undefined);
  const [secim, setSecim] = useState<Record<string, string[]>>(() => Object.fromEntries(
    sorular.map(s => [s.id, (s.coklu ? onerilenler(s) : onerilenler(s).slice(0, 1)).map(k => s.adaylar[k])])));
  const [serbest, setSerbest] = useState<Record<string, string>>({});
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  /** Telefondaki soru ekranı açık mı, kaçıncı soruda */
  const [ekranAcik, setEkranAcik] = useState(false);
  const [sira, setSira] = useState(0);
  const kaydirici = useRef<HTMLDivElement | null>(null);
  const gecisSaati = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Soru ekranı açıkken: yana kaydırınca hangi sorudayız, Esc kapatır, arkadaki sayfa kaymaz,
  // telefonun geri tuşu önce bu ekranı kapatır (geçmişe bir adım yazılır; kayda yazılmaz)
  useEffect(() => {
    if (!ekranAcik) return;
    const k = kaydirici.current;
    const izle = () => { if (k && k.clientWidth) setSira(Math.round(k.scrollLeft / k.clientWidth)); };
    k?.addEventListener('scroll', izle, { passive: true });
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') ekraniKapat(); };
    document.addEventListener('keydown', tus);
    const geri = () => { if (!(history.state as Record<string, unknown> | null)?.soruEkrani) setEkranAcik(false); };
    window.addEventListener('popstate', geri);
    const eskiTasma = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      k?.removeEventListener('scroll', izle);
      document.removeEventListener('keydown', tus);
      window.removeEventListener('popstate', geri);
      document.body.style.overflow = eskiTasma;
      if (gecisSaati.current) clearTimeout(gecisSaati.current);
    };
  }, [ekranAcik]); // eslint-disable-line react-hooks/exhaustive-deps

  const cevap = (id: string) => {
    const adaylar = sorular.find(s => s.id === id)?.adaylar || [];
    return (serbest[id]?.trim() || adaylar.filter(a => (secim[id] || []).includes(a)).join(' · ')).trim();
  };
  const sayi = sorular.filter(s => cevap(s.id)).length;
  const sec = (s: AjanSorusu, a: string, on: boolean) => {
    setSecim(x => ({ ...x, [s.id]: s.coklu ? (on ? (x[s.id] || []).filter(y => y !== a) : [...(x[s.id] || []).filter(y => y !== a), a]) : [a] }));
    setSerbest(x => ({ ...x, [s.id]: '' }));
  };
  const gonder = async () => {
    setGonderiliyor(true); setHata(null);
    try {
      await onGonder(Object.fromEntries(sorular.filter(s => cevap(s.id)).map(s => [s.id, cevap(s.id)])));
      if (ekranAcik) ekraniKapat();
    } catch (e) { setHata(`Gönderilemedi: ${e instanceof Error ? e.message : String(e)}`); setGonderiliyor(false); }
  };

  /** Soru ekranında n. soruya kaydırır */
  const git = (n: number) => {
    const k = kaydirici.current;
    if (!k) return;
    const hedef = Math.max(0, Math.min(sorular.length - 1, n));
    k.scrollTo({ left: hedef * k.clientWidth, behavior: 'smooth' });
    setSira(hedef);
  };
  const ekraniAc = () => {
    setSira(0);
    history.pushState({ ...((history.state as Record<string, unknown> | null) || {}), soruEkrani: true }, '');
    setEkranAcik(true);
  };
  function ekraniKapat() {
    if ((history.state as Record<string, unknown> | null)?.soruEkrani) history.back();
    else setEkranAcik(false);
  }
  /** Telefonda tek seçimli şık: seçince kısa bir an sonra sıradaki soru (son soruda kalır) */
  const secVeGec = (s: AjanSorusu, a: string, on: boolean, n: number) => {
    sec(s, a, on);
    if (s.coklu || n >= sorular.length - 1) return;
    if (gecisSaati.current) clearTimeout(gecisSaati.current);
    gecisSaati.current = setTimeout(() => git(n + 1), 280);
  };

  const son = sira >= sorular.length - 1;
  const soruEkrani = ekranAcik && createPortal(
    <div role="dialog" aria-modal="true" aria-label="Sorular" className="lg:hidden fixed inset-0 z-[70] flex flex-col bg-[#FAF8F5] dark:bg-[#0B132B] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      <header className="shrink-0 px-2 pt-[max(0.25rem,env(safe-area-inset-top))] pb-1 flex items-center gap-1 border-b border-[#E4DCCD] dark:border-[#1E2B57]">
        <button type="button" onClick={ekraniKapat} aria-label="Kapat" className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center ${YAZI} active:bg-[#E4DCCD] dark:active:bg-[#17345A] cursor-pointer`}><X className="w-5 h-5" /></button>
        <span className={`flex-1 min-w-0 truncate text-[15px] font-semibold ${YAZI}`}>{baslik || 'Sorular'}</span>
        <span className={`pr-3 shrink-0 text-[13px] font-mono tabular-nums ${IKINCIL}`}>{sira + 1} / {sorular.length}</span>
      </header>
      <div className="shrink-0 h-1 bg-[#E4DCCD] dark:bg-[#1E2B57]"><div className="h-1 bg-[#F26B6F] transition-all" style={{ width: `${((sira + 1) / sorular.length) * 100}%` }} /></div>

      {/* 13 Aralık: sorulan şeyin resmi / videosu soruların hemen üstünde; soru değişince yerinde kalır */}
      {medya && <div className="shrink-0 px-4 pt-3">{medya}</div>}
      <div ref={kaydirici} className="flex-1 min-h-0 flex overflow-x-auto overscroll-contain snap-x snap-mandatory [scrollbar-width:none]">
        {sorular.map((s, n) => {
          const onerilen = onerilenler(s);
          return (
            <section key={s.id} aria-hidden={n !== sira} className="w-full shrink-0 snap-center overflow-y-auto px-5 pt-5 pb-4">
              {soruMedyasi?.[s.id] && <div className="mb-3">{soruGorseli(s, true)}</div>}
              <h2 className={`text-[19px] leading-snug font-semibold ${YAZI}`}><Satir metin={s.soru} /></h2>
              {s.neden && <p className={`mt-2 text-[13px] leading-snug ${IKINCIL}`}><Satir metin={s.neden} /></p>}
              {s.coklu && <p className={`mt-2 text-[12px] ${IKINCIL}`}>Birden çok seçebilirsin.</p>}
              <div className="mt-4 space-y-2.5" role={s.coklu ? 'group' : 'radiogroup'} aria-label={s.soru}>
                {s.adaylar.map((a, k) => {
                  const on = !serbest[s.id]?.trim() && (secim[s.id] || []).includes(a);
                  return (
                    <button key={k} type="button" role={s.coklu ? 'checkbox' : 'radio'} aria-checked={on} tabIndex={n === sira ? 0 : -1}
                      onClick={() => secVeGec(s, a, on, n)}
                      className={`w-full min-h-14 px-4 py-3 rounded-xl flex items-center gap-3 text-left border-2 cursor-pointer ${on ? 'border-[#F26B6F] bg-[#F26B6F]/10 dark:bg-[#F26B6F]/15' : 'border-[#E4DCCD] dark:border-[#1E2B57] bg-[#F3EFE8] dark:bg-[#13204A]'}`}>
                      <span className={`w-6 h-6 shrink-0 flex items-center justify-center border-2 ${s.coklu ? 'rounded-md' : 'rounded-full'} ${on ? 'border-[#F26B6F] bg-[#F26B6F] text-white' : 'border-[#CFC5B4] dark:border-[#2C3C72]'}`}>
                        {on && <Check className="w-4 h-4" />}
                      </span>
                      <span className={`flex-1 min-w-0 text-[15px] leading-snug ${YAZI}`}><Satir metin={a} /></span>
                      {onerilen.includes(k) && <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#0E1C4F] dark:bg-[#2C3C72] text-[#F3EFE8] text-[10px]">önerilen</span>}
                    </button>
                  );
                })}
                <label className={`flex items-center gap-3 min-h-12 px-4 rounded-xl border-2 border-dashed border-[#CFC5B4] dark:border-[#2C3C72] focus-within:border-[#F26B6F] ${IKINCIL}`}>
                  <PenLine className="w-5 h-5 shrink-0" />
                  <input value={serbest[s.id] || ''} onChange={e => setSerbest(x => ({ ...x, [s.id]: e.target.value }))} tabIndex={n === sira ? 0 : -1}
                    placeholder="Ya da kendi cevabın…" className={`flex-1 min-w-0 min-h-11 bg-transparent text-[15px] ${YAZI} placeholder:text-[#6A5E4C] dark:placeholder:text-[#A6B0C9] focus:outline-hidden`} />
                </label>
              </div>
              {n === 0 && sorular.length > 1 && <p className={`mt-5 text-center text-[11px] ${IKINCIL}`}>Şık seçince sıradaki soru gelir; yana da kaydırabilirsin.</p>}
            </section>
          );
        })}
      </div>

      <div className="shrink-0 flex justify-center gap-1.5 py-2" aria-hidden="true">
        {sorular.map((s, n) => (
          <span key={s.id} className={`h-2 rounded-full transition-all ${n === sira ? 'w-5 bg-[#F26B6F]' : cevap(s.id) ? 'w-2 bg-[#0E1C4F] dark:bg-[#A6B0C9]' : 'w-2 bg-[#CFC5B4] dark:bg-[#2C3C72]'}`} />
        ))}
      </div>
      {hata && <p className="shrink-0 px-4 pb-1 text-[12px] text-[#D6484C] dark:text-[#F26B6F]">{hata}</p>}
      <footer className="shrink-0 px-4 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))] flex gap-2">
        <button type="button" onClick={() => git(sira - 1)} disabled={sira === 0}
          className={`min-h-12 px-4 rounded-xl border border-[#CFC5B4] dark:border-[#2C3C72] flex items-center gap-1 text-[14px] disabled:opacity-40 cursor-pointer ${YAZI}`}>
          <ChevronLeft className="w-4 h-4" /> Geri
        </button>
        {son ? (
          <button type="button" onClick={() => void gonder()} disabled={!sayi || gonderiliyor}
            className="flex-1 min-h-12 rounded-xl bg-[#0E1C4F] dark:bg-[#2C3C72] text-[#F3EFE8] text-[15px] font-semibold flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer">
            <Send className="w-4 h-4" /> {gonderiliyor ? 'Gönderiliyor…' : `Cevapları gönder (${sayi}/${sorular.length})`}
          </button>
        ) : (
          <button type="button" onClick={() => git(sira + 1)}
            className="flex-1 min-h-12 rounded-xl bg-[#0E1C4F] dark:bg-[#2C3C72] text-[#F3EFE8] text-[15px] font-semibold flex items-center justify-center gap-1 cursor-pointer">
            Sonraki <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </footer>
    </div>,
    document.body
  );

  return (
    <>
      {/* TELEFON: soru ekranını açan kutu */}
      <div className="lg:hidden rounded-xl border border-[#CFC5B4]/80 dark:border-[#2C3C72] p-3 space-y-2">
        <p className={`text-[13px] font-semibold ${YAZI}`}>{sorular.length} soru · {sayi} cevaplı</p>
        <p className={`text-[12px] leading-snug ${IKINCIL}`}>Önerilen cevaplar seçili gelir; istediğini değiştir. Boş bıraktığın soru ajansa gitmez.</p>
        <button type="button" onClick={ekraniAc} className="w-full min-h-12 rounded-xl bg-[#0E1C4F] dark:bg-[#2C3C72] text-[#F3EFE8] text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer">
          Soruları cevapla <ChevronRight className="w-4 h-4" />
        </button>
        {hata && !ekranAcik && <p className="text-[12px] text-[#D6484C] dark:text-[#F26B6F]">{hata}</p>}
      </div>
      {soruEkrani}

      {/* MASAÜSTÜ: bütün sorular alt alta */}
      <div className="hidden lg:block space-y-3">
        {sorular.map((s, n) => (
          <div key={s.id} className="rounded-xl border border-[#CFC5B4]/80 dark:border-[#2C3C72] p-2.5 space-y-1.5">
            {soruGorseli(s)}
            <div className={`text-[13px] font-semibold ${YAZI}`}>{n + 1}. <Satir metin={s.soru} /></div>
            {s.coklu && <p className={`text-[11px] ${IKINCIL}`}>Birden çok seçebilirsin.</p>}
            {s.neden && <p className={`text-[11.5px] leading-snug ${IKINCIL}`}><Satir metin={s.neden} /></p>}
            <div className="flex flex-col gap-1.5">
              {s.adaylar.map((a, k) => {
                const on = !serbest[s.id]?.trim() && (secim[s.id] || []).includes(a);
                return (
                  <button key={k} type="button" onClick={() => sec(s, a, on)} aria-pressed={on} className={cip(on)}>
                    {on && <Check className="inline w-3 h-3 mr-1" />}<Satir metin={a} />{onerilenler(s).includes(k) && <span className="opacity-70"> · önerilen</span>}
                  </button>
                );
              })}
              <input value={serbest[s.id] || ''} onChange={e => setSerbest(x => ({ ...x, [s.id]: e.target.value }))} placeholder="Ya da kendi cevabın…"
                className={`min-h-9 px-3 rounded-xl text-[12px] bg-[#F3EFE8] dark:bg-[#0B132B] ${YAZI} border border-transparent focus:border-[#F26B6F] focus:outline-hidden`} />
            </div>
          </div>
        ))}
        {hata && <p className="text-[12px] text-[#D6484C]">{hata}</p>}
        <button type="button" disabled={!sayi || gonderiliyor} className={DUGME_LAC} onClick={() => void gonder()}>
          <Send className="w-3.5 h-3.5" /> {gonderiliyor ? 'Gönderiliyor…' : `Cevapları gönder (${sayi}/${sorular.length})`}
        </button>
        <p className={`text-[11px] ${IKINCIL}`}>Boş bıraktığın soru ajansa gitmez; sonra yine sorulabilir.</p>
      </div>
    </>
  );
};

export const AjanIsiIcerigi: React.FC<{ o: AjanOnerisi; anahtar: string; onCevapla: (cevaplar: Record<string, string>) => Promise<void> }> = ({ o, anahtar, onCevapla }) => {
  const mdBaglanti = !o.metin && o.baglanti && BLOB.test(o.baglanti) && /\.md$/i.test(o.baglanti) ? o.baglanti : null;
  const medyalar = useMemo(() => isMedyalari(o), [o]);
  const soruMedyasi = useMemo(() => soruMedyalari(o), [o]);
  const [md, setMd] = useState<string | null>(o.metin || null);
  const [hata, setHata] = useState<string | null>(null);
  const [acik, setAcik] = useState(false);
  useEffect(() => {
    if (!anahtar || !mdBaglanti) return;
    let iptal = false;
    depodanOku(anahtar, mdBaglanti, false).then(t => { if (!iptal) setMd(t); }).catch(e => { if (!iptal) setHata(String(e.message || e)); });
    return () => { iptal = true; };
  }, [anahtar, mdBaglanti]);

  const uzun = (md?.length || 0) > 900;
  return (
    <div className="space-y-3">
      {medyalar.length > 0 && <MedyaSeridi medyalar={medyalar} anahtar={anahtar} baslik={o.baslik} />}
      {o.sorular?.length ? <Sorular sorular={o.sorular} baslik={o.baslik} onGonder={onCevapla} soruMedyasi={soruMedyasi} anahtar={anahtar}
        medya={medyalar.length ? <MedyaSeridi medyalar={medyalar} anahtar={anahtar} baslik={o.baslik} kucuk /> : undefined} /> : null}
      {md && (
        <div className="rounded-xl bg-[#F3EFE8]/70 dark:bg-[#0B132B]/60 p-3">
          <div className={uzun && !acik ? 'max-h-72 overflow-hidden relative' : ''}>
            <Metin md={md} />
            {uzun && !acik && <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#F3EFE8] dark:from-[#0B132B]" />}
          </div>
          {uzun && (
            <button type="button" onClick={() => setAcik(a => !a)} className={`mt-1 inline-flex items-center gap-1 text-[12px] font-semibold ${YAZI} cursor-pointer`}>
              {acik ? <><ChevronUp className="w-3.5 h-3.5" /> Kısalt</> : <><ChevronDown className="w-3.5 h-3.5" /> Hepsini oku</>}
            </button>
          )}
        </div>
      )}
      {mdBaglanti && !md && !hata && <p className={`text-[12px] ${IKINCIL}`}>Metin ajanstan okunuyor…</p>}
      {hata && <p className={`text-[12px] ${IKINCIL}`}>Metin burada açılamadı ({hata}); aşağıdaki bağlantıdan bakabilirsin.</p>}
    </div>
  );
};

export default AjanIsiIcerigi;
