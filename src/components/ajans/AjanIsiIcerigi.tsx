import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, ChevronUp, ExternalLink, FileText, Play, Send } from 'lucide-react';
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
 *             çoksa yan yana kayan şerit, kaç tane olduğu yazar. Resme dokununca büyür; video satırda oynar. 14 Aralık: PDF ve
 *             Google belgesi de orada: geniş ekranda küçük önizleme, her ekranda "Aç" düğmesi.
 *             15 Aralık (Kemal): sorunun kendi `gorseller`ı varsa o resimler tam o sorunun üstünde
 *             (aynı şerit; tek resim geniş); genel şeritte tekrar görünmez.
 *   Sorular — satırdaki `sorular`: her soru seçenek düğmeleriyle; istersen
 *             kendi cevabın. Her ekranda satırın içinde (17 Aralık); 9 Aralık'taki tam ekran soru ekranı aynı gün kalktı. "Cevapları gönder" kararı ajansa yazar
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
export function pdfAdresi(anahtar: string, adres: string): Promise<string> {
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
const BelgeKarti: React.FC<{ m: IsMedyasi; anahtar: string }> = ({ m, anahtar }) => {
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
    <div className="rounded-xl border border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#F3EFE8] dark:bg-[#1C1C1C] overflow-hidden max-w-md">
      {genis && src && !hata && (
        <iframe src={src} title={m.ad} loading="lazy" className={`block w-full h-72 bg-white border-b border-[#CFC5B4] dark:border-[#3A3A3A]`} />
      )}
      <div className="flex items-center gap-2 px-3 py-2 min-w-0">
        <FileText className="w-4 h-4 shrink-0 text-[#F26B6F]" />
        <span className={`flex-1 min-w-0 truncate text-[12px] font-semibold ${YAZI}`} title={m.ad}>{m.ad}</span>
        <button type="button" onClick={() => void ac()} disabled={okunuyor}
          className="shrink-0 inline-flex items-center gap-1 min-h-9 px-3 rounded-xl text-[12px] font-semibold bg-[#0E1C4F] text-[#F3EFE8] dark:bg-[#525252] cursor-pointer disabled:opacity-60">
          <ExternalLink className="w-3.5 h-3.5" /> {okunuyor ? 'Açılıyor…' : 'Aç'}
        </button>
      </div>
      {hata && <p className={`px-3 pb-2 text-[11px] ${IKINCIL}`}>Önizleme açılamadı; "Aç" GitHub sayfasına götürür.</p>}
    </div>
  );
};

/** Küçük resimlerin adresleri bir kez okunur (14 Kasım, Kemal: "Bu küçük resimler hiç görünmüyor") */
const kucukResimler = new Map<string, Promise<string>>();

/**
 * Öğe ekrana girdi mi (19 Aralık, Kemal: "telefonu yorabilecek üç şey düzeltilsin"): bir kez
 * göründükten sonra hep `true`. Resim yalnız ekrana yaklaşınca okunur; ekranın dışındaki satır
 * ve şeridin kaydırılmamış ucu hiçbir şey indirmez. Tarayıcı bunu bilmiyorsa hemen `true`.
 */
export function useGorunur<T extends Element>(ref: React.RefObject<T | null>, acik = true, ebeveyn = false): boolean {
  const [gorunur, setGorunur] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (gorunur || !acik) return;
    const hedef = ebeveyn ? ref.current?.parentElement : ref.current;
    if (!hedef) return;
    const g = new IntersectionObserver(k => { if (k.some(x => x.isIntersecting)) { setGorunur(true); g.disconnect(); } }, { rootMargin: '200px' });
    g.observe(hedef);
    return () => g.disconnect();
  }, [gorunur, acik, ebeveyn, ref]);
  return gorunur;
}

/**
 * Gece turu görselinin küçük kopyası (Kems Ajans `araclar/onizleme.py`, 3 Aralık): aynı dalda
 * `onizleme/<yol>.jpg` (uzun kenar ≤640 px). Yalnız `gece-turu-gorseller` dalındaki `gorseller/…`
 * resmi için; öbürlerinde null. Kopya yoksa küçük resim büyük hâline düşer.
 */
const ONIZLEME_YOLU = /^(https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/gece-turu-gorseller\/)(gorseller\/.+)\.[A-Za-z0-9]+$/;
function onizlemeAdresi(adres: string): string | null {
  const m = adres.match(BLOB);
  if (!m || m[1].toLowerCase() !== AJANS_DEPOSU.toLowerCase()) return null;
  const o = adres.match(ONIZLEME_YOLU);
  return o ? `${o[1]}onizleme/${o[2]}.jpg` : null;
}
/** Küçük kopyası olmayan resimler (bir kez denenir, sonra doğrudan büyük hâli) */
const onizlemesiYok = new Set<string>();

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
  // 19 Aralık: satır ekrana girmeden okunmaz. Yer tutucu görünmez (yer kaplamaz); bakılan satırın kendisi
  const isaret = useRef<HTMLSpanElement>(null);
  const gorunur = useGorunur(isaret, ajansin && !!anahtar, true);
  useEffect(() => {
    if (!ajansin) { setSrc(adres); setHata(false); return; }
    if (!anahtar) { setSrc(null); return; }
    if (!gorunur) return;
    let iptal = false;
    const kucuk = onizlemeAdresi(adres);
    const oku = kucuk && !onizlemesiYok.has(kucuk)
      ? medyaAdresi(anahtar, kucuk).catch(() => { onizlemesiYok.add(kucuk); return medyaAdresi(anahtar, adres); })
      : medyaAdresi(anahtar, adres);
    oku.then(u => { if (!iptal) { setSrc(u); setHata(false); } }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [adres, anahtar, ajansin, gorunur]);
  if (!src || hata) return ajansin && !!anahtar && !gorunur ? <span ref={isaret} hidden /> : null;
  return <img src={src} alt="" loading="lazy" onError={() => setHata(true)} className={className} />;
};

/** Tek resim ya da video: adayları sırayla dener (ilk açılan görünür); hiçbiri açılmazsa `onBozuk` */
const MedyaOgesi: React.FC<{ m: IsMedyasi; anahtar: string; tek: boolean; no?: number; onBuyut: (src: string) => void; onBozuk: () => void }> = ({ m, anahtar, tek, no, onBuyut, onBozuk }) => {
  const [sira, setSira] = useState(0);
  const [src, setSrc] = useState<string | null>(null);
  const bozukRef = useRef(onBozuk);
  bozukRef.current = onBozuk;
  // 19 Aralık: şeritte yalnız ekrana giren resim okunur; ajansın deposundaki video "Oynat"a basınca iner
  const yerTutucu = useRef<HTMLSpanElement>(null);
  const gorunur = useGorunur(yerTutucu);
  const ajansVideosu = m.tur === 'video' && m.adaylar.some(a => BLOB.test(a));
  const [oynat, setOynat] = useState(false);
  useEffect(() => { setSira(0); }, [m]);
  useEffect(() => {
    setSrc(null);
    if (sira >= m.adaylar.length) { bozukRef.current(); return; }
    const aday = m.adaylar[sira];
    if (BLOB.test(aday) && !anahtar) return;
    if (ajansVideosu ? !oynat : !gorunur) return;
    let iptal = false;
    medyaAdresi(anahtar, aday).then(u => { if (!iptal) setSrc(u); }).catch(() => { if (!iptal) setSira(n => n + 1); });
    return () => { iptal = true; };
  }, [m, sira, anahtar, gorunur, ajansVideosu, oynat]);
  const sonraki = () => setSira(n => n + 1);
  // boyut: tek görsel geniş; şeritte aynı yükseklikte yan yana (telefonda bir sonrakinin ucu görünür)
  const boy = 'w-full max-w-md max-h-[55vh] object-contain';
  const cerceve = 'rounded-xl border border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#F3EFE8] dark:bg-[#1C1C1C]';
  if (!src && ajansVideosu && !oynat) return (
    <button type="button" onClick={() => setOynat(true)} aria-label={`${m.ad}: oynat`}
      className={`relative ${tek ? 'block w-full max-w-md aspect-video' : 'h-44 sm:h-56 aspect-video shrink-0 snap-start'} ${cerceve} bg-black flex flex-col items-center justify-center gap-1.5 cursor-pointer`}>
      <Play className="w-9 h-9 text-[#F3EFE8]" />
      <span className="px-3 text-[11px] text-[#F3EFE8]/80 truncate max-w-full">{m.ad}</span>
      {no ? <span className="absolute top-1.5 left-1.5 min-w-6 h-6 px-1.5 rounded-full bg-[#0E1C4F]/85 dark:bg-[#1C1C1C]/85 text-[#F3EFE8] text-[11px] font-semibold tabular-nums flex items-center justify-center pointer-events-none">{no}</span> : null}
    </button>
  );
  if (!src) return (
    <span ref={yerTutucu} aria-label="Yükleniyor" className={`${tek ? 'block w-full max-w-md aspect-video' : 'h-44 sm:h-56 w-40 shrink-0 snap-start'} ${cerceve} animate-pulse`} />
  );
  // şeritte köşede sıra numarası: soru "2. görsel" derse hangisi olduğu görünsün
  const numara = no ? <span className="absolute top-1.5 left-1.5 min-w-6 h-6 px-1.5 rounded-full bg-[#0E1C4F]/85 dark:bg-[#1C1C1C]/85 text-[#F3EFE8] text-[11px] font-semibold tabular-nums flex items-center justify-center pointer-events-none">{no}</span> : null;
  if (m.tur === 'video') return (
    <span className={`relative ${tek ? 'block w-full max-w-md' : 'shrink-0 snap-start max-w-[80%]'}`}>
      <video src={src} controls playsInline preload="metadata" autoPlay={oynat} onError={sonraki} aria-label={m.ad} className={`${tek ? boy : 'h-44 sm:h-56 w-auto max-w-full'} ${cerceve} bg-black`} />
      {numara}
    </span>
  );
  return (
    <button type="button" onClick={() => onBuyut(src)} aria-label={`${m.ad}: büyüt`} className={`relative ${tek ? 'block w-full max-w-md' : 'shrink-0 snap-start max-w-[80%]'} cursor-zoom-in`}>
      <img src={src} alt={m.ad} onError={sonraki} className={`${tek ? boy : 'h-44 sm:h-56 w-auto max-w-full object-cover'} ${cerceve}`} />
      {numara}
    </button>
  );
};

/**
 * İşin resimleri ve videoları (13 Aralık): soruların hemen üstünde. Bir taneyse geniş; birden
 * çoksa yatay kayan şerit ve üstünde kaç tane olduğu ("3 resim · yana kaydır"). Resme dokununca
 * büyük açılır (Planlar ve çizimler'deki büyütme). Açılmayan dosya sessizce düşer. Yalnız okur.
 */
export const MedyaSeridi: React.FC<{ medyalar: IsMedyasi[]; anahtar: string; baslik: string }> = ({ medyalar, anahtar, baslik }) => {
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
          <MedyaOgesi key={m.adaylar[0]} m={m} anahtar={anahtar} tek={tek} no={tek ? undefined : n + 1} onBuyut={setBuyuk}
            onBozuk={() => setBozuk(b => new Set(b).add(m.adaylar[0]))} />
        ))}
      </div>}
      {belgeler.map(m => <BelgeKarti key={m.adaylar[0]} m={m} anahtar={anahtar} />)}
      {buyuk && createPortal(
        <div className="fixed inset-0 z-[80]"><BuyukGorsel ogeler={[{ adres: buyuk, baslik }]} onKapat={() => setBuyuk(null)} /></div>,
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
      if (p.tur === 'kod') return <code key={n} className="px-1 rounded bg-[#E4DCCD] dark:bg-[#1C1C1C] text-[0.92em]">{p.metin}</code>;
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
                {!b.baslik.every(h => !h) && <thead><tr>{b.baslik.map((h, k) => <th key={k} className={`text-left px-2 py-1 font-semibold ${IKINCIL} border-b border-[#CFC5B4] dark:border-[#3A3A3A]`}><Satir metin={h} /></th>)}</tr></thead>}
                <tbody>{b.satirlar.map((s, k) => <tr key={k} className="border-b border-[#E4DCCD] dark:border-[#3A3A3A] last:border-0">{s.map((h, j) => <td key={j} className="align-top px-2 py-1"><Satir metin={h} /></td>)}</tr>)}</tbody>
              </table>
            </div>
          );
          case 'gorsel': return null;
          case 'cizgi': return <hr key={n} className="border-[#E4DCCD] dark:border-[#3A3A3A]" />;
        }
      })}
    </div>
  );
};

const cip = (on: boolean) => `text-left min-h-11 lg:min-h-9 px-3 py-1.5 rounded-xl text-[12px] border cursor-pointer ${on ? 'bg-[#0E1C4F] dark:bg-[#525252] border-transparent text-[#F3EFE8]' : `border-[#CFC5B4] dark:border-[#3A3A3A] ${YAZI} hover:border-[#F26B6F]`}`;

/**
 * Sorular. 17 Aralık (Kemal: "sorular neden hâlâ ayrı sayfa olarak geliyor"): her ekran boyunda satırın
 * içinde, hepsi alt alta; "Cevapları gönder" orada. 9 Aralık'taki tam ekran soru ekranı (bir soru bir ekran) 17 Aralık'ta
 * kalktı (Kemal). Önerilen şıklar seçili gelir; kayda tek yazma Kemal "Cevapları gönder"e basınca.
 */
const Sorular: React.FC<{ sorular: AjanSorusu[]; baslik?: string; soruMedyasi?: Record<string, IsMedyasi[]>; anahtar?: string; onGonder: (cevaplar: Record<string, string>) => Promise<void> }> = ({ sorular, baslik, soruMedyasi, anahtar, onGonder }) => {
  /** Sorunun kendi resimleri (15 Aralık): sorunun hemen üstünde; yoksa hiçbir şey */
  const soruGorseli = (s: AjanSorusu) => {
    const l = soruMedyasi?.[s.id];
    return l?.length ? <MedyaSeridi medyalar={l} anahtar={anahtar || ''} baslik={baslik || s.soru} /> : null;
  };
  const onerilenler = (s: AjanSorusu) => (Array.isArray(s.onerilen) ? s.onerilen : typeof s.onerilen === 'number' ? [s.onerilen] : [])
    .filter(k => typeof k === 'number' && s.adaylar[k] !== undefined);
  const [secim, setSecim] = useState<Record<string, string[]>>(() => Object.fromEntries(
    sorular.map(s => [s.id, (s.coklu ? onerilenler(s) : onerilenler(s).slice(0, 1)).map(k => s.adaylar[k])])));
  const [serbest, setSerbest] = useState<Record<string, string>>({});
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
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
    } catch (e) { setHata(`Gönderilemedi: ${e instanceof Error ? e.message : String(e)}`); setGonderiliyor(false); }
  };

  // 17 Aralık (Kemal: "ayrı sayfa açılıyor"): sorular her ekranda satırın içinde, alt alta
  return (
    <div className="space-y-3">
      {sorular.map((s, n) => (
        <div key={s.id} className="rounded-xl border border-[#CFC5B4]/80 dark:border-[#3A3A3A] p-2.5 space-y-1.5">
          {soruGorseli(s)}
          <div className={`text-[13px] font-semibold ${YAZI}`}>{n + 1}. <Satir metin={s.soru} /></div>
          {s.coklu && <p className={`text-[11px] ${IKINCIL}`}>Birden çok seçebilirsin.</p>}
          {s.neden && <p className={`text-[11.5px] leading-snug ${IKINCIL}`}><Satir metin={s.neden} /></p>}
          <div className="flex flex-col gap-1.5">
            {s.adaylar.map((a, k) => {
              const on = !serbest[s.id]?.trim() && (secim[s.id] || []).includes(a);
              return (
                <button key={k} type="button" onClick={() => sec(s, a, on)} aria-pressed={on} className={cip(on)}>
                  {on && <Check className="inline w-3 h-3 mr-1" />}<Satir metin={a} />{onerilenler(s).includes(k) && <span className="opacity-70 dark:opacity-85"> · önerilen</span>}
                </button>
              );
            })}
            <input value={serbest[s.id] || ''} onChange={e => setSerbest(x => ({ ...x, [s.id]: e.target.value }))} placeholder="Ya da kendi cevabın…"
              className={`min-h-11 lg:min-h-9 px-3 rounded-xl text-[12px] bg-[#F3EFE8] dark:bg-[#1C1C1C] ${YAZI} border border-transparent focus:border-[#F26B6F] focus:outline-hidden`} />
          </div>
        </div>
      ))}
      {hata && <p className="text-[12px] text-[#D6484C]">{hata}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={!sayi || gonderiliyor} className={DUGME_LAC} onClick={() => void gonder()}>
          <Send className="w-3.5 h-3.5" /> {gonderiliyor ? 'Gönderiliyor…' : `Cevapları gönder (${sayi}/${sorular.length})`}
        </button>
      </div>
      <p className={`text-[11px] ${IKINCIL}`}>Önerilen cevaplar seçili gelir. Boş bıraktığın soru ajansa gitmez; sonra yine sorulabilir.</p>
    </div>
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
      {o.sorular?.length ? <Sorular sorular={o.sorular} baslik={o.baslik} onGonder={onCevapla} soruMedyasi={soruMedyasi} anahtar={anahtar} /> : null}
      {md && (
        <div className="rounded-xl bg-[#F3EFE8]/70 dark:bg-[#1C1C1C]/60 p-3">
          <div className={uzun && !acik ? 'max-h-72 overflow-hidden relative' : ''}>
            <Metin md={md} />
            {uzun && !acik && <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#F3EFE8] dark:from-[#1C1C1C]" />}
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
